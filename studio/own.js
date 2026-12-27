// Turns any image into a picture for the player: 160 x 150, colours 0 to 15. The palette is all that moves, so an image needs bands
// that can flow: colours 1 to 8 go round, 0 is black, 9 to 12 stay, and 15 lights up with the kick.
const Own = (() => {
  const W = 160, H = 150, AX = 2, AY = 1.15, N = W * H, MOST = 3690;    // a pixel is wider than it is high. MOST: two pictures share 8K
  const P = typeof Player != 'undefined' ? Player : require('./player.js'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), band = v => 1 + (Math.floor(v) % 8 + 8) % 8;
  const light = (d, i) => (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255;
  // the shape in an image: what is not see-through, or else what is not the colour of its edge. null when there is none
  function shape({ w, h, data: d }) {
    const n = w * h, m = new Uint8Array(n).fill(1); let clear = 0; for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 128) clear++;
    if (clear > n * .02) { if (n - clear < n * .004) return null; for (let i = 0; i < n; i++) m[i] = d[i * 4 + 3] >= 128 ? 1 : 0; return m; }
    const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
    const mid = k => { const v = edge.map(i => d[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; }, c = [mid(0), mid(1), mid(2)], near = i => Math.abs(d[i * 4] - c[0]) + Math.abs(d[i * 4 + 1] - c[1]) + Math.abs(d[i * 4 + 2] - c[2]) < 90;
    if (edge.filter(near).length < edge.length * .8) return null; const todo = edge.filter(near); for (const i of todo) m[i] = 0;
    while (todo.length) { const i = todo.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && m[j] && near(j)) { m[j] = 0; todo.push(j); } }
    // letters have holes: the edge's colour inside the shape is see-through as well
    let left = 0; for (let i = 0; i < n; i++) { if (m[i] && near(i)) m[i] = 0; left += m[i]; } return left < n * .004 || left > n * .97 ? null : m;
  }
  // the image on the screen: how light, and how much of the shape, for every pixel. box: the part of it that matters, fill: units wide and high
  function place(im, m, box, wide, high, cover) {
    const [x0, y0, x1, y1] = box, bw = x1 - x0, bh = y1 - y0, s = (cover ? Math.max : Math.min)(wide / bw, high / bh), L = new Float32Array(N), M = new Float32Array(N), cx = (x0 + x1) / 2, cy = cover ? Math.max(high / s / 2, bh * .42) : (y0 + y1) / 2;      // in a tall photo the face is above the middle

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = cx + (x - W / 2) * AX / s, b = a + AX / s, c = cy + (y - H / 2) * AY / s, e = c + AY / s, nx = clamp(Math.ceil(b - a), 1, 12), ny = clamp(Math.ceil(e - c), 1, 12); let l = 0, k = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = Math.floor(a + (i + .5) / nx * (b - a)), v = Math.floor(c + (j + .5) / ny * (e - c)); if (u < 0 || v < 0 || u >= im.w || v >= im.h) continue; const q = v * im.w + u, on = m ? m[q] : 1; if (on) { l += light(im.data, q * 4); k++; } }
      L[y * W + x] = k ? l / k : 0; M[y * W + x] = k / nx / ny; }
    return [L, M]; }
  function blur(a, r) { if (r < .3) return a; let b = Float32Array.from(a); const go = (step, n, lines, jump, rad) => { const R = Math.max(1, Math.round(rad)), mix = Math.min(1, rad); for (let l = 0; l < lines; l++) { const at = l * jump, v = i => b0[at + clamp(i, 0, n - 1) * step]; let s = 0; for (let i = -R; i <= R; i++) s += v(i); for (let i = 0; i < n; i++) { b[at + i * step] = (1 - mix) * v(i) + mix * s / (2 * R + 1); s += v(i + R + 1) - v(i - R); } } }; let b0;
    for (let k = 0; k < 2; k++) { b0 = b.slice(); go(1, W, H, W, r / AX * 1.4); b0 = b.slice(); go(W, H, W, 1, r / AY * 1.4); } return b; }
  function away(on) {                                                   // how far each pixel is from the shape
    const up = new Float32Array(N).fill(1e6), o = new Float32Array(N); for (let x = 0; x < W; x++) { for (let y = 0, d = 1e6; y < H; y++) { d = on[y * W + x] ? 0 : d + AY; up[y * W + x] = d; } for (let y = H - 1, d = 1e6; y >= 0; y--) { d = on[y * W + x] ? 0 : d + AY; up[y * W + x] = Math.min(up[y * W + x], d); } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let b = 1e12; for (let k = 0; k < W; k++) { const u = up[y * W + k], q = (x - k) * AX, v = u * u + q * q; if (v < b) b = v; } o[y * W + x] = Math.sqrt(b); } return o; }
  function tidy(p, r) {                                                 // specks go: a pixel with few like it nearby becomes what is around it most
    const o = p.slice(), n = new Uint8Array(16), few = r < 2 ? 2 : (2 * r + 1) ** 2 * .4; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { n.fill(0); let best = p[y * W + x]; for (let j = Math.max(0, y - r); j <= Math.min(H - 1, y + r); j++) for (let k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) n[p[j * W + k]]++; if (n[best] > few) continue; for (let c = 0; c < 16; c++) if (n[c] > n[best]) best = c; o[y * W + x] = best; } return o; }
  const ranks = (L, use) => { const v = Array.from(L).filter((_, i) => use(i)).sort((a, b) => a - b), at = q => v[clamp(Math.floor(q * v.length), 0, v.length - 1)] ?? 0; return { v, at, of: x => { let a = 0, b = v.length; while (a < b) { const m = a + b >> 1; if (v[m] < x) a = m + 1; else b = m; } return a / Math.max(1, v.length); } }; };
  // the still part, in four tones. One flat colour becomes the one that lights up with the kick
  function tones(L, use, edge) { const r = ranks(L, use), lo = r.at(.03), hi = r.at(.97), flat = !r.v.length || hi - lo < .12; return i => { if (flat) return 15; if (edge(i) && L[i] < lo) return 15; const v = (L[i] - lo) / (hi - lo); return v < .2 ? 0 : v < .45 ? 10 : v < .78 ? 15 : 9; }; }
  const DX = i => (i % W - W / 2 + .5) * AX, DY = i => ((i / W | 0) - H / 2) * AY;
  // bubbles that fly out of the middle and grow, as in the hacker pack: every place of one is drawn, each in the next colour
  let foam = null; function bubbles() {
    if (foam) return foam; let seed = 26; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, all = [], p = new Uint8Array(N);
    for (let k = 0; k < 34; k++) { const a = k * 2.39996 + rnd() * .2, lag = Math.floor(rnd() * 8), size = [.05, .07, .09, .13][Math.floor(rnd() * 4)]; let at = 24 * (1 + rnd() * .4); for (let j = 0; j < 16; j++) { all.push([at, size, a, j + lag]); at *= 1 + 2.9 * size; } }
    all.sort((a, b) => a[0] - b[0]); for (const [at, size, a, c] of all) { const x = at * Math.cos(a), y = at * Math.sin(a), q = at * size; if (Math.abs(x) - q > W || Math.abs(y) - q > H * AY / 2) continue; for (let i = 0; i < N; i++) if (Math.hypot(DX(i) - x, DY(i) - y) < q) p[i] = 1 + c % 8; }
    return foam = p; }
  function draw(im, m, style, amount, soft) {
    const p = new Uint8Array(N), all = [0, 0, im.w, im.h];
    if (style == 'melt') { const [L0] = place(im, null, all, W * AX, H * AY, true), L = blur(L0, Math.max(0, 5 - amount) * 1.2 + soft), r = ranks(L, () => true), lo = r.at(.01), hi = Math.max(lo + .02, r.at(.99)), k = 8 * (1 + Math.max(0, amount - 5) * .2);
      for (let i = 0; i < N; i++) { const v = .55 * r.of(L[i]) + .45 * clamp((L[i] - lo) / (hi - lo), 0, 1); p[i] = v < .16 ? 0 : v > .93 ? 9 : band((v - .16) / .77 * k * .999); } return p; }
    let box = all; if (m) { let a = im.w, b = im.h, c = 0, e = 0; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % im.w, y = i / im.w | 0; a = Math.min(a, x); c = Math.max(c, x + 1); b = Math.min(b, y); e = Math.max(e, y + 1); } box = [a, b, c, e]; }
    const size = .4 + amount * .055;
    if (style == 'echoes') { const [L, M] = place(im, m, box, W * AX * size, H * AY * size), S = blur(M, soft), on = S.map(v => v > .42 ? 1 : 0), d = away(on), deep = away(on.map(v => 1 - v)), B = blur(L, soft), t = tones(B, i => deep[i] > 2.5, i => M[i] < .9); for (let i = 0; i < N; i++) p[i] = on[i] ? t(i) : d[i] < 4 ? 0 : band((d[i] - 4) / 6); return p; }
    // freeze and bubbles: behind the shape a spiral that turns, or bubbles. Or, without a shape, wherever the image is dark
    const foam = style == 'bubbles' && bubbles(), back = foam ? i => foam[i] : i => { const x = DX(i), y = DY(i), d = Math.hypot(x, y) + 1; return band(Math.atan2(y, x) / (2 * Math.PI) * 16 + Math.log(d) * 7); };
    if (m) { const [L, M] = place(im, m, box, W * AX * (.5 + amount * .05), H * AY * (.5 + amount * .05)), S = blur(M, soft), on = S.map(v => v > .42 ? 1 : 0), d = away(on), deep = away(on.map(v => 1 - v)), B = blur(L, soft), t = tones(B, i => deep[i] > 2.5, i => M[i] < .9); for (let i = 0; i < N; i++) p[i] = on[i] ? t(i) : d[i] < 4 ? 0 : back(i); return p; }
    const [L0] = place(im, null, all, W * AX, H * AY, true), L = blur(L0, .5 + soft), r = ranks(L, () => true), rim = ranks(L, i => i % W < 6 || i % W > W - 7 || i < W * 6).at(.5) > r.at(.5);
    const cut = r.at(rim ? .9 - amount * .07 : .1 + amount * .07), q = v => r.at(rim ? v * (.9 - amount * .07) : 1 - v * (.9 - amount * .07)), a = q(rim ? .35 : .65), b = q(rim ? .75 : .25);
    for (let i = 0; i < N; i++) p[i] = (rim ? L[i] > cut : L[i] < cut) ? back(i) : rim ? L[i] < a ? 0 : L[i] < b ? 10 : 15 : L[i] < a ? 10 : L[i] < b ? 15 : 9; return p;
  }
  const pack = p => P.lz(p.map(v => v * 17), 8000);
  // im: { w, h, data } as a canvas gives it. The picture, packed, and how much it had to be simplified to fit
  function make(im, style, amount, most = MOST) {
    const m = shape(im); if (style == 'echoes' && !m) return null;
    for (const [n, [soft, rows, wide]] of [[0, 1, 1], [.6, 1, 1], [.6, 2, 1], [1, 2, 2], [2, 2, 2], [3.5, 2, 3], [6, 2, 3], [10, 2, 3], [20, 2, 3]].entries()) {
      let p = draw(im, m, style, amount, soft); for (let k = 0; k < 2; k++) p = tidy(p, wide); if (rows > 1) for (let y = 1; y < H; y += 2) p.copyWithin(y * W, y * W - W, y * W); const z = pack(p); if (z.length <= most) return { picture: p, packed: z, simpler: n }; }
    return null; }
  // a pack like the ready-made ones. pics: four packed pictures. They come in pairs of 8K, so the order may have to start elsewhere
  function bundle(look, pics) {
    const D = typeof Disk != 'undefined' ? Disk : require('./disk.js'), ok = o => pics[o[0]].length + pics[o[1]].length + 77 <= 8192 && pics[o[2]].length + pics[o[3]].length <= 8192, o = [[0, 1, 2, 3], [1, 2, 3, 0], [0, 2, 1, 3], [2, 0, 1, 3], [2, 1, 3, 0]].find(ok); if (!o) return null;
    const c = l => l.map(D.reg), head = [look.speed, look.turns ? 64 : 0, look.ramps.length, ...c(look.fixed), ...c(look.hits.flat()), ...c(look.ramps.flat())]; while (head.length < 77) head.push(0);
    const b64 = (...a) => { let s = ''; for (const x of a) for (const v of x) s += String.fromCharCode(v); return btoa(s); }; return { ...look, files: [b64(head, pics[o[0]], pics[o[1]]), b64(pics[o[2]], pics[o[3]])] }; }
  return { bundle, W, H, MOST, STYLES: ['echoes', 'melt', 'freeze', 'bubbles'], shape, make, pack };
})();
if (typeof module != 'undefined') module.exports = Own;
