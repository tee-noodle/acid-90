// Runs Acid-90 and makes its sound. In the sound thread where that is allowed, else in the page itself.
class Engine {
  constructor(x, disk, rate, post) { this.x = x; this.post = post; x._initialize?.(); new Uint8Array(x.memory.buffer).set(disk, x.diskmem()); x.start(rate); this.phase = -1; this.busy = this.wait = 0; }
  message(m) { if (m.hand && this.phase == 8) (this.hands ||= new Hands(this.x)).say(m.hand); if (m.key) this.x.key(m.key[0], m.key[1], m.down); if (m.drawn) this.busy = 0; }
  fill(left, right, from, n) {                                  // at most 128 samples at a time
    if (this.hands && this.phase == 8) this.hands.tick();
    const x = this.x, due = x.render(n), b = x.memory.buffer;
    left.set(new Float32Array(b, x.left(), n), from); right.set(new Float32Array(b, x.right(), n), from);
    if (due && this.busy < 3) { const io = new Uint8Array(b, x.iomem(), 256).slice(), at = (io[0x9D] << 8 | io[0x9E]) * 8 & 0x7FFFF, len = io[0x98] & 128 ? 30720 : 3840;
      const mem = new Uint8Array(b, x.rammem() + at, len).slice(); this.busy++; this.post({ io, mem }); }
    const p = x.phasenow(); if (p != this.phase) { this.phase = p; let text = ''; if (p == 99) for (const c of new Uint8Array(b, x.message(), 119)) { if (!c) break; text += String.fromCharCode(c); } this.post({ phase: p, text }); }
    if (due && x.written()) this.wait = 20; else if (due && this.wait && !--this.wait) this.post({ disk: new Uint8Array(b, x.diskmem(), 161280).slice() }); }
}
if (globalThis.registerProcessor) registerProcessor('acid90', class extends AudioWorkletProcessor {
  constructor(o) { super(); const { wasm, disk } = o.processorOptions; this.e = new Engine(new WebAssembly.Instance(new WebAssembly.Module(wasm), {}).exports, disk, sampleRate, m => this.port.postMessage(m)); this.port.onmessage = m => this.e.message(m.data); }
  process(_, [out]) { this.e.fill(out[0], out[1] || out[0], 0, out[0].length); return true; }
});
