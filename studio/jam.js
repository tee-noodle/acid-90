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
  return { MOST, SIZE, read, write, copy };
})();
if (typeof module != 'undefined') module.exports = Jam;
