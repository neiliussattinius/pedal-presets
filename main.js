// Pedal Presets: the panel. Follows the selected track, finds Paradise Guitar Studio on it,
// mirrors its rig (pedals before the amp, the amp and cab, pedals after it) and lets each pedal,
// the amp and the cab save, show, step through and recall their presets, and each side save and
// recall a whole board, and the amp and cab section save and recall a whole combo. Everything,
// at the top, saves and recalls the whole of Paradise at once, on either version of it.
// The library lives in LUNA's own preferences, under the Add On's id, so it outlasts updates of
// Pedal Presets: LUNA counts each update as a new install and gives it empty page storage. The
// page's localStorage keeps a copy, and is where versions up to 0.1.19 kept the library.

const L = AddOnLogic;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const button = (text, onClick, cls) => {
  const b = el('button', cls, text);
  b.onclick = (e) => { e.stopPropagation(); onClick(e); };
  return b;
};
const runAll = (offs) => { for (const u of offs.splice(0)) { try { u(); } catch { /* already gone */ } } };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

let luna;
let session = null;
let track = null;
let slot = null; // the Paradise being shown
let paradises = [];
let chosenPath = null;
const sessionOffs = [];
const trackOffs = [];
const slotOffs = [];
const rigOffs = [];
let watchedIds = '';
let bindSeq = 0;

let library = L.parseLibrary(localStorage.getItem(L.STORAGE_KEY));
let prefs = null; // LUNA's preferences for this Add On, once read; null: the page's own copy only
let libraryReady = false; // read from LUNA (or found unreadable)
let prefsBusy = false;
let prefsAgain = false;
let prefsUnsaved = false;
let prefsWarned = false;
function keepLocal() {
  try { localStorage.setItem(L.STORAGE_KEY, JSON.stringify(library)); } catch { /* LUNA's copy still has it */ }
}
function saveLibrary() {
  keepLocal();
  void saveToLuna();
  void backupToSession();
  updateCount();
  if ($('sharing').open) renderShareList();
}
// One write at a time, always of the latest library.
async function saveToLuna() {
  if (!prefs) return;
  if (prefsBusy) { prefsAgain = true; return; }
  prefsBusy = true;
  try {
    do {
      prefsAgain = false;
      await prefs.set(L.PREFS_KEY, library);
    } while (prefsAgain);
    prefsUnsaved = false;
  } catch (e) {
    prefsUnsaved = true;
    if (!prefsWarned) {
      prefsWarned = true;
      say(`LUNA didn't take the latest change to your presets (${e.code ?? e.message}). It's kept in this panel, and goes to LUNA again with the next change.`);
    }
  } finally {
    prefsBusy = false;
  }
}
// The session copy: a backup of the library inside each session it's used in, under this library's own id.
// It's only ever written from the library, and read back only to offer it when the library is empty: LUNA's
// preferences are always the library.
let libraryId = null;
let backupBusy = false;
let backupAgain = false;
let sessionCopies = []; // what the open session holds: [{ id, savedAt, library }], newest first
let copiesRead = false; // whether the open session's copies have been read (until then, nothing is offered or asked)
function rememberLibraryId(id) {
  libraryId = id;
  try { localStorage.setItem(L.LIBRARY_ID_KEY, id); } catch { /* LUNA's preferences hold it too */ }
  if (prefs) prefs.set(L.LIBRARY_ID_PREF, id).catch(() => {});
}
async function backupToSession() {
  // Nothing to keep yet (an empty library that never deleted anything): leave the session alone.
  if (!session || !libraryReady || (L.libraryCount(library) === 0 && !library.deleted?.length)) return;
  if (backupBusy) { backupAgain = true; return; }
  backupBusy = true;
  try {
    do {
      backupAgain = false;
      if (!libraryId) rememberLibraryId(L.newLibraryId());
      const store = session.storage.context(L.BACKUP_CONTEXT);
      await store.load();
      const value = { savedAt: new Date().toISOString(), library };
      if (store.value(libraryId, 'copy').value === undefined) await store.add(libraryId, 'copy', value);
      else await store.set(libraryId, 'copy', value);
    } while (backupAgain);
  } catch (e) {
    console.warn('Pedal Presets: the session copy was not written', e);
  } finally {
    backupBusy = false;
  }
}
async function readSessionCopies(s) {
  sessionCopies = [];
  try {
    const store = s.storage.context(L.BACKUP_CONTEXT);
    await store.load();
    const records = (store.records?.value ?? []).map((id) => ({ id, value: store.value(id, 'copy').value }));
    if (s === session) sessionCopies = L.sessionCopies(records);
  } catch (e) {
    console.warn('Pedal Presets: session copies unreadable', e);
  }
  if (s === session) copiesRead = true;
  updateFresh();
}
function restoreFrom(copy) {
  // The copy's items keep their ids; the library keeps its own id (the copy may be someone else's, and two
  // people's copies under one id would overwrite each other in a shared session).
  [library] = L.mergeLibraries(library, copy.library);
  browsing = null;
  saveLibrary();
  say(`Put back ${L.libraryWords(copy.library)} from this session's copy.`);
  render();
}

// Browsing a session's copy from another library (a shared session, say): the lists show that library for a
// while, read only, and Keep copies an item into this library. Nothing else reads or writes it: `library`
// stays this computer's own throughout, and every save writes only that.
// A session can hold copies from several libraries: they're offered together and Browse steps through them,
// one library at a time, showing only what that library holds that this one doesn't.
let browsing = null; // { id, savedAt, whole, library (the items shown), at, total } while browsing
const shown = () => browsing?.library ?? library;
// The copies in this session from other libraries that hold something this library doesn't, newest first.
// After a reset of LUNA's preferences the library is empty and has no id yet, so that's every copy.
const otherCopies = () => L.offers(sessionCopies, library, libraryId);
function startBrowsing(copy, at = 0, total = 1) {
  browsing = { id: copy.id, savedAt: copy.savedAt, whole: copy.library, library: { ...L.emptyLibrary(), ...copy.fresh }, at, total };
  open = null; saving = null; details = null; renaming = null; confirmDelete = null; editingNotes = null; handling = null;
  updateFresh();
  render();
}
function stopBrowsing() {
  browsing = null;
  open = null; details = null; handling = null;
  updateFresh();
  render();
}
function keepItem(x, kind) {
  let added = 0;
  if (kind === 'preset') [library, added] = L.importPresets(library, [x]);
  else if (kind === 'board') [library, added] = L.importBoards(library, [x]);
  else if (kind === 'combo') [library, added] = L.importCombos(library, [x]);
  else [library, added] = L.importRigs(library, [x]);
  if (added) saveLibrary();
  say(added ? `Kept "${x.name}" in your presets.` : `Your presets already have "${x.name}".`);
  render();
}
// The browse bar's own button: with an empty library, put the whole copy back (its items keep their ids and
// its record of deletions comes too); otherwise keep everything shown that this library doesn't have yet.
function keepAllShown() {
  if (!browsing) return;
  if (L.libraryCount(library) === 0) { restoreFrom({ library: browsing.whole }); return; }
  const [next, added] = L.keepAll(library, browsing.library);
  if (added) { library = next; saveLibrary(); }
  say(added ? `Kept ${plural(added, 'item')} in your presets.` : 'Your presets already have all of these.');
  render();
}
function browseNext() {
  const list = otherCopies();
  const i = browsing ? L.nextOffer(list, sessionCopies, browsing.id) : -1;
  if (i < 0) { stopBrowsing(); say('Your presets have everything this session holds.'); return; }
  startBrowsing(list[i], i, list.length);
}

// On connecting: LUNA's preferences hold the library. The first time this install connects, anything
// only in its own copy (saved before the library moved to LUNA's preferences) is added to them.
async function loadFromLuna() {
  const ctx = luna.preferences?.context?.(L.PREFS_CONTEXT);
  let stored;
  try {
    if (!ctx) throw new Error('no preferences in this LUNA');
    stored = L.libraryFrom(await ctx.get(L.PREFS_KEY));
  } catch (e) {
    console.warn('LUNA preferences unreadable; the library stays in this panel only', e);
    libraryId = localStorage.getItem(L.LIBRARY_ID_KEY) || null;
    libraryReady = true;
    updateCount();
    return;
  }
  prefs = ctx;
  try {
    const known = await ctx.get(L.LIBRARY_ID_PREF);
    const local = localStorage.getItem(L.LIBRARY_ID_KEY);
    if (typeof known === 'string' && known) libraryId = known;
    else if (local) rememberLibraryId(local);
    if (await ctx.get(FRESH_HIDDEN_PREF)) freshHidden = true;
  } catch { /* the id comes when it's first needed */ }
  const moved = localStorage.getItem(L.MOVED_KEY) === '1';
  const start = L.startingLibrary(stored, library, moved);
  library = start.library;
  keepLocal();
  if (start.write) await saveToLuna();
  if (!prefsUnsaved) { try { localStorage.setItem(L.MOVED_KEY, '1'); } catch { /* asked again next time */ } }
  libraryReady = true;
  updateCount();
  render();
}
function updateCount() {
  const parts = [];
  if (library.presets.length) parts.push(plural(library.presets.length, 'preset'));
  if (library.boards.length) parts.push(plural(library.boards.length, 'board'));
  if (library.combos.length) parts.push(plural(library.combos.length, 'combo'));
  if (library.rigs.length) parts.push(plural(library.rigs.length, 'Everything preset'));
  $('count').textContent = parts.length ? `${parts.join(', ')} saved` : '';
  updateFresh();
}

// An empty library that never deleted anything, with no copy in this session to offer: ask whether
// presets were expected. Yes says where they may be (updates from 0.1.19 and earlier left them in the
// earlier install's storage, still on a Mac; since 0.1.21 a reset of LUNA's preferences is what clears
// them, and the sessions keep copies). No, or Hide, stops asking on this computer; it's kept in LUNA's
// preferences too, so it asks again after they're reset, when it may matter.
const FRESH_HIDDEN = 'com.neilsattin.pedal_presets:freshHidden';
const FRESH_HIDDEN_PREF = 'freshHidden';
let freshHidden = false;
try { freshHidden = localStorage.getItem(FRESH_HIDDEN) === '1'; } catch { /* asks */ }
let freshOpen = false;
function hideFresh() {
  freshHidden = true;
  try { localStorage.setItem(FRESH_HIDDEN, '1'); } catch { /* LUNA's preferences hold it too */ }
  if (prefs) prefs.set(FRESH_HIDDEN_PREF, true).catch(() => {});
  updateFresh();
}
const RECOVER_URL = 'https://github.com/neiliussattinius/pedal-presets#if-your-presets-vanished-after-an-update';
const savedOn = (iso) => (Date.parse(iso) ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '');
function updateFresh() {
  const empty = libraryReady && L.libraryCount(library) === 0;
  const offers = libraryReady && !browsing ? otherCopies() : [];
  $('browse').hidden = !browsing;
  if (browsing) {
    const left = L.newTo(library, browsing.library);
    const about = [browsing.total > 1 ? `${browsing.at + 1} of ${browsing.total}` : '', savedOn(browsing.savedAt) && `saved ${savedOn(browsing.savedAt)}`].filter(Boolean).join(', ');
    const which = about ? ` (${about})` : '';
    // Next library only while another library here still holds something new to this one.
    const more = otherCopies().some((c) => c.id !== browsing.id);
    $('browseText').textContent = empty
      ? `Showing a library saved in this session${which}: ${L.libraryWords(browsing.library)}. Load any to hear it. If it's yours, put it back; Keep copies one at a time.`
      : left
        ? `Showing another library saved in this session${which}: ${L.libraryWords(left)} you don't have. Load any to hear it; Keep copies it into your presets. Your own presets aren't changed.`
        : more
          ? `Showing another library saved in this session${which}. Your presets have everything here now.`
          : 'Your presets now have everything this session holds.';
    $('browseAll').hidden = !left;
    $('browseAll').textContent = empty ? 'Put these back' : 'Keep all of these';
    $('browseNext').hidden = !more;
  }
  const guest = !empty && offers.length > 0;
  $('guest').hidden = !guest;
  if (guest) {
    $('guestText').textContent = offers.length === 1
      ? `This session also holds presets from another Pedal Presets library, ${L.libraryWords(offers[0].fresh)} you don't have.`
      : `This session also holds presets you don't have from ${offers.length} other Pedal Presets libraries.`;
  }
  const restore = empty && offers.length > 0;
  $('restore').hidden = !restore;
  if (restore) {
    const one = offers.length === 1;
    const when = savedOn(offers[0].savedAt);
    $('restoreText').textContent = one
      ? `This session holds a copy of a Pedal Presets library${when ? `, saved ${when}` : ''}: ${L.libraryWords(offers[0].library)}. Your library is empty: if these are yours, put them back.`
      : `This session holds copies of ${offers.length} Pedal Presets libraries. Your library is empty: if one of them is yours, look through them and put yours back.`;
    $('restoreDo').hidden = !one;
    $('restoreBrowse').textContent = one ? 'Browse them first' : 'Browse them';
  }
  const ask = empty && copiesRead && !browsing && !offers.length && !library.deleted?.length && !freshHidden;
  $('fresh').hidden = !ask;
  if (ask) {
    const mac = /Mac/i.test(navigator.platform || navigator.userAgent || '');
    $('freshQ').hidden = freshOpen;
    $('freshHelp').hidden = !freshOpen;
    $('freshOld').textContent = mac
      ? 'Updated from 0.1.19 or earlier? Those versions kept presets in a place where they get stranded by an update to the add-on. But, they should still be on this Mac.'
      : "Updated from 0.1.19 or earlier? Those versions kept presets in a place where they get stranded by an update to the add-on. On Windows there's no way back to them yet.";
    $('freshOldBtns').hidden = !mac;
  }
}
const browseOffers = () => { const list = otherCopies(); if (list.length) startBrowsing(list[0], 0, list.length); };
$('restoreDo').onclick = () => { const c = otherCopies()[0]; if (c) restoreFrom(c); };
$('restoreBrowse').onclick = browseOffers;
$('guestDo').onclick = browseOffers;
$('browseAll').onclick = () => keepAllShown();
$('browseNext').onclick = () => browseNext();
$('browseEnd').onclick = () => stopBrowsing();
$('freshHow').onclick = () => {
  if (luna?.gui?.openUrl) luna.gui.openUrl(RECOVER_URL).catch(() => say(`Open ${RECOVER_URL} in your browser.`));
  else say(`Open ${RECOVER_URL} in your browser.`);
};
$('freshYes').onclick = () => { freshOpen = true; updateFresh(); };
$('freshNew').onclick = () => { hideFresh(); say('Press Save on any pedal to keep its settings as a preset.'); };
$('freshHide').onclick = () => hideFresh();

// What the panel shows, kept across re-renders. A pedal's id is "prefx:1"; a side's boards are
// "board:prefx"; the amp and cab are "amp:0" and "cab:0", and their combos "combo"; Everything is "everything".
let open = null; // the list that is open
let saving = null; // the save box that is showing
let details = null; // preset or board id whose details are showing
let renaming = null; // id being renamed
let confirmDelete = null; // id asking "delete?"
let editingNotes = null; // id whose notes are being edited
let handling = null; // id whose "How to handle unsaved changes?" choices are showing
const slotPedals = new Map(); // "<slot path>|prefx:1" -> the pedal last seen in that slot
// Keyed by keyFor(side, pedal) for a pedal (or the amp, or the cab), boardKey(side) for a side, comboKey() for the combos
// and rigKey() for Everything:
const lastLoaded = new Map(); // -> id of the preset or board last loaded or saved there
const unsaved = new Map(); // -> { data, line }: settings a load replaced that weren't saved anywhere
const baseline = new Map(); // pedal key -> its settings when the panel first saw it, or last loaded or saved it
const lunaPresets = new Map(); // slot path -> { uid, dirty }: the Paradise preset LUNA last showed on it
let quietUntil = 0; // until then LUNA's preset flags are settling after the panel's own load
let busy = false;

const keyFor = (side, pedal) => `${slot?.path}|${side}|${pedal}`;
// The undo step's name in LUNA's Edit menu: "Pedal Preset: Woolly Wall", "Amp Preset: Crunch".
const undoWord = (side) => ({ amp: 'Amp Preset', cab: 'Cab Preset' }[side] ?? 'Pedal Preset');
const boardKey = (side) => `${slot?.path}|board|${side}`;
const comboKey = () => `${slot?.path}|combo`;
const rigKey = () => `${slot?.path}|rig`;
const sameValues = (a, b) => L.sameValues(a, b) && L.sameValues(b, a);
const sameBoard = (a, b) => L.sameBoard(a, b) && L.sameBoard(b, a);
const sameCombo = (a, b) => L.sameCombo(a, b) && L.sameCombo(b, a);
const sameRig = (a, b) => L.sameRig(a, b) && L.sameRig(b, a);

// "a", "a and b", "a, b and c" (or "a or b" with word 'or')
function listWords(items, word = 'and') {
  const a = items.map(String);
  return a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} ${word} ${a.at(-1)}`;
}

// A few names in full; a long list as its first three and how many more.
function shortList(items) {
  return items.length <= 4 ? listWords(items) : `${items.slice(0, 3).join(', ')} and ${items.length - 3} more`;
}

// The line for values Paradise wouldn't take during a load (see AddOnLogic.runWrites).
function refusedNote(refused) {
  if (!refused?.length) return null;
  const n = refused.length;
  const list = shortList(refused.map((x) => `${x.what} ${String(x.display).trim()}`));
  return `Paradise wouldn't take ${list}, so ${n > 1 ? 'those were' : 'that was'} left as ${n > 1 ? 'they were' : 'it was'}.`;
}

// Saved values without the ones Paradise refused, for a pedal's baseline after a load.
function withoutRefused(side, pedal, values, refused) {
  const ids = new Set((refused ?? []).map((x) => x.id));
  if (!ids.size) return values;
  return Object.fromEntries(Object.entries(values ?? {}).filter(([k]) => !ids.has(L.controlId(side, pedal, k))));
}

function say(text) {
  $('msg').textContent = text ?? '';
  clearTimeout(say.timer);
  if (text) say.timer = setTimeout(() => { $('msg').textContent = ''; }, 8000);
}

// The one rule for unsaved settings: when loading a preset or board would replace settings that
// aren't saved anywhere, keep them, so they show at the top of that list and can be put back.
function keepIfUnsaved(key, current, isSaved, line, same) {
  if (isSaved) return;
  const had = unsaved.get(key);
  if (had && same(had.data, current)) return;
  unsaved.set(key, { data: current, line });
}
function pedalUnsaved(side, pedal) {
  const u = unsaved.get(keyFor(side, pedal));
  return u && !L.matching(library, pedal, u.data, side) ? u : null;
}
function boardUnsaved(side) {
  const u = unsaved.get(boardKey(side));
  return u && !L.matchingBoard(library, side, u.data) ? u : null;
}
function comboUnsaved() {
  const u = unsaved.get(comboKey());
  return u && !L.matchingCombo(library, u.data) ? u : null;
}
function rigUnsaved() {
  const u = unsaved.get(rigKey());
  return u && !L.matchingRig(library, u.data) ? u : null;
}

// ---- rendering, never while a field is being typed in or the mouse is down on a button ----

let queued = false;
let deferred = false;
let pointerDown = false;
document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
document.addEventListener('pointerup', () => {
  pointerDown = false;
  if (deferred) { deferred = false; setTimeout(scheduleRender, 0); }
}, true);
document.addEventListener('focusout', () => {
  if (deferred && !pointerDown) { deferred = false; setTimeout(scheduleRender, 0); }
});
function typing() {
  const a = document.activeElement;
  return Boolean(a && $('rig').contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'));
}
function scheduleRender() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (pointerDown || typing()) { deferred = true; return; }
    render();
  });
}

function note(root, text) {
  root.append(el('div', 'note', text));
}

function render() {
  const root = $('rig');
  root.replaceChildren();
  renderHeader();
  if (!session) return note(root, 'Open a session in LUNA.');
  if (!track) return note(root, 'Select a track with Paradise Guitar Studio on it.');
  if (!slot) return note(root, `No Paradise Guitar Studio on "${track.name.value ?? 'this track'}". Select a track that has one.`);
  if (!L.hasPedalControls(slot)) {
    const n = slot.controls.items.length;
    if (!n) return note(root, 'Reading Paradise...');
    const some = slot.controls.items.slice(0, 6).map((c) => c.id).join(', ');
    return note(root, `Pedal Presets can't find this Paradise's pedals by name. It shows ${n} controls, starting with ${some}.`);
  }
  watchRig();
  const rig = L.rig(slot);
  forgetSwappedPedals(rig);
  forgetOnParadisePreset();
  root.append(...rigSection());
  for (const side of L.SIDES) {
    root.append(...sideSection(side, rig));
    for (const s of rig.sides[side]) root.append(slotCard(s, rig));
    if (side === 'prefx') root.append(...comboSection(rig), slotCard(rig.items.amp, rig), slotCard(rig.items.cab, rig));
  }
  const focus = root.querySelector('[data-autofocus]');
  if (focus) { focus.focus(); focus.select?.(); }
}

// When a slot's pedal is removed or swapped, forget what was last loaded on it, so a pedal
// arriving in a slot is never shown as being on a preset unless its settings match one.
function forgetSwappedPedals(rig) {
  for (const side of L.SIDES) {
    for (const s of rig.sides[side]) {
      const where = `${slot.path}|${side}:${s.n}`;
      const now = s.pedal?.key ?? null;
      const before = slotPedals.has(where) ? slotPedals.get(where) : now;
      if (before !== now) {
        for (const key of [before, now]) if (key) { lastLoaded.delete(keyFor(side, key)); baseline.delete(keyFor(side, key)); }
        if (saving === `${side}:${s.n}`) saving = null;
      }
      slotPedals.set(where, now);
    }
  }
  // The same for the amp and the cab: another model or another cab chosen in Paradise is
  // another thing with its own presets, not a change to the one before.
  for (const part of ['amp', 'cab']) {
    const where = `${slot.path}|${part}`;
    const now = rig.items[part].pedal.key ?? null;
    const before = slotPedals.has(where) ? slotPedals.get(where) : now;
    if (before !== now) {
      for (const key of [before, now]) if (key) { lastLoaded.delete(keyFor(part, key)); baseline.delete(keyFor(part, key)); }
      if (saving === `${part}:0`) saving = null;
    }
    slotPedals.set(where, now);
  }
}

// One of Paradise's own presets loaded (or saved) in LUNA is a new starting point: forget what
// the panel last loaded on this Paradise, and what each pedal was first seen at, as if just opened.
function forgetOnParadisePreset() {
  const now = { uid: slot.presetUid.value ?? null, dirty: slot.presetDirty.value === true };
  const before = lunaPresets.get(slot.path);
  lunaPresets.set(slot.path, now);
  if (busy || Date.now() < quietUntil || !L.lunaPresetLoaded(before, now)) return;
  for (const map of [lastLoaded, baseline]) for (const key of [...map.keys()]) if (key.startsWith(`${slot.path}|`)) map.delete(key);
  handling = null;
}

function renderHeader() {
  const where = $('where');
  const which = $('which');
  if (!session) { where.textContent = 'No session open'; which.hidden = true; return; }
  if (!track) { where.textContent = session.name.value ?? ''; which.hidden = true; return; }
  where.textContent = slot
    ? `${track.name.value ?? 'Track'} · ${slot.pluginName.value ?? 'Paradise Guitar Studio'}, ${L.insertLabel(slot)}`
    : (track.name.value ?? 'Track');
  which.hidden = paradises.length < 2;
  if (paradises.length > 1) {
    which.replaceChildren(...paradises.map((s) => {
      const o = el('option', null, `Paradise on ${L.insertLabel(s)}`);
      o.value = s.path;
      o.selected = s === slot;
      return o;
    }));
  }
}

function toggleList(id) {
  open = open === id ? null : id;
  details = null; renaming = null; confirmDelete = null; editingNotes = null;
  render();
}

// Shown under the name once the settings have moved off what was last loaded; lit, and opens
// the four choices (Revert, Update, Save as new, Do nothing).
function changesButton(id, what, label = 'How to handle unsaved changes?') {
  if (browsing) { const none = el('span'); none.hidden = true; return none; }
  const b = button(label, () => { handling = handling === id ? null : id; render(); }, `changes ask${handling === id ? ' open' : ''}`);
  b.title = `You've changed ${what} since it was loaded. Click to revert, update it, save as new, or do nothing.`;
  return b;
}

// "Do nothing": leave Paradise and the preset as they are, and stop
// counting these settings as a change to it. From here they're unsaved settings.
function doNothing(key) {
  lastLoaded.delete(key);
  handling = null;
  render();
}

// A button that opens a save box greys out while that box is open.
function saveOpener(label, id, cls) {
  if (browsing) { const none = el('span'); none.hidden = true; return none; }
  const b = button(label, () => { saving = id; render(); }, cls);
  if (saving === id) { b.disabled = true; b.title = 'Use the buttons in the box below'; }
  return b;
}

// The four choices once the settings have moved off the preset or board last loaded.
function editedBar(name, { revert, update, saveLabel, id, forget }) {
  const bar = el('div', 'bar edited');
  const r = button(`Revert to "${name}"`, revert);
  r.title = `Put it back to "${name}"`;
  const u = button(`Update "${name}"`, update);
  u.title = `Save these settings into "${name}", replacing what it had`;
  const n = button('Do nothing', forget);
  n.title = `Leave Paradise and "${name}" as they are, and stop counting this as a change to "${name}"`;
  bar.append(r, u, saveOpener(saveLabel, id), n);
  return bar;
}

// The entry at the top of a list for settings a load replaced that weren't saved.
function unsavedItem(title, u, isCurrent, onLoad, onForget) {
  const li = el('li', `unsaved${isCurrent ? ' current' : ''}`);
  const item = el('div', 'item');
  item.title = 'Not saved. Click to put these settings back.';
  const text = el('div', 'itext');
  text.append(el('div', 'iname', title), el('div', 'nline', u.line));
  item.append(text);
  const x = button('×', onForget, 'info');
  x.title = 'Forget these unsaved settings';
  item.append(x);
  item.onclick = onLoad;
  li.append(item);
  return li;
}

// ---- a side's boards ----

// A side saved as a board: its pedals' settings count as saved, so their Save stops asking.
function savedSide(side) {
  for (const s of L.captureBoard(slot, side)) if (s.pedal) baseline.set(keyFor(side, s.pedal), s.values);
}

function sideSection(side, rig) {
  const id = `board:${side}`;
  const bk = boardKey(side);
  const current = L.captureBoard(slot, side);
  const boards = L.boardsFor(shown(), side);
  const match = L.matchingBoard(shown(), side, current);
  const loaded = shown().boards.find((b) => b.id === lastLoaded.get(bk));
  const u = boardUnsaved(side);
  const onUnsaved = !match && u && sameBoard(current, u.data);
  const edited = Boolean(loaded && !match && !onUnsaved);

  const head = el('div', 'sidehead');
  const t = el('div', 'stitle');
  t.append(el('h3', null, side === 'prefx' ? 'Before the amp' : 'After the amp'));
  const st = el('div', 'bstate');
  if (match) st.append('Board: ', el('span', 'on', match.name));
  else if (edited) st.textContent = `Board edited from "${loaded.name}"`;
  else if (onUnsaved) st.textContent = 'Unsaved board';
  else if (boards.length) st.textContent = 'Not on a saved board';
  if (st.childNodes.length) t.append(st);
  if (!edited && handling === id) handling = null;
  if (edited) t.append(changesButton(id, `the board "${loaded.name}"`, 'How to handle unsaved board changes?'));
  head.append(t);
  head.append(button(`Boards${boards.length ? ` (${boards.length})` : ''}`, () => toggleList(id), open === id ? 'open' : ''));
  if (!edited) head.append(saveOpener('Save board', id));
  const parts = [head];
  if ((edited && handling === id) || saving === id || open === id) {
    const card = el('div', 'slot boardcard');
    if (edited && handling === id) {
      card.append(editedBar(loaded.name, {
        revert: () => loadBoard(side, loaded.slots, `Pedal Board: revert to ${loaded.name}`, loaded.id, loaded.name, `What you had before reverting to "${loaded.name}"`),
        update: () => {
          library = L.updateBoard(library, loaded.id, { slots: L.captureBoard(slot, side), amp: rig.amp.name });
          savedSide(side);
          saveLibrary();
          say(`Updated "${loaded.name}" with this board.`);
          render();
        },
        saveLabel: 'Save as new board',
        id,
        forget: () => doNothing(bk),
      }));
    }
    if (saving === id) card.append(boardSaveBox(side, rig, match));
    if (open === id) card.append(boardPanel(side, boards, match, current, u));
    parts.push(card);
  }
  return parts;
}

function boardPanel(side, boards, match, current, u) {
  const panel = el('div', 'panel');
  const ul = el('ul', 'list');
  if (u) {
    ul.append(unsavedItem('Reload previous unsaved board', u, !match && sameBoard(current, u.data),
      () => loadBoard(side, u.data, 'Pedal Board: unsaved board', null, 'your unsaved board', 'What you had before switching back'),
      () => { unsaved.delete(boardKey(side)); render(); }));
  }
  for (const b of boards) {
    const li = el('li', match?.id === b.id ? 'current' : '');
    const item = el('div', 'item');
    item.title = b.notes ? b.notes : 'Load this board';
    const text = el('div', 'itext');
    text.append(el('div', 'iname', b.name), el('div', 'nline', L.boardSummary(b.slots)));
    const lacks = L.unavailablePedals(slot, side, b.slots);
    if (lacks.length) {
      const v2 = lacks.every((u) => u.v2);
      text.append(el('div', 'nline lacks', v2
        ? `Needs Paradise 2 for ${listWords(lacks.map((u) => u.name))}`
        : `This Paradise has no ${listWords(lacks.map((u) => u.name), 'or')}`));
    }
    const line = L.notesLine(b);
    if (line) text.append(el('div', 'nline', line));
    item.append(text);
    item.append(deleteButton(b, 'board'));
    item.append(button('i', () => { details = details === b.id ? null : b.id; renaming = null; confirmDelete = null; editingNotes = null; render(); }, 'info'));
    item.onclick = () => loadBoard(side, b.slots, `Pedal Board: ${b.name}`, b.id, b.name);
    li.append(item);
    if (confirmDelete === b.id) li.append(deleteConfirm(b, 'board'));
    else if (details === b.id) li.append(boardDetails(b));
    ul.append(li);
  }
  if (ul.childNodes.length) panel.append(ul);
  if (!boards.length && !u) {
    panel.append(el('div', 'empty-list', `No boards saved ${L.SIDE_NAMES[side]} yet. Save board keeps all five slots together: which pedals, their order, on or off, and their settings.`));
  } else {
    const bar = el('div', 'bar');
    bar.append(el('span', 'hint', 'Click a board to load it (one undo step). ↑ ↓ step through them.'));
    panel.append(bar);
  }
  return panel;
}

function boardDetails(b) {
  const d = el('div', 'details');
  if (b.notes && editingNotes !== b.id) d.append(el('div', 'notes', b.notes));
  for (const s of b.slots) {
    if (s.sel === 0) continue;
    const name = s.name ?? (s.pedal ? L.pedalName(s.pedal) : `pedal ${s.sel}`);
    const settings = L.summary(s.values);
    d.append(el('div', 'knobs', `${s.n}. ${name}${s.on ? '' : ' (off)'}${settings ? `: ${settings}` : ''}`));
  }
  if (b.amp) d.append(el('div', null, `Saved with the ${b.amp} amp.`));
  d.append(itemControls(b, L.renameBoard, () => L.shareText([], [b])));
  return d;
}

function boardSaveBox(side, rig, match) {
  return saveForm({
    hint: match ? `This side is already saved as "${match.name}".` : null,
    placeholder: `Name this board (${L.SIDE_NAMES[side]})`,
    save: (name, notes) => {
      let b;
      [library, b] = L.addBoard(library, { side, name, notes, slots: L.captureBoard(slot, side), amp: rig.amp.name, plugin: slot.pluginId.value });
      saveLibrary();
      savedSide(side);
      lastLoaded.set(boardKey(side), b.id);
      say(`Saved the board "${b.name}".`);
    },
  });
}

// ---- the amp and cab section's combos ----

// A combo saved or updated: the amp's and the cab's settings count as saved, so their Save stops asking.
function savedCombo() {
  const items = L.rig(slot).items;
  for (const part of ['amp', 'cab']) if (items[part].pedal.key) baseline.set(keyFor(part, items[part].pedal.key), L.capture(slot, part, items[part].pedal.key));
}

function comboSection(rig) {
  const id = 'combo';
  const current = L.captureCombo(slot);
  const combos = L.combosFor(shown());
  const match = L.matchingCombo(shown(), current);
  const loaded = shown().combos.find((c) => c.id === lastLoaded.get(comboKey()));
  const u = comboUnsaved();
  const onUnsaved = !match && u && sameCombo(current, u.data);
  const edited = Boolean(loaded && !match && !onUnsaved);

  const head = el('div', 'sidehead');
  const t = el('div', 'stitle');
  t.append(el('h3', null, 'Amp and cab'));
  const st = el('div', 'bstate');
  if (match) st.append('Combo: ', el('span', 'on', match.name));
  else if (edited) st.textContent = `Combo edited from "${loaded.name}"`;
  else if (onUnsaved) st.textContent = 'Unsaved combo';
  else if (combos.length) st.textContent = 'Not on a saved combo';
  if (st.childNodes.length) t.append(st);
  if (!edited && handling === id) handling = null;
  if (edited) t.append(changesButton(id, `the combo "${loaded.name}"`, 'How to handle unsaved combo changes?'));
  head.append(t);
  head.append(button(`Combos${combos.length ? ` (${combos.length})` : ''}`, () => toggleList(id), open === id ? 'open' : ''));
  if (!edited) head.append(saveOpener('Save combo', id));
  const parts = [head];
  if ((edited && handling === id) || saving === id || open === id) {
    const card = el('div', 'slot boardcard');
    if (edited && handling === id) {
      card.append(editedBar(loaded.name, {
        revert: () => loadCombo(loaded, `Combo: revert to ${loaded.name}`, loaded.id, loaded.name, `What you had before reverting to "${loaded.name}"`),
        update: () => {
          library = L.updateCombo(library, loaded.id, L.captureCombo(slot));
          savedCombo();
          saveLibrary();
          say(`Updated "${loaded.name}" with this amp and cab.`);
          render();
        },
        saveLabel: 'Save as new combo',
        id,
        forget: () => doNothing(comboKey()),
      }));
    }
    if (saving === id) card.append(comboSaveBox(match));
    if (open === id) card.append(comboPanel(combos, match, current, u));
    parts.push(card);
  }
  return parts;
}

function comboPanel(combos, match, current, u) {
  const panel = el('div', 'panel');
  const ul = el('ul', 'list');
  if (u) {
    ul.append(unsavedItem('Reload previous unsaved combo', u, !match && sameCombo(current, u.data),
      () => loadCombo(u.data, 'Combo: unsaved combo', null, 'your unsaved combo', 'What you had before switching back'),
      () => { unsaved.delete(comboKey()); render(); }));
  }
  for (const c of combos) {
    const li = el('li', match?.id === c.id ? 'current' : '');
    const item = el('div', 'item');
    item.title = c.notes ? c.notes : 'Load this combo';
    const text = el('div', 'itext');
    text.append(el('div', 'iname', c.name), el('div', 'nline', L.comboSummary(c)));
    const lacks = L.comboUnavailable(slot, c);
    const gone = [lacks.amp, lacks.cab].filter(Boolean);
    if (gone.length) {
      text.append(el('div', 'nline lacks', gone.every((g) => g.v2)
        ? `Needs Paradise 2 for the ${listWords(gone.map((g) => g.name))}`
        : `This Paradise has no ${listWords(gone.map((g) => g.name), 'or')}`));
    }
    const line = L.notesLine(c);
    if (line) text.append(el('div', 'nline', line));
    item.append(text);
    item.append(deleteButton(c, 'combo'));
    item.append(button('i', () => { details = details === c.id ? null : c.id; renaming = null; confirmDelete = null; editingNotes = null; render(); }, 'info'));
    item.onclick = () => loadCombo(c, `Combo: ${c.name}`, c.id, c.name);
    li.append(item);
    if (confirmDelete === c.id) li.append(deleteConfirm(c, 'combo'));
    else if (details === c.id) li.append(comboDetails(c));
    ul.append(li);
  }
  if (ul.childNodes.length) panel.append(ul);
  if (!combos.length && !u) {
    panel.append(el('div', 'empty-list', 'No combos saved yet. Save combo keeps the amp and the cab together: which amp, its knobs and output, which cab, and the room.'));
  } else {
    const bar = el('div', 'bar');
    bar.append(el('span', 'hint', 'Click a combo to load it (one undo step). ↑ ↓ step through them.'));
    panel.append(bar);
  }
  return panel;
}

function comboDetails(c) {
  const d = el('div', 'details');
  if (c.notes && editingNotes !== c.id) d.append(el('div', 'notes', c.notes));
  const amp = L.summary(c.ampValues);
  d.append(el('div', 'knobs', `${c.ampName ?? 'Amp'}${amp ? `: ${amp}` : ''}`));
  const cab = L.cabSummary(c.cabValues);
  if (cab) d.append(el('div', 'knobs', cab));
  d.append(itemControls(c, L.renameCombo, () => L.shareText([], [], [c])));
  return d;
}

function comboSaveBox(match) {
  return saveForm({
    hint: match ? `This amp and cab are already saved as "${match.name}".` : null,
    placeholder: 'Name this combo',
    save: (name, notes) => {
      let c;
      [library, c] = L.addCombo(library, { name, notes, plugin: slot.pluginId.value, ...L.captureCombo(slot) });
      saveLibrary();
      savedCombo();
      lastLoaded.set(comboKey(), c.id);
      say(`Saved the combo "${c.name}".`);
    },
  });
}

// ---- Everything: the whole of Paradise in one preset ----

// Everything saved or updated: every pedal's, the amp's and the cab's settings count as saved.
function savedAll() {
  for (const side of L.SIDES) savedSide(side);
  savedCombo();
}

function rigSection() {
  const id = 'everything';
  const current = L.captureRig(slot);
  const rigs = L.rigsFor(shown());
  const match = L.matchingRig(shown(), current);
  const loaded = shown().rigs.find((r) => r.id === lastLoaded.get(rigKey()));
  const u = rigUnsaved();
  const onUnsaved = !match && u && sameRig(current, u.data);
  const edited = Boolean(loaded && !match && !onUnsaved);

  const head = el('div', 'sidehead');
  const t = el('div', 'stitle');
  t.append(el('h3', null, 'Everything'));
  const st = el('div', 'bstate');
  if (match) st.append('Preset: ', el('span', 'on', match.name));
  else if (edited) st.textContent = `Edited from "${loaded.name}"`;
  else if (onUnsaved) st.textContent = 'Unsaved settings';
  else if (rigs.length) st.textContent = 'Not on a saved preset';
  if (st.childNodes.length) t.append(st);
  if (!edited && handling === id) handling = null;
  if (edited) t.append(changesButton(id, `"${loaded.name}"`));
  head.append(t);
  head.append(button(`Presets${rigs.length ? ` (${rigs.length})` : ''}`, () => toggleList(id), open === id ? 'open' : ''));
  if (!edited) head.append(saveOpener('Save everything', id));
  const parts = [head];
  if ((edited && handling === id) || saving === id || open === id) {
    const card = el('div', 'slot boardcard');
    if (edited && handling === id) {
      card.append(editedBar(loaded.name, {
        revert: () => loadRig(loaded, `Everything: revert to ${loaded.name}`, loaded.id, loaded.name, `What you had before reverting to "${loaded.name}"`),
        update: () => {
          library = L.updateRig(library, loaded.id, L.captureRig(slot));
          savedAll();
          saveLibrary();
          say(`Updated "${loaded.name}" with everything as it is now.`);
          render();
        },
        saveLabel: 'Save as new preset',
        id,
        forget: () => doNothing(rigKey()),
      }));
    }
    if (saving === id) card.append(rigSaveBox(match));
    if (open === id) card.append(rigPanel(rigs, match, current, u));
    parts.push(card);
  }
  return parts;
}

function rigPanel(rigs, match, current, u) {
  const panel = el('div', 'panel');
  const ul = el('ul', 'list');
  if (u) {
    ul.append(unsavedItem('Reload previous unsaved settings', u, !match && sameRig(current, u.data),
      () => loadRig(u.data, 'Everything: unsaved settings', null, 'your unsaved settings', 'What you had before switching back'),
      () => { unsaved.delete(rigKey()); render(); }));
  }
  for (const r of rigs) {
    const li = el('li', match?.id === r.id ? 'current' : '');
    const item = el('div', 'item');
    item.title = r.notes ? r.notes : 'Load this preset';
    const text = el('div', 'itext');
    text.append(el('div', 'iname', r.name), el('div', 'nline', L.rigSummary(r)));
    const lacks = L.rigUnavailable(slot, r);
    if (lacks.length) {
      text.append(el('div', 'nline lacks', lacks.every((g) => g.v2)
        ? `Needs Paradise 2 for ${listWords(lacks.map((g) => g.name))}`
        : `This Paradise has no ${listWords(lacks.map((g) => g.name), 'or')}`));
    }
    const line = L.notesLine(r);
    if (line) text.append(el('div', 'nline', line));
    item.append(text);
    item.append(deleteButton(r, 'Everything preset'));
    item.append(button('i', () => { details = details === r.id ? null : r.id; renaming = null; confirmDelete = null; editingNotes = null; render(); }, 'info'));
    item.onclick = () => loadRig(r, `Everything: ${r.name}`, r.id, r.name);
    li.append(item);
    if (confirmDelete === r.id) li.append(deleteConfirm(r, 'Everything preset'));
    else if (details === r.id) li.append(rigDetails(r));
    ul.append(li);
  }
  if (ul.childNodes.length) panel.append(ul);
  if (!rigs.length && !u) {
    panel.append(el('div', 'empty-list', 'Nothing saved here yet. Save everything keeps the whole of Paradise in one preset: both pedalboards, the amp and cab, the noise gate and the output. It loads on Paradise 1 and Paradise 2.'));
  } else {
    const bar = el('div', 'bar');
    bar.append(el('span', 'hint', 'Click a preset to load it (one undo step). ↑ ↓ step through them.'));
    panel.append(bar);
  }
  return panel;
}

function rigDetails(r) {
  const d = el('div', 'details');
  if (r.notes && editingNotes !== r.id) d.append(el('div', 'notes', r.notes));
  d.append(el('div', 'knobs', `Before the amp: ${L.boardSummary(r.prefx)}`));
  const amp = L.summary(r.combo.ampValues);
  d.append(el('div', 'knobs', `${r.combo.ampName ?? 'Amp'}${amp ? `: ${amp}` : ''}`));
  const cab = L.cabSummary(r.combo.cabValues);
  if (cab) d.append(el('div', 'knobs', cab));
  d.append(el('div', 'knobs', `After the amp: ${L.boardSummary(r.postfx)}`));
  const extras = L.extrasSummary(r.extras);
  if (extras) d.append(el('div', 'knobs', extras));
  d.append(itemControls(r, L.renameRig, () => L.shareText([], [], [], [r])));
  return d;
}

function rigSaveBox(match) {
  return saveForm({
    hint: match ? `All of this is already saved as "${match.name}".` : null,
    placeholder: 'Name this whole setup',
    save: (name, notes) => {
      let r;
      [library, r] = L.addRig(library, { name, notes, plugin: slot.pluginId.value, ...L.captureRig(slot) });
      saveLibrary();
      savedAll();
      lastLoaded.set(rigKey(), r.id);
      say(`Saved "${r.name}".`);
    },
  });
}

// ---- a pedal ----

function slotCard(s, rig) {
  if (!s.pedal) return el('div', 'slot empty', `${s.n} · empty`);
  const card = el('div', `slot${s.on ? '' : ' off'}${s.n ? '' : ' section'}`);
  const row = el('div', 'row');
  row.append(el('span', 'num', s.n ? String(s.n) : ''));
  const info = el('div', 'pinfo');
  info.append(el('div', 'pname', s.pedal.name + (s.on ? '' : ' (off)')));
  if (!s.pedal.key) {
    info.append(el('div', 'pstate', s.side === 'cab' ? "This Paradise shows no cab choice, so no presets" : 'Not recognised yet, so no presets'));
    row.append(info);
    card.append(row);
    return card;
  }
  const { side } = s;
  const pedal = s.pedal.key;
  const id = `${side}:${s.n}`;
  const k = keyFor(side, pedal);
  const current = L.capture(slot, side, pedal);
  const list = L.presetsFor(shown(), pedal, side);
  const match = L.matching(shown(), pedal, current, side);
  const loaded = shown().presets.find((p) => p.id === lastLoaded.get(k));
  const u = pedalUnsaved(side, pedal);
  const onUnsaved = !match && u && sameValues(current, u.data);
  const edited = Boolean(loaded && !match && !onUnsaved);
  // Changed while the panel was watching, and not on any preset: Save lights up as "Save?".
  if (!baseline.has(k)) baseline.set(k, current);
  const changedUnsaved = !match && !edited && !sameValues(current, baseline.get(k));
  const state = el('div', 'pstate');
  if (match) state.append(el('span', 'on', match.name));
  else if (edited) state.textContent = `Edited from "${loaded.name}"`;
  else if (onUnsaved) state.textContent = 'Unsaved settings';
  else state.textContent = list.length ? 'Not on a saved preset' : 'No presets saved yet';
  info.append(state);
  // Edited from a preset: a lit question under the name opens the four choices.
  if (!edited && handling === id) handling = null;
  if (edited) info.append(changesButton(id, `"${loaded.name}"`));
  row.append(info);
  row.append(button(`Presets${list.length ? ` (${list.length})` : ''}`, () => toggleList(id), open === id ? 'open' : ''));
  if (!edited) row.append(changedUnsaved ? saveOpener('Save?', id, 'changes') : saveOpener('Save', id));
  card.append(row);
  if (edited && handling === id) {
    card.append(editedBar(loaded.name, {
      revert: () => loadPedal(s, loaded.values, `${undoWord(side)}: revert to ${loaded.name}`, loaded.id, loaded.name, `What you had before reverting to "${loaded.name}"`),
      update: () => {
        const values = L.capture(slot, side, pedal);
        library = L.updatePreset(library, loaded.id, { values, amp: rig.amp.name, side });
        baseline.set(k, values);
        saveLibrary();
        say(`Updated "${loaded.name}" with these settings.`);
        render();
      },
      saveLabel: 'Save as new preset',
      id,
      forget: () => doNothing(k),
    }));
  }
  if (saving === id) card.append(pedalSaveBox(s, rig, match));
  if (open === id) card.append(pedalPanel(s, list, match, current, u));
  return card;
}

function pedalPanel(s, list, match, current, u) {
  const { side } = s;
  const panel = el('div', 'panel');
  const ul = el('ul', 'list');
  if (u) {
    ul.append(unsavedItem('Reload previous unsaved settings', u, !match && sameValues(current, u.data),
      () => loadPedal(s, u.data, `${undoWord(side)}: unsaved settings`, null, 'your unsaved settings', 'What you had before switching back'),
      () => { unsaved.delete(keyFor(side, s.pedal.key)); render(); }));
  }
  for (const p of list) {
    const li = el('li', match?.id === p.id ? 'current' : '');
    const item = el('div', 'item');
    item.title = p.notes ? p.notes : 'Load these settings';
    const text = el('div', 'itext');
    text.append(el('div', 'iname', p.name));
    // A cab preset is the room around that cab, so the list says what room.
    if (side === 'cab') text.append(el('div', 'nline', L.cabSummary(p.values, { cab: false })));
    const line = L.notesLine(p);
    if (line) text.append(el('div', 'nline', line));
    item.append(text);
    if (p.side !== side) item.append(el('span', 'from', `from ${L.SIDE_NAMES[p.side]}`));
    item.append(deleteButton(p, 'preset'));
    item.append(button('i', () => { details = details === p.id ? null : p.id; renaming = null; confirmDelete = null; editingNotes = null; render(); }, 'info'));
    item.onclick = () => loadPedal(s, p.values, `${undoWord(side)}: ${p.name}`, p.id, p.name);
    li.append(item);
    if (confirmDelete === p.id) li.append(deleteConfirm(p, 'preset'));
    else if (details === p.id) li.append(presetDetails(p, s));
    ul.append(li);
  }
  if (ul.childNodes.length) panel.append(ul);
  if (!list.length && !u) {
    panel.append(el('div', 'empty-list', `No ${s.pedal.what ?? s.pedal.name} presets yet. Set it up in Paradise, then press Save.`));
  } else {
    const bar = el('div', 'bar');
    bar.append(el('span', 'hint', 'Click a preset to load it. ↑ ↓ step through them while you play.'));
    panel.append(bar);
  }
  return panel;
}

function presetDetails(p, s) {
  const d = el('div', 'details');
  if (p.notes && editingNotes !== p.id) d.append(el('div', 'notes', p.notes));
  d.append(el('div', 'knobs', (p.side === 'cab' ? L.cabSummary(p.values) : L.summary(p.values)) || 'No saved settings'));
  const bits = [];
  if (p.amp && p.side !== 'amp') bits.push(`Saved with the ${p.amp} amp`);
  if (p.side !== s.side) bits.push(`saved ${L.SIDE_NAMES[p.side]}`);
  if (bits.length) d.append(el('div', null, `${bits.join(', ')}.`));
  d.append(itemControls(p, L.renamePreset, () => L.shareText([p])));
  return d;
}

function pedalSaveBox(s, rig, match) {
  return saveForm({
    hint: match ? `These settings are already saved as "${match.name}".` : null,
    placeholder: `Name this ${s.pedal.what ?? s.pedal.name} setting`,
    save: (name, notes) => {
      let p;
      [library, p] = L.addPreset(library, { pedal: s.pedal.key, side: s.side, name, notes, values: L.capture(slot, s.side, s.pedal.key), amp: rig.amp.name, plugin: slot.pluginId.value });
      saveLibrary();
      lastLoaded.set(keyFor(s.side, s.pedal.key), p.id);
      baseline.set(keyFor(s.side, s.pedal.key), p.values);
      say(`Saved "${p.name}".`);
    },
  });
}

// ---- shared pieces of the details and save boxes ----

// The delete button on each row, and the confirmation it opens under that row.
const BIN_ICON = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v5M9.2 6.5v5"/></svg>';
function deleteButton(p, kind) {
  // While browsing another library, the row's own button is Keep (copy it into your presets), not delete.
  if (browsing) {
    if (L.hasItem(library, p, kind)) { const had = button('Kept', () => {}, 'keep'); had.disabled = true; had.title = `Your presets have this ${kind}`; return had; }
    const k = button('Keep', () => keepItem(p, kind), 'keep');
    k.title = `Copy this ${kind} into your presets`;
    return k;
  }
  const b = button('', () => { confirmDelete = confirmDelete === p.id ? null : p.id; details = null; renaming = null; editingNotes = null; render(); }, 'info del');
  b.innerHTML = BIN_ICON;
  b.title = `Delete this ${kind}`;
  return b;
}
function deleteConfirm(p, kind) {
  const d = el('div', 'confirm');
  d.append(el('div', null, `Delete the ${kind} "${p.name}"? This can't be undone.`));
  const btns = el('div', 'btns');
  btns.append(button('Delete', () => {
    library = L.deletePreset(library, p.id);
    saveLibrary();
    confirmDelete = null; details = null;
    say(`Deleted "${p.name}".`);
    render();
  }, 'danger'), button('Cancel', () => { confirmDelete = null; render(); }));
  d.append(btns);
  return d;
}

// Rename, notes, share and delete, for a preset or a board.
function itemControls(p, rename, shareText) {
  if (browsing) return el('div', 'hint', 'From another library saved in this session. Keep copies it into your presets.');
  const wrap = el('div');
  const btns = el('div', 'btns');
  if (editingNotes === p.id) {
    const box = el('textarea');
    box.value = p.notes ?? '';
    box.placeholder = 'What you were going for: the song, the guitar, the feel...';
    box.dataset.autofocus = '1';
    const done = () => {
      library = L.setNotes(library, p.id, box.value);
      saveLibrary();
      editingNotes = null;
      render();
    };
    box.onkeydown = (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); done(); }
      if (e.key === 'Escape') { e.preventDefault(); editingNotes = null; render(); }
      e.stopPropagation();
    };
    wrap.append(box);
    btns.append(button('Save note', done, 'primary'), button('Cancel', () => { editingNotes = null; render(); }));
  } else if (renaming === p.id) {
    const input = el('input');
    input.type = 'text';
    input.value = p.name;
    input.dataset.autofocus = '1';
    const done = () => {
      library = rename(library, p.id, input.value);
      saveLibrary();
      renaming = null;
      render();
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); done(); }
      if (e.key === 'Escape') { e.preventDefault(); renaming = null; render(); }
      e.stopPropagation();
    };
    wrap.append(input);
    btns.append(button('Rename', done, 'primary'), button('Cancel', () => { renaming = null; render(); }));
  } else {
    btns.append(
      button('Rename', () => { renaming = p.id; render(); }),
      button(p.notes ? 'Edit note' : 'Add note', () => { editingNotes = p.id; render(); }),
      button('Share', () => copyText(shareText(), `"${p.name}"`)),
      button('Delete', () => { confirmDelete = p.id; details = null; render(); }, 'danger'),
    );
  }
  wrap.append(btns);
  return wrap;
}

// A name, optional notes, Save and Cancel.
function saveForm({ hint, placeholder, save }) {
  const box = el('div', 'save');
  if (hint) box.append(el('div', 'hint', hint));
  const input = el('input');
  input.type = 'text';
  input.placeholder = placeholder;
  input.dataset.autofocus = '1';
  const notes = el('textarea');
  notes.placeholder = 'Notes (optional): what you were going for, the song, the guitar...';
  const done = () => { save(input.value, notes.value); saving = null; render(); };
  const cancel = () => { saving = null; render(); };
  input.onkeydown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); done(); }
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    e.stopPropagation();
  };
  notes.onkeydown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); done(); }
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    e.stopPropagation();
  };
  box.append(input, notes);
  const bar = el('div', 'bar');
  bar.append(button('Save', done, 'primary'), button('Cancel', cancel));
  box.append(bar);
  return box;
}

// ---- actions ----

// Load settings onto one pedal (a preset, a revert, or the unsaved settings), as one undo step.
async function loadPedal(s, values, label, presetId, name, keptLine = `What you had before loading "${name}"`) {
  if (busy) return;
  busy = true;
  const k = keyFor(s.side, s.pedal.key);
  try {
    const current = L.capture(slot, s.side, s.pedal.key);
    keepIfUnsaved(k, current, Boolean(L.matching(library, s.pedal.key, current, s.side)), keptLine, sameValues);
    const r = await L.apply(session, slot, s.side, s.pedal.key, values, label);
    baseline.set(k, { ...current, ...withoutRefused(s.side, s.pedal.key, values, r.refused) });
    if (presetId) lastLoaded.set(k, presetId); else lastLoaded.delete(k);
    // Room Type is Paradise 2's alone; a cab preset saved there loads its room on v1 without a word.
    const others = r.missing.filter((k2) => k2 !== 'room_type');
    const notes = [];
    if (others.length) notes.push(`This Paradise has no ${others.map(L.knobName).join(', ')} control there, so that part was skipped.`);
    if (r.refused.length) notes.push(refusedNote(r.refused));
    say(notes.length ? `Loaded "${name}" in part. ${notes.join(' ')}` : '');
  } catch (e) {
    say(`Couldn't load "${name}": ${e.message}`);
  } finally {
    busy = false;
    quietUntil = Date.now() + 2000;
    void backupToSession();
    scheduleRender();
  }
}

// Load a whole side (a board, a revert, or the unsaved board), as one undo step.
async function loadBoard(side, slots, label, boardId, name, keptLine = `What you had before loading "${name}"`) {
  if (busy) return;
  busy = true;
  const bk = boardKey(side);
  try {
    const current = L.captureBoard(slot, side);
    keepIfUnsaved(bk, current, Boolean(L.matchingBoard(library, side, current)), keptLine, sameBoard);
    const r = await L.applyBoard(session, slot, side, slots, label);
    const left = new Set(r.unavailable.map((u) => u.n));
    for (const s of slots) if (s.pedal && !left.has(s.n)) baseline.set(keyFor(side, s.pedal), { ...L.capture(slot, side, s.pedal), ...withoutRefused(side, s.pedal, s.values, r.refused) });
    // Only part of the board fits this Paradise: the side isn't on the board, so don't show it as edited from it.
    // A value Paradise refused still counts as loaded: it shows as edited, and Update keeps what Paradise took.
    if (boardId && !r.unavailable.length) lastLoaded.set(bk, boardId); else lastLoaded.delete(bk);
    // This side's pedals were just set by the board, not by a pedal preset.
    for (const key of [...lastLoaded.keys()]) if (key.startsWith(`${slot.path}|${side}|`)) lastLoaded.delete(key);
    const notes = [];
    if (r.unavailable.length) {
      const names = r.unavailable.map((u) => u.name);
      const where = r.unavailable.map((u) => u.n);
      const v2 = r.unavailable.every((u) => u.v2) ? ' (Paradise 2 pedals)' : '';
      notes.push(`This Paradise has no ${listWords(names, 'or')}${v2}, so ${where.length > 1 ? `slots ${listWords(where)} are` : `slot ${where[0]} is`} left empty.`);
    }
    if (r.missing.length) notes.push(`It couldn't set ${shortList(r.missing)}, so ${r.missing.length > 1 ? 'those were' : 'that was'} skipped.`);
    if (r.refused.length) notes.push(refusedNote(r.refused));
    say(notes.length ? `Loaded "${name}" in part. ${notes.join(' ')}` : '');
  } catch (e) {
    say(`Couldn't load "${name}": ${e.message}`);
  } finally {
    busy = false;
    quietUntil = Date.now() + 2000;
    void backupToSession();
    scheduleRender();
  }
}

// Load the amp and cab section (a combo, a revert, or the unsaved combo), as one undo step.
async function loadCombo(combo, label, comboId, name, keptLine = `What you had before loading "${name}"`) {
  if (busy) return;
  busy = true;
  const ck = comboKey();
  try {
    const current = L.captureCombo(slot);
    keepIfUnsaved(ck, current, Boolean(L.matchingCombo(library, current)), keptLine, sameCombo);
    const r = await L.applyCombo(session, slot, combo, label);
    // The amp and the cab were just set by the combo, not by their own presets.
    for (const key of [...lastLoaded.keys()]) if (key.startsWith(`${slot.path}|amp|`) || key.startsWith(`${slot.path}|cab|`)) lastLoaded.delete(key);
    savedCombo();
    const whole = !r.ampLeft && !r.cabLeft;
    if (comboId && whole) lastLoaded.set(ck, comboId); else lastLoaded.delete(ck);
    const notes = [];
    const gone = [r.ampLeft, r.cabLeft].filter(Boolean);
    if (gone.length) {
      const v2 = gone.every((g) => g.v2) ? ` (${gone.length > 1 ? 'they are' : "it's"} Paradise 2's)` : '';
      notes.push(`This Paradise has no ${listWords(gone.map((g) => g.name), 'or')}${v2}, so ${gone.length > 1 ? 'those were' : 'that was'} left as ${gone.length > 1 ? 'they are' : 'it is'}.`);
    }
    if (r.missing.length) notes.push(`It couldn't set ${shortList(r.missing)}, so ${r.missing.length > 1 ? 'those were' : 'that was'} skipped.`);
    if (r.refused.length) notes.push(refusedNote(r.refused));
    say(notes.length ? `Loaded "${name}" in part. ${notes.join(' ')}` : '');
  } catch (e) {
    say(`Couldn't load "${name}": ${e.message}`);
  } finally {
    busy = false;
    quietUntil = Date.now() + 2000;
    void backupToSession();
    scheduleRender();
  }
}

// Load the whole of Paradise (an Everything preset, a revert, or the unsaved settings), as one undo step.
async function loadRig(rig, label, rigId, name, keptLine = `What you had before loading "${name}"`) {
  if (busy) return;
  busy = true;
  const rk = rigKey();
  try {
    const current = L.captureRig(slot);
    keepIfUnsaved(rk, current, Boolean(L.matchingRig(library, current)), keptLine, sameRig);
    const r = await L.applyRig(session, slot, rig, label);
    // Every part of this Paradise was just set by this, not by a pedal's, a board's or a combo's own preset.
    for (const key of [...lastLoaded.keys()]) if (key.startsWith(`${slot.path}|`)) lastLoaded.delete(key);
    for (const side of L.SIDES) {
      const left = new Set(r.unavailable[side].map((u) => u.n));
      for (const s of rig[side] ?? []) if (s.pedal && !left.has(s.n)) baseline.set(keyFor(side, s.pedal), { ...L.capture(slot, side, s.pedal), ...withoutRefused(side, s.pedal, s.values, r.refused) });
    }
    savedCombo();
    const gone = [r.ampLeft, r.cabLeft].filter(Boolean);
    const whole = !r.unavailable.prefx.length && !r.unavailable.postfx.length && !gone.length;
    if (rigId && whole) lastLoaded.set(rk, rigId);
    const notes = [];
    for (const side of L.SIDES) {
      const un = r.unavailable[side];
      if (!un.length) continue;
      const where = un.map((u) => u.n);
      const v2 = un.every((u) => u.v2) ? ' (Paradise 2 pedals)' : '';
      notes.push(`This Paradise has no ${listWords(un.map((u) => u.name), 'or')}${v2}, so ${where.length > 1 ? `slots ${listWords(where)}` : `slot ${where[0]}`} ${L.SIDE_NAMES[side]} ${where.length > 1 ? 'are' : 'is'} left empty.`);
    }
    if (gone.length) {
      const v2 = gone.every((g) => g.v2) ? ` (${gone.length > 1 ? 'they are' : "it's"} Paradise 2's)` : '';
      notes.push(`This Paradise has no ${listWords(gone.map((g) => g.name), 'or')}${v2}, so ${gone.length > 1 ? 'those were' : 'that was'} left as ${gone.length > 1 ? 'they are' : 'it is'}.`);
    }
    if (r.missing.length) notes.push(`It couldn't set ${shortList(r.missing)}, so ${r.missing.length > 1 ? 'those were' : 'that was'} skipped.`);
    if (r.refused.length) notes.push(refusedNote(r.refused));
    say(notes.length ? `Loaded "${name}" in part. ${notes.join(' ')}` : '');
  } catch (e) {
    say(`Couldn't load "${name}": ${e.message}`);
  } finally {
    busy = false;
    quietUntil = Date.now() + 2000;
    void backupToSession();
    scheduleRender();
  }
}

// The pedal, amp or cab a card id ("prefx:3", "amp:0", "cab:0") stands for.
function itemFor(rig, id) {
  const [side, n] = id.split(':');
  if (side === 'amp' || side === 'cab') return rig.items[side];
  return rig.sides[side]?.[Number(n) - 1];
}

function openSlot() {
  if (!open || open.startsWith('board:') || open === 'combo' || open === 'everything' || !slot || !L.hasPedalControls(slot)) return null;
  const s = itemFor(L.rig(slot), open);
  return s?.pedal?.key ? s : null;
}

// What the up and down arrows step through in the open list: the unsaved entry (if any), then the saved ones.
function stepItems() {
  if (!open || !slot || !L.hasPedalControls(slot)) return null;
  if (open === 'everything') {
    const current = L.captureRig(slot);
    const match = L.matchingRig(shown(), current);
    const u = rigUnsaved();
    const items = [];
    if (u) items.push({ cur: !match && sameRig(current, u.data), last: false, load: () => loadRig(u.data, 'Everything: unsaved settings', null, 'your unsaved settings', 'What you had before switching back') });
    for (const r of L.rigsFor(shown())) items.push({ cur: match?.id === r.id, last: lastLoaded.get(rigKey()) === r.id, load: () => loadRig(r, `Everything: ${r.name}`, r.id, r.name) });
    return items;
  }
  if (open === 'combo') {
    const current = L.captureCombo(slot);
    const match = L.matchingCombo(shown(), current);
    const u = comboUnsaved();
    const items = [];
    if (u) items.push({ cur: !match && sameCombo(current, u.data), last: false, load: () => loadCombo(u.data, 'Combo: unsaved combo', null, 'your unsaved combo', 'What you had before switching back') });
    for (const c of L.combosFor(shown())) items.push({ cur: match?.id === c.id, last: lastLoaded.get(comboKey()) === c.id, load: () => loadCombo(c, `Combo: ${c.name}`, c.id, c.name) });
    return items;
  }
  if (open.startsWith('board:')) {
    const side = open.slice(6);
    const current = L.captureBoard(slot, side);
    const match = L.matchingBoard(shown(), side, current);
    const u = boardUnsaved(side);
    const items = [];
    if (u) items.push({ cur: !match && sameBoard(current, u.data), last: false, load: () => loadBoard(side, u.data, 'Pedal Board: unsaved board', null, 'your unsaved board', 'What you had before switching back') });
    for (const b of L.boardsFor(shown(), side)) items.push({ cur: match?.id === b.id, last: lastLoaded.get(boardKey(side)) === b.id, load: () => loadBoard(side, b.slots, `Pedal Board: ${b.name}`, b.id, b.name) });
    return items;
  }
  const s = openSlot();
  if (!s) return null;
  const pedal = s.pedal.key;
  const current = L.capture(slot, s.side, pedal);
  const match = L.matching(shown(), pedal, current, s.side);
  const u = pedalUnsaved(s.side, pedal);
  const items = [];
  if (u) items.push({ cur: !match && sameValues(current, u.data), last: false, load: () => loadPedal(s, u.data, `${undoWord(s.side)}: unsaved settings`, null, 'your unsaved settings', 'What you had before switching back') });
  for (const p of L.presetsFor(shown(), pedal, s.side)) items.push({ cur: match?.id === p.id, last: lastLoaded.get(keyFor(s.side, pedal)) === p.id, load: () => loadPedal(s, p.values, `${undoWord(s.side)}: ${p.name}`, p.id, p.name) });
  return items;
}

document.addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
  if (!open) return;
  if (e.key === 'Escape') {
    open = null; saving = null;
    e.preventDefault(); e.stopImmediatePropagation();
    render();
    return;
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const items = stepItems();
  if (!items) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!items.length) return;
  let at = items.findIndex((i) => i.cur);
  if (at < 0) at = items.findIndex((i) => i.last);
  const step = e.key === 'ArrowDown' ? 1 : -1;
  const next = at < 0 ? (step > 0 ? 0 : items.length - 1) : (at + step + items.length) % items.length;
  items[next].load();
}, true);

// ---- sharing ----

function copyText(text, what) {
  const box = $('shareBox');
  box.value = text;
  $('sharing').open = true;
  box.focus();
  box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  const copied = () => say(`Copied ${what}. Paste it into an email or a message.`);
  if (ok) { copied(); return; }
  const fallback = () => say('The text is selected in the Sharing box below. Press ⌘C to copy it.');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(copied, fallback);
  else fallback();
}

function addShared(text) {
  const r = L.readShared(text);
  if (r.error) { say(r.error); return; }
  let addedP; let skippedP; let addedB; let skippedB; let addedC; let skippedC; let addedR; let skippedR;
  [library, addedP, skippedP] = L.importPresets(library, r.presets);
  [library, addedB, skippedB] = L.importBoards(library, r.boards);
  [library, addedC, skippedC] = L.importCombos(library, r.combos);
  [library, addedR, skippedR] = L.importRigs(library, r.rigs);
  saveLibrary();
  const added = [addedR && plural(addedR, 'Everything preset'), addedP && plural(addedP, 'preset'), addedB && plural(addedB, 'board'), addedC && plural(addedC, 'combo')].filter(Boolean);
  const parts = [added.length ? `Added ${listWords(added)}.` : 'Nothing new to add.'];
  const skipped = skippedP + skippedB + skippedC + skippedR;
  if (skipped) parts.push(`${skipped} you already had.`);
  say(parts.join(' '));
  render();
}

// ---- choosing what to share: boards by side, presets by pedal, each with a checkbox ----

const shareSel = new Set(); // ids of the presets and boards ticked for sharing

function shareGroups() {
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  const groups = [];
  const rigs = L.rigsFor(library);
  if (rigs.length) groups.push({ title: 'Everything', items: rigs });
  for (const side of L.SIDES) {
    const boards = L.boardsFor(library, side);
    if (boards.length) groups.push({ title: `Boards ${L.SIDE_NAMES[side]}`, items: boards });
  }
  const combos = L.combosFor(library);
  if (combos.length) groups.push({ title: 'Combos', items: combos });
  // Then presets: the amps', the cab's, then each pedal's.
  const byThing = new Map();
  for (const p of library.presets) {
    const k = `${L.sectionOf(p.side)}|${p.pedal}`;
    if (!byThing.has(k)) byThing.set(k, []);
    byThing.get(k).push(p);
  }
  const order = { amp: 0, cab: 1, pedal: 2 };
  const titled = [...byThing.entries()].map(([k, items]) => {
    const [section, key] = k.split('|');
    const title = section === 'amp' ? L.thingName('amp', key, items.find((p) => p.amp)?.amp)
      : section === 'cab' ? `${items.find((p) => p.values?.cab_and_mic)?.values.cab_and_mic.display ?? 'Cab'} cab` : L.pedalName(key);
    return { section, title, items: items.sort(byName) };
  }).sort((a, b) => order[a.section] - order[b.section] || a.title.localeCompare(b.title));
  for (const g of titled) groups.push({ title: g.title, items: g.items });
  return groups;
}

// "2 presets and 1 board"
function shareWhat() {
  const p = library.presets.filter((x) => shareSel.has(x.id)).length;
  const b = library.boards.filter((x) => shareSel.has(x.id)).length;
  const c = library.combos.filter((x) => shareSel.has(x.id)).length;
  const r = library.rigs.filter((x) => shareSel.has(x.id)).length;
  return listWords([r && plural(r, 'Everything preset'), p && plural(p, 'preset'), b && plural(b, 'board'), c && plural(c, 'combo')].filter(Boolean));
}

function checkRow(label, checked, onToggle, cls) {
  const row = el('label', `check ${cls}`);
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = checked;
  box.onchange = onToggle;
  row.append(box, el('span', null, label));
  return row;
}

function renderShareList() {
  const root = $('shareChoose');
  const scrolled = root.querySelector('.sharelist')?.scrollTop ?? 0;
  const ids = new Set([...library.presets, ...library.boards, ...library.combos, ...library.rigs].map((x) => x.id));
  for (const id of [...shareSel]) if (!ids.has(id)) shareSel.delete(id);
  root.replaceChildren();
  const groups = shareGroups();
  if (!groups.length) {
    root.append(el('div', 'hint', 'Nothing saved yet. Presets, boards, combos and Everything presets you save can be shared from here.'));
    return;
  }
  root.append(el('div', 'hint', 'Tick what to share, then copy it as text to paste into an email or a message.'));
  const list = el('div', 'sharelist');
  for (const g of groups) {
    const gids = g.items.map((x) => x.id);
    const n = gids.filter((id) => shareSel.has(id)).length;
    const head = checkRow(g.title, n === gids.length, () => {
      const on = n !== gids.length;
      for (const id of gids) { if (on) shareSel.add(id); else shareSel.delete(id); }
      renderShareList();
    }, 'group');
    head.querySelector('input').indeterminate = n > 0 && n < gids.length;
    list.append(head);
    for (const x of g.items) {
      list.append(checkRow(x.name, shareSel.has(x.id), () => {
        if (shareSel.has(x.id)) shareSel.delete(x.id); else shareSel.add(x.id);
        renderShareList();
      }, 'item'));
    }
  }
  root.append(list);
  list.scrollTop = scrolled;
  const count = shareSel.size;
  const bar = el('div', 'bar');
  const copy = button(count ? `Copy ${shareWhat()} as text` : 'Copy as text', () => {
    const presets = library.presets.filter((p) => shareSel.has(p.id));
    const boards = library.boards.filter((b) => shareSel.has(b.id));
    const combos = library.combos.filter((c) => shareSel.has(c.id));
    const rigs = library.rigs.filter((r) => shareSel.has(r.id));
    if (presets.length || boards.length || combos.length || rigs.length) copyText(L.shareText(presets, boards, combos, rigs), shareWhat());
  }, 'primary');
  copy.disabled = !count;
  const everything = count === ids.size;
  const kinds = listWords([library.rigs.length && 'Everything presets', library.presets.length && 'presets', library.boards.length && 'boards', library.combos.length && 'combos'].filter(Boolean));
  bar.append(copy, button(everything ? 'Select none' : `Select all ${kinds}`, () => {
    if (everything) shareSel.clear(); else for (const id of ids) shareSel.add(id);
    renderShareList();
  }));
  root.append(bar);
}

$('sharing').addEventListener('toggle', () => { if ($('sharing').open) renderShareList(); });
$('addShared').onclick = () => addShared($('shareBox').value);
$('which').onchange = () => {
  chosenPath = $('which').value;
  slot = paradises.find((s) => s.path === chosenPath) ?? slot;
  void bindSlot(++bindSeq);
};

// ---- following LUNA ----

function watchRig() {
  if (!slot || !L.hasPedalControls(slot)) return;
  const ids = ['amp', ...L.EXTRA_IDS];
  const rig = L.rig(slot);
  for (const s of Object.values(rig.items)) if (s.pedal.key) ids.push(...L.knobIds(slot, s.side, s.pedal.key));
  for (const side of L.SIDES) {
    for (const s of rig.sides[side]) {
      ids.push(`${side}_${s.n}`, `${side}_${s.n}_power`);
      if (s.pedal?.key) ids.push(...L.knobIds(slot, side, s.pedal.key));
    }
  }
  const sig = `${slot.path}#${ids.join(',')}`;
  if (sig === watchedIds) return;
  watchedIds = sig;
  runAll(rigOffs);
  for (const id of ids) {
    const c = slot.controls.byId(id);
    if (c) rigOffs.push(c.real.onChange(scheduleRender), c.display.onChange(scheduleRender));
  }
}

async function bindSlot(seq) {
  runAll(slotOffs);
  runAll(rigOffs);
  watchedIds = '';
  if (!slot) { render(); return; }
  chosenPath = slot.path;
  render();
  // A plugin swapped into the same insert (v1 out, v2 in) keeps the slot object, and load()
  // only fetches once: wait for the new plugin, then fetch its controls again.
  try { await slot.waitForPlugin(8000, slot.pluginId.value ?? undefined); } catch { /* show what there is */ }
  if (seq !== bindSeq) return;
  try { await slot.controls.reload(); } catch { await slot.controls.load(); }
  if (seq !== bindSeq) return;
  slotOffs.push(slot.controls.onChange(scheduleRender), slot.presetUid.onChange(scheduleRender), slot.presetDirty.onChange(scheduleRender));
  render();
}

async function bindTrack() {
  const seq = ++bindSeq;
  runAll(trackOffs);
  runAll(slotOffs);
  runAll(rigOffs);
  watchedIds = '';
  track = session?.focusedTrack.value ?? null;
  slot = null;
  paradises = [];
  if (!track) { render(); return; }
  await track.effects.load();
  if (seq !== bindSeq) return;
  const rebind = () => { void bindTrack(); };
  trackOffs.push(track.effects.onChange(rebind), track.name.onChange(scheduleRender));
  for (const s of L.pluginSlots(track)) trackOffs.push(s.pluginId.onChange(rebind));
  paradises = L.paradiseSlots(track);
  slot = paradises.find((s) => s.path === chosenPath) ?? paradises[0] ?? null;
  if (slot !== null && slot.path !== chosenPath) { open = null; saving = null; }
  await bindSlot(seq);
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (p, ms) => Promise.race([p, pause(ms).then(() => { throw new Error(`no answer in ${ms} ms`); })]);
let sessionSeq = 0;
async function bindSession() {
  const seq = ++sessionSeq;
  runAll(sessionOffs);
  session = luna.sessions.current() ?? null;
  browsing = null;
  copiesRead = !session;
  if (!session) { track = null; slot = null; sessionCopies = []; updateFresh(); render(); return; }
  const s = session;
  track = null; slot = null; paradises = [];
  updateFresh();
  render();
  $('where').textContent = `Opening ${s.name.value ?? 'the session'}...`;
  // LUNA lists a session as soon as it starts opening it, and a big one takes many seconds to load.
  // Read before then, the panel could stall and stay blank. So wait while LUNA says it isn't loaded yet,
  // then read it, and start the read again if it fails or doesn't finish.
  for (let i = 0; i < 120; i++) {
    await luna.store.load(`${s.path}/loaded`).catch(() => {});
    if (seq !== sessionSeq) return;
    if (s.loaded.value !== false) break;
    await pause(1000);
    if (seq !== sessionSeq) return;
  }
  for (let attempt = 1; ; attempt++) {
    try {
      await within(s.ready(), 45000);
      break;
    } catch (e) {
      if (seq !== sessionSeq) return;
      console.warn('Pedal Presets: reading the session again', e);
      try { s.watchRelease?.(); } catch { /* already released */ }
      s.readyPromise = undefined; // the SDK keeps a failed or stalled read; drop it so ready() reads afresh
      if (attempt >= 4) { $('where').textContent = `Couldn't read ${s.name.value ?? 'this session'}. Press ↻ to try again.`; return; }
      await pause(2000);
      if (seq !== sessionSeq) return;
    }
  }
  if (seq !== sessionSeq) return;
  void readSessionCopies(s);
  sessionOffs.push(s.focusedTrack.onChange(() => { void bindTrack(); }));
  await bindTrack();
}

// The page stays loaded while the panel is closed (LUNA keeps browser Add Ons running hidden),
// so after an update it needs a reload: the header shows the version and a reload button.
$('reload').onclick = () => location.reload();
fetch('manifest.json').then((r) => r.json()).then((m) => { $('ver').textContent = `v${m.version}`; }, () => {});

async function connect() {
  updateCount();
  for (;;) {
    try {
      luna = await Luna.connect();
      // Before anything loads: keeps the SDK's copy of the session quick to update. Without it,
      // taking Paradise off a track froze the panel for minutes in a big session.
      if (!L.indexStore(luna.store)) console.warn('indexStore: the SDK store is not as expected; left as it is');
      break;
    } catch (e) {
      $('where').textContent = e instanceof Luna.NotRunning ? 'waiting for LUNA...' : e.message;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  await loadFromLuna();
  Luna.bindShortcuts(luna);
  await luna.sessions.ready();
  luna.sessions.focused.onChange(bindSession);
  luna.sessions.items.onChange(bindSession);
  luna.status.onChange(() => {
    if (luna.status.value === 'disconnected') $('where').textContent = 'reconnecting...';
    if (luna.status.value === 'connected') {
      if (prefsUnsaved) void saveToLuna();
      void lookForSession();
    }
  });
  await bindSession();
  // A safety net: a session opened while the panel's connection was down, or while LUNA was busy
  // loading it, can go unnoticed, leaving "No session open" with a session in front of the user.
  // While the panel shows no session, ask LUNA for the list again every two seconds.
  setInterval(() => { if (!session) void lookForSession(); }, 2000);
}
let looking = false;
async function lookForSession() {
  if (looking || !luna || luna.status.value !== 'connected') return;
  looking = true;
  try {
    if (!session) await luna.sessions.items.reload();
    if ((luna.sessions.current() ?? null) !== session) await bindSession();
  } catch { /* tried again in two seconds, or at the next reconnect */ } finally {
    looking = false;
  }
}

connect();
