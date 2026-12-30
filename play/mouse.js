// Mouse and touch on the picture. The program on the disk only knows keys, so every click becomes the key for it.
// Hands is the half beside the machine: it reads where the cursor is, and presses. One press of an arrow can go any distance: for as long
// as the press lasts, the 1 in the program's "LDA #1" is another number. So undo, jam recording and drawing are all the program's own.
// The program is found by its code (FIND), so it may move in later versions. Where that fails, what needs only keys still works.
globalThis.Hands = class {
  static FIND = {                                               // two letters: a byte to keep the place of, .. any byte
    side: '86 0F 20 02 86 01 D6 vi C1 03', up: '86 01 20 02 86 FF D6 .. C1 02 27 .. 25 .. 8E vh vl D6 cx AB 85', row: '40 9B cy 84 07 D6', knob: 'CC 00 FF 20 .. CC 00 01 20 .. CC 01 FF',
    mute: 'D6 .. C1 02 25 .. 27 .. D6 .. 20 .. 96 .. 81 04 25 .. 5C 8E mh ml 3A A6 84 88 01', only: 'CC 00 02 DD .. 1A 10 96', ask: '96 as 88 01 97 .. 39', sure: 'CC 00 88 DD .. 96 su 8B 31',
    help: '0C he 86 03 B7 FF 98', keys: '8E FF 00 CE kh kl C6 FE', pan: '8E ph pl A6 85 4C 81 03', drum: '8E dh dl 96 .. 81 04 25 .. 8E .. .. 80 04 4C', voice: '9E bv 30 0A', jam: '96 ja 81 02 27 .. 81 04 27', tempo: '96 tb 81 C8 24 .. 4C 97 .. 7E' };
  constructor(x) { this.x = x; this.list = []; this.job = null; this.g = {}; }
  say(m) {                                                      // from the page
    const l = this.list.at(-1); if (l && l.t == m.t && m.ph == 'move' && l.ph == 'move' && (/^(knob|vol|tempo)$/.test(m.t) || m.t == 'note' && l.col == m.col)) this.list.pop();      // only the last place counts
    if (this.list.length < 64) this.list.push(m);
  }
  tick() {                                                      // before every 128 samples
    if (!this.job) { if (!this.list.length) return; if (!this.at) this.locate(); const m = this.list.shift(); this.job = { m, go: this.act(m) }; }
    if (this.job.go.next().done) this.job = null;
  }
  locate() {
    const x = this.x; this.ram = new Uint8Array(x.memory.buffer, x.rammem(), 524288); this.low = this.ram.subarray(0x20 * 8192, 0x21 * 8192); this.at = {}; this.v = {};
    for (const [name, text] of Object.entries(Hands.FIND)) { const s = text.split(' ').map(b => /^[0-9A-F]{2}$/.test(b) ? parseInt(b, 16) : b), found = this.at[name] = [];
      for (let p = this.ram.indexOf(s[0]); p >= 0; p = this.ram.indexOf(s[0], p + 1)) if (s.every((b, i) => typeof b == 'string' || this.ram[p + i] == b)) found.push(p);
      if (found.length) s.forEach((b, i) => { if (typeof b == 'string' && b != '..') this.v[b] = this.ram[found[0] + i]; }); }
    this.ready = Object.values(this.at).every(f => f.length);
  }
  get(name) { return this.low[this.v[name]]; }
  two(h, l) { return this.v[h] << 8 | this.v[l]; }
  seen(k) { return this.v.kh == null ? null : this.low[this.two('kh', 'kl') + k[1]] >> k[0] & 1; }
  *till(f, most = 120) { while (!f() && most--) yield; }
  // press k once. swap: [place, bytes] to have in the program meanwhile
  *press(k, swap = [], ctrl = false) {
    const x = this.x, C = [6, 4], back = []; if (this.v.kh == null) { if (ctrl) { x.key(...C, 1); yield* this.till(() => 0, 24); } x.key(...k, 1); yield* this.till(() => 0, 24); x.key(...k, 0); if (ctrl) x.key(...C, 0); yield* this.till(() => 0, 24); return; }
    yield* this.till(() => new Uint8Array(x.memory.buffer, x.iomem(), 256)[0xA6] != 0x3E, 4000);          // at the disk
    for (const [name, off, bytes] of swap) for (const p of this.at[name]) { back.push([p + off, this.ram.slice(p + off, p + off + bytes.length)]); this.ram.set(bytes, p + off); }
    x.key(...C, ctrl ? 1 : 0); yield* this.till(() => this.seen(C) == (ctrl ? 1 : 0));
    x.key(...k, 1); yield* this.till(() => this.seen(k)); x.key(...k, 0); if (ctrl) x.key(...C, 0); yield* this.till(() => !this.seen(k) && !this.seen(C));      // up again: it has done the work
    for (const [p, b] of back) this.ram.set(b, p);
  }
  *cursor(col, row) {
    const K = Hands.K, d = col - this.get('cx') & (this.get('vi') == 3 ? 3 : 15); if (d || /^1[67]$/.test(this.get('as'))) yield* this.press(K.RIGHT, [['side', 5, [d]]]);      // also an answer to CLR ?: no
    if (row != null) { const u = this.get('cy') - row & 7; if (u) yield* this.press(K.UP, [['up', 1, [u]]]); }
  }
  step(col) { return this.two2(this.v.bv) + 18 + col; }
  two2(a) { return this.low[a] << 8 | this.low[a + 1]; }
  *note(col, n) { yield* this.cursor(col); const was = this.low[this.step(col)]; if (was != n) yield* this.press(Hands.K.UP, [['up', 1, [n - (was == 255 ? -1 : was) & 255]]]); }
  *clear(col) { yield* this.cursor(col); if (this.low[this.step(col)] != 255) yield* this.press(Hands.K.ENTER); }
  *act(m) {
    const K = Hands.K, low = this.low, view = () => this.get('vi'), g = this.g;
    if (m.t == 'key') return yield* this.press(K[m.k], [], m.ctrl);
    if (!this.ready) return;
    if (m.t == 'help') return yield* this.press(this.get('he') == 1 && !m.shut ? K['?'] : K.ENTER);
    if (this.get('he')) return;
    if (m.t == 'head') { const a = this.get('as'); return yield* a == 16 || a == 17 ? this.press(K.ENTER) : a == 14 ? this.press(K.R, [], true) : a == 10 || a == 19 ? this.press(K[this.get('su') + 1]) : a == 2 || a == 3 ? this.till(() => 1) : this.press(K.F2); }
    if (m.t == 'tempo') {                                       // off: how far from where it was. One press of > goes there: its LDA <bpm is LDA #what's wanted - 1 for the moment
      const now = this.get('tb'); if (m.ph == 'down') g.bpm = now; const to = Math.max(60, Math.min(200, g.bpm + m.off)); g.bpm = to - m.off; if (to != now) yield* this.press(K['>'], [['tempo', 0, [0x86, to - 1]]]); return; }
    if (m.t == 'song') return yield* this.press(this.get('ja') > 2 ? K.SPACE : K.P);
    if (m.t == 'mute') return yield* this.press(K.M, [['mute', 0, [0xC6, m.v, 0xC1, 0xFF]]]);
    if (m.t == 'only') return yield* this.press(K[m.k], [['only', 1, [m.v, m.v]]]);
    if (m.view != view()) return;
    if (m.t == 'knob') { const now = low[this.two2(this.v.bv) + 10 + m.i], d = m.to - now; if (d) yield* this.press(K.Q, [['knob', 1, [m.i, d & 255]]]); return; }
    if (m.t == 'strip') return yield* this.cursor(m.v);
    if (m.t == 'vol') { yield* this.cursor(m.v); const d = m.to - low[this.two('vh', 'vl') + m.v]; if (d) yield* this.press(K.UP, [['up', 1, [d & 255]]]); return; }
    if (m.t == 'pan') { yield* this.cursor(m.v); for (let i = 0; i < 2 && low[this.two('ph', 'pl') + m.v] != m.to; i++) yield* this.press(K.ENTER); return; }
    if (m.t == 'drum') { const has = low[this.two('dh', 'dl') + (m.row > 3 ? 16 : 0) + m.col] == (m.row & 3) + 1; if (m.ph == 'down') g.want = m.wipe ? false : !has; yield* this.cursor(m.col, m.row); if (has != g.want) yield* this.press(K.ENTER); return; }
    if (m.t == 'flag') { const has = !!(low[this.step(m.col) + 16] & m.bit); if (m.ph == 'down') g.want = m.wipe ? false : !has; yield* this.cursor(m.col); if (has != g.want) yield* this.press({ 1: K.O, 2: K.A, 4: K.S }[m.bit]); return; }
    if (m.t == 'note') {
      if (m.wipe) return m.ph == 'up' ? undefined : yield* this.clear(m.col);
      if (m.ph == 'down') { const was = low[this.step(m.col)]; g.held = was != 255 && Math.abs(was - m.n) <= (m.soft ? 1 : 0) ? { col: m.col, was, from: m.n, moved: false } : null; yield* g.held ? this.cursor(m.col) : this.note(m.col, m.n); }
      else if (m.ph == 'move') { const h = g.held; if (!h) yield* this.note(m.col, m.n); else if (h.moved || m.n != h.from) { h.moved = true; yield* this.note(h.col, Math.max(0, Math.min(11, h.was + m.n - h.from))); } }
      else if (g.held && !g.held.moved) yield* this.clear(g.held.col);
    }
  }
};
{ const K = Hands.K = {}; ['@ABCDEFG', 'HIJKLMNO', 'PQRSTUVW'].forEach((r, i) => [...r].forEach((k, j) => K[k] = [i, j]));
  Object.assign(K, { X: [3, 0], Y: [3, 1], Z: [3, 2], UP: [3, 3], RIGHT: [3, 6], SPACE: [3, 7], '<': [5, 4], '>': [5, 6], '?': [5, 7], ENTER: [6, 0], F1: [6, 5], F2: [6, 6] }); for (let n = 1; n < 9; n++) K[n] = [4 + (n >> 3), n & 7]; }

// The half on the page. What is at x, y of the 320 x 192 picture: a list for the machine to do, and what to call it
const HALF = ['kick, snare, clap and rim', 'hats, cowbell and conga'];            // each half of the drums is a voice, with a mute of its own
globalThis.Mouse = {
  // soft: a finger, which gets more room where there is some
  spot(x, y, view, soft = false) {
    const key = (k, name) => ({ m: { t: 'key', k }, name }), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    if (view < 0) return { m: { t: 'help' }, name: 'Next page' };
    if (y < 16) return x < 97 ? key('C', 'Colours') : x < 142 ? { m: { t: 'head' }, name: 'Next bank, or yes' } : x < (soft ? 158 : 166) ? key('B', 'Swing') : x < (soft ? 250 : 216) ? { tempo: x < 190 ? -1 : 1, name: (x < 190 ? 'Slower' : 'Faster') + '. Hold, or drag' } : x >= (soft ? 250 : 260) ? key('SPACE', 'Play, stop') : null;
    if (y < 30) return key('GHJK'[clamp(x / 80 | 0, 0, 3)], ['Bass', 'Acid', 'Drums', 'Mixer'][clamp(x / 80 | 0, 0, 3)]);
    if (y >= 182) { if (x < 47) return { m: { t: 'song' }, name: 'Play the jam' }; if (x >= 276) return key('?', 'Help'); const n = clamp((x - 47) / 28 | 0, 0, 7), l = (x - 47) % 28; return { pattern: n + 1, light: l > 10 && l < 26 ? clamp((l - 10.5) / 5 | 0, 0, 2) : null, name: 'Pattern ' + (n + 1) + (l > 10 && l < 26 ? ', only ' + ['bass', 'acid', 'drums'][clamp((l - 10.5) / 5 | 0, 0, 2)] : ', hold for this track only') }; }
    if (y >= 152) { const v = clamp((y - 153) / 7 | 0, 0, 3); return x < 64 ? { m: { t: 'mute', v }, name: 'Mute ' + ['bass', 'acid', ...HALF][v] } : key('GHJJ'[v], ['Bass', 'Acid', 'Drums', 'Drums'][v]); }
    if (view < 2) {
      if (x < 98) { if (y >= 134) return x < 48 ? key('X', 'Range') : key('N', 'Wobble'); if (y >= 119) return key('Z', 'Wave'); const i = clamp((y - 34) / 17 | 0, 0, 4); return { drag: px => ({ t: 'knob', i, view, to: clamp(Math.round((px - 8) / 82 * 31), 0, 31) }), name: ['Cutoff', 'Resonance', 'Envelope', 'Decay', 'Accent'][i] }; }
      if (y >= 138 || x < 110) return null; const col = px => clamp((px - 110) / 13 | 0, 0, 15);
      if (y >= 106) { const bit = y < 117 ? 1 : y < 127 ? 2 : 4; return { paint: true, drag: px => ({ t: 'flag', bit, view, col: col(px) }), name: { 1: 'Octave up', 2: 'Accent', 4: 'Slide' }[bit] }; }
      return { paint: true, note: true, drag: (px, py) => ({ t: 'note', view, col: col(px), n: clamp(11 - Math.floor((py - 33) / 6), 0, 11) }), name: 'Note' }; }
    if (view == 2) { if (y >= 138) return null; if (x < 65) return { m: { t: 'mute', v: y < 83.5 ? 2 : 3 }, name: 'Mute ' + HALF[y < 83.5 ? 0 : 1] }; const at = px => { let c = 15; while (c && px < 65.5 + c * 15 + (c >> 2) * 2) c--; return c; }, row = py => { const r = py < 83.5 ? (py - 34) / 12 : (py - 38) / 12; return clamp(Math.floor(r), 0, 7); };
      return { paint: true, drag: (px, py) => ({ t: 'drum', view, col: at(px), row: row(py) }), name: ['Kick', 'Snare', 'Clap', 'Rim', 'Closed hat', 'Open hat', 'Cowbell', 'Conga'][row(y)] }; }
    const v = clamp(x / 80 | 0, 0, 3), l = x % 80; if (y >= 131 && y < 147) return { m: { t: 'mute', v }, name: 'Mute' };
    if (y >= 112 && y < 128 && v < 2) return { m: { t: 'pan', v, view, to: clamp((l - 5) / 23 | 0, 0, 2) }, name: ['Left', 'Centre', 'Right'][clamp((l - 5) / 23 | 0, 0, 2)] };
    if (y >= 48 && y < 111) return { drag: (_, py) => ({ t: 'vol', v, view, to: clamp(3 - Math.floor((py - 49) / 15), 0, 3) }), name: 'Volume' };
    return { m: { t: 'strip', v, view }, name: 'Choose this one' };
  },
  // c: the picture. on(): is it running; view(): the screen it shows, -1 for the help; send(m); edit(): a pattern or sound was changed
  attach(c, { on, view, send, edit = () => {} }) {
    const b = c.parentElement; let s = null, run = null;          // the border counts too: the top and bottom rows are thin for a finger
    // held: slowly at first, then in bigger steps
    const tempo = { off: 0, go(off, ph = 'move') { this.off = off; go({ t: 'tempo', off, ph }); }, stop() { clearTimeout(run); run = null; },
      hold(way) { this.stop(); this.go(way, 'down'); let ms = 350; const more = wait => run = setTimeout(() => { this.go(this.off + way * (ms < 900 ? 1 : ms < 1600 ? 2 : 4)); ms += 50; more(50); }, wait); more(350); } };
    const place = e => { const r = c.getBoundingClientRect(), z = getComputedStyle(c).objectFit == 'contain' ? Math.min(r.width / 5, r.height / 3) : 0, w = z ? z * 5 : r.width, h = z ? z * 3 : r.height; return [(e.clientX - r.left - (r.width - w) / 2) / w * 320, (e.clientY - r.top - (r.height - h) / 2) / h * 192]; };
    const inside = ([x, y]) => [Math.max(0, Math.min(319.9, x)), Math.max(0, Math.min(191.9, y))];
    const go = m => { send(m); if (!/^(help|song|strip|only)$/.test(m.t) && !(m.t == 'key' && /^([GHJKLP1-8?]|SPACE)$/.test(m.k))) edit(); };
    b.onpointerdown = e => {
      if (!on() || s || e.button > 2 || e.button == 1) return; const p = place(e), [x, y] = inside(p), h = Mouse.spot(x, y, view(), e.pointerType != 'mouse'); if (!h || Math.hypot(p[0] - x, p[1] - y) > 14) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {}
      s = { h, id: e.pointerId, soft: e.pointerType != 'mouse', wipe: e.button == 2 && !!h.paint, x, y }; if (e.button == 2 && !h.paint) return s = null;
      if (h.tempo) return tempo.hold(h.tempo);
      if (h.pattern) { if (h.light != null && !s.soft) { go({ t: 'only', v: h.light, k: h.pattern }); return s.did = true; } if (e.shiftKey || e.ctrlKey) { go({ t: 'key', k: h.pattern, ctrl: true }); return s.did = true; } s.timer = setTimeout(() => { s.did = true; go({ t: 'key', k: h.pattern, ctrl: true }); navigator.vibrate?.(15); }, 450); return; }
      if (h.drag) { const m = h.drag(x, y); s.last = JSON.stringify(m); s.first = m; go({ ...m, ph: 'down', soft: s.soft, wipe: s.wipe }); } else go(h.m);
    };
    b.onpointermove = e => {
      if (!s) { if (e.pointerType == 'mouse') { const h = on() ? Mouse.spot(...inside(place(e)), view()) : null; c.style.cursor = h ? 'pointer' : ''; const t = h?.name || ''; if (c.title != t) c.title = t; } return; }
      if (e.pointerId != s.id) return;
      if (s.h.tempo) { const [x, y] = place(e), d = x - s.x + s.y - y; if (!s.moved && Math.abs(d) < 4) return; if (!s.moved) { s.moved = true; tempo.stop(); s.back = tempo.off - Math.sign(d) * 1; s.x += Math.sign(d) * 4; } const off = s.back + Math.trunc((x - s.x + s.y - y) / 1.5); if (off != tempo.off) tempo.go(off); return; }      // right or up is faster
      if (!s.h.drag) return;
      for (const q of e.getCoalescedEvents?.() || [e]) step(q); };
    const step = e => {
      let [x, y] = place(e); if (s.h.paint && s.soft) { const a = Math.abs(x - s.x), b = Math.abs(y - s.y); if (!s.axis && Math.max(a, b) > 5) s.axis = a > b ? 'x' : 'y'; if (!s.axis) return; if (s.axis == 'x') y = s.y; else x = s.x; }      // a finger is not that steady
      const m = s.h.drag(x, y), t = JSON.stringify(m); if (t == s.last) return; s.last = t; go({ ...m, ph: 'move', wipe: s.wipe }); };
    b.onpointerup = e => { if (!s || e.pointerId != s.id) return; clearTimeout(s.timer); tempo.stop(); if (s.h.pattern && !s.did) go({ t: 'key', k: s.h.pattern }); if (s.h.note) send({ ...JSON.parse(s.last), ph: 'up', wipe: s.wipe }); s = null; };
    b.onpointercancel = b.onlostpointercapture = e => { if (!s || e.pointerId != s.id) return; clearTimeout(s.timer); tempo.stop(); s = null; };
    b.oncontextmenu = e => { if (on()) e.preventDefault(); };
    return { hold: k => /^[<>]$/.test(k) && on() && view() >= 0 && !tempo.hold(k == '<' ? -1 : 1), lift: k => /^[<>]$/.test(k) && !!run && !tempo.stop() };       // for the keys < and >
  },
};
