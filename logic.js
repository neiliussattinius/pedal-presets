// Pedal Presets: logic that does not touch the DOM, so tests can exercise it against Luna.MockEngine.
//
// Paradise Guitar Studio, inside LUNA, names every knob of every pedal: `prefx_big_fuzz_sustain`
// is the Big Fuzz's Sustain knob when the Big Fuzz sits before the amp, `postfx_big_fuzz_sustain`
// the same knob after the amp. The knobs belong to the pedal type and the side, not to a slot,
// so a pedal's settings go wherever the pedal is. Which pedal sits in each slot is the control
// `prefx_1`..`prefx_5` / `postfx_1`..`postfx_5`, a number (0 is an empty slot); the amp is `amp`.
// The numbers below were read from Paradise v1 (1.0.4)'s 333 factory presets on 12/4/26.
// Paradise v2 (uaudio_paradise_guitar_studio_v2) keeps 1-26 and adds 27-31, read from the pedal
// list v2 gives LUNA and the knob names in its 528 factory presets (12/4/26); same knob names.
//
// The amp and the cab (12/6/26): each amp model has its own knobs, named by the model (`lion_bass`,
// `beast_presence`), so like a pedal's they stay with the model; `amp_output` is the amp section's
// level, one for all models. The cab is one choice, `cab_and_mic` (35 cab and mic pairs on v1, the
// same 35 then 19 more on v2), with `room` and, on v2 only, `room_type`. Paradise's own control
// groups put these under "Amp & Cab". An amp preset keeps a model's knobs and the amp output; a
// cab preset belongs to one cab and mic choice, as an amp preset belongs to one model, and keeps
// the room and room type with it (Paradise has no other settings per cab; room is shared by all
// cabs). In the library they are presets whose `side` is 'amp' (with `pedal` the amp model) or
// 'cab' (with `pedal` the cab, `cab_20` for choice 20). A combo (12/6) is the
// amp and cab section as a whole, as a board is one side: amp model, its knobs, the amp output,
// cab and mic, room and room type.
//
// Everything (12/7) is the whole of Paradise in one preset: both boards, the combo,
// and the controls that belong to the rig as a whole (EXTRA_IDS: each side's on/off and level, the
// amp's on/off, the noise gate, the output). Paradise's own presets do this too, but Paradise 1 and
// Paradise 2 are two plugins (uaudio_paradise_guitar_studio, _v2) and keep their presets apart; an
// Everything preset loads on either. Checked 12/7 in their manifests: v2's cab and mic list starts
// with v1's 35 in the same order, and both have all of EXTRA_IDS except gate_position (v2 only).
// In the library they are `rigs`.

const PEDALS_V1 = [
  null, // 0: empty slot
  'big_fuzz', 'gold_overdrive', 'nashville_overdrive', 'raw_distortion', 'ts_overdrive',
  'vintage_fuzz', 'blue_flanger', 'brigade_chorus', 'micropitch_shifter', 'multi_chorus',
  'orange_phaser', 'trem_65', 'vintage_vibrato', '1176_compressor', 'red_comp',
  'memory_delay', 'digital_delay', 'ep_iii_tape_echo', 'pitch_shift_delay', 'digital_reverb',
  'plate_140_reverb', 'reverb_224', 'drip_spring_65_reverb', '10_band_graphic_eq', 'studio_eq',
  'volume_pedal',
];
const PEDALS = [...PEDALS_V1, 'filtron', 'tone_boost', 'gate_pedal', 'reverse_delay', 'shimmer_reverb'];
const AMPS_V1 = ['dream', 'enigmatic', 'lion', 'ruby', 'showtime', 'woodrow'];
const AMPS = [...AMPS_V1, 'knuckles', 'anti', 'alchemy', 'beast'];

const PEDAL_NAMES = {
  big_fuzz: 'Big Fuzz', gold_overdrive: 'Gold Overdrive', nashville_overdrive: 'Nashville Overdrive',
  raw_distortion: 'RAW Distortion', ts_overdrive: 'TS Overdrive', vintage_fuzz: 'Vintage Fuzz',
  blue_flanger: 'Blue Flanger', brigade_chorus: 'Brigade Chorus', micropitch_shifter: 'MicroPitch Shifter',
  multi_chorus: 'Multi Chorus', orange_phaser: 'Orange Phaser', trem_65: "Trem '65",
  vintage_vibrato: 'Vintage Vibrato', '1176_compressor': '1176 Compressor', red_comp: 'Red Comp',
  memory_delay: 'Memory Delay', digital_delay: 'Digital Delay', ep_iii_tape_echo: 'EP-III Tape Echo',
  pitch_shift_delay: 'Pitch Shift Delay', digital_reverb: 'Digital Reverb', plate_140_reverb: 'Plate 140 Reverb',
  reverb_224: '224 Reverb', drip_spring_65_reverb: "Drip Spring '65", '10_band_graphic_eq': '10-Band Graphic EQ',
  studio_eq: 'Studio EQ', volume_pedal: 'Volume Pedal',
  filtron: 'Fil-Tron', tone_boost: 'Tone Boost', gate_pedal: 'Gate', reverse_delay: 'Reverse Delay', shimmer_reverb: 'Shimmer Reverb',
};

const SIDES = ['prefx', 'postfx'];
const SECTIONS = [...SIDES, 'amp', 'cab']; // where a preset belongs
const AMP_SHARED = ['amp_output']; // the amp section's level, kept with every amp preset
const CAB_IDS = ['cab_and_mic', 'room', 'room_type']; // room_type is Paradise 2 only
const CABS_V1 = 35; // v1's cab_and_mic steps 0-34; v2 keeps those and adds 35-53
const KNOB_NAMES = { cab_and_mic: 'Cab', amp_output: 'Amp Output' };
// The rig-wide controls an Everything preset keeps besides the boards and the combo.
const EXTRA_IDS = ['prefx_power', 'prefx_output', 'postfx_power', 'amp_power', 'gate_enable', 'gate_threshold', 'gate_attack',
  'gate_release', 'gate_attenuation', 'gate_hold', 'gate_position', 'output'];
const EXTRA_NAMES = {
  prefx_power: 'Before the amp on/off', prefx_output: 'Before the amp level', postfx_power: 'After the amp on/off',
  amp_power: 'Amp on/off', gate_enable: 'Noise gate on/off', output: 'Output',
};
const SIDE_NAMES = { prefx: 'before the amp', postfx: 'after the amp' };
// The 224 Reverb's times, pre-delay and mix read to LUNA as raw numbers, 0 to 32768 (16384 is half
// way, 3.0 s on a Bass Reverb Time), where every other knob reads in its own units. Paradise's own
// presets store them so, but LUNA refuses those numbers back (uasrv.invalid_value, 12/7), so they
// are set by their position (the number / 32768) instead. Paradise 1 and 2 alike.
const RAW_KNOBS = /_reverb_224_(bass_reverb_time|mid_reverb_time|treble_reverb_time|pre_delay|mix)$/;
const RAW_FULL = 32768;
const SLOTS_PER_SIDE = 5;
const PARADISE = /paradise_guitar_studio/i;
const STORAGE_KEY = 'com.neilsattin.pedal_presets:library';
// The library's home since 0.1.21: LUNA's own preferences, under a context named by the Add On's id. LUNA
// writes it to a file of its own at once, so it outlasts updates (each one a new install, with empty page
// storage), sessions and restarts. The page's localStorage keeps a copy, and is where earlier versions kept it.
const PREFS_CONTEXT = 'com.neilsattin.pedal_presets';
const PREFS_KEY = 'library';
const MOVED_KEY = 'com.neilsattin.pedal_presets:inLunaPreferences'; // this install's library was added to LUNA's
// A backup of the library in each session it's used in (session storage travels inside the session file, which
// resetting LUNA's preferences doesn't touch): one record per library, named by the library's own id, so a shared
// session holds each person's copy side by side and none overwrites another.
const BACKUP_CONTEXT = 'com.neilsattin.pedal_presets.backup';
const LIBRARY_ID_PREF = 'libraryId';
const LIBRARY_ID_KEY = 'com.neilsattin.pedal_presets:libraryId';
const SHARE_TAG = 'pedalPresets';

const titleCase = (s) => s.split('_').map((w) => (/^\d/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const isNumberText = (s) => typeof s === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(s);
const close = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-4 : a === b);
// A switch may read true/false or 1/0.
const same = (a, b) => (typeof a === 'boolean' || typeof b === 'boolean' ? Boolean(a) === Boolean(b) : close(a, b));

const AddOnLogic = {
  PEDALS_V1, PEDALS, AMPS_V1, AMPS, SIDES, SECTIONS, SIDE_NAMES, SLOTS_PER_SIDE, STORAGE_KEY, PREFS_CONTEXT, PREFS_KEY, MOVED_KEY, BACKUP_CONTEXT, LIBRARY_ID_PREF, LIBRARY_ID_KEY, EXTRA_IDS,

  /** Is this insert slot a Paradise Guitar Studio (v1 or, by name, v2)? */
  isParadise(slot) {
    return !slot.isEmpty && PARADISE.test(slot.pluginId.value ?? '');
  },

  /**
   * The insert slots that can hold Paradise: the eight effect inserts, then the four record inserts
   * (LUNA's standalone Paradise Guitar Studio puts Paradise on its track's `record_fx_0`).
   */
  pluginSlots(track) {
    if (!track) return [];
    const num = (s) => Number(String(s.id).replace(/\D+/g, ''));
    const record = track.effects.items.filter((e) => /^record_fx_\d+$/.test(String(e.id))).sort((a, b) => num(a) - num(b));
    return [...track.effectSlots, ...record];
  },

  /** Every Paradise on a track, in slot order. Call `await track.effects.load()` first. */
  paradiseSlots(track) {
    return AddOnLogic.pluginSlots(track).filter((s) => AddOnLogic.isParadise(s));
  },

  /** "insert 1" for effect_0, "Record FX 1" for record_fx_0. */
  insertLabel(slot) {
    const m = /^(effect|record_fx)_(\d+)$/.exec(String(slot?.id ?? ''));
    if (!m) return String(slot?.id ?? '');
    return m[1] === 'effect' ? `insert ${Number(m[2]) + 1}` : `Record FX ${Number(m[2]) + 1}`;
  },

  /** A live control of the slot by its id, or undefined. */
  control(slot, id) {
    const c = slot.controls.byId(id);
    return c && c.initialized.value !== null ? c : undefined;
  },

  /**
   * Whether control `c` takes value `v`: a stepped control (a pedal selector, a switch) only takes
   * one of its own steps. v1's selectors stop at 26 (Volume), so a board saved on Paradise 2 with a
   * Reverse Delay (30) in it is refused by LUNA ("uasrv.invalid_value") on v1 (12/4).
   */
  accepts(c, v) {
    const steps = c?.discrete?.value === true ? c.realValues?.value : undefined;
    if (!Array.isArray(steps) || !steps.length) return true;
    return steps.some((x) => (typeof x === 'boolean' || typeof v === 'boolean') ? Boolean(x) === Boolean(v) : close(x, v));
  },

  /**
   * Write `v` to control `c`, saying which control it was if LUNA refuses it. A 224 Reverb knob
   * LUNA refuses by its raw number is set by its position instead (see RAW_KNOBS).
   */
  async write(c, v, what) {
    try {
      await c.real.set(v);
    } catch (e) {
      const at = e.code === 'uasrv.invalid_value' ? AddOnLogic.rawPosition(c, v) : undefined;
      if (at !== undefined && c.normalized?.set) {
        try { await c.normalized.set(at); return; } catch { /* report the first refusal */ }
      }
      throw Object.assign(new Error(`Paradise refused ${what} = ${v} (${e.code ?? e.message})`), { code: e.code });
    }
  },

  /**
   * Whether LUNA put one of Paradise's own presets on it between two looks (`{ uid, dirty }`, from
   * the plugin's preset_uid and preset_uid_dirty): another preset, or the same one again (changed,
   * then clean). That's a new starting point, not a change to what the panel last loaded (12/7: an
   * Everything preset showed as edited after a Paradise preset with another amp and cab). The
   * preset id going away never counts.
   */
  lunaPresetLoaded(before, now) {
    if (!before || !now?.uid) return false;
    return now.uid !== before.uid || (before.dirty === true && now.dirty === false);
  },

  /** The 0..1 position of raw value `v` on a 224 Reverb knob (RAW_KNOBS); undefined for any other. */
  rawPosition(c, v) {
    if (typeof v !== 'number' || !RAW_KNOBS.test(AddOnLogic.controlIdOf(c))) return undefined;
    return Math.min(1, Math.max(0, v / RAW_FULL));
  },

  /**
   * A pedal's saved knobs with its program first. Choosing a 224 Reverb program puts that
   * program's own settings on its knobs (RoomA: 1.8 s, 1.8 s, 4.40 kHz, 33 ms, 50 %; seen live
   * 12/7), so when the program changes every knob is written after it, not only those that differ.
   */
  programFirst(values) {
    return Object.entries(values ?? {}).sort(([a], [b]) => (b === 'program') - (a === 'program'));
  },

  /**
   * Planned writes (`[control, value, what, display]`), made as one undo step. A value Paradise
   * refuses (uasrv.invalid_value) is skipped and the rest still written: on 12/7 a 224 Reverb's
   * Bass Reverb Time (see RAW_KNOBS) was refused, and that one knob stopped a whole Everything load
   * before the amp and cab. Any other error (the session gone) stops the load as before. Returns
   * the skipped writes: `[{ id, what, display }]`.
   */
  async runWrites(session, label, writes) {
    const refused = [];
    if (!writes.length) return refused;
    await session.transaction(label, async () => {
      for (const [c, v, what, display] of writes) {
        try {
          await AddOnLogic.write(c, v, what);
        } catch (e) {
          if (e.code !== 'uasrv.invalid_value') throw e;
          refused.push({ id: AddOnLogic.controlIdOf(c), what, display: display ?? String(v) });
        }
      }
    });
    return refused;
  },

  /** A control's id (`prefx_reverb_224_mix`), from its path if need be. */
  controlIdOf(c) {
    return c.id ?? String(c.path ?? '').split('/').pop();
  },

  /** The pedals of a saved board this Paradise has no place for: `[{ n, name, v2 }]`. */
  unavailablePedals(slot, side, slots) {
    const out = [];
    for (const s of slots ?? []) {
      if (!s.sel) continue;
      const sel = AddOnLogic.control(slot, `${side}_${s.n}`);
      if (sel && !AddOnLogic.accepts(sel, s.sel)) {
        out.push({ n: s.n, name: s.name ?? (s.pedal ? AddOnLogic.pedalName(s.pedal) : `pedal ${s.sel}`), v2: s.sel >= PEDALS_V1.length });
      }
    }
    return out;
  },

  /** True once the slot's controls carry Paradise's pedal names (`prefx_1` and friends). */
  hasPedalControls(slot) {
    return Boolean(AddOnLogic.control(slot, 'prefx_1') && AddOnLogic.control(slot, 'postfx_1'));
  },

  pedalName(key) {
    return PEDAL_NAMES[key] ?? titleCase(key);
  },

  /** What a preset is for, in words: "Big Fuzz", "Lion amp", "4x12 UK V30" (the cab's name). */
  thingName(side, key, name) {
    if (side === 'cab') return name ?? 'cab';
    if (side === 'amp') return `${name ?? titleCase(key ?? 'amp')} amp`;
    return AddOnLogic.pedalName(key);
  },

  /** The key a cab's presets are kept under: `cab_20` for cab and mic choice 20. */
  cabKey(index) {
    return `cab_${Number(index)}`;
  },

  knobName(knob) {
    if (KNOB_NAMES[knob]) return KNOB_NAMES[knob];
    return titleCase(knob).replace(/\bEq\b/g, 'EQ').replace(/\bHz\b/g, 'Hz');
  },

  /** The pedal in one slot: `{ key, name }`, `null` for an empty slot, `{ key: null, name }` when not recognised. */
  pedalInSlot(slot, side, n) {
    const sel = AddOnLogic.control(slot, `${side}_${n}`);
    if (!sel) return { key: null, name: 'unknown' };
    const idx = Number(sel.real.value);
    if (idx === 0) return null;
    const display = sel.display.value;
    const key = PEDALS[idx] ?? AddOnLogic.keyFromName(slot, side, display);
    const name = display && !isNumberText(display) ? display : key ? AddOnLogic.pedalName(key) : `pedal ${idx}`;
    return { key: key && AddOnLogic.knobIds(slot, side, key).length ? key : null, name };
  },

  /** For a pedal the table does not know (a newer Paradise): try its displayed name as the key. */
  keyFromName(slot, side, display) {
    if (!display || isNumberText(display)) return null;
    const key = display.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    return key && AddOnLogic.knobIds(slot, side, key).length ? key : null;
  },

  /**
   * Ids of the controls a preset keeps: a pedal's knobs on one side (`prefx_big_fuzz_sustain`),
   * an amp model's knobs and the amp output (`lion_bass`, `amp_output`), or the cab's.
   */
  knobIds(slot, side, key) {
    const live = (id) => AddOnLogic.control(slot, id) !== undefined;
    if (side === 'cab') return CAB_IDS.filter(live);
    if (side === 'amp') {
      if (!key) return [];
      const longer = AMPS.filter((k) => k !== key && k.startsWith(`${key}_`)).map((k) => `${k}_`);
      const own = slot.controls.items
        .filter((c) => c.id.startsWith(`${key}_`) && c.initialized.value !== null && !longer.some((p) => c.id.startsWith(p)))
        .map((c) => c.id);
      return own.length ? [...own, ...AMP_SHARED.filter(live)] : [];
    }
    const prefix = `${side}_${key}_`;
    const longer = PEDALS.filter((k) => k && k !== key && k.startsWith(`${key}_`)).map((k) => `${side}_${k}_`);
    return slot.controls.items
      .filter((c) => c.id.startsWith(prefix) && c.initialized.value !== null && !longer.some((p) => c.id.startsWith(p)))
      .map((c) => c.id);
  },

  /** The control a saved setting goes to: the reverse of `knobOf`. */
  controlId(side, key, knob) {
    if (side === 'cab' || (side === 'amp' && AMP_SHARED.includes(knob))) return knob;
    if (side === 'amp') return `${key}_${knob}`;
    return `${side}_${key}_${knob}`;
  },

  /** The name a control's value is saved under: `sustain`, `bass`, `amp_output`, `room`. */
  knobOf(side, key, id) {
    if (side === 'cab' || (side === 'amp' && AMP_SHARED.includes(id))) return id;
    if (side === 'amp') return id.slice(key.length + 1);
    return id.slice(side.length + key.length + 2);
  },

  /** The amp chosen in this Paradise: `{ key, name, on }`. */
  amp(slot) {
    const c = AddOnLogic.control(slot, 'amp');
    const power = AddOnLogic.control(slot, 'amp_power');
    const on = power ? Boolean(power.real.value) : true;
    if (!c) return { key: null, name: 'unknown amp', on };
    const key = AMPS[Number(c.real.value)] ?? null;
    const display = c.display.value;
    return { key, name: display && !isNumberText(display) ? display : key ? titleCase(key) : `amp ${c.real.value}`, on };
  },

  /** The cab chosen in this Paradise: `{ key, name }`, `cab_20` "4x12 UK V30" (nulls when this Paradise shows none). */
  cab(slot) {
    const c = AddOnLogic.control(slot, 'cab_and_mic');
    if (!c) return { key: null, name: null };
    const display = c.display.value;
    return { key: AddOnLogic.cabKey(c.real.value), name: display && !isNumberText(display) ? display : `cab ${c.real.value}` };
  },

  /**
   * The amp and the cab shaped like a slot, so the panel shows them as it shows a pedal:
   * `{ side, n: 0, pedal: { key, name, what }, on }`. `pedal.key` is null when presets can't
   * work there (an amp model it can't read, or no cab control).
   */
  sectionItems(slot) {
    const amp = AddOnLogic.amp(slot);
    const ampKey = amp.key && AddOnLogic.knobIds(slot, 'amp', amp.key).length ? amp.key : null;
    const cab = AddOnLogic.cab(slot);
    return {
      amp: { side: 'amp', n: 0, on: amp.on, pedal: { key: ampKey, name: amp.name, what: AddOnLogic.thingName('amp', amp.key, amp.name) } },
      cab: { side: 'cab', n: 0, on: true, pedal: { key: cab.key, name: cab.name ?? 'no cab', what: cab.name ?? 'cab' } },
    };
  },

  /** The whole rig as plain data: both sides' five slots, the amp, and the amp and cab shaped as slots (`items`). */
  rig(slot) {
    const sides = {};
    for (const side of SIDES) {
      sides[side] = [];
      for (let n = 1; n <= SLOTS_PER_SIDE; n++) {
        const pedal = AddOnLogic.pedalInSlot(slot, side, n);
        const power = AddOnLogic.control(slot, `${side}_${n}_power`);
        sides[side].push({ side, n, pedal, on: power ? Boolean(power.real.value) : true });
      }
    }
    return { sides, amp: AddOnLogic.amp(slot), items: AddOnLogic.sectionItems(slot) };
  },

  /** A pedal's (or the amp's, or the cab's) current values: `{ knob: { real, display } }`. */
  capture(slot, side, key) {
    const values = {};
    for (const id of AddOnLogic.knobIds(slot, side, key)) {
      const c = slot.controls.byId(id);
      values[AddOnLogic.knobOf(side, key, id)] = { real: c.real.value, display: c.display.value ?? String(c.real.value) };
    }
    return values;
  },

  /**
   * True when every knob in `saved` matches `current`. A saved knob this Paradise doesn't have at
   * all (Room Type, saved on Paradise 2, read on v1) is left out of the comparison; at least one
   * knob has to be there to compare.
   */
  sameValues(current, saved) {
    const knobs = Object.keys(saved ?? {}).filter((k) => current?.[k] !== undefined);
    return knobs.length > 0 && knobs.every((k) => close(current[k].real, saved[k].real));
  },

  /**
   * Put saved values on a pedal (or the amp, or the cab), as one undo step. Only knobs that differ
   * are written. Returns `{ written, missing, refused }`: knob names written, saved knobs this
   * Paradise lacks or can't take (a Paradise 2 cab on v1), and values it refused (see runWrites).
   */
  async apply(session, slot, side, key, values, label = 'Pedal Preset') {
    const written = [];
    const missing = [];
    const changes = [];
    let reset = false; // the program changes, so every knob after it is written (see programFirst)
    for (const [knob, v] of AddOnLogic.programFirst(values)) {
      const c = AddOnLogic.control(slot, AddOnLogic.controlId(side, key, knob));
      if (!c || !AddOnLogic.accepts(c, v.real)) { missing.push(knob); continue; }
      const differs = !close(c.real.value, v.real);
      if (differs && knob === 'program') reset = true;
      if (differs || reset) changes.push([c, knob, v.real]);
    }
    const thing = side === 'cab' ? 'Cab' : AddOnLogic.thingName(side, key);
    const refused = await AddOnLogic.runWrites(session, label, changes.map(([c, knob, real]) => {
      written.push(knob);
      return [c, real, side === 'cab' ? AddOnLogic.knobName(knob) : `${thing} ${AddOnLogic.knobName(knob)}`, values[knob].display];
    }));
    const skipped = new Set(refused.map((r) => r.id));
    return { written: written.filter((k) => !skipped.has(AddOnLogic.controlId(side, key, k))), missing, refused };
  },

  /** A cab preset in a few words: "4x12 UK V30 · Room 65 %, Large Warm" (without the cab: "Room 65 %, Large Warm"). */
  cabSummary(values, { cab = true } = {}) {
    const v = (k) => values?.[k] ? (values[k].display ?? String(values[k].real)) : null;
    const room = v('room') ? `Room ${v('room')}${v('room_type') ? `, ${v('room_type')}` : ''}` : null;
    return [cab ? v('cab_and_mic') : null, room].filter(Boolean).join(' · ');
  },

  // ---- combos: the amp and cab section as a whole ----

  /** The amp and cab section now: `{ ampSel, ampKey, ampName, ampValues, cabValues }`. */
  captureCombo(slot) {
    const sel = AddOnLogic.control(slot, 'amp');
    const amp = AddOnLogic.amp(slot);
    const ampKey = amp.key && AddOnLogic.knobIds(slot, 'amp', amp.key).length ? amp.key : null;
    return {
      ampSel: sel ? Number(sel.real.value) : null,
      ampKey,
      ampName: amp.name,
      ampValues: ampKey ? AddOnLogic.capture(slot, 'amp', ampKey) : {},
      cabValues: AddOnLogic.capture(slot, 'cab', null),
    };
  },

  /** True when the section matches a saved combo: same amp, and every saved setting this Paradise has matches. */
  sameCombo(current, saved) {
    if (!current || !saved || current.ampSel !== saved.ampSel) return false;
    const has = (cur, sv) => Object.keys(sv ?? {}).filter((k) => cur?.[k] !== undefined).every((k) => close(cur[k].real, sv[k].real));
    return has(current.ampValues, saved.ampValues) && has(current.cabValues, saved.cabValues);
  },

  /**
   * What of a saved combo this Paradise can't load: `{ amp, cab }`, each `{ name, v2 }` or null.
   * v1 has amps 0-5 and cabs 0-34; Paradise 2 adds amps 6-9 and cabs 35-53.
   */
  comboUnavailable(slot, combo) {
    const sel = AddOnLogic.control(slot, 'amp');
    const cab = AddOnLogic.control(slot, 'cab_and_mic');
    const want = combo?.cabValues?.cab_and_mic;
    return {
      amp: sel && combo?.ampSel !== null && combo?.ampSel !== undefined && !AddOnLogic.accepts(sel, combo.ampSel)
        ? { name: combo.ampName ?? `amp ${combo.ampSel}`, v2: combo.ampSel >= AMPS_V1.length } : null,
      cab: cab && want && !AddOnLogic.accepts(cab, want.real)
        ? { name: want.display ?? `cab ${want.real}`, v2: Number(want.real) >= CABS_V1 } : null,
    };
  },

  /**
   * Put a saved combo on the amp and cab section, as one undo step: the amp model, its knobs and the
   * amp output, then the cab and mic, room and room type. Only what differs is written, except that
   * a model newly chosen gets all its knobs. An amp or cab this Paradise doesn't have is left as it
   * is (and named in `ampLeft` / `cabLeft`); a setting it doesn't have at all (Room Type on v1) is
   * skipped quietly; a value it refuses is listed in `missing`.
   */
  async applyCombo(session, slot, combo, label = 'Combo') {
    const { writes, missing, ampLeft, cabLeft } = AddOnLogic.planCombo(slot, combo);
    const refused = await AddOnLogic.runWrites(session, label, writes);
    return { written: writes.length - refused.length, missing, refused, ampLeft, cabLeft };
  },

  /** What `applyCombo` writes: `{ writes, missing, ampLeft, cabLeft }`. */
  planCombo(slot, combo) {
    const writes = [];
    const missing = [];
    const lacks = AddOnLogic.comboUnavailable(slot, combo);
    const sel = AddOnLogic.control(slot, 'amp');
    if (sel && !lacks.amp && combo.ampSel !== null && combo.ampSel !== undefined) {
      const moved = Number(sel.real.value) !== combo.ampSel;
      if (moved) writes.push([sel, combo.ampSel, 'Amp']);
      if (combo.ampKey) {
        for (const [knob, v] of Object.entries(combo.ampValues ?? {})) {
          const c = AddOnLogic.control(slot, AddOnLogic.controlId('amp', combo.ampKey, knob));
          const what = `${combo.ampName ?? titleCase(combo.ampKey)} ${AddOnLogic.knobName(knob)}`;
          if (!c) continue;
          if (!AddOnLogic.accepts(c, v.real)) { missing.push(what); continue; }
          if (moved || !close(c.real.value, v.real)) writes.push([c, v.real, what, v.display]);
        }
      }
    }
    for (const [knob, v] of Object.entries(combo.cabValues ?? {})) {
      if (knob === 'cab_and_mic' && lacks.cab) continue;
      const c = AddOnLogic.control(slot, knob);
      if (!c) continue;
      if (!AddOnLogic.accepts(c, v.real)) { missing.push(AddOnLogic.knobName(knob)); continue; }
      if (!close(c.real.value, v.real)) writes.push([c, v.real, AddOnLogic.knobName(knob), v.display]);
    }
    return { writes, missing, ampLeft: lacks.amp, cabLeft: lacks.cab };
  },

  /** "Lion · 4x12 UK V30" */
  comboSummary(combo) {
    const cab = combo?.cabValues?.cab_and_mic;
    return [combo?.ampName, cab ? (cab.display ?? `cab ${cab.real}`) : null].filter(Boolean).join(' · ');
  },

  isCombo(c) {
    return Boolean(c && typeof c.name === 'string' && (typeof c.ampSel === 'number' || c.ampSel === null)
      && c.ampValues && typeof c.ampValues === 'object' && c.cabValues && typeof c.cabValues === 'object'
      && (c.notes === undefined || c.notes === null || typeof c.notes === 'string'));
  },

  combosFor(library) {
    return [...(library.combos ?? [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  },

  /** The saved combo the section is on right now, if it matches one exactly. */
  matchingCombo(library, current) {
    return AddOnLogic.combosFor(library).find((c) => AddOnLogic.sameCombo(current, c) && AddOnLogic.sameCombo(c, current));
  },

  uniqueComboName(library, name, exceptId) {
    const taken = new Set((library.combos ?? []).filter((c) => c.id !== exceptId).map((c) => c.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) if (!taken.has(`${name} ${i}`.toLowerCase())) return `${name} ${i}`;
  },

  /** Save a new combo from `captureCombo`'s data; returns `[library, combo]`. */
  addCombo(library, { name, notes, plugin, ampSel, ampKey, ampName, ampValues, cabValues }) {
    const now = new Date().toISOString();
    const combo = {
      id: `c_${AddOnLogic.newId().slice(2)}`,
      name: AddOnLogic.uniqueComboName(library, (name ?? '').trim() || AddOnLogic.comboSummary({ ampName, cabValues }) || 'Combo'),
      ampSel, ampKey, ampName, ampValues, cabValues, notes: (notes ?? '').trim(), plugin: plugin ?? null, created: now, updated: now,
    };
    return [{ ...library, combos: [...(library.combos ?? []), combo] }, combo];
  },

  /** Replace a combo's settings with `captureCombo`'s data. Name and notes are kept. */
  updateCombo(library, id, { ampSel, ampKey, ampName, ampValues, cabValues }) {
    const now = new Date().toISOString();
    return { ...library, combos: (library.combos ?? []).map((c) => (c.id === id ? { ...c, ampSel, ampKey, ampName, ampValues, cabValues, updated: now } : c)) };
  },

  renameCombo(library, id, name) {
    const c = (library.combos ?? []).find((x) => x.id === id);
    if (!c || !name.trim()) return library;
    const unique = AddOnLogic.uniqueComboName(library, name.trim(), id);
    return { ...library, combos: library.combos.map((x) => (x.id === id ? { ...x, name: unique, updated: new Date().toISOString() } : x)) };
  },

  /** Add shared combos; one already there (the same combo) is skipped. Returns `[library, added, skipped]`. */
  importCombos(library, combos) {
    let lib = library;
    let added = 0;
    let skipped = 0;
    for (const c of combos ?? []) {
      if ((lib.combos ?? []).some((x) => AddOnLogic.sameCombo(c, x) && AddOnLogic.sameCombo(x, c))) { skipped++; continue; }
      [lib] = AddOnLogic.addCombo(lib, c);
      added++;
    }
    return [lib, added, skipped];
  },

  /** "Sustain 6.7 · Tone 4.5 · Volume 5.7" */
  summary(values) {
    return Object.entries(values ?? {}).map(([k, v]) => `${AddOnLogic.knobName(k)} ${v.display ?? v.real}`).join(' · ');
  },

  // ---- boards: one side of the rig (before or after the amp) as a whole ----

  /** One side as a board: each slot's pedal number, its on/off switch, and the pedal's settings. */
  captureBoard(slot, side) {
    const slots = [];
    for (let n = 1; n <= SLOTS_PER_SIDE; n++) {
      const sel = AddOnLogic.control(slot, `${side}_${n}`);
      const power = AddOnLogic.control(slot, `${side}_${n}_power`);
      const pedal = AddOnLogic.pedalInSlot(slot, side, n);
      slots.push({
        n,
        sel: sel ? Number(sel.real.value) : 0,
        pedal: pedal?.key ?? null,
        name: pedal?.name ?? null,
        on: power ? Boolean(power.real.value) : true,
        values: pedal?.key ? AddOnLogic.capture(slot, side, pedal.key) : {},
      });
    }
    return slots;
  },

  /** True when a side's current slots match a saved board: same pedals in the same slots, same on/off, same settings. */
  sameBoard(current, saved) {
    if (!Array.isArray(saved) || !Array.isArray(current) || saved.length !== current.length) return false;
    return saved.every((s, i) => {
      const c = current[i];
      if (!c || c.sel !== s.sel) return false;
      if (s.sel === 0) return true;
      if (c.on !== s.on) return false;
      return Object.keys(s.values ?? {}).every((k) => c.values?.[k] !== undefined && close(c.values[k].real, s.values[k].real));
    });
  },

  /**
   * Put a saved board on one side, as one undo step: pedals into their slots, on/off, then settings.
   * A pedal that changes slot has all its settings written (in case Paradise resets a pedal it puts
   * in a slot); otherwise only settings that differ. A pedal this Paradise doesn't have (a Paradise 2
   * pedal on v1) leaves its slot empty and is listed in `unavailable`; a setting it can't take is
   * listed in `missing`. Returns `{ written, missing, refused, unavailable }` (refused: see runWrites).
   */
  async applyBoard(session, slot, side, slots, label = 'Pedal Board') {
    const { writes, missing, unavailable } = AddOnLogic.planBoard(slot, side, slots);
    const refused = await AddOnLogic.runWrites(session, label, writes);
    return { written: writes.length - refused.length, missing, refused, unavailable };
  },

  /** What `applyBoard` writes: `{ writes, missing, unavailable }`. */
  planBoard(slot, side, slots) {
    const writes = [];
    const missing = [];
    const moved = new Set();
    const unavailable = AddOnLogic.unavailablePedals(slot, side, slots);
    const left = new Set(unavailable.map((u) => u.n));
    for (const s of slots) {
      const sel = AddOnLogic.control(slot, `${side}_${s.n}`);
      if (!sel) { missing.push(`slot ${s.n}`); continue; }
      const want = left.has(s.n) ? 0 : s.sel;
      if (Number(sel.real.value) !== want) { writes.push([sel, want, `slot ${s.n}`]); if (s.pedal && want) moved.add(s.pedal); }
      if (want === 0) continue;
      const power = AddOnLogic.control(slot, `${side}_${s.n}_power`);
      if (power && Boolean(power.real.value) !== Boolean(s.on)) {
        writes.push([power, typeof power.real.value === 'boolean' ? Boolean(s.on) : (s.on ? 1 : 0), `slot ${s.n} on/off`]);
      }
    }
    for (const s of slots) {
      if (!s.pedal || left.has(s.n)) continue;
      let reset = moved.has(s.pedal);
      for (const [knob, v] of AddOnLogic.programFirst(s.values)) {
        const c = AddOnLogic.control(slot, `${side}_${s.pedal}_${knob}`);
        const what = `${AddOnLogic.pedalName(s.pedal)} ${AddOnLogic.knobName(knob)}`;
        if (!c || !AddOnLogic.accepts(c, v.real)) { missing.push(what); continue; }
        const differs = !close(c.real.value, v.real);
        if (differs && knob === 'program') reset = true;
        if (differs || reset) writes.push([c, v.real, what, v.display]);
      }
    }
    return { writes, missing, unavailable };
  },

  /** "Big Fuzz · Drip Spring '65 (off)" */
  boardSummary(slots) {
    const names = (slots ?? []).filter((s) => s.sel !== 0).map((s) => `${s.name ?? (s.pedal ? AddOnLogic.pedalName(s.pedal) : `pedal ${s.sel}`)}${s.on ? '' : ' (off)'}`);
    return names.length ? names.join(' · ') : 'No pedals';
  },

  isBoard(b) {
    return Boolean(b && typeof b.name === 'string' && SIDES.includes(b.side) && Array.isArray(b.slots)
      && b.slots.every((s) => s && typeof s.n === 'number' && typeof s.sel === 'number' && (!s.values || typeof s.values === 'object'))
      && (b.notes === undefined || b.notes === null || typeof b.notes === 'string'));
  },

  /** A side's boards, by name. */
  boardsFor(library, side) {
    return (library.boards ?? []).filter((b) => b.side === side)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  },

  /** The saved board this side is on right now, if it matches one exactly. */
  matchingBoard(library, side, current) {
    return AddOnLogic.boardsFor(library, side).find((b) => AddOnLogic.sameBoard(current, b.slots));
  },

  uniqueBoardName(library, side, name, exceptId) {
    const taken = new Set((library.boards ?? []).filter((b) => b.side === side && b.id !== exceptId).map((b) => b.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) if (!taken.has(`${name} ${i}`.toLowerCase())) return `${name} ${i}`;
  },

  /** Save a new board; returns `[library, board]`. */
  addBoard(library, { side, name, slots, amp, plugin, notes }) {
    const now = new Date().toISOString();
    const fallback = side === 'prefx' ? 'Before board' : 'After board';
    const board = {
      id: `b_${AddOnLogic.newId().slice(2)}`, side, name: AddOnLogic.uniqueBoardName(library, side, (name ?? '').trim() || fallback),
      slots, notes: (notes ?? '').trim(), amp: amp ?? null, plugin: plugin ?? null, created: now, updated: now,
    };
    return [{ ...library, boards: [...(library.boards ?? []), board] }, board];
  },

  /** Replace a board's slots (and the amp it was saved on). Name and notes are kept. */
  updateBoard(library, id, { slots, amp }) {
    const now = new Date().toISOString();
    return { ...library, boards: (library.boards ?? []).map((b) => (b.id === id ? { ...b, slots, amp: amp ?? b.amp, updated: now } : b)) };
  },

  renameBoard(library, id, name) {
    const b = (library.boards ?? []).find((x) => x.id === id);
    if (!b || !name.trim()) return library;
    const unique = AddOnLogic.uniqueBoardName(library, b.side, name.trim(), id);
    return { ...library, boards: library.boards.map((x) => (x.id === id ? { ...x, name: unique, updated: new Date().toISOString() } : x)) };
  },

  // ---- Everything: the whole of Paradise in one preset ----

  extraName(id) {
    return EXTRA_NAMES[id] ?? titleCase(id);
  },

  /** The rig-wide controls this Paradise has: `{ id: { real, display } }`. */
  captureExtras(slot) {
    const out = {};
    for (const id of EXTRA_IDS) {
      const c = AddOnLogic.control(slot, id);
      if (c) out[id] = { real: c.real.value, display: c.display.value ?? String(c.real.value) };
    }
    return out;
  },

  /** The whole of Paradise now: `{ prefx, postfx, combo, extras }`. */
  captureRig(slot) {
    return {
      prefx: AddOnLogic.captureBoard(slot, 'prefx'),
      postfx: AddOnLogic.captureBoard(slot, 'postfx'),
      combo: AddOnLogic.captureCombo(slot),
      extras: AddOnLogic.captureExtras(slot),
    };
  },

  /** True when Paradise matches a saved Everything preset: both boards, the combo, and every rig-wide setting this Paradise has. */
  sameRig(current, saved) {
    if (!current || !saved) return false;
    return AddOnLogic.sameBoard(current.prefx, saved.prefx) && AddOnLogic.sameBoard(current.postfx, saved.postfx)
      && AddOnLogic.sameCombo(current.combo, saved.combo)
      && Object.keys(saved.extras ?? {}).filter((k) => current.extras?.[k] !== undefined).every((k) => same(current.extras[k].real, saved.extras[k].real));
  },

  /** What of a saved Everything preset this Paradise can't load: `[{ name, v2 }]`, pedals then amp then cab. */
  rigUnavailable(slot, rig) {
    const lacks = AddOnLogic.comboUnavailable(slot, rig?.combo);
    return [...AddOnLogic.unavailablePedals(slot, 'prefx', rig?.prefx), ...AddOnLogic.unavailablePedals(slot, 'postfx', rig?.postfx), lacks.amp, lacks.cab].filter(Boolean);
  },

  /**
   * Put a saved Everything preset on Paradise, as one undo step: the pedals before the amp, the amp
   * and cab, the pedals after it, then the rig-wide controls, each as `applyBoard`, `applyCombo`
   * would. What this Paradise lacks is left as it is and reported, as they do; a rig-wide control it
   * doesn't have at all (the gate's position, on v1) is skipped quietly. Returns
   * `{ written, missing, refused, unavailable: { prefx, postfx }, ampLeft, cabLeft }`.
   */
  async applyRig(session, slot, rig, label = 'Everything') {
    const pre = AddOnLogic.planBoard(slot, 'prefx', rig.prefx ?? []);
    const combo = AddOnLogic.planCombo(slot, rig.combo ?? {});
    const post = AddOnLogic.planBoard(slot, 'postfx', rig.postfx ?? []);
    const writes = [...pre.writes, ...combo.writes, ...post.writes];
    const missing = [...pre.missing, ...combo.missing, ...post.missing];
    for (const [id, v] of Object.entries(rig.extras ?? {})) {
      const c = AddOnLogic.control(slot, id);
      if (!c) continue;
      const want = typeof c.real.value === 'boolean' ? Boolean(v.real) : typeof v.real === 'boolean' ? Number(v.real) : v.real;
      if (!AddOnLogic.accepts(c, want)) { missing.push(AddOnLogic.extraName(id)); continue; }
      if (!same(c.real.value, want)) writes.push([c, want, AddOnLogic.extraName(id), v.display]);
    }
    const refused = await AddOnLogic.runWrites(session, label, writes);
    return { written: writes.length - refused.length, missing, refused, unavailable: { prefx: pre.unavailable, postfx: post.unavailable }, ampLeft: combo.ampLeft, cabLeft: combo.cabLeft };
  },

  /** "Lion · 4x12 UK V30 · 3 pedals before, 1 after" */
  rigSummary(rig) {
    const n = (slots) => (slots ?? []).filter((s) => s.sel !== 0).length;
    const a = n(rig?.prefx);
    const b = n(rig?.postfx);
    return [AddOnLogic.comboSummary(rig?.combo), a + b ? `${a} pedal${a === 1 ? '' : 's'} before, ${b} after` : 'no pedals'].filter(Boolean).join(' · ');
  },

  /** "Noise gate on, threshold -40 dB · Output 0.0 dB" */
  extrasSummary(extras) {
    const d = (k) => (extras?.[k] ? (extras[k].display ?? String(extras[k].real)) : null);
    const parts = [];
    if (extras?.gate_enable) parts.push(`Noise gate ${extras.gate_enable.real ? `on${d('gate_threshold') ? `, threshold ${d('gate_threshold')}` : ''}` : 'off'}`);
    if (extras?.output) parts.push(`Output ${d('output')}`);
    return parts.join(' · ');
  },

  isRig(r) {
    const slots = (x) => Array.isArray(x) && x.every((s) => s && typeof s.n === 'number' && typeof s.sel === 'number' && (!s.values || typeof s.values === 'object'));
    return Boolean(r && typeof r.name === 'string' && slots(r.prefx) && slots(r.postfx)
      && r.combo && typeof r.combo === 'object' && r.combo.ampValues && typeof r.combo.ampValues === 'object' && r.combo.cabValues && typeof r.combo.cabValues === 'object'
      && (!r.extras || typeof r.extras === 'object')
      && (r.notes === undefined || r.notes === null || typeof r.notes === 'string'));
  },

  rigsFor(library) {
    return [...(library.rigs ?? [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  },

  /** The saved Everything preset Paradise is on right now, if it matches one exactly. */
  matchingRig(library, current) {
    return AddOnLogic.rigsFor(library).find((r) => AddOnLogic.sameRig(current, r) && AddOnLogic.sameRig(r, current));
  },

  uniqueRigName(library, name, exceptId) {
    const taken = new Set((library.rigs ?? []).filter((r) => r.id !== exceptId).map((r) => r.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) if (!taken.has(`${name} ${i}`.toLowerCase())) return `${name} ${i}`;
  },

  /** Save a new Everything preset from `captureRig`'s data; returns `[library, rig]`. */
  addRig(library, { name, notes, plugin, prefx, postfx, combo, extras }) {
    const now = new Date().toISOString();
    const rig = {
      id: `e_${AddOnLogic.newId().slice(2)}`,
      name: AddOnLogic.uniqueRigName(library, (name ?? '').trim() || AddOnLogic.comboSummary(combo) || 'Everything'),
      prefx, postfx, combo, extras: extras ?? {}, notes: (notes ?? '').trim(), plugin: plugin ?? null, created: now, updated: now,
    };
    return [{ ...library, rigs: [...(library.rigs ?? []), rig] }, rig];
  },

  /** Replace an Everything preset's settings with `captureRig`'s data. Name and notes are kept. */
  updateRig(library, id, { prefx, postfx, combo, extras }) {
    const now = new Date().toISOString();
    return { ...library, rigs: (library.rigs ?? []).map((r) => (r.id === id ? { ...r, prefx, postfx, combo, extras: extras ?? {}, updated: now } : r)) };
  },

  renameRig(library, id, name) {
    const r = (library.rigs ?? []).find((x) => x.id === id);
    if (!r || !name.trim()) return library;
    const unique = AddOnLogic.uniqueRigName(library, name.trim(), id);
    return { ...library, rigs: library.rigs.map((x) => (x.id === id ? { ...x, name: unique, updated: new Date().toISOString() } : x)) };
  },

  /** Add shared Everything presets; one already there (the same settings) is skipped. Returns `[library, added, skipped]`. */
  importRigs(library, rigs) {
    let lib = library;
    let added = 0;
    let skipped = 0;
    for (const r of rigs ?? []) {
      if ((lib.rigs ?? []).some((x) => AddOnLogic.sameRig(r, x) && AddOnLogic.sameRig(x, r))) { skipped++; continue; }
      [lib] = AddOnLogic.addRig(lib, r);
      added++;
    }
    return [lib, added, skipped];
  },

  // ---- the library (plain data; main.js keeps it in LUNA's preferences, with a copy in localStorage) ----

  emptyLibrary() {
    return { version: 1, presets: [], boards: [], combos: [], rigs: [], deleted: [] };
  },

  /** How many presets, boards, combos and Everything presets a library holds. */
  libraryCount(lib) {
    return ['presets', 'boards', 'combos', 'rigs'].reduce((n, k) => n + (lib?.[k]?.length ?? 0), 0);
  },

  /** A library read from LUNA's preferences (an object, or text from an older write), or null when there is none. */
  libraryFrom(value) {
    if (value === undefined || value === null) return null;
    return AddOnLogic.parseLibrary(typeof value === 'string' ? value : JSON.stringify(value));
  },

  /**
   * Two copies of a library made one: every item from either, and where both hold the same item (same
   * id), the copy changed last (`updated`; on a tie, `base`'s). An item either copy records as deleted
   * after it last changed stays deleted. Returns `[library, added]`, added counting items `base` lacked.
   */
  mergeLibraries(base, extra) {
    const when = (x) => Date.parse(x?.updated ?? x?.created ?? '') || 0;
    const gone = new Map();
    for (const d of [...(base.deleted ?? []), ...(extra?.deleted ?? [])]) {
      const at = Date.parse(d.at) || 0;
      if (at > (gone.get(d.id) ?? -1)) gone.set(d.id, at);
    }
    const out = { ...base, deleted: [...gone].map(([id, at]) => ({ id, at: new Date(at).toISOString() })) };
    let added = 0;
    for (const k of ['presets', 'boards', 'combos', 'rigs']) {
      const byId = new Map();
      for (const x of base[k] ?? []) byId.set(x.id, x);
      const had = new Set(byId.keys());
      for (const x of extra?.[k] ?? []) {
        if (x?.id === undefined) continue;
        const mine = byId.get(x.id);
        if (!mine || when(x) > when(mine)) byId.set(x.id, x);
      }
      out[k] = [...byId.values()].filter((x) => !(gone.has(x.id) && gone.get(x.id) >= when(x)));
      added += out[k].filter((x) => !had.has(x.id)).length;
    }
    return [out, added];
  },

  /** A new library id, for its record in each session's backup. */
  newLibraryId() {
    return `lib_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  },

  /**
   * The session copies worth offering, newest first: `records` is `[{ id, value }]` from the session's backup
   * context, each value `{ savedAt, library }`. Copies with nothing in them are left out.
   */
  sessionCopies(records) {
    return (records ?? [])
      .map(({ id, value }) => ({ id, savedAt: value?.savedAt ?? '', library: AddOnLogic.libraryFrom(value?.library) }))
      .filter((c) => c.library && AddOnLogic.libraryCount(c.library) > 0)
      .sort((a, b) => (Date.parse(b.savedAt) || 0) - (Date.parse(a.savedAt) || 0));
  },

  /**
   * What `other` holds that `mine` doesn't, by the same test Sharing uses (a preset with the same pedal and
   * settings, a board with the same slots and so on counts as had, whatever its name), or null if nothing.
   */
  newTo(mine, other) {
    const out = { presets: [], boards: [], combos: [], rigs: [] };
    const has = { presets: 'importPresets', boards: 'importBoards', combos: 'importCombos', rigs: 'importRigs' };
    for (const [k, fn] of Object.entries(has)) {
      for (const x of other?.[k] ?? []) if (AddOnLogic[fn](mine, [x])[1]) out[k].push(x);
    }
    return AddOnLogic.libraryCount(out) ? out : null;
  },

  /**
   * The session copies worth offering: those from other libraries (not `ownId`) that hold something `mine`
   * doesn't, each with `fresh` (just those items), in the order given (newest first).
   */
  offers(copies, mine, ownId) {
    const out = [];
    for (const c of copies ?? []) {
      if (ownId && c.id === ownId) continue;
      const fresh = AddOnLogic.newTo(mine, c.library);
      if (fresh) out.push({ ...c, fresh });
    }
    return out;
  },

  /**
   * Where Next library goes: the first offer saved before the one being shown (`currentId`), in the order of
   * `copies`, or back to the first. -1 when there are no offers.
   */
  nextOffer(offers, copies, currentId) {
    if (!offers?.length) return -1;
    const pos = (id) => (copies ?? []).findIndex((c) => c.id === id);
    const here = pos(currentId);
    const i = offers.findIndex((o) => pos(o.id) > here);
    return i < 0 ? 0 : i;
  },

  /** Whether `lib` already has `x` (kind "preset", "board", "combo", else an Everything preset), by the same test. */
  hasItem(lib, x, kind) {
    const fn = { preset: 'importPresets', board: 'importBoards', combo: 'importCombos' }[kind] ?? 'importRigs';
    return AddOnLogic[fn](lib, [x])[1] === 0;
  },

  /** Add everything in `items` ({ presets, boards, combos, rigs }) that `lib` lacks. Returns `[library, added]`. */
  keepAll(lib, items) {
    let out = lib;
    let added = 0;
    for (const [k, fn] of [['presets', 'importPresets'], ['boards', 'importBoards'], ['combos', 'importCombos'], ['rigs', 'importRigs']]) {
      const [next, n] = AddOnLogic[fn](out, items?.[k] ?? []);
      out = next;
      added += n;
    }
    return [out, added];
  },

  /** In words: "21 presets, 5 boards, 2 combos and 1 Everything preset". */
  libraryWords(lib) {
    const n = (k, w) => (k ? `${k} ${w}${k === 1 ? '' : 's'}` : '');
    const parts = [n(lib?.presets?.length, 'preset'), n(lib?.boards?.length, 'board'), n(lib?.combos?.length, 'combo'), n(lib?.rigs?.length, 'Everything preset')].filter(Boolean);
    return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? 'nothing');
  },

  /**
   * Where the library comes from when the panel connects. `stored` is what LUNA's preferences hold (null
   * if nothing yet), `local` the page's own copy, `moved` whether this install's copy was already added to
   * LUNA's. The first time an install connects, anything only in its own copy (a library from before LUNA's
   * preferences were used) is added to LUNA's; after that LUNA's is the library, so nothing deleted comes back.
   * Returns `{ library, write }`, `write` when LUNA's preferences should be given the result.
   */
  startingLibrary(stored, local, moved) {
    if (!stored) return { library: local, write: AddOnLogic.libraryCount(local) > 0 };
    if (moved) return { library: stored, write: false };
    const [library, added] = AddOnLogic.mergeLibraries(stored, local);
    return { library, write: added > 0 };
  },

  parseLibrary(text) {
    try {
      const lib = JSON.parse(text ?? '');
      if (lib && Array.isArray(lib.presets)) {
        return {
          version: 1,
          presets: lib.presets.filter(AddOnLogic.isPreset).map(AddOnLogic.upgradePreset),
          boards: (Array.isArray(lib.boards) ? lib.boards : []).filter(AddOnLogic.isBoard),
          combos: (Array.isArray(lib.combos) ? lib.combos : []).filter(AddOnLogic.isCombo),
          rigs: (Array.isArray(lib.rigs) ? lib.rigs : []).filter(AddOnLogic.isRig),
          deleted: (Array.isArray(lib.deleted) ? lib.deleted : []).filter((d) => typeof d?.id === 'string' && typeof d?.at === 'string'),
        };
      }
    } catch { /* fall through */ }
    return AddOnLogic.emptyLibrary();
  },

  /** A cab preset from the first 0.1.18 (12/6, never released) was kept under 'cab'; it belongs to its cab. */
  upgradePreset(p) {
    if (p.side === 'cab' && p.pedal === 'cab' && p.values?.cab_and_mic) return { ...p, pedal: AddOnLogic.cabKey(p.values.cab_and_mic.real) };
    return p;
  },

  isPreset(p) {
    return Boolean(p && typeof p.pedal === 'string' && typeof p.name === 'string' && p.values && typeof p.values === 'object'
      && SECTIONS.includes(p.side) && Object.values(p.values).every((v) => v && 'real' in v)
      && (p.notes === undefined || p.notes === null || typeof p.notes === 'string'));
  },

  newId() {
    return `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  },

  /** Pedal presets on either side are one pedal's; the amp's and the cab's are their own. */
  sectionOf(side) {
    return side === 'amp' || side === 'cab' ? side : 'pedal';
  },

  /** A pedal's presets (or an amp model's, or the cab's), by name. */
  presetsFor(library, key, side = 'prefx') {
    const section = AddOnLogic.sectionOf(side);
    return library.presets.filter((p) => p.pedal === key && AddOnLogic.sectionOf(p.side) === section)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  },

  /** The saved preset this pedal (or amp, or cab) is on right now, if its values match one exactly. */
  matching(library, key, current, side = 'prefx') {
    return AddOnLogic.presetsFor(library, key, side).find((p) => AddOnLogic.sameValues(current, p.values));
  },

  /** A name not yet used for this pedal (or amp, or the cab): "Name", else "Name 2", "Name 3"... */
  uniqueName(library, key, name, exceptId, side = 'prefx') {
    const section = AddOnLogic.sectionOf(side);
    const taken = new Set(library.presets.filter((p) => p.pedal === key && AddOnLogic.sectionOf(p.side) === section && p.id !== exceptId).map((p) => p.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) if (!taken.has(`${name} ${i}`.toLowerCase())) return `${name} ${i}`;
  },

  /** Save a new preset; returns `[library, preset]`. */
  addPreset(library, { pedal, side, name, values, amp, plugin, notes }) {
    const now = new Date().toISOString();
    const preset = {
      id: AddOnLogic.newId(), pedal, side, name: AddOnLogic.uniqueName(library, pedal, (name ?? '').trim() || AddOnLogic.defaultName(side, pedal, side === 'cab' ? values?.cab_and_mic?.display : amp), undefined, side),
      values, notes: (notes ?? '').trim(), amp: amp ?? null, plugin: plugin ?? null, created: now, updated: now,
    };
    return [{ ...library, presets: [...library.presets, preset] }, preset];
  },

  /** The name an unnamed preset gets: the pedal's, "Lion amp", the cab's ("4x12 UK V30"). */
  defaultName(side, key, name) {
    if (side === 'cab') return name ?? 'Cab';
    return AddOnLogic.thingName(side, key, side === 'amp' ? name : undefined);
  },

  /** Replace a preset's knob values (and the amp it was saved on). Notes are kept unless new ones are given. */
  updatePreset(library, id, { values, amp, side, notes }) {
    const now = new Date().toISOString();
    const newNotes = (notes ?? '').trim();
    return { ...library, presets: library.presets.map((p) => (p.id === id
      ? { ...p, values, amp: amp ?? p.amp, side: side ?? p.side, notes: newNotes || (p.notes ?? ''), updated: now } : p)) };
  },

  /** Set (or clear) a preset's, a board's, a combo's or an Everything preset's notes. */
  setNotes(library, id, notes) {
    const now = new Date().toISOString();
    const set = (p) => (p.id === id ? { ...p, notes: (notes ?? '').trim(), updated: now } : p);
    return { ...library, presets: library.presets.map(set), boards: (library.boards ?? []).map(set), combos: (library.combos ?? []).map(set), rigs: (library.rigs ?? []).map(set) };
  },

  /** The first line of a preset's notes, for the list. */
  notesLine(p) {
    return (p.notes ?? '').split('\n').map((l) => l.trim()).find(Boolean) ?? '';
  },

  renamePreset(library, id, name) {
    const p = library.presets.find((x) => x.id === id);
    if (!p || !name.trim()) return library;
    const unique = AddOnLogic.uniqueName(library, p.pedal, name.trim(), id, p.side);
    return { ...library, presets: library.presets.map((x) => (x.id === id ? { ...x, name: unique, updated: new Date().toISOString() } : x)) };
  },

  /** Delete a preset, a board, a combo or an Everything preset. */
  deletePreset(library, id) {
    const keep = (x) => x.id !== id;
    // Remembered, so that bringing back an older copy of the library (recovery, a merge) can't revive it.
    const deleted = [...(library.deleted ?? []).filter(keep), { id, at: new Date().toISOString() }].slice(-1000);
    return { ...library, presets: library.presets.filter(keep), boards: (library.boards ?? []).filter(keep), combos: (library.combos ?? []).filter(keep), rigs: (library.rigs ?? []).filter(keep), deleted };
  },

  // ---- sharing: presets and boards as text, to paste into a message and back ----

  shareText(presets, boards = [], combos = [], rigs = []) {
    const clean = presets.map(({ pedal, side, name, values, notes, amp, plugin }) => ({ pedal, side, name, values, notes: notes ?? '', amp, plugin }));
    const out = { [SHARE_TAG]: 1, presets: clean };
    if (boards.length) out.boards = boards.map(({ side, name, slots, notes, amp, plugin }) => ({ side, name, slots, notes: notes ?? '', amp, plugin }));
    if (combos.length) out.combos = combos.map(({ name, notes, plugin, ampSel, ampKey, ampName, ampValues, cabValues }) => ({ name, notes: notes ?? '', plugin, ampSel, ampKey, ampName, ampValues, cabValues }));
    if (rigs.length) out.rigs = rigs.map(({ name, notes, plugin, prefx, postfx, combo, extras }) => ({ name, notes: notes ?? '', plugin, prefx, postfx, combo, extras }));
    // A plain first line, so whoever receives it knows what it is. readShared reads from the
    // first "{", so the line (which never holds one) is skipped on the way back in.
    const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
    const what = [rigs.length && n(rigs.length, 'Everything preset'), presets.length && n(presets.length, 'preset'), boards.length && n(boards.length, 'board'), combos.length && n(combos.length, 'combo')].filter(Boolean).join(', ');
    return `Pedal Presets for Paradise Guitar Studio: ${what}. Paste all of this into the Sharing box in Pedal Presets and press Add.\n${JSON.stringify(out)}`;
  },

  /** Read shared text. Returns `{ presets, boards, combos, rigs }` or `{ error }`. */
  readShared(text) {
    let data;
    try {
      const s = String(text ?? '');
      data = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
    } catch {
      return { error: "That isn't shared Pedal Presets text." };
    }
    const list = Array.isArray(data?.presets) ? data.presets : AddOnLogic.isPreset(data) ? [data] : null;
    const boardList = Array.isArray(data?.boards) ? data.boards : [];
    const comboList = Array.isArray(data?.combos) ? data.combos : [];
    const rigList = Array.isArray(data?.rigs) ? data.rigs : [];
    if (!list && !boardList.length && !comboList.length && !rigList.length) return { error: "That isn't shared Pedal Presets text." };
    const presets = (list ?? []).filter(AddOnLogic.isPreset).map(AddOnLogic.upgradePreset);
    const boards = boardList.filter(AddOnLogic.isBoard);
    const combos = comboList.filter(AddOnLogic.isCombo);
    const rigs = rigList.filter(AddOnLogic.isRig);
    if (!presets.length && !boards.length && !combos.length && !rigs.length) return { error: 'No presets found in that text.' };
    return { presets, boards, combos, rigs };
  },

  /** Add shared boards; one already there (same side and same board) is skipped. Returns `[library, added, skipped]`. */
  importBoards(library, boards) {
    let lib = library;
    let added = 0;
    let skipped = 0;
    for (const b of boards ?? []) {
      const dup = (lib.boards ?? []).some((x) => x.side === b.side && AddOnLogic.sameBoard(b.slots, x.slots) && AddOnLogic.sameBoard(x.slots, b.slots));
      if (dup) { skipped++; continue; }
      [lib] = AddOnLogic.addBoard(lib, b);
      added++;
    }
    return [lib, added, skipped];
  },

  /** Add shared presets to the library; one already there (same pedal and knobs) is skipped. Returns `[library, added, skipped]`. */
  importPresets(library, presets) {
    let lib = library;
    let added = 0;
    let skipped = 0;
    for (const p of presets) {
      const dup = lib.presets.some((x) => x.pedal === p.pedal && AddOnLogic.sectionOf(x.side) === AddOnLogic.sectionOf(p.side) && AddOnLogic.sameValues(p.values, x.values) && AddOnLogic.sameValues(x.values, p.values));
      if (dup) { skipped++; continue; }
      [lib] = AddOnLogic.addPreset(lib, p);
      added++;
    }
    return [lib, added, skipped];
  },

  /**
   * Make the SDK's copy of the session cheap to keep, on `store` (luna.store), before anything
   * loads. Taken from Swipe Comping. Two changes, inside the page:
   *
   * 1. The Store's `forget`, run for every node LUNA reports removed, scans every value it holds,
   *    five times over. A big session with warped takes holds about 690,000, so each removal took
   *    60 ms in a plain browser and longer inside LUNA, and taking Paradise off a track (hundreds
   *    of controls) froze the panel for minutes. Here the Store keeps an index of which values sit
   *    under which node, and `forget` visits only the removed subtree.
   * 2. With `skipWarpMarkers`, the markers under a clip's `warps` are left out of the copy. This
   *    panel never reads them, and in a session with warped takes they are most of its size.
   *
   * Returns false, changing nothing, if the Store isn't shaped as expected.
   */
  indexStore(store, { skipWarpMarkers = true } = {}) {
    if (!store || store.swipeIndexed) return !!store?.swipeIndexed;
    const ok = store.cells instanceof Map && store.confirmed instanceof Map && store.childCells instanceof Map
      && store.loaded instanceof Map && store.propertied instanceof Set
      && ['forget', 'apply', 'applyEvent'].every((f) => typeof store[f] === 'function');
    if (!ok) return false;
    const kids = new Map();   // node path -> Set of child node paths
    const keysOf = new Map(); // node path -> Set of its property keys (`${node}/${name}`), in cells and confirmed
    const parentOf = (p) => { const i = p.lastIndexOf('/'); return i > 0 ? p.slice(0, i) : i === 0 && p.length > 1 ? '/' : undefined; };
    const register = (n) => {
      if (kids.has(n)) return;
      kids.set(n, new Set());
      const up = parentOf(n);
      if (up !== undefined) { register(up); kids.get(up).add(n); }
    };
    const addKey = (k) => {
      const n = parentOf(k);
      if (n === undefined) return;
      register(n);
      let s = keysOf.get(n);
      if (!s) keysOf.set(n, (s = new Set()));
      s.add(k);
    };
    class KeyMap extends Map { set(k, v) { if (!this.has(k)) addKey(k); return super.set(k, v); } }
    class NodeMap extends Map { set(k, v) { if (!this.has(k)) register(k); return super.set(k, v); } }
    class NodeSet extends Set { add(k) { if (!this.has(k)) register(k); return super.add(k); } }
    store.cells = new KeyMap(store.cells);
    store.confirmed = new KeyMap(store.confirmed);
    store.childCells = new NodeMap(store.childCells);
    store.loaded = new NodeMap(store.loaded);
    store.propertied = new NodeSet(store.propertied);
    store.forget = function forget(nodePath) {
      const stack = [nodePath];
      while (stack.length) {
        const n = stack.pop();
        const ks = keysOf.get(n);
        if (ks) { for (const k of ks) { this.cells.delete(k); this.confirmed.delete(k); } keysOf.delete(n); }
        this.childCells.delete(n); this.loaded.delete(n); this.propertied.delete(n);
        const c = kids.get(n);
        if (c) { for (const x of c) stack.push(x); kids.delete(n); }
      }
      const up = parentOf(nodePath);
      if (up !== undefined) kids.get(up)?.delete(nodePath);
    };
    if (skipWarpMarkers) {
      const marker = /\/clips\/[^/]+\/warps\/[^/]/;
      const apply = store.apply, applyEvent = store.applyEvent;
      store.apply = function (path, ...rest) { if (!marker.test(path)) return apply.call(this, path, ...rest); };
      store.applyEvent = function (event) { if (!marker.test(event?.path ?? '')) return applyEvent.call(this, event); };
    }
    store.swipeIndexed = true;
    return true;
  },
};

globalThis.AddOnLogic = AddOnLogic;
