#!/usr/bin/env node
// Draws the Pedal Presets icon as an SVG (512 x 512), in the style of the LUNA Add On showcase
// and of Swipe Comping's icon (same dark square, same colors): three stompboxes standing on a
// pedalboard, the middle one larger, in gold, with a white bookmark ribbon for a saved preset.
// The left pedal's light is on, the right one's off (a board keeps which pedals are on).
//
//   node tools/make-icon.mjs > icon.svg
//   then render icon.png at 512 x 512 (tools/render-icon.sh).

const C = { purple: '#B35CCB', gold: '#EAB33E', blue: '#4AA9DD', white: '#F2F2F2' };

function knob(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  const x2 = cx + Math.cos(a) * (r - 4), y2 = cy + Math.sin(a) * (r - 4);
  return `<circle cx="${cx}" cy="${cy + 2}" r="${r}" fill="#000" opacity=".35"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#knob)" stroke="#0b0b0c" stroke-width="1.5"/>`
    + `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${C.white}" stroke-width="${Math.max(3, r / 5).toFixed(1)}" stroke-linecap="round"/>`;
}

function pedal({ x, y, w, h, color, knobs, led, ribbon = false }) {
  const cx = x + w / 2;
  const kr = w > 130 ? 17 : 14;
  const ky = y + (w > 130 ? 76 : 50);
  const gap = w > 130 ? 44 : 36;
  const xs = knobs.length === 3 ? [cx - gap, cx, cx + gap] : [cx - gap / 1.6, cx + gap / 1.6];
  let s = `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="14" fill="#000" opacity=".4"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${color}"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="url(#sheen)"/>`;
  const split = y + h * 0.58;
  s += `<path d="M${x} ${split} H${x + w} V${y + h - 14} a14 14 0 0 1 -14 14 H${x + 14} a14 14 0 0 1 -14 -14 Z" fill="#000" opacity=".22"/>`;
  knobs.forEach((ang, i) => { s += knob(xs[i], ky, kr, ang); });
  const ly = y + (w > 130 ? 134 : 102);
  if (led) {
    s += `<circle cx="${cx}" cy="${ly}" r="16" fill="#ff5a45" opacity=".28"/>`;
    s += `<circle cx="${cx}" cy="${ly}" r="7" fill="#ff5a45" stroke="#7a1d14" stroke-width="1.5"/>`;
    s += `<circle cx="${cx - 2}" cy="${ly - 2}" r="2.2" fill="#ffd2c8"/>`;
  } else {
    s += `<circle cx="${cx}" cy="${ly}" r="7" fill="#4a2420" stroke="#2a1210" stroke-width="1.5"/>`;
  }
  const fy = y + h - (w > 130 ? 52 : 44);
  const fr = w > 130 ? 22 : 18;
  s += `<circle cx="${cx}" cy="${fy + 2}" r="${fr + 4}" fill="#000" opacity=".35"/>`;
  s += `<circle cx="${cx}" cy="${fy}" r="${fr + 4}" fill="#55585e"/>`;
  s += `<circle cx="${cx}" cy="${fy}" r="${fr}" fill="url(#metal)" stroke="#3c3f44" stroke-width="1.5"/>`;
  if (ribbon) {
    const rx = x + w - 46, rw = 26, top = y - 8, bottom = y + 46;
    s += `<path d="M${rx} ${top} H${rx + rw} V${bottom} L${rx + rw / 2} ${bottom - 11} L${rx} ${bottom} Z" fill="#000" opacity=".35" transform="translate(2 3)"/>`;
    s += `<path d="M${rx} ${top} H${rx + rw} V${bottom} L${rx + rw / 2} ${bottom - 11} L${rx} ${bottom} Z" fill="${C.white}"/>`;
  }
  return s;
}

const board = { x: 32, y: 356, w: 448, h: 96 };
const base = board.y + 78; // the pedals stand on the board's top
const parts = [
  pedal({ x: 50, y: base - 236, w: 114, h: 236, color: C.purple, knobs: [-120, 40], led: true }),
  pedal({ x: 348, y: base - 236, w: 114, h: 236, color: C.blue, knobs: [-30, 110], led: false }),
  pedal({ x: 180, y: base - 330, w: 152, h: 330, color: C.gold, knobs: [-90, 20, 130], led: true, ribbon: true }),
];

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2e33"/><stop offset="1" stop-color="#131416"/></linearGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="knob" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#3a3c41"/><stop offset="1" stop-color="#141517"/></radialGradient>
  <radialGradient id="metal" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".55" stop-color="#b9bcc2"/><stop offset="1" stop-color="#7b7f86"/></radialGradient>
  <linearGradient id="rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2c31"/><stop offset="1" stop-color="#0d0e10"/></linearGradient>
</defs>
<rect width="512" height="512" fill="url(#bg)"/>
<rect x=".5" y=".5" width="511" height="511" fill="none" stroke="#3a3d42"/>
<rect x="${board.x}" y="${board.y + 4}" width="${board.w}" height="${board.h}" rx="10" fill="#000" opacity=".4"/>
<rect x="${board.x}" y="${board.y}" width="${board.w}" height="${board.h}" rx="10" fill="url(#rail)" stroke="#3a3d42"/>
<rect x="${board.x + 12}" y="${board.y + board.h - 12}" width="${board.w - 24}" height="3" rx="1.5" fill="#000" opacity=".5"/>
${parts.join('\n')}
</svg>
`;
process.stdout.write(svg);
