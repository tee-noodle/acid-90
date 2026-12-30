// Makes a player disk: songs with their jams, one after another, over pictures that move. Its own program is in player-data.js.
const Player = (() => {
  const ROOM = 8192, TITLE = 17, SONG = 3328, JAM = 3334, PAGES = [16, 17, 18, 19, 20, 21, 22, 23, 32, 33, 34, 35, 36, 37, 38, 58];
  const data = typeof PLAYER != 'undefined' ? PLAYER : require('./player-data.js'), D = typeof Disk != 'undefined' ? Disk : require('./disk.js');
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), ascii = s => [...s].map(c => c.charCodeAt(0)), two = v => [v >> 8, v & 255];
  const body = b => b.slice(5, 5 + D.word(b, 1)), even = b => { if (b.length % 2 == 0) return b; const x = new Uint8Array(b.length + 1); x.set(b); return x; };
  // letters the player can show: space to Z. A $ in the scroller becomes the title of the song
  const plain = s => s.normalize('NFD').toUpperCase().replace(/[\u0300-\u036F]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, '...').replace(/[\u2013\u2014]/g, '-').replace(/\s/g, ' ').replace(/[^ -Z]/g, '');
  const title = s => plain(s).replace(/\$/g, '').slice(0, TITLE);

  // ---- packing: 1 to 127 bytes as they are, $80 up 3 to 66 from up to 256 back, $C0 up 4 to 67 from further back, 0 ends ----
  function lz(s, W = 4096) {
    const n = s.length, M = Array(n), head = new Map();
    for (let i = 0; i < n - 2; i++) {
      const k = s[i] << 16 | s[i + 1] << 8 | s[i + 2]; let c = head.get(k), nl = 0, no = 0, fl = 0, fo = 0; if (!c) head.set(k, c = []);
      for (let q = c.length - 1, stop = Math.max(0, c.length - 400); q >= stop; q--) { const j = c[q], o = i - j; if (o > W) break; let l = 3; while (l < 67 && i + l < n && s[j + l] == s[i + l]) l++; if (o <= 256 && l > nl) { nl = l; no = o; } if (l > fl) { fl = l; fo = o; } if (l == 67) break; }
      M[i] = [nl, no, fl, fo]; c.push(i); }
    const cost = new Float64Array(n + 1), off = new Int32Array(n), len = new Int32Array(n);
    for (let i = n - 1; i >= 0; i--) { let b = cost[i + 1] + 1.06, o = 0, z = 1; if (M[i]) { const [l, a, L, A] = M[i];
        for (let q = 3; q <= Math.min(l, 66); q++) { const v = cost[i + q] + 2; if (v < b) { b = v; o = a; z = q; } } for (let q = 4; q <= L; q++) { const v = cost[i + q] + 3; if (v < b) { b = v; o = A; z = q; } } }
      cost[i] = b; off[i] = o; len[i] = z; }
    const out = []; let lit = []; const flush = () => { for (let i = 0; i < lit.length; i += 127) { const p = lit.slice(i, i + 127); out.push(p.length, ...p); } lit = []; };
    for (let i = 0; i < n; i += len[i]) { const o = off[i], q = len[i]; if (!o) { lit.push(s[i]); continue; } flush(); if (o <= 256 && q <= 66) out.push(128 | q - 3, o - 1); else out.push(192 | q - 4, o >> 8, o & 255); }
    flush(); out.push(0); return Uint8Array.from(out);
  }
  function unlz(b, i = 0) { const o = []; for (let t; t = b[i++];) { if (t < 128) { while (t--) o.push(b[i++]); continue; } let l, f; if (t < 192) { l = (t & 63) + 3; f = b[i++] + 1; } else { l = (t & 63) + 4; f = b[i] << 8 | b[i + 1]; i += 2; } if (f > o.length) throw Error('This player disk is damaged'); while (l--) o.push(o[o.length - f]); } return [Uint8Array.from(o), i]; }

  // ---- songs. A song file: 4608 bytes, see song.asm. The jam is at 3328: JM, 1, how many, sum, changes. Its knobs at 4096: KN, 2, how many, sum, places at the start, slides, boxes at the start. Older ones end before that ----
  const sum = (b, from, to) => { let s = 0; for (let i = from; i < to; i++) s += b[i]; return s; };
  const good = b => b.length >= SONG && b[0] == 65 && b[1] == 57 && (sum(b, 6, SONG) & 65535) == D.word(b, 4);
  function events(b) {
    const n = b[SONG + 3]; if (b.length >= 4096 && b[SONG] == 74 && b[SONG + 1] == 77 && b[SONG + 2] == 1 && n && (D.word(b, 4) + n + sum(b, JAM, 4096) & 65535) == D.word(b, SONG + 4)) return [b.slice(JAM, JAM + 3 * n), true];
    // without a jam it plays all its patterns, four bars each, at least 16 bars
    let p = []; for (let i = 0; i < 32; i++) if ([0, 1].some(t => b.subarray(256 + t * 1024 + i * 32).subarray(0, 16).some(v => v != 255)) || b.subarray(2304 + i * 32).subarray(0, 32).some(v => v)) p.push(i);
    if (!p.length) p = [0]; const once = p, times = Math.ceil(4 / p.length); p = Array.from({ length: times }, () => once).flat();
    return [Uint8Array.from([...p.flatMap((v, i) => [...two(i * 64), 96 + v]), ...two(p.length * 64), 255]), false]; }
  const right = (b, n = b[4099]) => b.length >= 4608 && b[4096] == 75 && b[4097] == 78 && (b[4098] == 1 || b[4098] == 2) && (D.word(b, 3332) + n + sum(b, 4102, 4608) & 65535) == D.word(b, 4100);
  function knobs(b, jam) { if (jam && right(b)) { const k = b.slice(4096, 4608); if (k[2] < 2) { k[2] = 2; k[3] = Math.min(k[3], 163); k.fill(0, 505).fill(255, 506); } return k; } const k = new Uint8Array(512); k.set([75, 78, 2]); return k.fill(255, 6, 16).fill(255, 506); }      // else none moves
  // the sums of a song's jam and knobs, after something in it was changed
  const seal = f => { D.setWord(f, 4, sum(f, 6, SONG)); if (f[SONG] == 74) D.setWord(f, SONG + 4, D.word(f, 4) + f[SONG + 3] + sum(f, JAM, 4096)); if (f[4096] == 75) D.setWord(f, 4100, D.word(f, SONG + 4) + f[4099] + sum(f, 4102, 4608)); return f; };
  function squeeze(b) {                                                 // what one song needs on the disk, without its title
    if (!good(b)) throw Error('That song is damaged'); const [ev, jam] = events(b), steps = ev[ev.length - 3] << 8 | ev[ev.length - 2], secs = Math.round(steps * 15 / b[6]);
    return { steps, secs, jam, packed: lz(Uint8Array.from([...b.subarray(0, SONG), 74, 77, 1, ev.length / 3, 0, 0, ...ev, ...Array(762 - ev.length).fill(0), ...knobs(b, jam)])) }; }
  const size = (list, text) => 6 + 2 * list.length + text.length + 1 + list.reduce((a, s) => a + s.title.length + 5 + s.packed.length, 0);
  function pack(list, text) {
    if (!list.length) throw Error('there is no song on it'); if (!text.replace(/\$/g, '')) throw Error('the scroller needs some text'); if (list.length > 255 || size(list, text) > ROOM) throw Error('the songs do not fit');
    const head = 6 + 2 * list.length, out = [...ascii(text), 0], at = []; for (const s of list) { at.push(...two(head + out.length)); out.push(...ascii(s.title), 0, ...two(s.steps), s.secs / 60 | 0, s.secs % 60); for (const v of s.packed) out.push(v); }
    return Uint8Array.from([65, 80, 1, list.length, ...two(head), ...at, ...out]); }
  function open(d) {                                                    // the songs of a player disk, as song files, and its scroller
    const b = D.file(d, 'SONGS').body, text = i => { let s = ''; while (b[i]) s += String.fromCharCode(b[i++]); return s; }; if (b[0] != 65 || b[1] != 80 || b[2] != 1) throw Error('This player disk is not one the Studio knows');
    return { text: text(D.word(b, 4)), songs: Array.from({ length: b[3] }, (_, i) => { const at = D.word(b, 6 + 2 * i), t = text(at), [u] = unlz(b, at + t.length + 5), f = new Uint8Array(4608); f.set(u.subarray(0, 4608)); return { title: title(t), file: seal(f) }; }) }; }

  function parts(d) {                                                   // and all the rest of it: drums, waves, pictures and what their colours do
    const c = D.file(d, 'PLAY1').body, t = D.tableAt(c), drum = [0, 1, 2].map(i => D.file(d, 'DRUM' + i).body), drums = Array.from({ length: 8 }, (_, i) => { const a = t + i * 6; return drum[c[a] - 0x22].slice(D.word(c, a + 1) - 0x6000, D.word(c, a + 3) - 0x6000); });
    const files = [1, 2].map(i => { let s = ''; for (const v of D.file(d, 'TRIP' + i).body) s += String.fromCharCode(v); return btoa(s); }), h = raw(files[0]), n = h[2]; if (!n || n > 8) throw Error('The pictures of this player disk are not ones the Studio knows');
    const col = (at, k) => Array.from(h.subarray(at, at + k), D.colour), hits = col(7, 6); return { drums, waves: Array.from({ length: 8 }, (_, i) => D.file(d, 'W' + i).body), look: { files, speed: h[0], turns: !!h[1], fixed: col(3, 4), hits: [0, 2, 4].map(i => hits.slice(i, i + 2)), ramps: Array.from({ length: n }, (_, i) => col(13 + i * 8, 8)) } }; }

  // ---- the disk, from nothing: 35 tracks, files one after another ----
  function layout(files) {
    const d = new Uint8Array(161280).fill(255), fat = 307 * 256, dir = 308 * 256; d.fill(0, fat + 68, fat + 256); let g = 0;
    files.forEach(([name, ext, type, b], n) => { const need = Math.max(1, Math.ceil(b.length / 2304)); if (g + need > 68) throw Error('the disk is full');
      d.set([...ascii(name.padEnd(8) + ext), type, 0, g, ...two(b.length % 256 || 256), ...Array(16).fill(0)], dir + n * 32);
      for (let i = 0; i < need; i++, g++) { const part = b.subarray(i * 2304, i * 2304 + 2304), t = (g >> 1) + (g >= 34); d.set(part, (t * 18 + (g & 1) * 9) * 256); d[fat + g] = i + 1 < need ? g + 1 : 0xC0 + Math.ceil(part.length / 256); } });
    return d; }
  const bin = (at, b, exec = 0) => Uint8Array.from([0, ...two(b.length), ...two(at), ...b, 255, 0, 0, ...two(exec)]);
  // o: Acid-90's disk as Disk.open gives it. drums and waves: as for Disk.build
  function build(o, { drums, waves, name, pack: look, list, text }) {
    const f = Object.fromEntries(Object.entries(data.files).map(([k, v]) => [k, raw(v)])), p = D.pages(drums, o.caps, 0x22); if (!p) throw Error('the drums are too long together');
    const code = body(f.PLAY1); code.set(p.table, D.tableAt(code));
    const loads = [...waves.map((w, i) => ['W' + i, w]), ['PLAY1', code], ['PLAY2', body(f.PLAY2)], ...p.mem.map((m, i) => ['DRUM' + i, m.subarray(0, Math.max(2, p.end[i]))]), ...look.files.map((b, i) => ['TRIP' + (i + 1), raw(b)]), ['SONGS', pack(list, text)]].map(([n, b]) => [n, even(b)]);
    const boot = { at: 0x7000, body: body(f.BOOT) }, sums = boot.body.slice(), tables = []; for (let i = 0; i + 80 <= sums.length; i++) if (PAGES.every((v, k) => sums[i + k * 5] == v)) tables.push(i); if (tables.length != 1 || loads.length != 16) throw Error('the player is not complete');
    loads.forEach(([, b], i) => { const [w, s] = D.total(b); D.setWord(sums, tables[0] + i * 5 + 1, w); D.setWord(sums, tables[0] + i * 5 + 3, s); });
    name = D.clean(name || '').trim(); if (name) D.title(boot, sums, name);
    const d = layout([['PLAYER', 'BAS', 0, f.PLAYER], ['CHECK', 'BIN', 2, bin(0x6700, D.checked(body(f.CHECK), boot.body, sums), 0x6700)], ['BOOT', 'BIN', 2, bin(0x7000, sums, 0x7000)], ...loads.map(([n, b]) => [n, 'BIN', 2, bin(0x4000, b)])]);
    for (const [n, b] of loads) { const got = D.file(d, n).body; if (got.length != b.length || got.some((v, i) => v != b[i])) throw Error(n + ' was not written correctly'); }
    return d; }

  // ---- pictures on the page: 160 x 150, one byte each, two pixels of the same colour ----
  const pictures = look => { const [a, b] = look.files.map(raw), out = []; let i = 77; for (const f of [a, b]) { for (let k = 0; k < 2; k++) { const [p, n] = unlz(f, i); out.push(p.map(v => v & 15)); i = n; } i = 0; } return out; };
  const colours = (look, ramp, turn, hits = [0, 0, 0]) => ['000', ...[0, 1, 2, 3, 4, 5, 6, 7].map(c => look.ramps[ramp % look.ramps.length][c - turn & 7]), ...look.fixed, ...look.hits.map((h, i) => h[hits[i] ? 1 : 0])];
  return { ROOM, TITLE, packs: data.packs, plain, title, good, events, seal, squeeze, size, pack, open, parts, build, pictures, colours, lz, unlz, lzpic: b => unlz(b)[0].map(v => v & 15) };
})();
if (typeof module != 'undefined') module.exports = Player;
