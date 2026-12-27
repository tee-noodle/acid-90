// The waves of BASS and ACID. The disk has SAW and SQUARE, four pages each: one for every amount of resonance, with 32 waves from dark to bright.
// DIRTY, SYNC, TALK and PULSE are made from SAW by the program when it starts; cook does the same, for a machine that is running.
const Waves = (() => {
  const RESO = [.3, 1.7, 2.8, 3.55], N = 256, MOST = 10, clip = v => Math.max(1, Math.min(95, v));
  const SIN = Float64Array.from({ length: N }, (_, i) => Math.sin(i / N * 2 * Math.PI)), COS = Float64Array.from({ length: N }, (_, i) => Math.cos(i / N * 2 * Math.PI));
  // one wave: a filter with four poles over the harmonics, then bite and fold. -1 to 1
  function wave(square, k, i, bite, fold) {
    const r = .8 * 2 ** ((i - 4) / 4), b = bite / MOST, f = fold / MOST, y = new Float64Array(N); let was = 0, now = 0; const plain = new Float64Array(N);
    for (let h = 1; h <= 120; h++) { if (square && h % 2 == 0) continue; const s = h / r, a = 1 - s * s, c = 2 * s, re = a * a - c * c + k, im = 2 * a * c, g = (1 + .8 * k) / (re * re + im * im), amp = square ? 1.27 / h : .64 / h, tilt = h ** (.6 * b);      // (1 + is)^4 + k
      const R = amp * g * re, I = -amp * g * im; for (let n = 0; n < N; n++) { const v = R * SIN[h * n % N] + I * COS[h * n % N]; plain[n] += v; y[n] += v * tilt; } }
    for (let n = 0; n < N; n++) { was += plain[n] ** 2; now += y[n] ** 2; }
    const even = b ? Math.sqrt(was / now) : 1, much = Math.min(1, 2 * f); return y.map(v => { v *= even * (1 + 1.6 * b); if (f) v = (1 - much) * v + much * 1.2 * Math.sin(v * (1.6 + 5 * f)); return Math.tanh(1.15 * v); });
  }
  function page(square, reso, bite, fold) {
    const o = new Uint8Array(8192).fill(48); for (let i = 4; i < 32; i++) { const w = wave(square, RESO[reso], i, bite, fold); let m = 0; for (const v of w) m += v / N; for (let n = 0; n < N; n++) o[i * N + n] = clip(Math.round(48 + 47 * (w[n] - m))); }
    return fades(o); }
  const fades = o => { for (let i = 1; i < 4; i++) for (let n = 0; n < N; n++) { const v = o[4 * N + n] - 48; o[i * N + n] = 48 + Math.sign(v) * (Math.abs(v) * i >> 2); } return o; };
  // the eight pages: set is { saw: [bite, fold], square: [bite, fold] }. As they were when both are 0
  const pages = (set, first) => [set.saw, set.square].flatMap(([b, f], q) => [0, 1, 2, 3].map(k => b || f ? page(q, k, b, f) : first[q * 4 + k]));

  const FOLD = Uint8Array.from({ length: 96 }, (_, v) => 48 + Math.round(47 * Math.tanh(1.6 * Math.sin(3 * (v - 48) / 47)))), SOFT = Uint8Array.from({ length: 192 }, (_, v) => 48 + Math.round(47 * Math.tanh(1.3 * (v - 96) / 47)));
  const between = (a, b, c, n) => Math.round(n < 13.5 ? a + (b - a) * n / 13.5 : b + (c - b) * (n - 13.5) / 13.5);
  function shape(kind, from) {
    const o = new Uint8Array(8192).fill(48), at = i => from.subarray(i * N, i * N + N);
    for (let i = 4; i < 32; i++) { const w = o.subarray(i * N, i * N + N), x = at(i);
      if (kind == 'dirty') for (let n = 0; n < N; n++) w[n] = FOLD[x[n]];
      if (kind == 'sync') { const s = at(Math.min(31, (i >> 1) + 13)), step = (i - 4) * 48 + 256; for (let n = 0, p = 0; n < N; n++, p = p + step & 65535) w[n] = s[p >> 8]; }
      if (kind == 'talk') { const a = at(between(9, 14, 9, i - 4)), b = at(between(14, 17, 23, i - 4)); for (let n = 0; n < N; n++) w[n] = SOFT[a[n] + b[n]]; }
      if (kind == 'pulse') for (let n = 0; n < N; n++) w[n] = SOFT[96 + x[n] - x[n + 216 & 255]];
      let sum = 0; for (const v of w) sum += v; const d = 48 - (sum + 128 >> 8); if (d) for (let n = 0; n < N; n++) w[n] = Math.max(0, Math.min(95, w[n] + d)); }
    return fades(o); }
  // everything in memory that comes from them: [page, 8192 bytes]
  function cook(eight) {
    const m = new Map(eight.map((p, i) => [0x10 + i, p])), make = (kind, from, to) => m.set(to, shape(kind, m.get(from))), soft = (a, b) => m.set(b, m.get(a).map(v => (v * 184 >> 8) + 14));
    for (const i of [0, 1, 2, 3]) make('dirty', 0x10 + i, 0x27 + i); make('sync', 0x11, 0x2F); make('sync', 0x13, 0x30); make('talk', 0x12, 0x33); make('talk', 0x13, 0x34); make('pulse', 0x11, 0x37); make('pulse', 0x13, 0x39);
    for (let i = 0; i < 8; i++) soft(0x10 + i, 0x18 + i); for (let i = 0; i < 4; i++) soft(0x27 + i, 0x2B + i); soft(0x2F, 0x31); soft(0x30, 0x32); soft(0x33, 0x35); soft(0x34, 0x36); soft(0x37, 0x25); soft(0x39, 0x26);
    return [...m]; }
  // which bite and fold gave these four pages, or null. A browser may round a sample the other way, so nearly the same will do
  function guess(square, four, first) {
    const i = 20, at = p => p.subarray(i * N, i * N + N), off = (p, w) => { let m = 0; for (const v of w) m += v / N; let d = 0; for (let n = 0; n < N; n++) d += Math.abs(at(p)[n] - clip(Math.round(48 + 47 * (w[n] - m)))); return d; };
    if (four.every((p, k) => p.every((v, n) => v == first[k][n]))) return [0, 0]; let best = null, least = 40;
    for (let b = 0; b <= MOST; b++) for (let f = 0; f <= MOST; f++) if (b || f) { const d = off(four[2], wave(square, RESO[2], i, b, f)); if (d < least) { least = d; best = [b, f]; } }
    return best; }
  return { MOST, wave, pages, cook, guess };
})();
if (typeof module != 'undefined') module.exports = Waves;
