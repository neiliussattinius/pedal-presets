// For the README's screenshots (tools/make-screenshots.sh): an example rig and library on the
// SDK's mock engine, and the panel put in one of three states by the page's `?shot=` parameter:
// presets (a Big Fuzz list open, on "Woolly Wall"), boards (the after-the-amp boards open, on
// "Surf"), edited (a Gold Overdrive changed after loading "Lead Push", its choices open), combos
// (the Combos list open, on "Plexi Wall"), amp (the Lion's amp presets open, on "Plexi Crunch"),
// everything (the Everything presets open, on "Plexi Night").
// Control names and display strings are Paradise's own; the presets are made up.
(() => {
  const v = (real, display) => ({ real, display });
  const KNOBS = {
    '1176_compressor': { input: v(-24, '-24.0 dB'), output: v(-8, '-8.0 dB'), attack: v(3, '3.0'), release: v(7, '7.0'), ratio: v(1, '4:1') },
    gold_overdrive: { gain: v(6.8, '6.8'), treble: v(6.5, '6.5'), output: v(7, '7.0') },
    big_fuzz: { sustain: v(8.5, '8.5'), tone: v(3, '3.0'), volume: v(6, '6.0') },
    memory_delay: { level: v(4.5, '4.5'), blend: v(3, '3.0'), feedback: v(2, '2.0'), time: v(110, '110 ms'), tone: v(6, '6.0'), mod_depth: v(10, '10 %'), mod_speed: v(2, '2.0') },
    multi_chorus: { mix: v(35, '35 %'), depth: v(40, '40 %'), rate: v(0.8, '0.80 Hz'), level: v(0, '0.0 dB') },
    drip_spring_65_reverb: { mix: v(45, '45 %'), bass: v(-2, '-2.0 dB'), treble: v(1.5, '1.5 dB'), tank: v(2, 'C') },
  };
  const LION = { bass: v(6, '6.0'), middle: v(7.5, '7.5'), treble: v(6.5, '6.5'), presence: v(5, '5.0'), volume_1: v(8, '8.0'), volume_2: v(3, '3.0') };
  const CAB = { cab_and_mic: v(20, '4x12 UK V30'), room: v(40, '40 %'), room_type: v(3, 'Large Warm') };
  const EXTRAS = { prefx_power: v(true, 'On'), prefx_output: v(0, '0.0 dB'), postfx_power: v(true, 'On'), gate_enable: v(true, 'On'), gate_threshold: v(-45, '-45 dB'), gate_position: v(1, 'Post'), output: v(-1.5, '-1.5 dB') };
  const RIG = { prefx: [[14, true], [2, true], [1, true], [0, true], [0, true]], postfx: [[16, true], [10, false], [23, true], [0, true], [0, true]] };

  let n = 0;
  const id = () => `demo${++n}`;
  const preset = (pedal, side, name, values, notes = '') => ({ id: id(), pedal, side, name, values, notes, amp: 'Lion', plugin: 'uaudio_paradise_guitar_studio' });
  const presets = [
    preset('big_fuzz', 'prefx', 'Woolly Wall', KNOBS.big_fuzz, 'Rhythm under the chorus, neck pickup'),
    preset('big_fuzz', 'prefx', 'Gentle Hair', { sustain: v(4, '4.0'), tone: v(5.5, '5.5'), volume: v(5, '5.0') }),
    preset('big_fuzz', 'prefx', 'Velcro Sputter', { sustain: v(10, '10.0'), tone: v(2, '2.0'), volume: v(4.5, '4.5') }, 'Gated and spitting, for the outro'),
    preset('big_fuzz', 'prefx', 'Doom Sustain', { sustain: v(9.5, '9.5'), tone: v(1.5, '1.5'), volume: v(7, '7.0') }),
    preset('gold_overdrive', 'prefx', 'Edge of Breakup', { gain: v(3.5, '3.5'), treble: v(5, '5.0'), output: v(6, '6.0') }),
    preset('gold_overdrive', 'prefx', 'Lead Push', { gain: v(6, '6.0'), treble: v(6.5, '6.5'), output: v(7, '7.0') }, 'Into the Lion for solos'),
    preset('1176_compressor', 'prefx', 'Country Snap', KNOBS['1176_compressor']),
    preset('memory_delay', 'postfx', 'Slapback', KNOBS.memory_delay),
    preset('drip_spring_65_reverb', 'postfx', 'Surf Drip', KNOBS.drip_spring_65_reverb),
    preset('lion', 'amp', 'Plexi Crunch', { ...LION, amp_output: v(-2, '-2.0 dB') }, 'Volume 1 up, bridge pickup'),
    preset('lion', 'amp', 'Edge Clean', { ...LION, volume_1: v(3.5, '3.5'), amp_output: v(0, '0.0 dB') }),
    preset('cab_20', 'cab', 'Big Room', CAB),
    preset('cab_20', 'cab', 'Tight', { cab_and_mic: v(20, '4x12 UK V30'), room: v(10, '10 %'), room_type: v(0, 'Small') }),
  ];
  localStorage.setItem('com.neilsattin.pedal_presets:library', JSON.stringify({ version: 1, presets, boards: [] }));

  globalThis.LunaMockSetup = (engine) => {
    const P = 'uaudio_paradise_guitar_studio';
    engine.addSession('demo', { name: 'Demo', tracks: ['Guitar', 'Bass'] });
    engine.addPlugin(P, { name: 'Paradise Guitar Studio' });
    const slot = '/sessions/demo/tracks/Guitar/effects/effect_0';
    engine.setValue(slot, 'plugin_id', P);
    engine.setValue(slot, 'plugin_name', 'Paradise Guitar Studio');
    engine.setValue(slot, 'external_sdk_instance_id', 7);
    const ctl = (cid, real, str) => engine.addControl(`${slot}/controls/${cid}`, 'parameter', { discrete: false, value: Number(real), real, str: str ?? String(real), automatable: true, normalized: 0.5 });
    for (const side of ['prefx', 'postfx']) {
      RIG[side].forEach(([sel, on], i) => { ctl(`${side}_${i + 1}`, sel); ctl(`${side}_${i + 1}_power`, on, on ? 'On' : 'Off'); });
      for (const [p, ks] of Object.entries(KNOBS)) for (const [k, x] of Object.entries(ks)) ctl(`${side}_${p}_${k}`, x.real, x.display);
    }
    ctl('amp', 2, 'Lion');
    ctl('amp_power', true, 'On');
    ctl('amp_output', -2, '-2.0 dB');
    for (const [k, x] of Object.entries(LION)) ctl(`lion_${k}`, x.real, x.display);
    for (const [k, x] of Object.entries(CAB)) ctl(k, x.real, x.display);
    for (const [k, x] of Object.entries(EXTRAS)) ctl(k, x.real, x.display);
    // The Everything shot is of a Paradise 1, whose pedal selectors stop at 26, to show a preset saved on Paradise 2.
    if (new URLSearchParams(location.search).get('shot') === 'everything') {
      for (const side of ['prefx', 'postfx']) for (let i = 1; i <= 5; i++) {
        engine.setValue(`${slot}/controls/${side}_${i}`, 'discrete', true);
        engine.setValue(`${slot}/controls/${side}_${i}`, 'real_values', Array.from({ length: 27 }, (_, k) => k));
      }
    }
  };

  // Once the panel shows the rig, put it in the state the screenshot is of.
  const shot = new URLSearchParams(location.search).get('shot') ?? 'presets';
  const ready = () => typeof slot !== 'undefined' && slot && AddOnLogic.hasPedalControls(slot) && document.querySelectorAll('.slot').length > 3;
  const go = () => {
    if (!ready()) { setTimeout(go, 50); return; }
    const L = AddOnLogic;
    const board = (side, name, edit) => {
      const slots = L.captureBoard(slot, side).map((s) => ({ ...s, values: { ...s.values } }));
      if (edit) edit(slots);
      [library] = L.addBoard(library, { side, name, slots, amp: 'Lion', plugin: 'uaudio_paradise_guitar_studio' });
    };
    board('prefx', 'Rhythm Crunch', (s) => { s[2] = { ...s[2], on: false }; });
    board('prefx', 'Fuzz Lead');
    board('postfx', 'Surf');
    board('postfx', 'Ambient Wash', (s) => { s[1] = { ...s[1], on: true }; });
    board('postfx', 'Dry and Close', (s) => { s[0] = { ...s[0], on: false }; s[2] = { ...s[2], on: false }; });
    [library] = L.addCombo(library, { name: 'Plexi Wall', ...L.captureCombo(slot) });
    [library] = L.addCombo(library, { name: 'Clean Twin', ...L.captureCombo(slot), ampValues: { ...L.captureCombo(slot).ampValues, volume_1: v(3, '3.0') }, notes: 'Volume 1 low, for the verses' });
    [library] = L.addCombo(library, {
      name: 'Ruby Chime', ampSel: 3, ampKey: 'ruby', ampName: 'Ruby', notes: 'Tremolo on, small room',
      ampValues: { volume: v(2.5, '2.5'), treble: v(6, '6.0'), bass: v(4, '4.0'), cut: v(5, '5.0'), amp_output: v(0, '0.0 dB') },
      cabValues: { cab_and_mic: v(17, '1x12 Tweed Blu15'), room: v(15, '15 %'), room_type: v(0, 'Small') },
    });
    const all = L.captureRig(slot);
    [library] = L.addRig(library, { name: 'Plexi Night', notes: 'The whole set, start to finish', ...all });
    [library] = L.addRig(library, { name: 'Clean Verses', ...all, combo: L.captureCombo(slot), postfx: all.postfx.map((x) => (x.n === 1 ? { ...x, on: false } : x)), extras: { ...all.extras, gate_enable: v(false, 'Off') } });
    [library] = L.addRig(library, {
      name: 'Ruby Shimmer', notes: 'Saved on Paradise 2',
      ...all, combo: { ...library.combos.find((c) => c.name === 'Ruby Chime') },
      postfx: all.postfx.map((x) => (x.n === 4 ? { n: 4, sel: 31, pedal: 'shimmer_reverb', name: 'Shimmer Reverb', on: true, values: { mix: v(40, '40 %') } } : x)),
    });
    saveLibrary();
    if (shot === 'everything') open = 'everything';
    if (shot === 'presets') open = 'prefx:3';
    if (shot === 'boards') open = 'board:postfx';
    if (shot === 'combos') open = 'combo';
    if (shot === 'amp') open = 'amp:0';
    if (shot === 'edited') {
      const lead = library.presets.find((p) => p.name === 'Lead Push');
      lastLoaded.set(keyFor('prefx', 'gold_overdrive'), lead.id);
      baseline.set(keyFor('prefx', 'gold_overdrive'), lead.values);
      handling = 'prefx:2';
    }
    render();
    document.body.dataset.ready = '1';
  };
  // Headless Chrome won't make a window this narrow, so the page is held to a panel's width and the
  // screenshot cropped to it.
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = 'html, body { width: 340px; overflow: hidden; }';
    document.head.append(st);
  });
  addEventListener('load', go);
})();
