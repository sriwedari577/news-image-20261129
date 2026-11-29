// "The World in One Day" - Sunday 29 November 2026. A single 1024x1024
// broadsheet drawn entirely by this program: Node 22 standard library only,
// no network, deterministic. Six stories, every one verified in this
// session for 29 November 2026 (see HOOKS.md): Spain votes, OPEC+ meets,
// Taiwan counts finish, Gagauzia runoff, Heal premieres, Qatar GP.
// Built at 00:00 UTC, before the Spain result, the OPEC+ decision and the
// Qatar finish - no result for any of them is claimed on the page.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024, H = 1024, SS = 3, SW = W * SS, SH = H * SS;
const buf = new Uint8Array(SW * SH * 3);

const PAPER = [246, 241, 229], INK = [22, 22, 22], NAVY = [15, 33, 61];
const RED = [178, 36, 28], GOLD = [198, 158, 38], TEAL = [14, 116, 108];
const WHITE = [255, 255, 255], GREY = [88, 88, 84], LGREY = [196, 188, 168];
const CARD = [255, 253, 246], SKY = [166, 189, 204], SAGE = [176, 188, 166];
const DARK = [26, 34, 50], CREAM = [250, 246, 236], SAND = [231, 224, 202];
const BLUE2 = [56, 88, 128], PINK = [238, 210, 206], GREEN = [46, 110, 62];

function fillAll(c) { for (let i = 0; i < SW * SH; i++) { buf[i * 3] = c[0]; buf[i * 3 + 1] = c[1]; buf[i * 3 + 2] = c[2]; } }
function px(x, y, c) { if (x < 0 || y < 0 || x >= SW || y >= SH) return; const i = (y * SW + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; }
function rect(x, y, w, h, c) {
  const x0 = Math.max(0, Math.round(x * SS)), y0 = Math.max(0, Math.round(y * SS));
  const x1 = Math.min(SW, Math.round((x + w) * SS)), y1 = Math.min(SH, Math.round((y + h) * SS));
  for (let yy = y0; yy < y1; yy++) { let i = (yy * SW + x0) * 3; for (let xx = x0; xx < x1; xx++) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; i += 3; } }
}
function disc(cx, cy, r, c) {
  const x0 = Math.max(0, Math.floor((cx - r) * SS)), x1 = Math.min(SW - 1, Math.ceil((cx + r) * SS));
  const y0 = Math.max(0, Math.floor((cy - r) * SS)), y1 = Math.min(SH - 1, Math.ceil((cy + r) * SS));
  const ccx = cx * SS, ccy = cy * SS, rr = r * SS;
  for (let y = y0; y <= y1; y++) { const dy = y - ccy; for (let x = x0; x <= x1; x++) { const dx = x - ccx; if (dx * dx + dy * dy <= rr * rr) { const i = (y * SW + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; } } }
}
function seg(x0, y0, x1, y1, w, c) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  const r = w / 2, step = Math.max(0.3, r * 0.5);
  const n = Math.max(1, Math.ceil(len / step));
  for (let i = 0; i <= n; i++) { const t = i / n; disc(x0 + dx * t, y0 + dy * t, r, c); }
}
function polyline(pts, w, c, close) {
  for (let i = 0; i < pts.length - 1; i++) seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, c);
  if (close && pts.length > 2) seg(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], w, c);
}
function fillPoly(pts, c) {
  let minY = 1e9, maxY = -1e9;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  const y0 = Math.max(0, Math.floor(minY * SS)), y1 = Math.min(SH - 1, Math.ceil(maxY * SS));
  for (let y = y0; y <= y1; y++) {
    const fy = (y + 0.5) / SS, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= fy && b[1] > fy) || (b[1] <= fy && a[1] > fy)) xs.push(a[0] + (fy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.round(xs[k] * SS)), xb = Math.min(SW, Math.round(xs[k + 1] * SS));
      let i = (y * SW + xa) * 3;
      for (let x = xa; x < xb; x++) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; i += 3; }
    }
  }
}
function ring(cx, cy, r, w, c) {
  const n = Math.max(28, Math.ceil(r * 7));
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; disc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w / 2, c); }
}
function dashed(x0, y0, x1, y1, w, c, dash, gap) {
  const len = Math.hypot(x1 - x0, y1 - y0); let d = 0;
  while (d < len) { const t0 = d / len, t1 = Math.min(1, (d + dash) / len);
    seg(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1, w, c); d += dash + gap; }
}
function roundRect(x, y, w, h, r, c) {
  rect(x + r, y, w - 2 * r, h, c); rect(x, y + r, w, h - 2 * r, c);
  disc(x + r, y + r, r, c); disc(x + w - r, y + r, r, c); disc(x + r, y + h - r, r, c); disc(x + w - r, y + h - r, c);
}
function border(x, y, w, h, c, t) { rect(x, y, w, t, c); rect(x, y + h - t, w, t, c); rect(x, y, t, h, c); rect(x + w - t, y, t, h, c); }

// ---- PNG encode (filter 0, zlib level 9, deterministic) ----
const CRC_TABLE = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); Buffer.from(data).copy(out, 8); out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)])), 8 + data.length); return out; }
function encodePNG() {
  const small = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    small[y * (1 + W * 3)] = 0;
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) { const i = ((y * SS + dy) * SW + x * SS + dx) * 3; r += buf[i]; g += buf[i + 1]; b += buf[i + 2]; }
      const o = y * (1 + W * 3) + 1 + x * 3, n = SS * SS;
      small[o] = Math.round(r / n); small[o + 1] = Math.round(g / n); small[o + 2] = Math.round(b / n);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = deflateSync(small, { level: 9 });
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---- Stroke font: glyphs as paths on a 12x12 grid (x 0..12, y 0 top..11) ----
// Paths use M (move), L (line) and Q (quadratic, control + end). All page
// text is set in capitals, so the set below covers capitals, digits and
// the punctuation the page uses.
const GLYPHS = {
  'A': ['M1,11 L6,0 L11,11 M3.5,7 L8.5,7'],
  'B': ['M2,11 L2,0 L8,0 Q11.5,0 11.5,2.7 Q11.5,5.4 8,5.4 L2,5.4 M2,5.4 L8.5,5.4 Q12,5.4 12,8.2 Q12,11 8.5,11 L2,11'],
  'C': ['M11,2.5 Q8,0 5.5,0 Q1,0 1,5.5 Q1,11 5.5,11 Q8,11 11,8.5'],
  'D': ['M2,11 L2,0 L7,0 Q12,0 12,5.5 Q12,11 7,11 L2,11'],
  'E': ['M11,0 L2,0 L2,11 L11,11 M2,5.5 L9,5.5'],
  'F': ['M2,11 L2,0 L11,0 M2,5.5 L9,5.5'],
  'G': ['M11,2.5 Q8,0 5.5,0 Q1,0 1,5.5 Q1,11 5.5,11 Q9,11 11,8.5 L11,6 L6.5,6'],
  'H': ['M2,0 L2,11 M10,0 L10,11 M2,5.5 L10,5.5'],
  'I': ['M6,0 L6,11 M3,0 L9,0 M3,11 L9,11'],
  'J': ['M9,0 L9,8 Q9,11 5.5,11 Q2,11 2,8.5'],
  'K': ['M2,0 L2,11 M11,0 L2,5.5 L11,11'],
  'L': ['M2,0 L2,11 L11,11'],
  'M': ['M1,11 L1,0 L6,6.5 L11,0 L11,11'],
  'N': ['M2,11 L2,0 L10,11 L10,0'],
  'O': ['M6,0 Q1,0 1,5.5 Q1,11 6,11 Q11,11 11,5.5 Q11,0 6,0'],
  'P': ['M2,11 L2,0 L8,0 Q11.5,0 11.5,2.7 Q11.5,5.4 8,5.4 L2,5.4'],
  'Q': ['M6,0 Q1,0 1,5.5 Q1,11 6,11 Q9,11 10.5,9.5', 'M8.5,8.5 L12.5,12.5'],
  'R': ['M2,11 L2,0 L8,0 Q11.5,0 11.5,2.7 Q11.5,5.4 8,5.4 L2,5.4 M7.5,5.4 L11.5,11'],
  'S': ['M11,2.5 Q9,0 6,0 Q1.5,0 1.5,2.7 Q1.5,5.4 6,5.4 Q10.5,5.4 10.5,8.3 Q10.5,11 6,11 Q3,11 1,9'],
  '$': ['M11,2.5 Q9,0 6,0 Q1.5,0 1.5,2.7 Q1.5,5.4 6,5.4 Q10.5,5.4 10.5,8.3 Q10.5,11 6,11 Q3,11 1,9', 'M6,0 L6,11'],
  'T': ['M0.5,0 L11.5,0 M6,0 L6,11'],
  'U': ['M2,0 L2,8 Q2,11 6,11 Q10,11 10,8 L10,0'],
  'V': ['M1,0 L6,11 L11,0'],
  'W': ['M1,0 L3,11 L6,5.5 L9,11 L11,0'],
  'X': ['M1,0 L11,11 M11,0 L1,11'],
  'Y': ['M1,0 L6,5.5 L11,0 M6,5.5 L6,11'],
  'Z': ['M1,0 L11,0 L1,11 L11,11'],
  '0': ['M6,0 Q1,0 1,5.5 Q1,11 6,11 Q11,11 11,5.5 Q11,0 6,0 M3,2 L9,9'],
  '1': ['M6,0 L6,11 M3,11 L9,11 M4,2 L6,0'],
  '2': ['M1.5,3 Q3,0 6,0 Q10.5,0 10.5,3 Q10.5,5.5 6,7.5 L2,11 L11,11'],
  '3': ['M2,1 Q5,0 7.5,0 Q11,0 11,2.5 Q11,5 7,5.5 M7,5.5 Q11,5.5 11,8.5 Q11,11 7,11 Q4,11 2,9.5'],
  '4': ['M8.5,0 L8.5,11 M1.5,7.5 L10.5,7.5 M2,7.5 L8.5,0'],
  '5': ['M11,0 L2,0 L2,5 Q2,5.5 7,5.5 Q11,5.5 11,8.3 Q11,11 7,11 Q3.5,11 1.5,9'],
  '6': ['M10,1 Q7,0 5,0 Q1,0 1,5.5 Q1,11 6,11 Q10.5,11 10.5,7.5 Q10.5,4 6,4 Q3,4 2,6'],
  '7': ['M1,0 L11,0 L5,11'],
  '8': ['M6,0 Q1.5,0 1.5,2.8 Q1.5,5.4 6,5.4 Q10.5,5.4 10.5,2.8 Q10.5,0 6,0 M6,5.4 Q1,5.4 1,8.3 Q1,11 6,11 Q11,11 11,8.3 Q11,5.4 6,5.4'],
  '9': ['M2,10 Q5,11 7,11 Q11,11 11,5.5 Q11,0 6,0 Q1.5,0 1.5,3.5 Q1.5,7 6,7 Q9,7 10,5'],
  '.': ['M5.5,10.5 L6.5,10.5'],
  ',': ['M6,10 L6,11 L4.5,12.8'],
  "'": ['M7,0 L7,3.5'],
  '-': ['M1.5,5.5 L10.5,5.5'],
  ':': ['M6,2.5 L6,2.6 M6,8.5 L6,8.6'],
  '%': ['M11,0 L1,11 M3,2.5 Q1,2.5 1,4.5 Q1,6.5 3,6.5 Q5,6.5 5,4.5 Q5,2.5 3,2.5 M9,5.5 Q7,5.5 7,7.5 Q7,9.5 9,9.5 Q11,9.5 11,7.5 Q11,5.5 9,5.5'],
  '/': ['M10,0 L2,11'],
  '(': ['M8,0 Q4,0 4,5.5 Q4,11 8,11'],
  ')': ['M4,0 Q8,0 8,5.5 Q8,11 4,11'],
  '+': ['M6,1.5 L6,9.5 M2,5.5 L10,5.5'],
  '=': ['M1.5,3.5 L10.5,3.5 M1.5,7.5 L10.5,7.5'],
  '!': ['M6,0 L6,8 M6,10 L6,10.1'],
  '?': ['M2,2.5 Q2,0 6,0 Q10,0 10,2.5 Q10,5 6,5.5 L6,8 M6,10 L6,10.1'],
  '*': ['M6,1 L6,10 M1.5,3.5 L10.5,8.5 M10.5,3.5 L1.5,8.5'],
  '"': ['M4,0 L4,3.5 M8,0 L8,3.5'],
};

function parsePath(d) {
  const toks = d.match(/[MLQ]|-?\d+(?:\.\d+)?/g) || [];
  const pts = []; let i = 0, cur = null, sub = [];
  const flush = () => { if (sub.length > 1) pts.push(sub); sub = []; };
  while (i < toks.length) {
    const t = toks[i++];
    if (t === 'M') { flush(); cur = [parseFloat(toks[i++]), parseFloat(toks[i++])]; sub = [cur]; }
    else if (t === 'L') { cur = [parseFloat(toks[i++]), parseFloat(toks[i++])]; sub.push(cur); }
    else if (t === 'Q') {
      const cx = parseFloat(toks[i++]), cy = parseFloat(toks[i++]);
      const ex = parseFloat(toks[i++]), ey = parseFloat(toks[i++]);
      const sx = cur[0], sy = cur[1];
      for (let k = 1; k <= 8; k++) { const u = k / 8;
        sub.push([(1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex,
                  (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey]); }
      cur = [ex, ey];
    }
  }
  flush(); return pts;
}
const PARSED = {};
for (const k of Object.keys(GLYPHS)) PARSED[k] = GLYPHS[k].flatMap(parsePath);

function charAdvance(ch, size) {
  if (ch === ' ') return size * 0.60;
  if (ch === 'I') return size * 0.55;
  if (ch === '.' || ch === ',' || ch === "'" || ch === ':' || ch === '!') return size * 0.45;
  if (ch === '(' || ch === ')' || ch === '/') return size * 0.62;
  if (ch === '-') return size * 0.62;
  return size * 1.02;
}
function textWidth(s, size) { let w = 0; for (const ch of s) w += charAdvance(ch.toUpperCase(), size); return w; }

function drawGlyph(ch, x, y, size, c) {
  const paths = PARSED[ch]; if (!paths) return;
  const w = Math.max(1.1, size / 5.2);
  for (const pts of paths) {
    const mapped = pts.map(p => [x + (p[0] / 12) * size * 0.72, y + (p[1] / 12) * size]);
    polyline(mapped, w, c, false);
  }
}
function drawText(x, y, s, size, c) {
  let cx = x;
  for (const raw of s) {
    const ch = raw.toUpperCase();
    if (ch !== ' ') drawGlyph(ch, cx, y, size, c);
    cx += charAdvance(ch, size);
  }
  return cx;
}
function drawTextC(cx, y, s, size, c) { drawText(cx - textWidth(s, size) / 2, y, s, size, c); }
function wrapText(s, size, maxW) {
  const words = s.split(' '); const lines = []; let cur = '';
  for (const wd of words) {
    const trial = cur ? cur + ' ' + wd : wd;
    if (textWidth(trial, size) <= maxW || !cur) cur = trial;
    else { lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x, y, s, size, c, maxW, lh) {
  const lines = wrapText(s, size, maxW);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, size, c));
  return lines.length;
}
function chip(x, y, label, bg, fg) {
  const s = 12.5, w = textWidth(label, s) + 14;
  roundRect(x, y, w, 19, 4, bg);
  drawText(x + 7, y + 3.5, label, s, fg);
  return w;
}

// ---- Drawn scenes: each depicts the event itself, not a pictogram ----

function sceneSpain(x, y, w, h) {
  rect(x, y, w, h, SKY);
  // Spanish flag stripes across the back wall
  rect(x, y, w, h * 0.26, RED); rect(x, y + h * 0.26, w, h * 0.48, GOLD); rect(x, y + h * 0.74, w, h * 0.26, RED);
  // Voting booth with curtain
  rect(x + w * 0.08, y + h * 0.12, w * 0.30, h * 0.76, NAVY);
  rect(x + w * 0.11, y + h * 0.16, w * 0.24, h * 0.68, RED);
  seg(x + w * 0.23, y + h * 0.16, x + w * 0.23, y + h * 0.84, 3, GOLD);
  // Ballot box on a table
  rect(x + w * 0.52, y + h * 0.62, w * 0.38, h * 0.26, WHITE);
  border(x + w * 0.52, y + h * 0.62, w * 0.38, h * 0.26, INK, 2);
  fillPoly([[x + w * 0.50, y + h * 0.62], [x + w * 0.92, y + h * 0.62], [x + w * 0.86, y + h * 0.50], [x + w * 0.56, y + h * 0.50]], GOLD);
  rect(x + w * 0.66, y + h * 0.53, w * 0.10, 3, INK);
  drawText(x + w * 0.60, y + h * 0.70, 'VOTA', 15, RED);
  // Hand dropping a ballot
  fillPoly([[x + w * 0.66, y + h * 0.16], [x + w * 0.78, y + h * 0.16], [x + w * 0.78, y + h * 0.34], [x + w * 0.66, y + h * 0.34]], WHITE);
  border(x + w * 0.66, y + h * 0.16, w * 0.12, h * 0.18, INK, 2);
  seg(x + w * 0.70, y + h * 0.22, x + w * 0.74, y + h * 0.28, 2.5, RED);
  disc(x + w * 0.72, y + h * 0.12, 7, [232, 190, 150]);
  // Queue of voters
  const qy = y + h * 0.92;
  for (let i = 0; i < 5; i++) {
    const qx = x + w * (0.10 + i * 0.17);
    disc(qx, qy - 16, 7, [232, 190, 150]);
    fillPoly([[qx - 9, qy - 8], [qx + 9, qy - 8], [qx + 12, qy], [qx - 12, qy]], [NAVY, RED, TEAL, BLUE2, DARK][i]);
  }
  border(x, y, w, h, INK, 2);
}

function sceneOil(x, y, w, h) {
  rect(x, y, w, h, [238, 226, 196]);
  // Desert ground + sun
  disc(x + w * 0.84, y + h * 0.22, 20, GOLD);
  rect(x, y + h * 0.72, w, h * 0.28, SAND);
  // Pumpjack
  seg(x + w * 0.22, y + h * 0.74, x + w * 0.34, y + h * 0.30, 6, INK);
  seg(x + w * 0.46, y + h * 0.74, x + w * 0.34, y + h * 0.30, 6, INK);
  seg(x + w * 0.14, y + h * 0.30, x + w * 0.56, y + h * 0.26, 7, INK);
  fillPoly([[x + w * 0.50, y + h * 0.24], [x + w * 0.60, y + h * 0.24], [x + w * 0.58, y + h * 0.38], [x + w * 0.52, y + h * 0.38]], INK);
  seg(x + w * 0.55, y + h * 0.38, x + w * 0.55, y + h * 0.72, 3, INK);
  disc(x + w * 0.34, y + h * 0.28, 6, RED);
  // Barrels
  for (let i = 0; i < 3; i++) {
    const bx = x + w * (0.60 + i * 0.13), by = y + h * 0.52;
    rect(bx, by, w * 0.10, h * 0.22, RED);
    border(bx, by, w * 0.10, h * 0.22, INK, 2);
    rect(bx, by + h * 0.07, w * 0.10, 3, INK); rect(bx, by + h * 0.14, w * 0.10, 3, INK);
  }
  // Flame on a flare stack
  seg(x + w * 0.08, y + h * 0.74, x + w * 0.08, y + h * 0.30, 5, INK);
  fillPoly([[x + w * 0.08, y + h * 0.30], [x + w * 0.02, y + h * 0.16], [x + w * 0.08, y + h * 0.20], [x + w * 0.14, y + h * 0.16]], [240, 120, 30]);
  // Price tag
  roundRect(x + w * 0.06, y + h * 0.06, w * 0.42, 26, 4, WHITE);
  border(x + w * 0.06, y + h * 0.06, w * 0.42, 26, INK, 2);
  drawText(x + w * 0.10, y + h * 0.06 + 5, '$95.44', 16, RED);
  border(x, y, w, h, INK, 2);
}

function sceneTaiwan(x, y, w, h) {
  rect(x, y, w, h, SKY);
  // Island shape on the right half, with a ballot slip flying in
  fillPoly([[x + w * 0.58, y + h * 0.18], [x + w * 0.72, y + h * 0.10], [x + w * 0.82, y + h * 0.24], [x + w * 0.78, y + h * 0.52], [x + w * 0.86, y + h * 0.78], [x + w * 0.72, y + h * 0.90], [x + w * 0.58, y + h * 0.72], [x + w * 0.54, y + h * 0.44]], GREEN);
  seg(x + w * 0.64, y + h * 0.38, x + w * 0.72, y + h * 0.48, 3, WHITE);
  // Tally bars on the left, island on the right, labels beside the bars
  const bars = [[11, BLUE2, 'KMT 11'], [10, GREEN, 'DPP 10'], [1, GOLD, 'IND 1']];
  bars.forEach((b, i) => {
    const by = y + h * (0.18 + i * 0.28);
    rect(x + w * 0.06, by, (w * 0.22 * b[0]) / 11, 18, b[1]);
    drawText(x + w * 0.32, by + 3, b[2], 13, INK);
  });
  // Ballot slip with tick
  fillPoly([[x + w * 0.68, y + h * 0.14], [x + w * 0.90, y + h * 0.08], [x + w * 0.94, y + h * 0.30], [x + w * 0.72, y + h * 0.36]], WHITE);
  seg(x + w * 0.74, y + h * 0.24, x + w * 0.80, y + h * 0.30, 3, RED);
  seg(x + w * 0.80, y + h * 0.30, x + w * 0.90, y + h * 0.14, 3, RED);
  border(x, y, w, h, INK, 2);
}

function sceneGagauzia(x, y, w, h) {
  rect(x, y, w, h, SAGE);
  // Map outline of the region + pin
  fillPoly([[x + w * 0.12, y + h * 0.30], [x + w * 0.38, y + h * 0.16], [x + w * 0.66, y + h * 0.22], [x + w * 0.84, y + h * 0.42], [x + w * 0.70, y + h * 0.70], [x + w * 0.40, y + h * 0.82], [x + w * 0.16, y + h * 0.60]], CREAM);
  disc(x + w * 0.48, y + h * 0.40, 16, RED);
  fillPoly([[x + w * 0.48, y + h * 0.40], [x + w * 0.40, y + h * 0.52], [x + w * 0.56, y + h * 0.52]], RED);
  disc(x + w * 0.48, y + h * 0.40, 6, WHITE);
  // Two candidate bars along the bottom (figures are in the deck text)
  rect(x + w * 0.08, y + h * 0.86, w * 0.384, 10, BLUE2);
  rect(x + w * 0.56, y + h * 0.86, w * 0.242, 10, RED);
  border(x, y, w, h, INK, 2);
}

function sceneHeal(x, y, w, h) {
  rect(x, y, w, h, SKY);
  disc(x + w * 0.82, y + h * 0.22, 18, GOLD);
  // Three peaks: Ben Nevis, Scafell Pike, Snowdon
  fillPoly([[x, y + h], [x + w * 0.22, y + h * 0.28], [x + w * 0.44, y + h]], DARK);
  fillPoly([[x + w * 0.30, y + h], [x + w * 0.52, y + h * 0.38], [x + w * 0.74, y + h]], BLUE2);
  fillPoly([[x + w * 0.58, y + h], [x + w * 0.80, y + h * 0.22], [x + w, y + h]], NAVY);
  // Snow caps
  fillPoly([[x + w * 0.18, y + h * 0.36], [x + w * 0.22, y + h * 0.28], [x + w * 0.26, y + h * 0.36]], WHITE);
  fillPoly([[x + w * 0.76, y + h * 0.30], [x + w * 0.80, y + h * 0.22], [x + w * 0.84, y + h * 0.30]], WHITE);
  // Climbing path up the peaks
  dashed(x + w * 0.06, y + h * 0.94, x + w * 0.22, y + h * 0.34, 3, GOLD, 8, 6);
  dashed(x + w * 0.22, y + h * 0.34, x + w * 0.52, y + h * 0.44, 3, GOLD, 8, 6);
  dashed(x + w * 0.52, y + h * 0.44, x + w * 0.80, y + h * 0.28, 3, GOLD, 8, 6);
  // Walker with backpack on the path
  disc(x + w * 0.36, y + h * 0.40, 6, [232, 190, 150]);
  fillPoly([[x + w * 0.33, y + h * 0.46], [x + w * 0.39, y + h * 0.46], [x + w * 0.41, y + h * 0.62], [x + w * 0.31, y + h * 0.62]], RED);
  // Film camera in the corner
  rect(x + w * 0.04, y + h * 0.06, w * 0.20, h * 0.16, INK);
  disc(x + w * 0.14, y + h * 0.14, 8, WHITE); disc(x + w * 0.14, y + h * 0.14, 4, RED);
  rect(x + w * 0.24, y + h * 0.08, w * 0.07, h * 0.10, INK);
  border(x, y, w, h, INK, 2);
}

function sceneRace(x, y, w, h) {
  rect(x, y, w, h, [30, 30, 34]);
  // Floodlit track arc
  ring(x + w * 0.50, y + h * 1.30, h * 0.95, 16, LGREY);
  ring(x + w * 0.50, y + h * 1.30, h * 0.95, 3, WHITE);
  dashed(x + w * 0.08, y + h * 0.62, x + w * 0.92, y + h * 0.62, 3, GOLD, 10, 8);
  // Chequered flag (kept inside the scene: its squares must not touch the
  // headline text to the right of the scene)
  const fx = x + w * 0.68, fy = y + h * 0.10;
  seg(fx, fy, fx, fy + h * 0.44, 3, WHITE);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    rect(fx + 3 + c * 9, fy + r * 9, 9, 9, (r + c) % 2 ? WHITE : INK);
  }
  // Race car, side profile
  const cy = y + h * 0.62;
  fillPoly([[x + w * 0.12, cy - 8], [x + w * 0.20, cy - 22], [x + w * 0.42, cy - 26], [x + w * 0.58, cy - 14], [x + w * 0.72, cy - 10], [x + w * 0.72, cy + 6], [x + w * 0.12, cy + 6]], RED);
  fillPoly([[x + w * 0.30, cy - 24], [x + w * 0.44, cy - 24], [x + w * 0.40, cy - 12], [x + w * 0.28, cy - 12]], WHITE);
  rect(x + w * 0.66, cy - 20, w * 0.08, 6, INK);
  disc(x + w * 0.26, cy + 8, 13, INK); disc(x + w * 0.26, cy + 8, 6, LGREY);
  disc(x + w * 0.58, cy + 8, 13, INK); disc(x + w * 0.58, cy + 8, 6, LGREY);
  seg(x + w * 0.08, cy - 4, x + w * 0.14, cy - 4, 5, GOLD);
  border(x, y, w, h, INK, 2);
}

function card(x, y, w, h, scene, sceneH) {
  rect(x, y, w, h, CARD);
  border(x, y, w, h, INK, 2);
  scene(x + 8, y + 8, w - 16, sceneH);
  return y + 8 + sceneH;
}

// ---- Page layout ----
fillAll(PAPER);
rect(0, 0, W, 5, NAVY); rect(0, 5, W, 2, GOLD);

// Masthead
rect(0, 7, W, 112, NAVY);
drawText(24, 12, 'THE WORLD IN ONE DAY', 26, WHITE);
drawTextC(512, 46, 'SUNDAY 29 NOVEMBER 2026', 42, GOLD);
drawText(24, 94, 'SPAIN AND MOLDOVA VOTE - OIL MINISTERS MEET - HEAL AIRS - QATAR GP', 14, WHITE);
rect(0, 119, W, 4, RED);

// ---- Hero: Spain ----
const HX0 = 8, HY0 = 127, HW = 1008, HH = 296;
rect(HX0, HY0, HW, HH, CARD); border(HX0, HY0, HW, HH, INK, 2);
sceneSpain(HX0 + 10, HY0 + 10, 340, HH - 20);
rect(HX0 + 360, HY0 + 10, 3, HH - 20, LGREY);
const tx = HX0 + 376, tw = HW - 392;
chip(tx, HY0 + 12, 'HERO  -  REPORTED  -  BBC / REUTERS', RED, WHITE);
drawPara(tx, HY0 + 38, 'SPAIN VOTES: RIGHT AHEAD, RESULT TONIGHT', 27, INK, tw, 33);
drawPara(tx, HY0 + 104, 'POLLS OPEN 09:00-20:00 LOCAL TIME IN A SNAP ELECTION. ONE FINAL POLL (40DB) PUT PP 31.5%, SOCIALISTS 30.3%, VOX 18%.', 14, INK, tw, 19);
drawPara(tx, HY0 + 184, 'THREE FINAL POLLS PUT PP AND VOX AT 190-205 OF 350 SEATS, PAST THE 176 NEEDED TO GOVERN. NO RESULT IS CLAIMED HERE.', 14, INK, tw, 19);
drawPara(tx, HY0 + 242, 'SOURCE: BBC EXPLAINER, 27 NOV - REUTERS POLLS, 16 NOV. POLLS ARE ESTIMATES, NOT RESULTS.', 11, GREY, tw, 14);

// ---- Card text helper (scene on top) ----
function cardBody(x, y, w, chipLabel, chipBg, head, deck, sceneH, deckDy = 0) {
  chip(x + 8, y + 8 + sceneH + 6, chipLabel, chipBg, WHITE);
  drawPara(x + 8, y + 8 + sceneH + 32, head, 19, INK, w - 16, 23);
  drawPara(x + 8, y + 8 + sceneH + 84 + deckDy, deck, 11, INK, w - 16, 15);
}

// Row 2: OPEC+ / Taiwan / Gagauzia
const R2Y = 431, R2H = 264, CW = 326;
card(8, R2Y, CW, R2H, sceneOil, 84);
cardBody(8, R2Y, CW, 'REPORTED  -  REUTERS', RED, 'OPEC+ MEETS: HOLD EXPECTED',
  'MINISTERS MEET AT 13:00 GMT TO SET 2027 OUTPUT. SOURCES SAY Q1 TARGETS HOLD. IRAQ DISPUTES 4.9M AUDIT. BRENT $95.44 FRIDAY.', 84);
card(349, R2Y, CW, R2H, sceneTaiwan, 84);
cardBody(349, R2Y, CW, 'REPORTED  -  CEC DATA', NAVY, 'TAIWAN: COUNTS FINISH AT 00:14',
  'TALLIES AT 00:14, 29 NOV TAIPEI TIME: KMT 11, DPP 10, IND 1 OF 22 POSTS. CHIANG RE-ELECTED IN TAIPEI WITH 53.7%; YUNLIN DECIDED BY 173 VOTES. UNOFFICIAL UNTIL CEC CONFIRMS.', 84, -3);
card(690, R2Y, CW, R2H, sceneGagauzia, 84);
cardBody(690, R2Y, CW, 'CONFIRMED  -  CEC', TEAL, 'GAGAUZIA RUNOFF VOTES TODAY',
  "STOIANOGLO (38.4%) FACES GAGAUZ (24.2%) FOR GOVERNOR. 22 ASSEMBLY SEATS AT STAKE, PLUS A BAURCI REPEAT. ONLINE INFLUENCE WARNINGS ISSUED.", 84);

// Row 3: scene on the left, text on the right
function sideCard(x, y, w, h, scene, chipLabel, chipBg, head, deck) {
  rect(x, y, w, h, CARD); border(x, y, w, h, INK, 2);
  scene(x + 8, y + 8, 180, h - 16);
  const sx = x + 196, sw = w - 204;
  chip(sx, y + 10, chipLabel, chipBg, WHITE);
  drawPara(sx, y + 36, head, 19, INK, sw, 23);
  drawPara(sx, y + 86, deck, 11, INK, sw, 15);
}
const R3Y = 697, R3H = 192, CW2 = 496;
sideCard(8, R3Y, CW2, R3H, sceneHeal, 'CONFIRMED  -  BBC', NAVY, "HEAL: CATHERINE'S FILM TONIGHT",
  '30 MINUTES, IN HER OWN WORDS ON CANCER AND RECOVERY. IPLAYER FROM 12:00 GMT, BBC ONE 18:40 GMT. FOLLOWS HER THREE PEAKS CLIMB FOR CHARITY.');
sideCard(520, R3Y, CW2, R3H, sceneRace, 'CONFIRMED  -  FORMULA 1', RED, 'QATAR GP: RUSSELL ON POLE',
  '57 LAPS FROM 19:00 LOCAL (16:00 GMT) AT LUSAIL. POLE LAP 1:21.695, 0.128S AHEAD OF CHAMPION ANTONELLI. NORRIS THIRD. NO RESULT CLAIMED.');

// ---- Also on strip ----
const AY = 895;
rect(8, AY, 1008, 40, NAVY);
drawText(18, AY + 5, 'ALSO ON TODAY: EVERTON V LIVERPOOL - BRIGHTON V NEWCASTLE - ARSENAL V MAN CITY', 11.5, WHITE);
drawText(18, AY + 21, "SPAIN RESULTS DUE ABOUT AN HOUR AFTER POLLS CLOSE - 'HEAL' ON US TV 30 NOV", 11.5, WHITE);

// ---- Date check box ----
const DY = 939;
rect(8, DY, 1008, 77, CREAM); border(8, DY, 1008, 77, RED, 2);
drawText(18, DY + 5, 'DATE CHECK', 13, RED);
drawPara(18, DY + 22,
  'BUILT AFTER 00:00 UTC 29 NOV, BEFORE SPAIN RESULT, OPEC+ DECISION, QATAR FINISH. NONE CLAIMED. CUT AS 28 NOV: MACY PARADE, LA QUAKE, KUNAR BLAST, NETANYAHU OFFER, VICTORIA WIN, DWP, MYANMAR, UKRAINE WAVE. 596-DRONE CLAIM CUT: NO PRIMARY SOURCE.',
  11, INK, 988, 13.5);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePNG());
