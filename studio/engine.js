// Runs Acid-90 and makes its sound, as in ../play/engine.js, and lets the Studio change drums and colours while it plays.
class Engine {
  constructor(x, disk, rate, post, places) { this.x = x; this.post = post; this.places = places; this.todo = []; x._initialize?.(); new Uint8Array(x.memory.buffer).set(disk, x.diskmem()); x.start(rate); this.phase = this.start = -1; this.busy = this.wait = 0; }
  message(m) { if (m.key) this.x.key(m.key[0], m.key[1], m.down); if (m.drawn) this.busy = 0; if (m.live) this.todo.push(m.live); if (m.disk) new Uint8Array(this.x.memory.buffer).set(m.disk, this.x.diskmem()); }
  // the jam: its list is at $D800 in page 3. For a moment a short one is there instead, which brings everything up to date at once
  jam({ list, count, from }) {
    const { low, at, next } = this.jams(), playing = low[at.state] == 4; this.list = list; this.count = count; low[at.count] = count; this.room().set(list); this.seen = this.sign();
    const start = from == null ? -1 : from * 16; this.start = -1;
    if (playing) { const now = start < 0 ? low[at.time] << 8 | low[at.time + 1] : start + (low[at.time + 1] & 15); low[at.time] = now >> 8; low[at.time + 1] = now; this.brief(now); next(0xD800); this.catching = true; }
    else if (start >= 0) { this.start = start; this.brief(start); this.left = 3000; }                       // P comes after this
  }
  jams() { const x = this.x, low = new Uint8Array(x.memory.buffer, x.rammem() + 0x20 * 8192, 256), at = this.places.jam; return { low, at, next: v => { low[at.next] = v >> 8; low[at.next + 1] = v; } }; }
  room() { const x = this.x; return new Uint8Array(x.memory.buffer, x.rammem() + 3 * 8192 + 0x1800, 2048); }
  sign() { const { low, at } = this.jams(), r = this.room(); let s = low[at.count]; for (let i = 0; i < 762; i++) s = Math.imul(s, 31) + r[i] | 0; return s; }
  brief(step) {                                                  // how everything stands at a step, as changes for step 0. Then one that never comes
    const s = Array(7).fill(-1), l = this.list; for (let i = 0; i < this.count - 1; i++) { if ((l[i * 3] << 8 | l[i * 3 + 1]) > step) break; const w = l[i * 3 + 2]; if (w < 96) s[w >> 5] = w; else if (w < 128) for (const t of [0, 1, 2]) s[t] = t * 32 + (w & 31); else s[3 + (w >> 1 & 3)] = w; }
    const l2 = s.filter(w => w >= 0); this.room().set([...l2.flatMap(w => [0, 0, w]), 0xFE, 0xFF, 0]); this.done = 0xD800 + l2.length * 3; }
  follow() {                                                    // back to the real list once that has been played
    const { low, at, next } = this.jams(), go = () => { const now = low[at.time] << 8 | low[at.time + 1]; let i = 0; while (i < this.count - 1 && (this.list[i * 3] << 8 | this.list[i * 3 + 1]) <= now) i++; next(0xD800 + i * 3); }, ready = (low[at.next] << 8 | low[at.next + 1]) == this.done;
    if (this.catching && (ready || low[at.state] != 4)) { this.catching = false; this.room().set(this.list); if (low[at.state] == 4) go(); }
    if (this.start >= 0 && low[at.state] < 3 && !--this.left) { this.start = -1; this.room().set(this.list); }       // P never came
    if (this.start >= 0 && low[at.state] == 4 && ready) { const now = this.start + low[at.time + 1]; this.start = -1; this.room().set(this.list); low[at.time] = now >> 8; low[at.time + 1] = now; go(); }
  }
  live({ drums, looks, look, jam, waves }) {
    if (jam) this.jam(jam);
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
    if (this.catching || this.start >= 0) this.follow();
    const due = x.render(n), b = x.memory.buffer;
    left.set(new Float32Array(b, x.left(), n), from); right.set(new Float32Array(b, x.right(), n), from);
    if (due && this.busy < 3) { const io = new Uint8Array(b, x.iomem(), 256).slice(), at = (io[0x9D] << 8 | io[0x9E]) * 8 & 0x7FFFF, len = io[0x98] & 128 ? 30720 : 3840, low = x.rammem() + 0x20 * 8192 + this.places.skin, r = new Uint8Array(b);
      const mem = new Uint8Array(b, x.rammem() + at, len).slice(); this.busy++; const m = { io, mem, look: r[low] << 8 | r[low + 1] }, ram = r.subarray(x.rammem());
      if (this.phase == 8) { const { low, at } = this.jams(); m.shapes = this.places.shapes.map(a => ram[0x20 * 8192 + a]); m.jam = { playing: low[at.playing], state: low[at.state], step: low[at.time] << 8 | low[at.time + 1], song: low[at.song], cur: [...low.subarray(at.cur, at.cur + 3)] };
        if (m.jam.state != 2 && !this.catching && this.start < 0 && io[0xA6] != 0x3E) { const s = this.sign(); if (s != this.seen) { this.seen = s; m.jam.list = this.room().slice(0, 762); m.jam.count = low[at.count]; } } }
      this.post(m); }
    const p = x.phasenow(); if (p != this.phase) { this.phase = p; let text = ''; if (p == 99) for (const c of new Uint8Array(b, x.message(), 119)) { if (!c) break; text += String.fromCharCode(c); } this.post({ phase: p, text }); }
    if (due && x.written()) this.wait = 20; else if (due && this.wait && !--this.wait) this.post({ disk: new Uint8Array(b, x.diskmem(), 161280).slice() }); }
}
if (globalThis.registerProcessor) registerProcessor('acid90-studio', class extends AudioWorkletProcessor {
  constructor(o) { super(); const { wasm, disk, places } = o.processorOptions; this.e = new Engine(new WebAssembly.Instance(new WebAssembly.Module(wasm), {}).exports, disk, sampleRate, m => this.port.postMessage(m), places); this.port.onmessage = m => this.e.message(m.data); }
  process(_, [out]) { this.e.fill(out[0], out[1] || out[0], 0, out[0].length); return true; }
});
