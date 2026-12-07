// For `ua-builder probe --mock tests/fixtures/mock-paradise.js`: a session whose Guitar track has
// Paradise on insert 1, with made-up values, and a few saved presets (pedal, amp, cab) in the library.
// Its cab presets are kept under their cabs (`cab_20`), as 0.1.18 files them.
localStorage.setItem('com.neilsattin.pedal_presets:library', JSON.stringify({ version: 1, presets: [
  { id: 'p1', pedal: 'big_fuzz', side: 'prefx', name: 'Woolly Wall', amp: 'Lion', values: { sustain: { real: 9, display: '9.0' }, tone: { real: 3, display: '3.0' }, volume: { real: 6, display: '6.0' } } },
  { id: 'p2', pedal: 'big_fuzz', side: 'prefx', name: 'Gentle Hair', amp: 'Ruby', values: { sustain: { real: 6.7, display: '6.7' }, tone: { real: 4.5, display: '4.5' }, volume: { real: 5.7, display: '5.7' } } },
  { id: 'p3', pedal: 'lion', side: 'amp', name: 'Plexi Crunch', amp: 'Lion', values: { bass: { real: 6, display: '6.0' }, middle: { real: 7.5, display: '7.5' }, treble: { real: 6.5, display: '6.5' }, volume_1: { real: 8, display: '8.0' }, amp_output: { real: -2, display: '-2.0 dB' } } },
  { id: 'p4', pedal: 'cab_20', side: 'cab', name: 'Big room', amp: 'Lion', values: { cab_and_mic: { real: 20, display: '4x12 UK V30' }, room: { real: 65, display: '65 %' }, room_type: { real: 3, display: 'Large Warm' } } },
  { id: 'p5', pedal: 'cab_40', side: 'cab', name: 'Tight', amp: 'Lion', values: { cab_and_mic: { real: 40, display: '4x12 UK JB Split' }, room: { real: 10, display: '10 %' }, room_type: { real: 0, display: 'Small' } } },
] }));
globalThis.LunaMockSetup = (engine) => {
  globalThis.mockEngine = engine; // lets a probe change Paradise from LUNA's side
  const P = 'uaudio_paradise_guitar_studio';
  engine.addSession('demo', { name: 'Song Demo', tracks: ['Guitar', 'Bass'] });
  engine.addPlugin(P, { name: 'UADx Paradise Guitar Studio' });
  const slot = '/sessions/demo/tracks/Guitar/effects/effect_0';
  engine.setValue(slot, 'plugin_id', P);
  engine.setValue(slot, 'plugin_name', 'UADx Paradise Guitar Studio');
  engine.setValue(slot, 'external_sdk_instance_id', 7);
  const ctl = (id, real, str) => engine.addControl(`${slot}/controls/${id}`, 'parameter', { discrete: false, value: Number(real), real, str: str ?? String(real), automatable: true, normalized: 0.5 });
  const knobs = { big_fuzz: { sustain: 6.7, tone: 4.5, volume: 5.7 }, drip_spring_65_reverb: { bass: 5, mix: 3.5, treble: 6 }, trem_65: { intensity: 7, speed: 4.2 } };
  const picks = { prefx: [1, 0, 0, 0, 23], postfx: [12, 0, 0, 0, 0] };
  for (const side of ['prefx', 'postfx']) {
    picks[side].forEach((idx, i) => { ctl(`${side}_${i + 1}`, idx); ctl(`${side}_${i + 1}_power`, i !== 4 || side === 'prefx', 'On'); });
    for (const [p, ks] of Object.entries(knobs)) for (const [k, v] of Object.entries(ks)) ctl(`${side}_${p}_${k}`, v, v.toFixed(1));
  }
  ctl('amp', 2, 'Lion');
  ctl('amp_power', true, 'On');
  ctl('amp_output', 0, '0.0 dB');
  for (const [k, v] of Object.entries({ bass: 6, middle: 7.5, treble: 6.5, volume_1: 8, presence: 5 })) ctl(`lion_${k}`, v, v.toFixed(1));
  ctl('cab_and_mic', 20, '4x12 UK V30');
  ctl('room', 40, '40 %');
  ctl('room_type', 3, 'Large Warm');
  ctl('prefx_power', true, 'On');
  ctl('prefx_output', 0, '0.0 dB');
  ctl('postfx_power', true, 'On');
  ctl('gate_enable', false, 'Off');
  ctl('gate_threshold', -40, '-40 dB');
  ctl('gate_position', 1, 'Post');
  ctl('output', 0, '0.0 dB');
};
