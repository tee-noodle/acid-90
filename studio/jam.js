// A jam as bars that can be moved about. In the machine it is a list of changes, at most 253 and the end: step (2 bytes), what (1 byte).
// what: 0 to 95 track * 32 + pattern, 96 to 127 all three tracks, 128 to 135 voice * 2 + 1 for a mute, 255 the end
const Jam = (() => {
  const MOST = 253, SIZE = 762;
  // one bar: p the patterns of bass, acid and drums, m the mutes of bass, acid, drums 1 and 2, more: what changes inside it, [step 1 to 15, what]
  const copy = b => ({ p: [...b.p], m: [...b.m], more: b.more.map(x => [...x]) });
  const apply = (s, w) => { if (w < 96) s.p[w >> 5] = w & 31; else if (w < 128) s.p.fill(w & 31); else if (w < 136) s.m[w >> 1 & 3] = w & 1; };
  function read(list, count) {
    const bars = [], now = { p: [0, 0, 0], m: [0, 0, 0, 0] }; if (!count) return bars;
    const end = list[count * 3 - 3] << 8 | list[count * 3 - 2]; let i = 0;
    for (let b = 0; b * 16 < end; b++) {
      const more = []; let bar = null;
      for (; i < count - 1; i++) { const at = (list[i * 3] << 8 | list[i * 3 + 1]) - b * 16, w = list[i * 3 + 2]; if (at > 15) break; if (at > 0) { bar ||= copy({ ...now, more: [] }); more.push([at, w]); } apply(now, w); }
      bar ||= copy({ ...now, more: [] }); bar.more = more; bars.push(bar); }
    return bars;
  }
  function write(bars) {                                                // { list, count, used }. used can be more than fits
    const ev = [], now = { p: [-1, -1, -1], m: [-1, -1, -1, -1] }, put = (at, w) => { ev.push([at, w]); apply(now, w); };
    bars.forEach((b, n) => { const at = n * 16, t = [0, 1, 2].filter(t => now.p[t] != b.p[t]);
      if (t.length == 3 && b.p[0] == b.p[1] && b.p[1] == b.p[2]) put(at, 96 + b.p[0]); else for (const k of t) put(at, k * 32 + b.p[k]);
      b.m.forEach((m, v) => { if (now.m[v] != m) put(at, 128 + v * 2 + m); });
      for (const [k, w] of b.more) { const was = JSON.stringify(now); apply(now, w); if (JSON.stringify(now) != was) ev.push([at + k, w]); } });
    const used = ev.length, list = new Uint8Array(SIZE); if (used > MOST) return { used };
    ev.push([bars.length * 16, 255]); ev.forEach(([a, w], i) => list.set([a >> 8, a, w], i * 3)); return { list, count: ev.length, used };
  }

  // ---- the knobs: 5 of bass, 5 of acid. For each null (the jam leaves it alone) or points [step, place 0 to 31], the first at step 0, with straight lines between them.
  // In the machine: KN, 1, how many, sum, ten places at the start (255: never moves), then slides of 3 bytes: steps since the start of the one before; knob * 16 + goal / 2; goal & 1, 7 bits of length.
  // Knob 15 is only a wait, of 256 steps times the last byte
  // Since 1.2 TEST 6 it is version 2: at most 163, and knob 10 is a change of a box, $A0 + 0 to 5, new value. The last six bytes are the boxes at the start (255: left alone)
  const held = (l, s) => { let v = l[0][1]; for (const [a, w] of l) if (a <= s) v = w; return v; }, once = l => l.filter(([, v], i) => !i || v != l[i - 1][1]);
  const SLIDES = 163, KNOBS = 512;
  const at = (l, s) => { let i = l.length - 1; while (i > 0 && l[i][0] > s) i--; const [a, v] = l[i], n = l[i + 1]; return n && s > a ? v + (n[1] - v) * (s - a) / (n[0] - a) : v; };
  // a point in a flat piece says nothing, and nothing after the last move does
  const tidy = l => { const o = []; for (const p of l) { if (o.length > 1 && o[o.length - 1][1] == p[1] && o[o.length - 2][1] == p[1]) o.pop(); o.push([...p]); } if (o.length > 1 && o[o.length - 1][1] == o[o.length - 2][1]) o.pop(); return o; };
  const same = m => m.map(l => l && l.map(p => [...p]));
  function readKnobs(k, end) {
    const m = Array.from({ length: 10 }, (_, i) => k[6 + i] > 31 ? null : [[0, k[6 + i]]]); if (k[0] != 75 || k[1] != 78 || k[2] != 1 && k[2] != 2) return Array(16).fill(null); const boxes = Array.from({ length: 6 }, (_, i) => k[2] < 2 || k[506 + i] > 127 ? null : [[0, k[506 + i]]]); let t = 0;
    for (let i = 16; i < 16 + 3 * k[3]; i += 3) { t += k[i]; const n = k[i + 1] >> 4; if (n == 15) { t += 256 * k[i + 2]; continue; } if (n == 10 && t < end && (k[i + 1] & 15) < 6) { const l = boxes[k[i + 1] & 15] ||= [[0, k[i + 2]]]; if (l[l.length - 1][0] == t) l[l.length - 1][1] = k[i + 2]; else l.push([t, k[i + 2]]); } if (t >= end || n > 9) continue;
      const goal = (k[i + 1] & 15) * 2 + (k[i + 2] >> 7), long = Math.max(1, k[i + 2] & 127), l = m[n] ||= [[0, goal]], v = Math.round(at(l, t)); while (l.length > 1 && l[l.length - 1][0] > t) l.pop(); if (l[l.length - 1][0] < t) l.push([t, v]); const p = l[l.length - 2]; if (p && t - p[0] >= 127 && (t - p[0]) % 127 == 0 && Math.abs(at([p, [t + long, goal]], t) - v) <= .51) l.pop();   // one that was too long for one slide
      l.push(t + long > end ? [end, Math.round(v + (goal - v) * (end - t) / long)] : [t + long, goal]); }
    return [...m.map(l => l && tidy(l)), ...boxes.map(l => l && once(l))];
  }
  function writeKnobs(m, end) {                                         // { block, used }. used can be more than fits
    const moves = [], ev = []; m.slice(0, 10).forEach((l, k) => { if (!l) return; let now = l[0][1]; for (let i = 1; i < l.length; i++) { const [a, v] = l[i - 1], [b, w] = l[i], parts = Math.ceil((b - a) / 127); for (let j = 0; j < parts; j++) { const x = a + j * 127, y = Math.min(b, x + 127), g = Math.round(v + (w - v) * (y - a) / (b - a)); if (g != now && x < end) moves.push([x, k, g, y - x]); now = g; } } });
    m.slice(10).forEach((l, i) => l?.forEach(([a, v]) => { if (a && a < end) moves.push([a, 10, v, i]); }));
    moves.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let t = 0; for (const [x, k, g, n] of moves) { const d = x - t; t = x; if (d > 255) ev.push(0, 0xF0, d >> 8); if (k == 10) ev.push(d & 255, 0xA0 + n, g); else ev.push(d & 255, k << 4 | g >> 1, (g & 1) << 7 | n); }
    const used = ev.length / 3, block = new Uint8Array(KNOBS); if (used <= SLIDES) { block.set([75, 78, 2, used, 0, 0, ...m.slice(0, 10).map(l => l ? l[0][1] : 255), ...ev]); for (let i = 0; i < 6; i++) block[506 + i] = m[10 + i] ? m[10 + i][0][1] : 255; } return { block: used > SLIDES ? null : block, used };
  }
  // new knobs out of pieces of old ones, [knobs, first step, how many steps], one after the other. here: where the knobs are now, for pieces that leave one alone.
  // Where two pieces don't meet, the knob gets to its new place in the last step before
  function arrange(pieces, here) {
    const l = []; for (const [m, a, n] of pieces) { const p = l[l.length - 1]; if (!n) continue; if (p && p[0] == m && p[1] + p[2] == a) p[2] += n; else l.push([m, a, n]); }
    return Array.from({ length: 16 }, (_, k) => { if (l.every(([m]) => !m[k])) return null; const o = []; let t = 0;
      if (k > 9) { for (const [m, a, n] of l) { const q = m[k] || [[0, here[k]]]; o.push([t, held(q, a)]); for (const [x, w] of q) if (x > a && x < a + n) o.push([t + x - a, w]); t += n; } return once(o); }
      for (const [m, a, n] of l) { const q = m[k] || [[0, here[k]]], v = Math.round(at(q, a)); if (o.length && o[o.length - 1][0] == t && o[o.length - 1][1] != v) { const e = o.pop(), b = o[o.length - 1]; if (!b || b[0] < t - 1) o.push([t - 1, Math.round(b ? at([b, e], t - 1) : e[1])]); }
        if (!o.length || o[o.length - 1][0] < t) o.push([t, v]); for (const [x, w] of q) if (x > a && x < a + n) o.push([t + x - a, w]); t += n; if (o[o.length - 1][0] < t) o.push([t, Math.round(at(q, a + n))]); }
      return tidy(o); });
  }
  return { MOST, SIZE, SLIDES, KNOBS, read, write, copy, readKnobs, writeKnobs, arrange, at, held, once, tidy, same };
})();
if (typeof module != 'undefined') module.exports = Jam;
