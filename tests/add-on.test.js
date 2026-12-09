// Runs against Luna.MockEngine: no LUNA needed. `npm test`.
//
// The mock engine does not know Paradise, so each test gives the inserted plugin the controls
// Paradise v1 shows LUNA, by the names its factory presets use: slot selectors, power switches,
// the amp, and the knobs of a few pedals on both sides, two amps' knobs, the amp output and the
// cab section (cab and mic, room, and Paradise 2's room type), and the rig-wide controls an
// Everything preset keeps (side on/off and level, noise gate, output). The values are made up for the tests.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The SDK bundle the page itself loads (vendor/luna.global.js, Luna.MockEngine included), so the
// tests run the code that ships and need nothing from UA beyond this folder.
const Luna = new Function(`${readFileSync(new URL('../vendor/luna.global.js', import.meta.url), 'utf8')}\nreturn Luna;`)();

globalThis.Luna = Luna; // logic.js is a classic script that reads the Luna global
await import('../logic.js');
const logic = globalThis.AddOnLogic;

const PARADISE = 'uaudio_paradise_guitar_studio';

const KNOBS = {
  big_fuzz: { sustain: 6.7, tone: 4.5, volume: 5.7, tone_enable: 0 },
  drip_spring_65_reverb: { bass: 5, mix: 3.5, tank: 1, treble: 6 },
  trem_65: { intensity: 7, output: 0, shape: 1, speed: 4.2, stereo_mod: 0, sync: false },
  filtron: { sweep: 5, mix: 4 },
  shimmer_reverb: { mix: 3, pitch: 12 },
};

const AMP_KNOBS = { lion: { bass: 5, middle: 6, treble: 7, volume_1: 4 }, ruby: { bass: 3 } };

async function connected({ pre = [1, 0, 0, 0, 23], post = [12, 0, 0, 0, 0], amp = 2, preName = {}, v1 = false } = {}) {
  const engine = new Luna.MockEngine();
  engine.addSession('abc', { name: 'Demo', tracks: ['Guitar', 'Bass'] });
  engine.addPlugin(PARADISE, { name: 'UADx Paradise Guitar Studio', categories: ['Guitar'] });
  await engine.settled();
  const luna = await Luna.connect({ port_: engine.port() });
  const session = await luna.session();
  const track = session.visibleTracks[0];
  await track.effects.load();
  const slot = await track.insert(PARADISE);
  const ctl = (id, real, str) => engine.addControl(`${slot.path}/controls/${id}`, 'parameter', {
    discrete: false, value: Number(real), real, str: str ?? String(real), automatable: true, normalized: 0.5,
  });
  for (const [side, picks] of [['prefx', pre], ['postfx', post]]) {
    picks.forEach((idx, i) => {
      ctl(`${side}_${i + 1}`, idx, preName[i + 1] ?? String(idx));
      ctl(`${side}_${i + 1}_power`, true, 'On');
    });
    for (const [pedal, knobs] of Object.entries(KNOBS)) {
      for (const [knob, v] of Object.entries(knobs)) ctl(`${side}_${pedal}_${knob}`, v, String(v));
    }
  }
  ctl('amp', amp, String(amp));
  ctl('amp_power', true, 'On');
  ctl('amp_output', 0, '0.0 dB');
  for (const [a, knobs] of Object.entries(AMP_KNOBS)) for (const [knob, v] of Object.entries(knobs)) ctl(`${a}_${knob}`, v, String(v));
  // The cab: v1 has 35 cab and mic pairs and no room type; v2 has 54 and a room type.
  ctl('cab_and_mic', 20, '4x12 UK V30');
  engine.setValue(`${slot.path}/controls/cab_and_mic`, 'discrete', true);
  engine.setValue(`${slot.path}/controls/cab_and_mic`, 'real_values', Array.from({ length: v1 ? 35 : 54 }, (_, i) => i));
  ctl('room', 40, '40 %');
  if (!v1) ctl('room_type', 3, 'Large Warm');
  // The rig-wide controls: each side's on/off and level, the noise gate (its position on v2 only), the output.
  ctl('prefx_power', true, 'On');
  ctl('prefx_output', 0, '0.0 dB');
  ctl('postfx_power', true, 'On');
  ctl('gate_enable', false, 'Off');
  ctl('gate_threshold', -40, '-40 dB');
  if (!v1) ctl('gate_position', 1, 'Post');
  ctl('output', 0, '0.0 dB');
  await engine.settled();
  await slot.controls.load();
  await luna.settled();
  return { engine, luna, session, track, slot };
}

describe('finding Paradise', () => {
  it('finds Paradise on a record insert, where LUNA\'s standalone Paradise puts it', async () => {
    const engine = new Luna.MockEngine();
    engine.addSession('abc', { name: 'Untitled 1', tracks: ['Paradise Guitar Studio'] });
    engine.addPlugin(PARADISE, { name: 'Paradise Guitar Studio', categories: ['Guitar'] });
    await engine.settled();
    const luna = await Luna.connect({ port_: engine.port() });
    const session = await luna.session();
    const track = session.visibleTracks[0];
    await track.effects.load();
    const rec = await track.insert(PARADISE, 'record_fx_0');
    expect(rec.id).toBe('record_fx_0');
    const found = logic.paradiseSlots(track);
    expect(found.map((s) => s.id)).toEqual(['record_fx_0']);
    expect(logic.insertLabel(found[0])).toBe('Record FX 1');
    expect(logic.insertLabel({ id: 'effect_2' })).toBe('insert 3');
    // An ordinary insert comes first when a track has both.
    await track.insert(PARADISE, 'effect_1');
    expect(logic.paradiseSlots(track).map((s) => s.id)).toEqual(['effect_1', 'record_fx_0']);
  });

  it('finds Paradise on the track and its pedal controls', async () => {
    const { track, slot } = await connected();
    expect(logic.paradiseSlots(track)).toEqual([slot]);
    expect(logic.hasPedalControls(slot)).toBe(true);
  });

  it('reads the rig: pedals in slots, empty slots, the amp', async () => {
    const { slot } = await connected();
    const rig = logic.rig(slot);
    expect(rig.sides.prefx.map((s) => s.pedal?.key ?? null)).toEqual(['big_fuzz', null, null, null, 'drip_spring_65_reverb']);
    expect(rig.sides.prefx[0].pedal.name).toBe('Big Fuzz');
    expect(rig.sides.postfx[0].pedal).toEqual({ key: 'trem_65', name: "Trem '65" });
    expect(rig.amp).toEqual({ key: 'lion', name: 'Lion', on: true });
  });

  it('shows the amp and the cab the way it shows a pedal', async () => {
    const { slot } = await connected();
    const { amp, cab } = logic.rig(slot).items;
    expect(amp).toEqual({ side: 'amp', n: 0, on: true, pedal: { key: 'lion', name: 'Lion', what: 'Lion amp' } });
    expect(cab).toEqual({ side: 'cab', n: 0, on: true, pedal: { key: 'cab_20', name: '4x12 UK V30', what: '4x12 UK V30' } });
  });

  it("prefers the pedal name LUNA displays when it gives one", async () => {
    const { slot } = await connected({ preName: { 1: 'Big Fuzz (UA)' } });
    expect(logic.rig(slot).sides.prefx[0].pedal).toEqual({ key: 'big_fuzz', name: 'Big Fuzz (UA)' });
  });

  it("reads Paradise v2's added pedals by number", async () => {
    const { slot } = await connected({ pre: [27, 0, 0, 0, 31] });
    const rig = logic.rig(slot);
    expect(rig.sides.prefx[0].pedal).toEqual({ key: 'filtron', name: 'Fil-Tron' });
    expect(rig.sides.prefx[4].pedal).toEqual({ key: 'shimmer_reverb', name: 'Shimmer Reverb' });
    expect(Object.keys(logic.capture(slot, 'prefx', 'filtron')).sort()).toEqual(['mix', 'sweep']);
  });

  it('marks a pedal number it does not know as not recognised', async () => {
    const { slot } = await connected({ pre: [40, 0, 0, 0, 0] });
    expect(logic.rig(slot).sides.prefx[0].pedal).toEqual({ key: null, name: 'pedal 40' });
  });
});

describe('capturing and applying a pedal', () => {
  it("captures one pedal's knobs on one side", async () => {
    const { slot } = await connected();
    const v = logic.capture(slot, 'prefx', 'big_fuzz');
    expect(Object.keys(v).sort()).toEqual(['sustain', 'tone', 'tone_enable', 'volume']);
    expect(v.sustain).toEqual({ real: 6.7, display: '6.7' });
    expect(logic.summary({ sustain: v.sustain })).toBe('Sustain 6.7');
  });

  it('writes only the knobs that differ, as one undo step, each touched', async () => {
    const { engine, session, slot } = await connected();
    const saved = { ...logic.capture(slot, 'prefx', 'big_fuzz'), sustain: { real: 9.1, display: '9.1' }, volume: { real: 2.5, display: '2.5' } };
    engine.touches.length = 0;
    const r = await logic.apply(session, slot, 'prefx', 'big_fuzz', saved, 'Pedal Preset: Wall');
    await engine.settled();
    expect(r).toEqual({ written: ['sustain', 'volume'], missing: [], refused: [] });
    expect(engine.value(`${slot.path}/controls/prefx_big_fuzz_sustain`, 'real_value')).toBe(9.1);
    expect(engine.value(`${slot.path}/controls/prefx_big_fuzz_volume`, 'real_value')).toBe(2.5);
    expect(engine.value(`${slot.path}/controls/postfx_big_fuzz_sustain`, 'real_value')).toBe(6.7);
    expect(engine.transactions).toEqual(['begin', 'commit']);
    expect(engine.touches.filter((t) => t.endsWith(':on')).length).toBe(2);
    expect(engine.touches.filter((t) => t.endsWith(':off')).length).toBe(2);
  });

  it('applies a preset saved on the other side, and reports knobs this Paradise lacks', async () => {
    const { engine, session, slot } = await connected();
    const saved = { speed: { real: 2.2, display: '2.2' }, wobble: { real: 1, display: '1' } };
    const r = await logic.apply(session, slot, 'prefx', 'trem_65', saved);
    await engine.settled();
    expect(r).toEqual({ written: ['speed'], missing: ['wobble'], refused: [] });
    expect(engine.value(`${slot.path}/controls/prefx_trem_65_speed`, 'real_value')).toBe(2.2);
  });

  it('makes no undo step when nothing differs', async () => {
    const { engine, session, slot } = await connected();
    const r = await logic.apply(session, slot, 'prefx', 'big_fuzz', logic.capture(slot, 'prefx', 'big_fuzz'));
    await engine.settled();
    expect(r.written).toEqual([]);
    expect(engine.transactions).toEqual([]);
  });
});

describe('the amp and the cab', () => {
  it("captures an amp model's own knobs and the amp output, and not another model's", async () => {
    const { slot } = await connected();
    const v = logic.capture(slot, 'amp', 'lion');
    expect(Object.keys(v).sort()).toEqual(['amp_output', 'bass', 'middle', 'treble', 'volume_1']);
    expect(logic.summary({ bass: v.bass, amp_output: v.amp_output })).toBe('Bass 5 · Amp Output 0.0 dB');
    expect(logic.knobIds(slot, 'amp', 'ruby')).toEqual(['ruby_bass', 'amp_output']);
  });

  it('loads an amp preset onto that model, as one undo step', async () => {
    const { engine, session, slot } = await connected();
    const saved = { ...logic.capture(slot, 'amp', 'lion'), bass: { real: 8, display: '8' }, amp_output: { real: -3, display: '-3.0 dB' } };
    const r = await logic.apply(session, slot, 'amp', 'lion', saved, 'Amp Preset: Crunch');
    await engine.settled();
    expect(r).toEqual({ written: ['bass', 'amp_output'], missing: [], refused: [] });
    const v = (id) => engine.value(`${slot.path}/controls/${id}`, 'real_value');
    expect([v('lion_bass'), v('amp_output'), v('ruby_bass'), v('amp')]).toEqual([8, -3, 3, 2]);
    expect(engine.transactions).toEqual(['begin', 'commit']);
  });

  it('captures and loads the cab: cab and mic, room and room type', async () => {
    const { engine, session, slot } = await connected();
    const v = logic.capture(slot, 'cab', 'cab_20');
    expect(v).toEqual({ cab_and_mic: { real: 20, display: '4x12 UK V30' }, room: { real: 40, display: '40 %' }, room_type: { real: 3, display: 'Large Warm' } });
    expect(logic.summary(v)).toBe('Cab 4x12 UK V30 · Room 40 % · Room Type Large Warm');
    expect(logic.cabSummary(v)).toBe('4x12 UK V30 · Room 40 %, Large Warm');
    expect(logic.cabSummary({ cab_and_mic: v.cab_and_mic, room: v.room })).toBe('4x12 UK V30 · Room 40 %');
    expect(logic.cabSummary(v, { cab: false })).toBe('Room 40 %, Large Warm');
    const r = await logic.apply(session, slot, 'cab', 'cab_20', { cab_and_mic: { real: 40, display: '4x12 UK JB Split' }, room: { real: 10, display: '10 %' }, room_type: { real: 3, display: 'Large Warm' } }, 'Cab Preset: Tight');
    await engine.settled();
    expect(r).toEqual({ written: ['cab_and_mic', 'room'], missing: [], refused: [] });
    expect(engine.value(`${slot.path}/controls/cab_and_mic`, 'real_value')).toBe(40);
  });

  it('reads a cab preset saved on Paradise 2 as matching on v1, which has no Room Type', async () => {
    const { engine, session, slot } = await connected({ v1: true });
    const saved = { cab_and_mic: { real: 20, display: '4x12 UK V30' }, room: { real: 70, display: '70 %' }, room_type: { real: 1, display: 'Small' } };
    const r = await logic.apply(session, slot, 'cab', 'cab_20', saved);
    await engine.settled();
    await luna_settle(slot);
    expect(r).toEqual({ written: ['room'], missing: ['room_type'], refused: [] });
    expect(logic.sameValues(logic.capture(slot, 'cab', 'cab_20'), saved)).toBe(true);
    expect(logic.sameValues({}, saved)).toBe(false);
  });

  it('keeps amp and cab presets apart from pedal presets, by model, through storage and sharing', () => {
    const lion = { bass: { real: 5, display: '5' }, amp_output: { real: 0, display: '0.0 dB' } };
    const cab = { cab_and_mic: { real: 20, display: '4x12 UK V30' }, room: { real: 40, display: '40 %' } };
    const otherCab = { cab_and_mic: { real: 3, display: '4x10 S-Verb' }, room: { real: 40, display: '40 %' } };
    let lib = logic.emptyLibrary();
    let a; let b; let c;
    [lib, a] = logic.addPreset(lib, { pedal: 'lion', side: 'amp', name: '', values: lion, amp: 'Lion' });
    [lib, b] = logic.addPreset(lib, { pedal: 'lion', side: 'amp', name: '', values: lion, amp: 'Lion' });
    [lib, c] = logic.addPreset(lib, { pedal: 'cab_20', side: 'cab', name: '', values: cab, amp: 'Lion' });
    [lib] = logic.addPreset(lib, { pedal: 'cab_3', side: 'cab', name: 'Same room', values: otherCab });
    [lib] = logic.addPreset(lib, { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values: { sustain: { real: 1, display: '1' } } });
    expect([a.name, b.name, c.name]).toEqual(['Lion amp', 'Lion amp 2', '4x12 UK V30']);
    expect(logic.presetsFor(lib, 'lion', 'amp').map((p) => p.id)).toEqual([a.id, b.id]);
    expect(logic.presetsFor(lib, 'lion', 'prefx')).toEqual([]);
    // Each cab has its own presets: another cab with the same room is another cab, not an edit.
    expect(logic.presetsFor(lib, 'cab_20', 'cab').map((p) => p.id)).toEqual([c.id]);
    expect(logic.matching(lib, 'cab_3', otherCab, 'cab')?.name).toBe('Same room');
    expect(logic.matching(lib, 'lion', { ...lion }, 'amp')?.id).toBe(a.id);
    expect(logic.parseLibrary(JSON.stringify(lib))).toEqual(lib);
    const { presets } = logic.readShared(logic.shareText([a, c]));
    expect(presets.map((p) => [p.side, p.pedal])).toEqual([['amp', 'lion'], ['cab', 'cab_20']]);
    const [, added, skipped] = logic.importPresets(lib, presets);
    expect([added, skipped]).toEqual([0, 2]);
  });

  it("files a cab preset from the first 0.1.18 under its own cab", () => {
    const old = { id: 'p1', pedal: 'cab', side: 'cab', name: 'Big room', values: { cab_and_mic: { real: 20, display: '4x12 UK V30' }, room: { real: 65, display: '65 %' } } };
    const lib = logic.parseLibrary(JSON.stringify({ version: 1, presets: [old], boards: [] }));
    expect(lib.presets[0].pedal).toBe('cab_20');
    expect(lib.combos).toEqual([]);
  });
});

describe('combos: the amp and cab together', () => {
  it('captures the amp model, its knobs and output, the cab and room, and recognises it', async () => {
    const { slot } = await connected();
    const now = logic.captureCombo(slot);
    expect(now.ampSel).toBe(2);
    expect(now.ampKey).toBe('lion');
    expect(Object.keys(now.ampValues).sort()).toEqual(['amp_output', 'bass', 'middle', 'treble', 'volume_1']);
    expect(Object.keys(now.cabValues).sort()).toEqual(['cab_and_mic', 'room', 'room_type']);
    const [lib, c] = logic.addCombo(logic.emptyLibrary(), { name: '', ...now });
    expect(c.name).toBe('Lion · 4x12 UK V30');
    expect(logic.matchingCombo(lib, now)?.id).toBe(c.id);
    expect(logic.matchingCombo(lib, { ...now, ampSel: 3 })).toBeUndefined();
    expect(logic.matchingCombo(lib, { ...now, cabValues: { ...now.cabValues, room: { real: 41 } } })).toBeUndefined();
  });

  it('loads a combo: amp model, all its knobs, the cab and room, as one undo step', async () => {
    const { engine, session, slot } = await connected();
    const combo = {
      name: 'Ruby Twin', ampSel: 3, ampKey: 'ruby', ampName: 'Ruby',
      ampValues: { bass: { real: 3, display: '3' }, amp_output: { real: 2, display: '2.0 dB' } },
      cabValues: { cab_and_mic: { real: 32, display: '2x12 Twin Classic' }, room: { real: 20, display: '20 %' }, room_type: { real: 3, display: 'Large Warm' } },
    };
    const r = await logic.applyCombo(session, slot, combo, 'Combo: Ruby Twin');
    await engine.settled();
    const v = (id) => engine.value(`${slot.path}/controls/${id}`, 'real_value');
    expect([v('amp'), v('ruby_bass'), v('amp_output'), v('cab_and_mic'), v('room'), v('room_type')]).toEqual([3, 3, 2, 32, 20, 3]);
    expect(r).toMatchObject({ missing: [], ampLeft: null, cabLeft: null });
    expect(engine.transactions).toEqual(['begin', 'commit']);
  });

  it('on Paradise 1, leaves out a Paradise 2 amp and cab and loads the rest', async () => {
    const { engine, session, slot } = await connected({ v1: true });
    engine.setValue(`${slot.path}/controls/amp`, 'discrete', true);
    engine.setValue(`${slot.path}/controls/amp`, 'real_values', [0, 1, 2, 3, 4, 5]);
    await engine.settled();
    await luna_settle(slot);
    const combo = {
      name: 'Beast Wall', ampSel: 9, ampKey: 'beast', ampName: "Beast '83",
      ampValues: { presence: { real: 3.2, display: '3.2' } },
      cabValues: { cab_and_mic: { real: 40, display: '4x12 UK JB Split' }, room: { real: 55, display: '55 %' }, room_type: { real: 2, display: 'Medium' } },
    };
    expect(logic.comboUnavailable(slot, combo)).toEqual({ amp: { name: "Beast '83", v2: true }, cab: { name: '4x12 UK JB Split', v2: true } });
    const r = await logic.applyCombo(session, slot, combo);
    await engine.settled();
    const v = (id) => engine.value(`${slot.path}/controls/${id}`, 'real_value');
    expect([v('amp'), v('cab_and_mic'), v('room')]).toEqual([2, 20, 55]);
    expect(r.missing).toEqual([]);
    expect([r.ampLeft?.name, r.cabLeft?.name]).toEqual(["Beast '83", '4x12 UK JB Split']);
  });

  it('keeps combos through storage, renames, updates, shares and imports them', async () => {
    const { slot } = await connected();
    let [lib, c] = logic.addCombo(logic.emptyLibrary(), { name: 'Crunch', notes: 'Bridge pickup', ...logic.captureCombo(slot) });
    expect(logic.parseLibrary(JSON.stringify(lib))).toEqual(lib);
    lib = logic.renameCombo(lib, c.id, 'Big Crunch');
    lib = logic.updateCombo(lib, c.id, { ...logic.captureCombo(slot), ampName: 'Lion (updated)' });
    expect(lib.combos[0]).toMatchObject({ name: 'Big Crunch', ampName: 'Lion (updated)', notes: 'Bridge pickup' });
    const text = logic.shareText([], [], lib.combos);
    expect(text.split('\n')[0]).toContain('1 combo');
    const { combos } = logic.readShared(text);
    expect(logic.importCombos(lib, combos).slice(1)).toEqual([0, 1]);
    const [lib2, added] = logic.importCombos(logic.emptyLibrary(), combos);
    expect([added, lib2.combos[0].name, lib2.combos[0].notes]).toEqual([1, 'Big Crunch', 'Bridge pickup']);
    expect(logic.deletePreset(lib, c.id).combos).toEqual([]);
  });
});

describe('Everything: the whole of Paradise in one preset', () => {
  const v = (engine, slot) => (id) => engine.value(`${slot.path}/controls/${id}`, 'real_value');

  it('captures both boards, the combo and the rig-wide controls, and recognises them', async () => {
    const { slot } = await connected();
    const now = logic.captureRig(slot);
    expect(now.prefx.map((s) => s.sel)).toEqual([1, 0, 0, 0, 23]);
    expect(now.postfx.map((s) => s.sel)).toEqual([12, 0, 0, 0, 0]);
    expect(now.combo.ampKey).toBe('lion');
    expect(Object.keys(now.extras).sort()).toEqual(['amp_power', 'gate_enable', 'gate_position', 'gate_threshold', 'output', 'postfx_power', 'prefx_output', 'prefx_power']);
    const [lib, r] = logic.addRig(logic.emptyLibrary(), { name: '', ...now });
    expect(r.name).toBe('Lion · 4x12 UK V30');
    expect(logic.rigSummary(r)).toBe('Lion · 4x12 UK V30 · 2 pedals before, 1 after');
    expect(logic.matchingRig(lib, now)?.id).toBe(r.id);
    expect(logic.matchingRig(lib, { ...now, extras: { ...now.extras, gate_enable: { real: true } } })).toBeUndefined();
    expect(logic.matchingRig(lib, { ...now, combo: { ...now.combo, ampSel: 3 } })).toBeUndefined();
    const moved = now.postfx.map((s) => ({ ...s }));
    moved[0] = { ...moved[0], on: false };
    expect(logic.matchingRig(lib, { ...now, postfx: moved })).toBeUndefined();
  });

  it('loads pedals on both sides, the amp and cab, the gate and the output, as one undo step', async () => {
    const { engine, session, slot } = await connected();
    const saved = logic.captureRig(slot);
    const rig = {
      ...saved,
      prefx: saved.prefx.map((s) => (s.n === 1 ? { ...s, on: false, values: { ...s.values, sustain: { real: 9, display: '9' } } } : s)),
      postfx: saved.postfx.map((s) => (s.n === 2 ? { n: 2, sel: 1, pedal: 'big_fuzz', name: 'Big Fuzz', on: true, values: { tone: { real: 2, display: '2' } } } : s)),
      combo: { ...saved.combo, ampSel: 3, ampKey: 'ruby', ampName: 'Ruby', ampValues: { bass: { real: 8, display: '8' } }, cabValues: { ...saved.combo.cabValues, room: { real: 70, display: '70 %' } } },
      extras: { ...saved.extras, gate_enable: { real: true, display: 'On' }, output: { real: -3, display: '-3.0 dB' } },
    };
    const r = await logic.applyRig(session, slot, rig, 'Everything: Night');
    await engine.settled();
    const at = v(engine, slot);
    expect([at('prefx_1_power'), at('prefx_big_fuzz_sustain')]).toEqual([false, 9]);
    expect([at('postfx_2'), at('postfx_big_fuzz_tone')]).toEqual([1, 2]);
    expect([at('amp'), at('ruby_bass'), at('room')]).toEqual([3, 8, 70]);
    expect([at('gate_enable'), at('output')]).toEqual([true, -3]);
    expect(r).toMatchObject({ missing: [], unavailable: { prefx: [], postfx: [] }, ampLeft: null, cabLeft: null });
    expect(engine.transactions).toEqual(['begin', 'commit']);
  });

  it('loads a Paradise 2 Everything preset on Paradise 1: what v1 has, and says what it left', async () => {
    const { engine, session, slot } = await connected({ v1: true });
    const step = (id, n) => {
      engine.setValue(`${slot.path}/controls/${id}`, 'discrete', true);
      engine.setValue(`${slot.path}/controls/${id}`, 'real_values', Array.from({ length: n }, (_, i) => i));
    };
    for (let n = 1; n <= 5; n++) { step(`prefx_${n}`, 27); step(`postfx_${n}`, 27); }
    step('amp', 6);
    await engine.settled();
    await luna_settle(slot);
    const empty = (n) => ({ n, sel: 0, pedal: null, on: true, values: {} });
    const rig = {
      name: 'Shimmer Beast',
      prefx: [{ n: 1, sel: 1, pedal: 'big_fuzz', name: 'Big Fuzz', on: true, values: { sustain: { real: 3, display: '3' } } }, empty(2), empty(3), empty(4), empty(5)],
      postfx: [{ n: 1, sel: 31, pedal: 'shimmer_reverb', name: 'Shimmer Reverb', on: true, values: { mix: { real: 51, display: '51' } } }, empty(2), empty(3), empty(4), empty(5)],
      combo: { ampSel: 9, ampKey: 'beast', ampName: "Beast '83", ampValues: { presence: { real: 3.2, display: '3.2' } }, cabValues: { cab_and_mic: { real: 17, display: '1x12 Tweed Blu15' }, room: { real: 80, display: '80 %' }, room_type: { real: 2, display: 'Medium' } } },
      extras: { gate_enable: { real: true, display: 'On' }, gate_position: { real: 0, display: 'Pre' }, output: { real: 2, display: '2.0 dB' } },
    };
    expect(logic.isRig(rig)).toBe(true);
    expect(logic.rigUnavailable(slot, rig)).toEqual([{ n: 1, name: 'Shimmer Reverb', v2: true }, { name: "Beast '83", v2: true }]);
    const r = await logic.applyRig(session, slot, rig, 'Everything: Shimmer Beast');
    await engine.settled();
    await luna_settle(slot);
    const at = v(engine, slot);
    expect([at('prefx_1'), at('prefx_big_fuzz_sustain'), at('prefx_5')]).toEqual([1, 3, 0]);
    expect(at('postfx_1')).toBe(0);                      // the Shimmer Reverb's slot left empty
    expect([at('amp'), at('cab_and_mic'), at('room')]).toEqual([2, 17, 80]);   // the Beast left out, the cab ported
    expect([at('gate_enable'), at('output')]).toEqual([true, 2]);
    expect(r.missing).toEqual([]);                       // no gate position and no room type on v1: skipped quietly
    expect([r.unavailable.postfx.map((u) => u.name), r.ampLeft?.name, r.cabLeft]).toEqual([['Shimmer Reverb'], "Beast '83", null]);
    expect(engine.transactions).toEqual(['begin', 'commit']);
  });

  it('keeps Everything presets through storage, notes, renames, updates, shares and imports them', async () => {
    const { slot } = await connected();
    let [lib, r] = logic.addRig(logic.emptyLibrary(), { name: 'Night', notes: 'Neck pickup', ...logic.captureRig(slot) });
    expect(logic.parseLibrary(JSON.stringify(lib))).toEqual(lib);
    lib = logic.renameRig(lib, r.id, 'Late Night');
    lib = logic.setNotes(lib, r.id, 'Bridge pickup');
    const changed = logic.captureRig(slot);
    changed.extras = { ...changed.extras, output: { real: -6, display: '-6.0 dB' } };
    lib = logic.updateRig(lib, r.id, changed);
    expect(lib.rigs[0]).toMatchObject({ name: 'Late Night', notes: 'Bridge pickup' });
    expect(lib.rigs[0].extras.output.real).toBe(-6);
    const text = logic.shareText([], [], [], lib.rigs);
    expect(text.split('\n')[0]).toContain('1 Everything preset');
    const { rigs } = logic.readShared(text);
    expect(logic.importRigs(lib, rigs).slice(1)).toEqual([0, 1]);
    const [lib2, added] = logic.importRigs(logic.emptyLibrary(), rigs);
    expect([added, lib2.rigs[0].name, lib2.rigs[0].notes]).toEqual([1, 'Late Night', 'Bridge pickup']);
    expect(logic.deletePreset(lib, r.id).rigs).toEqual([]);
  });

  it('skips a value Paradise refuses and loads the rest, but stops if the session is gone', async () => {
    const { engine, session, slot } = await connected();
    const saved = logic.captureRig(slot);
    const rig = {
      ...saved,
      prefx: saved.prefx.map((s) => (s.n === 1 ? { ...s, values: { ...s.values, sustain: { real: 9, display: '9.0' }, tone: { real: 2, display: '2.0' } } } : s)),
      combo: { ...saved.combo, cabValues: { ...saved.combo.cabValues, room: { real: 70, display: '70 %' } } },
      extras: { ...saved.extras, output: { real: -3, display: '-3.0 dB' } },
    };
    // As LUNA did on 12/7 for a 224 Reverb's Bass Reverb Time: invalid_value for one knob.
    const sustain = slot.controls.byId('prefx_big_fuzz_sustain');
    const realSet = sustain.real.set.bind(sustain.real);
    sustain.real.set = (x) => (x === 9 ? Promise.reject(Object.assign(new Error('invalid'), { code: 'uasrv.invalid_value' })) : realSet(x));
    const r = await logic.applyRig(session, slot, rig, 'Everything: Night');
    await engine.settled();
    const at = v(engine, slot);
    expect([at('prefx_big_fuzz_sustain'), at('prefx_big_fuzz_tone'), at('room'), at('output')]).toEqual([6.7, 2, 70, -3]);
    expect(r.refused).toEqual([{ id: 'prefx_big_fuzz_sustain', what: 'Big Fuzz Sustain', display: '9.0' }]);
    expect(engine.transactions).toEqual(['begin', 'commit']);
    // Any other refusal (the session closed under it) still stops the load.
    sustain.real.set = () => Promise.reject(Object.assign(new Error('gone'), { code: 'uasrv.invalid_object' }));
    await expect(logic.applyRig(session, slot, { ...rig, prefx: rig.prefx.map((s) => (s.n === 1 ? { ...s, values: { sustain: { real: 1, display: '1.0' } } } : s)) })).rejects.toThrow('uasrv.invalid_object');
  });

  it('recognises on Paradise 1 an Everything preset saved there by Paradise 2 (room type and gate position aside)', async () => {
    const { slot } = await connected({ v1: true });
    const now = logic.captureRig(slot);
    const fromV2 = { ...now, combo: { ...now.combo, cabValues: { ...now.combo.cabValues, room_type: { real: 3, display: 'Large Warm' } } }, extras: { ...now.extras, gate_position: { real: 1, display: 'Post' } } };
    const [lib, r] = logic.addRig(logic.emptyLibrary(), { name: 'From v2', ...fromV2 });
    expect(logic.matchingRig(lib, now)?.id).toBe(r.id);
  });
});

describe('the library', () => {
  const values = { sustain: { real: 6.7, display: '6.7' }, tone: { real: 4.5, display: '4.5' } };

  it('adds, names uniquely, sorts, renames, updates and deletes', () => {
    let lib = logic.emptyLibrary();
    let a; let b; let c;
    [lib, a] = logic.addPreset(lib, { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values, amp: 'Lion' });
    [lib, b] = logic.addPreset(lib, { pedal: 'big_fuzz', side: 'prefx', name: 'wall', values, amp: 'Lion' });
    [lib, c] = logic.addPreset(lib, { pedal: 'big_fuzz', side: 'prefx', name: 'Air', values, amp: 'Ruby' });
    expect(b.name).toBe('wall 2');
    expect(logic.presetsFor(lib, 'big_fuzz').map((p) => p.name)).toEqual(['Air', 'Wall', 'wall 2']);
    lib = logic.renamePreset(lib, c.id, 'Wall');
    expect(lib.presets.find((p) => p.id === c.id).name).toBe('Wall 3');
    lib = logic.updatePreset(lib, a.id, { values: { sustain: { real: 1, display: '1' } }, amp: 'Dream' });
    expect(lib.presets.find((p) => p.id === a.id)).toMatchObject({ amp: 'Dream', values: { sustain: { real: 1 } } });
    lib = logic.deletePreset(lib, b.id);
    expect(lib.presets.map((p) => p.id)).toEqual([a.id, c.id]);
  });

  it('recognises the preset a pedal is on', () => {
    let [lib, a] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values });
    expect(logic.matching(lib, 'big_fuzz', { ...values, volume: { real: 3 } })?.id).toBe(a.id);
    expect(logic.matching(lib, 'big_fuzz', { ...values, tone: { real: 4.6 } })).toBeUndefined();
  });

  it('survives a round trip through storage text, and drops junk', () => {
    const [lib] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values });
    expect(logic.parseLibrary(JSON.stringify(lib))).toEqual(lib);
    expect(logic.parseLibrary('not json')).toEqual(logic.emptyLibrary());
    expect(logic.parseLibrary(JSON.stringify({ presets: [{ pedal: 'x' }] })).presets).toEqual([]);
  });
});

describe('sharing', () => {
  const values = { sustain: { real: 6.7, display: '6.7' } };

  it('turns presets into text and back, skipping ones already in the library', () => {
    let [lib, a] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values, amp: 'Lion' });
    const text = `Here you go: ${logic.shareText([a])} enjoy`;
    const { presets } = logic.readShared(text);
    expect(presets).toEqual([{ pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values, notes: '', amp: 'Lion', plugin: null }]);
    const [lib2, added, skipped] = logic.importPresets(lib, presets);
    expect([added, skipped]).toEqual([0, 1]);
    const other = [{ ...presets[0], values: { sustain: { real: 2, display: '2' } } }];
    const [lib3, added3] = logic.importPresets(lib2, other);
    expect(added3).toBe(1);
    expect(logic.presetsFor(lib3, 'big_fuzz').map((p) => p.name)).toEqual(['Wall', 'Wall 2']);
  });

  it('starts the text with a plain line saying what it is, and reads it back with or without it', () => {
    const [, a] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Wall {loud}', values });
    const [, b] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Soft', values });
    const board = { side: 'postfx', name: 'Verbs', slots: [{ n: 1, sel: 0, pedal: null, on: true, values: {} }], notes: '', amp: 'Lion' };
    const text = logic.shareText([a, b], [board]);
    expect(text.split('\n')[0]).toBe('Pedal Presets for Paradise Guitar Studio: 2 presets, 1 board. Paste all of this into the Sharing box in Pedal Presets and press Add.');
    expect(logic.shareText([a]).split('\n')[0]).toContain(': 1 preset. Paste');
    const back = logic.readShared(text);
    expect(back.presets.map((p) => p.name)).toEqual(['Wall {loud}', 'Soft']);
    expect(back.boards.map((x) => x.name)).toEqual(['Verbs']);
    expect(logic.readShared(text.split('\n')[1]).presets.length).toBe(2);   // text copied before the line existed
  });

  it('says so when the text is not shared presets', () => {
    expect(logic.readShared('hello')).toEqual({ error: "That isn't shared Pedal Presets text." });
    expect(logic.readShared('{"pedalPresets":1,"presets":[{"name":"x"}]}')).toEqual({ error: 'No presets found in that text.' });
  });
});

describe('boards', () => {
  it('captures one side as a board and recognises it', async () => {
    const { slot } = await connected();
    const board = logic.captureBoard(slot, 'prefx');
    expect(board.map((s) => [s.n, s.sel, s.pedal, s.on])).toEqual([
      [1, 1, 'big_fuzz', true], [2, 0, null, true], [3, 0, null, true], [4, 0, null, true], [5, 23, 'drip_spring_65_reverb', true],
    ]);
    expect(board[0].values.sustain).toEqual({ real: 6.7, display: '6.7' });
    expect(logic.boardSummary(board)).toBe("Big Fuzz · Drip Spring '65");
    expect(logic.sameBoard(board, board)).toBe(true);
    expect(logic.sameBoard(board, logic.captureBoard(slot, 'postfx'))).toBe(false);
    const [lib, b] = logic.addBoard(logic.emptyLibrary(), { side: 'prefx', name: 'Verb wall', slots: board, amp: 'Lion' });
    expect(logic.matchingBoard(lib, 'prefx', board)?.id).toBe(b.id);
    expect(logic.matchingBoard(lib, 'postfx', board)).toBeUndefined();
  });

  it('loads a board: pedals into slots, on/off and settings, as one undo step', async () => {
    const { engine, session, slot } = await connected();
    const saved = logic.captureBoard(slot, 'prefx');
    // Change the side: swap slot 1 to the Trem, turn slot 5 off, move a Drip Spring knob.
    const target = saved.map((s) => ({ ...s, values: { ...s.values } }));
    target[0] = { n: 1, sel: 12, pedal: 'trem_65', name: "Trem '65", on: true, values: { ...logic.capture(slot, 'prefx', 'trem_65'), speed: { real: 1.5, display: '1.5' } } };
    target[4] = { ...target[4], on: false, values: { ...target[4].values, mix: { real: 8, display: '8' } } };
    const r = await logic.applyBoard(session, slot, 'prefx', target, 'Pedal Board: Test');
    await engine.settled();
    await luna_settle(slot);
    expect(r.missing).toEqual([]);
    expect(engine.value(`${slot.path}/controls/prefx_1`, 'real_value')).toBe(12);
    expect(engine.value(`${slot.path}/controls/prefx_5_power`, 'real_value')).toBe(false);
    expect(engine.value(`${slot.path}/controls/prefx_trem_65_speed`, 'real_value')).toBe(1.5);
    expect(engine.value(`${slot.path}/controls/prefx_drip_spring_65_reverb_mix`, 'real_value')).toBe(8);
    expect(engine.value(`${slot.path}/controls/postfx_1`, 'real_value')).toBe(12); // the other side untouched
    expect(engine.transactions).toEqual(['begin', 'commit']);
    expect(logic.sameBoard(logic.captureBoard(slot, 'prefx'), target)).toBe(true);
  });

  it('keeps boards through storage, renames, updates, shares and imports them', () => {
    const slots = [{ n: 1, sel: 1, pedal: 'big_fuzz', name: 'Big Fuzz', on: true, values: { sustain: { real: 6.7, display: '6.7' } } }];
    let [lib, b] = logic.addBoard(logic.emptyLibrary(), { side: 'prefx', name: 'Wall', slots, amp: 'Lion', notes: 'Chorus' });
    expect(logic.parseLibrary(JSON.stringify(lib))).toEqual(lib);
    lib = logic.renameBoard(lib, b.id, 'Big wall');
    lib = logic.updateBoard(lib, b.id, { slots: [{ ...slots[0], on: false }], amp: 'Ruby' });
    expect(lib.boards[0]).toMatchObject({ name: 'Big wall', notes: 'Chorus', amp: 'Ruby' });
    expect(logic.boardSummary(lib.boards[0].slots)).toBe('Big Fuzz (off)');
    const shared = logic.readShared(logic.shareText([], lib.boards));
    expect(shared.boards[0]).toMatchObject({ side: 'prefx', name: 'Big wall', notes: 'Chorus' });
    const [, added, skipped] = logic.importBoards(lib, shared.boards);
    expect([added, skipped]).toEqual([0, 1]);
    const [lib2, added2] = logic.importBoards(logic.emptyLibrary(), shared.boards);
    expect(added2).toBe(1);
    expect(logic.boardsFor(lib2, 'prefx')[0].name).toBe('Big wall');
    expect(logic.deletePreset(lib2, lib2.boards[0].id).boards).toEqual([]);
  });

  it('reads a library saved before boards existed', () => {
    expect(logic.parseLibrary(JSON.stringify({ version: 1, presets: [] }))).toEqual(logic.emptyLibrary());
  });
});

async function luna_settle(slot) {
  await new Promise((r) => setTimeout(r, 20));
  return slot;
}

describe('notes', () => {
  const values = { sustain: { real: 6.7, display: '6.7' } };

  it('saves notes with a preset, keeps them on update unless new ones are given, and edits them', () => {
    let [lib, a] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values, notes: '  Bridge pickup, chorus of Shake Ya Booty\nroll tone back  ' });
    expect(a.notes).toBe('Bridge pickup, chorus of Shake Ya Booty\nroll tone back');
    expect(logic.notesLine(a)).toBe('Bridge pickup, chorus of Shake Ya Booty');
    lib = logic.updatePreset(lib, a.id, { values: { sustain: { real: 7, display: '7' } } });
    expect(lib.presets[0].notes).toBe(a.notes);
    lib = logic.updatePreset(lib, a.id, { values, notes: 'Neck pickup now' });
    expect(lib.presets[0].notes).toBe('Neck pickup now');
    lib = logic.setNotes(lib, a.id, '');
    expect(lib.presets[0].notes).toBe('');
    expect(logic.notesLine(lib.presets[0])).toBe('');
  });

  it('shares notes, and reads presets saved before notes existed', () => {
    const [, a] = logic.addPreset(logic.emptyLibrary(), { pedal: 'big_fuzz', side: 'prefx', name: 'Wall', values, notes: 'For the bridge' });
    expect(logic.readShared(logic.shareText([a])).presets[0].notes).toBe('For the bridge');
    const old = { pedal: 'big_fuzz', side: 'prefx', name: 'Old', values };
    expect(logic.isPreset(old)).toBe(true);
    expect(logic.notesLine(old)).toBe('');
  });
});

describe('the SDK copy of the session (indexStore)', () => {
  it('holds what the SDK holds, forgets only the removed part, and leaves out warp markers', async () => {
    const engine = new Luna.MockEngine();
    engine.addSession('s', { name: 'Demo', tracks: ['Gtr'], packageUid: 'pkg' });
    const clip = (id, warps = 0) => {
      engine.addNode(`/sessions/s/playlists/pl/clips/${id}`, { properties: { uid: id, start: 0, stop: 10 } });
      for (let w = 0; w < warps; w++) engine.addNode(`/sessions/s/playlists/pl/clips/${id}/warps/${w}`, { properties: { start: w, source_start: w } });
    };
    const plugin = (fx, ids) => {
      engine.addNode(`/sessions/s/plugins/${fx}`, { properties: { plugin_id: fx } });
      for (const id of ids) engine.addNode(`/sessions/s/plugins/${fx}/controls/${id}`, { properties: { real_value: 0.5 } });
    };
    engine.addNode('/sessions/s/playlists/pl', { properties: { name: 'Comp', track_uid: 'x' } });
    clip('c1', 4); clip('c2');
    plugin('fx1', ['prefx_1', 'prefx_big_fuzz_sustain']);
    plugin('fx10', ['amp']);
    await engine.settled();
    const plain = await Luna.connect({ port_: engine.port() });
    const fast = await Luna.connect({ port_: engine.port() });
    expect(logic.indexStore(fast.store)).toBe(true);
    expect(logic.indexStore(fast.store)).toBe(true);   // once is enough
    const [a, b] = [await plain.session(), await fast.session()];
    await Promise.all([a.ready(), b.ready()]);
    for (const st of [plain.store, fast.store]) await st.load('/sessions/s/plugins', { recursive: true });
    const keys = (st, re = /./) => [...st.cells.keys()].filter((k) => re.test(k)).sort();
    const marker = /\/warps\/[^/]/;
    const same = () => {
      expect(keys(fast.store)).toEqual(keys(plain.store).filter((k) => !marker.test(k)));
      for (const m of ['childCells', 'loaded']) expect([...fast.store[m].keys()].filter((k) => !marker.test(k)).sort()).toEqual([...plain.store[m].keys()].filter((k) => !marker.test(k)).sort());
    };
    expect(keys(plain.store, marker).length).toBeGreaterThan(0);
    expect(keys(fast.store, marker)).toEqual([]);
    same();
    // A plugin taken off: nothing left under it, and its neighbour whose path starts the same stays.
    engine.removeNode('/sessions/s/plugins/fx1');
    engine.setValue('/sessions/s/plugins/fx10/controls/amp', 'real_value', 0.25);
    await engine.settled();
    await new Promise((r) => setTimeout(r, 20));
    same();
    expect(keys(fast.store, /\/plugins\/fx1\//)).toEqual([]);
    expect(keys(fast.store, /\/plugins\/fx10\//).length).toBeGreaterThan(0);
    expect(fast.store.cell('/sessions/s/plugins/fx10/controls/amp', 'real_value').value).toBe(0.25);
    expect(logic.indexStore({ cells: {} })).toBe(false);
  });
});

describe('a board saved on Paradise 2, loaded on v1', () => {
  it('loads what v1 has, leaves the Paradise 2 pedals\' slots empty, and says so', async () => {
    // v1's slot selectors step 0 to 26 (Volume); LUNA refuses 30 (Reverse Delay) with uasrv.invalid_value.
    const { engine, session, slot } = await connected({ post: [25, 0, 12, 0, 0] });
    for (let n = 1; n <= 5; n++) {
      engine.setValue(`${slot.path}/controls/postfx_${n}`, 'discrete', true);
      engine.setValue(`${slot.path}/controls/postfx_${n}`, 'real_values', Array.from({ length: 27 }, (_, i) => i));
    }
    await engine.settled();
    await luna_settle(slot);
    const verbs = [
      { n: 1, sel: 25, pedal: 'studio_eq', name: 'Studio EQ', on: false, values: {} },
      { n: 2, sel: 12, pedal: 'trem_65', name: "Trem '65", on: true, values: { speed: { real: 2.5, display: '2.5' } } },
      { n: 3, sel: 30, pedal: 'reverse_delay', name: 'Reverse Delay', on: true, values: { mix: { real: 16.5, display: '16.5' } } },
      { n: 4, sel: 31, pedal: 'shimmer_reverb', name: 'Shimmer Reverb', on: true, values: { mix: { real: 51, display: '51' } } },
      { n: 5, sel: 0, pedal: null, on: true, values: {} },
    ];
    expect(logic.unavailablePedals(slot, 'postfx', verbs).map((u) => [u.n, u.name, u.v2])).toEqual([[3, 'Reverse Delay', true], [4, 'Shimmer Reverb', true]]);
    const before = engine.value(`${slot.path}/controls/postfx_shimmer_reverb_mix`, 'real_value');
    const r = await logic.applyBoard(session, slot, 'postfx', verbs, 'Pedal Board: Verbs');
    await engine.settled();
    await luna_settle(slot);
    expect(r.unavailable.map((u) => u.name)).toEqual(['Reverse Delay', 'Shimmer Reverb']);
    const v = (id) => engine.value(`${slot.path}/controls/${id}`, 'real_value');
    expect([1, 2, 3, 4, 5].map((n) => v(`postfx_${n}`))).toEqual([25, 12, 0, 0, 0]);   // 30 and 31 never written
    expect(v('postfx_1_power')).toBe(false);
    expect(v('postfx_trem_65_speed')).toBe(2.5);
    expect(v('postfx_shimmer_reverb_mix')).toBe(before);   // a left-out pedal's settings untouched
    expect(engine.transactions).toEqual(['begin', 'commit']);
  });

  it('only takes one of a stepped control\'s own steps, and names a control LUNA refuses', async () => {
    const stepped = (steps) => ({ discrete: { value: true }, realValues: { value: steps } });
    expect(logic.accepts(stepped([0, 1, 2]), 2)).toBe(true);
    expect(logic.accepts(stepped([0, 1, 2]), 30)).toBe(false);
    expect(logic.accepts(stepped([false, true]), true)).toBe(true);
    expect(logic.accepts({ discrete: { value: false }, realValues: { value: [] } }, 1234.5)).toBe(true);
    const refused = { real: { set: () => Promise.reject(Object.assign(new Error('set /sessions/x/... invalid'), { code: 'uasrv.invalid_value' })) } };
    await expect(logic.write(refused, 30, 'slot 3')).rejects.toThrow('Paradise refused slot 3 = 30 (uasrv.invalid_value)');
  });

  it('tells one of Paradise\'s own presets loaded in LUNA from a change made to Paradise', () => {
    const at = (uid, dirty) => ({ uid, dirty });
    expect(logic.lunaPresetLoaded(undefined, at('a', false))).toBe(false);     // first look
    expect(logic.lunaPresetLoaded(at('a', false), at('b', false))).toBe(true);  // another preset
    expect(logic.lunaPresetLoaded(at('a', true), at('a', false))).toBe(true);   // the same one again
    expect(logic.lunaPresetLoaded(at('a', false), at('a', true))).toBe(false);  // a knob turned
    expect(logic.lunaPresetLoaded(at('a', true), at(null, false))).toBe(false); // no preset any more
    expect(logic.lunaPresetLoaded(at(null, false), at('a', false))).toBe(true);
  });

  it('sets a 224 Reverb knob by its position when LUNA refuses its raw number', async () => {
    // Live 12/7: the 224's Mix reads 16384 at 50 %, and LUNA refused 23101 (70.5 %) as a real value.
    const no = () => Promise.reject(Object.assign(new Error('invalid'), { code: 'uasrv.invalid_value' }));
    const knob = (id, normalizedSet) => ({ id, real: { set: no }, normalized: { set: normalizedSet } });
    const at = [];
    await logic.write(knob('prefx_reverb_224_mix', async (n) => { at.push(n); }), 23101, '224 Reverb Mix');
    await logic.write(knob('postfx_reverb_224_bass_reverb_time', async (n) => { at.push(n); }), 16384, '224 Reverb Bass Reverb Time');
    expect(at).toEqual([23101 / 32768, 0.5]);
    // Any other knob, or a position LUNA refuses too, is reported as before.
    await expect(logic.write(knob('prefx_big_fuzz_tone', async () => {}), 3, 'Big Fuzz Tone')).rejects.toThrow('Paradise refused Big Fuzz Tone = 3 (uasrv.invalid_value)');
    await expect(logic.write(knob('prefx_reverb_224_mix', no), 23101, '224 Reverb Mix')).rejects.toThrow('Paradise refused 224 Reverb Mix = 23101');
  });

  it('writes every 224 Reverb knob after a change of program, which resets them', async () => {
    const { engine, session, slot } = await connected({ pre: [14, 0, 0, 0, 0] });
    const ctl = (id, real) => engine.addControl(`${slot.path}/controls/prefx_reverb_224_${id}`, 'parameter', {
      discrete: false, value: real, real, str: String(real), automatable: true, normalized: 0.5 });
    // Paradise lists the knobs before the program; RoomA's own settings are on them already.
    ctl('bass_reverb_time', 10240); ctl('mix', 16384); ctl('program', 1);
    await engine.settled();
    const values = { bass_reverb_time: { real: 16384, display: ' 3.0 s' }, mix: { real: 16384, display: '50.0%' }, program: { real: 0, display: 'RoomA' } };
    const r = await logic.apply(session, slot, 'prefx', 'reverb_224', values);
    expect(r.written).toEqual(['program', 'bass_reverb_time', 'mix']);   // mix too, though it matched
    // With the program already right, only what differs.
    await engine.settled();
    engine.setValue(`${slot.path}/controls/prefx_reverb_224_bass_reverb_time`, 'real_value', 10240);
    await engine.settled();
    expect((await logic.apply(session, slot, 'prefx', 'reverb_224', values)).written).toEqual(['bass_reverb_time']);
    // A board does the same.
    engine.setValue(`${slot.path}/controls/prefx_reverb_224_program`, 'real_value', 1);
    await engine.settled();
    const plan = logic.planBoard(slot, 'prefx', [{ n: 1, sel: 14, pedal: 'reverb_224', on: true, values }]);
    expect(plan.writes.map(([, , what]) => what)).toEqual(['224 Reverb Program', '224 Reverb Bass Reverb Time', '224 Reverb Mix']);
  });
});

describe("the library's home: LUNA's preferences", () => {
  const p = (id, name = id) => ({ id, pedal: 'big_fuzz', side: 'prefx', name, values: { sustain: { real: 5, display: '5.0' } } });
  const lib = (...presets) => ({ ...logic.emptyLibrary(), presets });

  it('reads what LUNA holds, as an object or as text, and nothing as null', () => {
    expect(logic.libraryFrom(undefined)).toBeNull();
    expect(logic.libraryFrom(null)).toBeNull();
    expect(logic.libraryFrom(lib(p('a'))).presets.map((x) => x.id)).toEqual(['a']);
    expect(logic.libraryFrom(JSON.stringify(lib(p('b')))).presets.map((x) => x.id)).toEqual(['b']);
    expect(logic.libraryCount({ presets: [1, 2], boards: [3], combos: [], rigs: [4] })).toBe(4);
  });

  it('merges by id, keeping what is there and adding only what is missing', () => {
    const [m, added] = logic.mergeLibraries(lib(p('a', 'Mine')), lib(p('a', 'Old name'), p('b')));
    expect(m.presets.map((x) => [x.id, x.name])).toEqual([['a', 'Mine'], ['b', 'b']]);
    expect(added).toBe(1);
  });

  it("first connect with nothing in LUNA: this install's library goes to LUNA", () => {
    expect(logic.startingLibrary(null, lib(p('a')), false)).toEqual({ library: lib(p('a')), write: true });
    expect(logic.startingLibrary(null, lib(), false)).toEqual({ library: lib(), write: false });
  });

  it('after an update (new install, empty page storage), the library comes from LUNA', () => {
    expect(logic.startingLibrary(lib(p('a'), p('b')), lib(), false)).toEqual({ library: lib(p('a'), p('b')), write: false });
  });

  it("an install's own presets from before are added once, and a later delete stays deleted", () => {
    const first = logic.startingLibrary(lib(p('a')), lib(p('a'), p('old')), false);
    expect(first.library.presets.map((x) => x.id)).toEqual(['a', 'old']);
    expect(first.write).toBe(true);
    // Moved already: 'old' was deleted since, so the page's stale copy must not bring it back.
    expect(logic.startingLibrary(lib(p('a')), lib(p('a'), p('old')), true)).toEqual({ library: lib(p('a')), write: false });
  });

  it('keeps the copy changed last when two copies hold the same item', () => {
    const old = { ...p('a', 'Crunch'), updated: '2026-12-01T10:00:00.000Z' };
    const newer = { ...p('a', 'Crunch, darker'), updated: '2026-12-05T10:00:00.000Z' };
    expect(logic.mergeLibraries(lib(old), lib(newer))[0].presets[0].name).toBe('Crunch, darker');
    expect(logic.mergeLibraries(lib(newer), lib(old))[0].presets[0].name).toBe('Crunch, darker');
  });

  it('a rename or a notes edit counts as a change; a delete is remembered and wins over an older copy', () => {
    let l = lib({ ...p('a', 'One'), updated: '2026-01-01T00:00:00.000Z' }, { ...p('b', 'Two'), updated: '2026-01-01T00:00:00.000Z' });
    l = logic.renamePreset(l, 'a', 'Uno');
    l = logic.setNotes(l, 'b', 'verse');
    expect(Date.parse(l.presets[0].updated)).toBeGreaterThan(Date.parse('2026-06-01'));
    expect(Date.parse(l.presets[1].updated)).toBeGreaterThan(Date.parse('2026-06-01'));
    const before = lib({ ...p('c'), updated: '2026-01-01T00:00:00.000Z' }, ...l.presets);
    const after = logic.deletePreset(before, 'c');
    expect(after.deleted.map((d) => d.id)).toEqual(['c']);
    // An older copy (from before the delete) brings everything else, but not 'c'.
    const [merged] = logic.mergeLibraries(after, before);
    expect(merged.presets.map((x) => x.id).sort()).toEqual(['a', 'b']);
    expect(logic.parseLibrary(JSON.stringify(after)).deleted.map((d) => d.id)).toEqual(['c']);
  });

  it("keeps a whole library in LUNA's preferences and reads it back (mock engine)", async () => {
    const engine = new Luna.MockEngine();
    await engine.settled();
    const luna = await Luna.connect({ port_: engine.port() });
    const prefs = luna.preferences.context(logic.PREFS_CONTEXT);
    expect(await prefs.get(logic.PREFS_KEY)).toBeUndefined();
    const big = lib(...Array.from({ length: 300 }, (_, i) => p(`p${i}`, `Preset ${i}`)));
    await prefs.set(logic.PREFS_KEY, big);
    const back = logic.libraryFrom(await luna.preferences.context(logic.PREFS_CONTEXT).get(logic.PREFS_KEY));
    expect(back.presets).toHaveLength(300);
    expect(back.presets[299]).toEqual(big.presets[299]);
  });
});

describe('the session copy: a backup of the library inside each session', () => {
  const p = (id) => ({ id, pedal: 'big_fuzz', side: 'prefx', name: id, values: { sustain: { real: 5, display: '5.0' } } });
  const lib = (...presets) => ({ ...logic.emptyLibrary(), presets });

  it('offers the copies with something in them, newest first, and says what they hold', () => {
    const copies = logic.sessionCopies([
      { id: 'lib_old', value: { savedAt: '2026-12-01T10:00:00.000Z', library: lib(p('a')) } },
      { id: 'lib_empty', value: { savedAt: '2026-12-09T10:00:00.000Z', library: lib() } },
      { id: 'lib_new', value: { savedAt: '2026-12-05T10:00:00.000Z', library: lib(p('b'), p('c')) } },
      { id: 'lib_junk', value: 'nonsense' },
    ]);
    expect(copies.map((c) => c.id)).toEqual(['lib_new', 'lib_old']);
    expect(logic.libraryWords(copies[0].library)).toBe('2 presets');
    expect(logic.libraryWords({ presets: [1], boards: [1, 2], combos: [], rigs: [1] })).toBe('1 preset, 2 boards and 1 Everything preset');
  });

  it("finds what another library holds that this one doesn't, by settings rather than name", () => {
    const mine = lib(p('a'));
    const twin = { ...p('a2'), name: 'Same settings, other name' };
    const other = { ...p('b'), values: { sustain: { real: 9, display: '9.0' } } };
    expect(logic.newTo(mine, lib(twin))).toBeNull();
    expect(logic.newTo(mine, lib(twin, other)).presets.map((x) => x.id)).toEqual(['b']);
  });

  it('offers every other library with something new, skips its own, and steps through them in order', () => {
    const v = (id, n) => ({ ...p(id), values: { sustain: { real: n, display: `${n}.0` } } });
    const mine = lib(v('a', 1));
    const copies = [
      { id: 'lib_mine', savedAt: '2026-12-09', library: lib(v('a', 1), v('z', 9)) },
      { id: 'lib_x', savedAt: '2026-12-08', library: lib(v('a2', 1), v('b', 2)) },
      { id: 'lib_had', savedAt: '2026-12-07', library: lib(v('a3', 1)) },
      { id: 'lib_y', savedAt: '2026-12-06', library: lib(v('c', 3), v('d', 4)) },
    ];
    const offers = logic.offers(copies, mine, 'lib_mine');
    expect(offers.map((o) => o.id)).toEqual(['lib_x', 'lib_y']);
    expect(offers[0].fresh.presets.map((x) => x.id)).toEqual(['b']);
    expect(offers[1].fresh.presets.map((x) => x.id)).toEqual(['c', 'd']);
    // After a reset the library is empty and has no id yet: every copy is offered, whole.
    expect(logic.offers(copies, lib(), null).map((o) => o.id)).toEqual(['lib_mine', 'lib_x', 'lib_had', 'lib_y']);
    // Next library: x -> y -> back to x; from a library no longer offered (all kept), the next one after it.
    expect(logic.nextOffer(offers, copies, 'lib_x')).toBe(1);
    expect(logic.nextOffer(offers, copies, 'lib_y')).toBe(0);
    expect(logic.nextOffer(offers, copies, 'lib_had')).toBe(1);
    expect(logic.nextOffer([], copies, 'lib_x')).toBe(-1);
  });

  it('tells which items a library already has, and keeps all the rest at once', () => {
    const v = (id, n) => ({ ...p(id), values: { sustain: { real: n, display: `${n}.0` } } });
    const mine = lib(v('a', 1));
    expect(logic.hasItem(mine, v('a2', 1), 'preset')).toBe(true);
    expect(logic.hasItem(mine, v('b', 2), 'preset')).toBe(false);
    const [kept, added] = logic.keepAll(mine, { presets: [v('a2', 1), v('b', 2), v('c', 3)], boards: [], combos: [], rigs: [] });
    expect(added).toBe(2);
    expect(kept.presets.map((x) => x.values.sustain.real)).toEqual([1, 2, 3]);
    expect(logic.hasItem(kept, v('b', 2), 'preset')).toBe(true);
  });

  it('keeps one record per library in a session, side by side, and reads a whole library back (mock engine)', async () => {
    const engine = new Luna.MockEngine();
    engine.addSession('abc', { name: 'Demo', tracks: ['Guitar'] });
    await engine.settled();
    const luna = await Luna.connect({ port_: engine.port() });
    const session = await luna.session();
    const store = session.storage.context(logic.BACKUP_CONTEXT);
    await store.load();
    const mine = lib(...Array.from({ length: 300 }, (_, i) => p(`p${i}`)));
    await store.add('lib_mine', 'copy', { savedAt: '2026-12-08T10:00:00.000Z', library: mine });
    await store.add('lib_theirs', 'copy', { savedAt: '2026-12-07T10:00:00.000Z', library: lib(p('x')) });
    await store.set('lib_mine', 'copy', { savedAt: '2026-12-08T11:00:00.000Z', library: mine });
    const copies = logic.sessionCopies(store.records.value.map((id) => ({ id, value: store.value(id, 'copy').value })));
    expect(copies.map((c) => c.id)).toEqual(['lib_mine', 'lib_theirs']);
    expect(copies[0].library.presets).toHaveLength(300);
    expect(copies[1].library.presets.map((x) => x.id)).toEqual(['x']);
  });
});
