// Makes a sound file of a song with its jam, faster than it plays: a machine of its own, without a picture, loads the song with its own keys and plays the jam from the top.
// Runs in a worker; where a browser refuses that, in the page, a little at a time. It is a generator: it gives how far it is (0 to 1), and at the end { parts, secs, peak }.
const Sound = (() => {
  const RATE = 44100, N = 128, KBPS = 192, FADE = 32;               // FADE: steps, so two bars
  function* make({ x, disk, places, keys, n, kind, fade, steps }) {
    let phase = -1, text = ''; const e = new Engine(x, disk, RATE, m => { if (m.phase != null) { phase = m.phase; text = m.text; } }, places), at = places.jam;
    const l = new Float32Array(N), r = new Float32Array(N), low = () => new Uint8Array(x.memory.buffer, x.rammem() + 0x20 * 8192, 256), run = () => e.fill(l, r, 0, N), some = s => Math.ceil(s * RATE / N), atdisk = () => new Uint8Array(x.memory.buffer, x.iomem(), 256)[0xA6] == 0x3E;
    function* wait(s, until = () => false) { for (let i = some(s), k = 0; i--; k++) { run(); if (phase == 99) throw Error('the machine stopped: ' + text); if (until()) return true; if (k % 512 == 511) yield 0; } return false; }
    function* tap(k) { x.key(keys[k][0], keys[k][1], 1); yield* wait(.09); x.key(keys[k][0], keys[k][1], 0); yield* wait(.12); }
    if (!(yield* wait(120, () => phase == 8))) throw Error('the machine did not start');
    yield* wait(.3); let ok = false;
    for (let i = 0; i < 3 && !ok; i++) { yield* tap('L'); yield* tap('' + n); yield* wait(3, atdisk); yield* wait(20, () => !atdisk()); yield* wait(.3); ok = low()[at.song] == n; }
    if (!ok) throw Error('the song did not load');
    // P: the jam starts within a moment. Its first block is the start of the file
    let held = 0; const on = () => low()[at.state] == 4, lift = () => { if (held && !--held) x.key(keys.P[0], keys.P[1], 0); return on(); };
    for (let i = 0; i < 6 && !on(); i++) { x.key(keys.P[0], keys.P[1], 1); held = some(.09); yield* wait(1, lift); }                  // it may still be busy with the song
    if (!on()) throw Error('the jam did not start');
    const out = kind == 'mp3' ? mp3() : wav(), a = new Int16Array(N * 9), b = new Int16Array(N * 9), step = 15 / low()[at.bpm] * RATE, last = Math.min(FADE, steps / 2) * step, from = fade ? steps * step - last : Infinity;      // the tempo stays as it is, so the end is known
    let done = 0, had = 0, peak = 0, quiet = 0, after = 0, playing = true; const put = () => { for (let i = 0; i < N; i++) { const g = done < from ? 1 : Math.max(0, 1 - (done - from) / last), L = l[i] * g, R = r[i] * g; peak = Math.max(peak, Math.abs(L), Math.abs(R)); a[had] = Math.max(-1, Math.min(1, L)) * 32767; b[had++] = Math.max(-1, Math.min(1, R)) * 32767; done++; } if (had == a.length) { out.add(a, b); had = 0; } };
    put(); for (let k = 1; ; k++) {
      lift(); run(); if (phase == 99) throw Error('the machine stopped: ' + text); put(); if (playing && !on()) playing = false;
      // after the last bar: until nothing moves any more, at most four seconds
      if (!playing) { let lo = 1, hi = -1, lo2 = 1, hi2 = -1; for (let i = 0; i < N; i++) { lo = Math.min(lo, l[i]); hi = Math.max(hi, l[i]); lo2 = Math.min(lo2, r[i]); hi2 = Math.max(hi2, r[i]); } quiet = Math.max(hi - lo, hi2 - lo2) < .004 ? quiet + 1 : 0; if (done > from + last || quiet > some(.15) || ++after > some(4)) break; }
      if (k % 512 == 0) yield Math.min(.99, done / (steps * step)); }
    if (had) out.add(a.subarray(0, had), b.subarray(0, had));
    return { parts: out.end(), secs: done / RATE, peak }; }
  function mp3() { const enc = new lamejs.Mp3Encoder(2, RATE, KBPS), parts = [], keep = d => { if (d.length) parts.push(new Uint8Array(d)); }; return { add: (a, b) => keep(enc.encodeBuffer(a, b)), end: () => { keep(enc.flush()); return parts; } }; }
  function wav() { const parts = [new Uint8Array(44)]; let size = 0; return { add(a, b) { const d = new DataView(new ArrayBuffer(a.length * 4)); for (let i = 0; i < a.length; i++) { d.setInt16(i * 4, a[i], true); d.setInt16(i * 4 + 2, b[i], true); } size += d.byteLength; parts.push(new Uint8Array(d.buffer)); },
    end() { const h = new DataView(parts[0].buffer), s = (p, t) => [...t].forEach((c, i) => h.setUint8(p + i, c.charCodeAt(0))); s(0, 'RIFF'); h.setUint32(4, 36 + size, true); s(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, RATE, true); h.setUint32(28, RATE * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); s(36, 'data'); h.setUint32(40, size, true); return parts; } }; }
  // the worker's side
  function serve() { onmessage = ({ data: m }) => { try { const x = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), {}).exports, g = make({ ...m, x }); let s, told = 0; while (!(s = g.next()).done) if (Date.now() - told > 100) { told = Date.now(); postMessage({ far: s.value }); } postMessage({ got: s.value }); } catch (e) { postMessage({ bad: e.message, early: !(e instanceof Error) || e instanceof WebAssembly.CompileError }); } }; postMessage({ up: true }); }
  return { RATE, KBPS, make, serve };
})();
