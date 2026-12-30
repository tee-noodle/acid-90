// Runs Acid-90 and makes its sound, as in ../play/engine.js, and lets the Studio change drums and colours while it plays.
class Engine {
  constructor(x, disk, rate, post, places) { this.x = x; this.post = post; this.places = places; this.todo = []; x._initialize?.(); new Uint8Array(x.memory.buffer).set(disk, x.diskmem()); x.start(rate); this.phase = this.start = -1; this.busy = this.wait = 0; }
  message(m) { if (m.hand && this.phase == 8) (this.hands ||= new Hands(this.x)).say(m.hand); if (m.key) this.x.key(m.key[0], m.key[1], m.down); if (m.drawn) this.busy = 0; if (m.live) this.todo.push(m.live); if (m.disk) new Uint8Array(this.x.memory.buffer).set(m.disk, this.x.diskmem()); }
  // the jam: its list is at $D800 in page 3. For a moment a short one is there instead, which brings everything up to date at once
  jam({ list, count, knobs, from }) {
    const { low, at, next } = this.jams(), playing = low[at.state] == 4; this.list = list; this.count = count; low[at.count] = count; this.room().set(list); if (this.places.jam.moves && knobs) { this.room().set(knobs, 0x300); this.turned = true; this.quiet = 0; } this.seen = this.sign();
    const start = from == null ? -1 : from * 16; this.start = -1;
    if (playing) { const now = start < 0 ? low[at.time] << 8 | low[at.time + 1] : start + (low[at.time + 1] & 15); low[at.time] = now >> 8; low[at.time + 1] = now; this.brief(now); next(0xD800); this.catching = true; }
    else if (start >= 0) { this.start = start; this.brief(start); this.left = 3000; }                       // P comes after this
  }
  jams() { const x = this.x, low = new Uint8Array(x.memory.buffer, x.rammem() + 0x20 * 8192, 256), at = this.places.jam; return { low, at, next: v => { low[at.next] = v >> 8; low[at.next + 1] = v; } }; }
  room() { const x = this.x; return new Uint8Array(x.memory.buffer, x.rammem() + 3 * 8192 + 0x1800, 2048); }
  sign() { const { low, at } = this.jams(), r = this.room(); let s = low[at.count]; for (let i = 0; i < 762; i++) s = Math.imul(s, 31) + r[i] | 0; if (at.moves) { for (let i = 0; i < 16 + 3 * r[0x303]; i++) if (i < 4 || i > 5) s = Math.imul(s, 31) + r[0x300 + i] | 0; if (r[0x302] > 1) for (let i = 506; i < 512; i++) s = Math.imul(s, 31) + r[0x300 + i] | 0; } return s; }
  // the knobs' slides are at $DB00, and what goes on with them now at $DD00, see src/knobplay.asm. This puts them where they are at the step now playing
  turn() {
    const { low, at } = this.jams(), r = this.room(), ram = new Uint8Array(this.x.memory.buffer, this.x.rammem(), 524288), now = low[at.time] << 8 | low[at.time + 1], put = (a, v) => { r[a] = v >> 8; r[a + 1] = v; };
    if (low[at.state] != 4) { this.turned = this.places.jam.moves && this.start >= 0; return; }                             // the program does it itself when the jam starts
    if (now != this.still) { this.still = now; this.quiet = 0; return; } const map = new Uint8Array(this.x.memory.buffer, this.x.iomem(), 256)[0xA6] & 63; if (++this.quiet < 4 || map == 3 || map == 0x3E) return;   // not in the middle of a new step
    const n = r[0x303], boxes = Array.from({ length: 6 }, (_, i) => r[0x302] > 1 ? r[0x300 + 506 + i] : 255), slides = Array(10).fill(null), value = k => { const s = slides[k]; if (!s) return r[0x306 + k]; return now >= s.at + s.long ? s.goal : s.from + (s.goal - s.from) * (now - s.at) / s.long; }; let t = 0, i = 0;
    for (; i < n; i++) { const a = 0x310 + i * 3, k = r[a + 1] >> 4; if (t + r[a] > now) { t += r[a]; break; } t += r[a]; if (k == 15) { t += 256 * r[a + 2]; continue; } if (k == 10) boxes[r[a + 1] & 15] = r[a + 2]; if (k > 9) continue;
      const was = slides[k], from = !was ? r[0x306 + k] : t >= was.at + was.long ? was.goal : Math.floor(was.from + (was.goal - was.from) * (t - was.at) / was.long); slides[k] = { at: t, long: r[a + 2] & 127 || 1, from, goal: (r[a + 1] & 15) * 2 + (r[a + 2] >> 7) }; }
    for (let k = 0; k < 10; k++) { const s = slides[k], st = 0x500 + k * 16; if (r[0x306 + k] > 31 && !s) { r[st + 2] = 0; continue; } const v = value(k); ram[0x20 * 8192 + this.knob(k)] = Math.floor(v + .5); if (!s || now >= s.at + s.long) { r[st + 2] = 0; continue; }
      const rate = Math.trunc((s.goal - s.from) * 256 / s.long); r[st + 2] = s.at + s.long - now; r[st + 3] = s.goal; put(st + 4, Math.round(v * 256) + 128); put(st + 6, rate); put(st + 8, rate >> 4); }
    this.places.jam.boxes.forEach((a, i) => { if (boxes[i] < 128) ram[0x20 * 8192 + a] = boxes[i]; });      // wave, range and wobble
    put(0x5A0, i < n ? t : 0xFFFF); put(0x5A2, 0xDB10 + i * 3); r[0x5A4] = n - i; this.turned = false;
  }
  knob(k) { return this.places.jam.knobs[k / 5 | 0] + k % 5; }
  brief(step) {                                                  // how everything stands at a step, as changes for step 0. Then one that never comes
    const s = Array(7).fill(-1), l = this.list; for (let i = 0; i < this.count - 1; i++) { if ((l[i * 3] << 8 | l[i * 3 + 1]) > step) break; const w = l[i * 3 + 2]; if (w < 96) s[w >> 5] = w; else if (w < 128) for (const t of [0, 1, 2]) s[t] = t * 32 + (w & 31); else s[3 + (w >> 1 & 3)] = w; }
    const l2 = s.filter(w => w >= 0); this.room().set([...l2.flatMap(w => [0, 0, w]), 0xFE, 0xFF, 0]); this.done = 0xD800 + l2.length * 3; }
  follow() {                                                    // back to the real list once that has been played
    const { low, at, next } = this.jams(), go = () => { const now = low[at.time] << 8 | low[at.time + 1]; let i = 0; while (i < this.count - 1 && (this.list[i * 3] << 8 | this.list[i * 3 + 1]) <= now) i++; next(0xD800 + i * 3); }, ready = (low[at.next] << 8 | low[at.next + 1]) == this.done;
    if (this.catching && (ready || low[at.state] != 4)) { this.catching = false; this.room().set(this.list); if (low[at.state] == 4) go(); }
    if (this.start >= 0 && low[at.state] < 3 && !--this.left) { this.start = -1; this.room().set(this.list); }       // P never came
    if (this.start >= 0 && low[at.state] == 4 && ready) { const now = this.start + low[at.time + 1]; this.start = -1; this.room().set(this.list); low[at.time] = now >> 8; low[at.time + 1] = now; go(); }
  }
  live({ drums, looks, look, jam, waves, turn }) {
    if (jam) this.jam(jam);
    if (turn && this.places.jam.moves) { this.room().set(turn, 0x300); this.turned = true; this.quiet = 0; this.seen = this.sign(); }   // while a line is dragged
    const x = this.x, b = x.memory.buffer, ram = new Uint8Array(b, x.rammem(), 524288), io = new Uint8Array(b, x.iomem(), 256), low = 0x20 * 8192, p = this.places;
    const word = (at, v) => { ram[at] = v >> 8; ram[at + 1] = v; };
    if (drums) {                                                // both drum voices go and wait in the silence at the start first
      const at = v => { const a = ram[low + v] << 8 | ram[low + v + 1]; return (io[0xA0 + (a >> 13)] & 63) * 8192 + (a & 8191); };
      word(low + p.end1, 0x6000); word(at(p.play1), 0x6000); io[0xA3] = 0x22; word(low + p.end2, 0x8000); word(at(p.play2), 0x8000); io[0xA4] = 0x22;
      for (const [a, d] of drums) ram.set(d, a); }
    if (looks) for (const [a, d] of looks) ram.set(d, a);
    if (waves) for (const [page, d] of waves) ram.set(d, page * 8192);
    if (look != null) word(low + p.skin, look);
    if ((looks || look != null) && io[0x98] & 128) { const s = low + (ram[low + p.skin] << 8 | ram[low + p.skin + 1]); for (let i = 0; i < 16; i++) io[0xB0 + i] = ram[s + i]; }
  }
  fill(left, right, from, n) {                                  // at most 128 samples at a time
    const x = this.x; if (this.todo.length && this.phase == 8 && new Uint8Array(x.memory.buffer, x.iomem(), 256)[0xA6] != 0x3E) this.live(this.todo.shift());   // not while it is at the disk
    if (this.catching || this.start >= 0) this.follow(); if (this.turned && this.phase == 8) this.turn();
    if (this.hands && this.phase == 8) this.hands.tick();
    const due = x.render(n), b = x.memory.buffer;
    left.set(new Float32Array(b, x.left(), n), from); right.set(new Float32Array(b, x.right(), n), from);
    if (due && this.busy < 3) { const io = new Uint8Array(b, x.iomem(), 256).slice(), at = (io[0x9D] << 8 | io[0x9E]) * 8 & 0x7FFFF, len = io[0x98] & 128 ? 30720 : 3840, low = x.rammem() + 0x20 * 8192 + this.places.skin, r = new Uint8Array(b);
      const mem = new Uint8Array(b, x.rammem() + at, len).slice(); this.busy++; const m = { io, mem, look: r[low] << 8 | r[low + 1] }, ram = r.subarray(x.rammem());
      if (this.phase == 8) { const { low, at } = this.jams(); m.shapes = this.places.shapes.map(a => ram[0x20 * 8192 + a]); m.jam = { playing: low[at.playing], state: low[at.state], step: low[at.time] << 8 | low[at.time + 1], song: low[at.song], cur: [...low.subarray(at.cur, at.cur + 3)], bpm: low[at.bpm], bank: at.bank ? low[at.bank] & 3 : 0, mutes: [...low.subarray(at.mutes, at.mutes + 4)], swing: at.swing ? low[at.swing] : null, places: at.moves ? [...Array.from({ length: 10 }, (_, k) => this.knob(k)), ...at.boxes].map(a => ram[0x20 * 8192 + a]) : null };
        if (m.jam.state != 2 && !this.catching && this.start < 0 && io[0xA6] != 0x3E) { const s = this.sign(); if (s != this.seen) { this.seen = s; m.jam.list = this.room().slice(0, 762); m.jam.count = low[at.count]; m.jam.knobs = at.moves ? this.room().slice(0x300, 0x500) : null; } } }
      this.post(m); }
    const p = x.phasenow(); if (p != this.phase) { this.phase = p; let text = ''; if (p == 99) for (const c of new Uint8Array(b, x.message(), 119)) { if (!c) break; text += String.fromCharCode(c); } this.post({ phase: p, text }); }
    if (due && x.written()) this.wait = 20; else if (due && this.wait && !--this.wait) this.post({ disk: new Uint8Array(b, x.diskmem(), 161280).slice() }); }
}
if (globalThis.registerProcessor) registerProcessor('acid90-studio', class extends AudioWorkletProcessor {
  constructor(o) { super(); const { wasm, disk, places } = o.processorOptions; this.e = new Engine(new WebAssembly.Instance(new WebAssembly.Module(wasm), {}).exports, disk, sampleRate, m => this.port.postMessage(m), places); this.port.onmessage = m => this.e.message(m.data); }
  process(_, [out]) { this.e.fill(out[0], out[1] || out[0], 0, out[0].length); return true; }
});
