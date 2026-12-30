// Reads a ReBirth RB-338 song (.rbs) and rewrites it for Acid-90: notes, drum hits, a jam with the pattern changes, and a kit.
// The sounds of the kit are made here from scratch. Nothing is taken from ReBirth itself.
const Rebirth = (() => {
  const RATE = 3579545 / 354, STEPS = 16, SLOTS = 32, EVENTS = 252;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fail = t => { throw Error(t); };

  // ================ reading the file ================
  function parse(b) {
    const tag = i => String.fromCharCode(...b.subarray(i, i + 4)), long = i => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0;
    const text = (i, n) => { let s = ''; for (const c of b.subarray(i, i + n)) { if (!c) break; s += String.fromCharCode(c); } return s.replace(/[\x01-\x1f\x7f]+/g, ' ').trim(); };
    const chunks = (i, end) => { const o = []; while (i + 8 <= end) { const n = long(i + 4); if (i + 8 + n > end) fail('This song file is damaged'); o.push([tag(i), i + 8, n]); i += 8 + n + (n & 1); } return o; };
    if (b.length < 5000 || tag(0) != 'CAT ' || tag(8) != 'RB40') fail(tag(0) == 'CAT ' || /^RB/.test(tag(0)) ? 'This file is not a song from ReBirth 2' : 'This is not a ReBirth song');
    const s = { title: '', text: '', drums: [], synths: [], tracks: [] };
    for (const [t, i, n] of chunks(12, 8 + long(4))) {
      if (t == 'GLOB') { s.arranged = b[i] == 1; s.tempo = long(i + 2) / 1000; s.loop = b[i + 1] ? long(i + 10) / 768 : 0; s.swing = b[i + 14]; s.mod = text(i + 15, 65); }
      if (t == 'USRI') { s.title = text(i, 41); s.text = text(i + 41, 401); }
      if (t != 'CAT ') continue;
      const kind = tag(i), parts = chunks(i + 4, i + n);
      if (kind == 'DEVL') for (const [t, i] of parts) {
        if (t == 'MIXR') s.mixer = [...b.subarray(i, i + 64)];
        if (t == 'PCF ') s.pcf = [...b.subarray(i, i + 7)]; if (t == 'DIST') s.dist = [...b.subarray(i, i + 3)]; if (t == 'DELY') s.delay = [...b.subarray(i, i + 5)]; if (t == 'COMP') s.comp = [...b.subarray(i, i + 3)];
        if (t == '303 ') s.synths.push({ start: [...b.subarray(i, i + 9)], patterns: Array.from({ length: SLOTS }, (_, p) => { const o = i + 9 + 34 * p; return { swing: b[o], length: clamp(b[o + 1], 1, 16), steps: Array.from({ length: STEPS }, (_, q) => { const f = b[o + 3 + 2 * q]; return f & 16 ? null : { note: b[o + 2 + 2 * q] + 12 * (f >> 2 & 1) - 12 * (f >> 3 & 1), slide: f & 1, accent: f >> 1 & 1 }; }) }; }) });
        if (t == '808 ' || t == '909 ') { const k = t == '808 ' ? 30 : 31; s.drums.push({ start: [...b.subarray(i, i + k)], patterns: Array.from({ length: SLOTS }, (_, p) => { const o = i + k + 194 * p; return { swing: b[o], length: clamp(b[o + 1], 1, 16), steps: Array.from({ length: STEPS }, (_, q) => [...b.subarray(o + 2 + 12 * q, o + 14 + 12 * q)]) }; }) }); }
      }
      if (kind == 'TRKL') for (const [, i, n] of parts) {
        const list = []; let at = i + 4, pos = 0;
        for (let k = long(i); k-- && at < i + n;) { let d = 0, c; do { c = b[at++]; d = (d << 7 | c & 127) >>> 0; } while (c & 128); const [ctrl, value] = [b[at++], b[at++]]; if (pos + d < 32000) { pos += d; list.push([pos, ctrl, value]); } }
        s.tracks.push(list);
      }
    }
    if (!s.mixer || !s.tempo || s.synths.length != 2 || s.drums.length != 2 || s.tracks.length != 9) fail('This song file is damaged');
    return s;
  }

  // ================ the drums of the 808 and the 909 ================
  // weight: what may not get lost when two want the same drum voice. like: what plays it when it is not in the kit
  const KIND = { BD: ['kick', 10, 'BD'], SD: ['snare', 8, 'SD CP'], CP: ['clap', 7, 'CP SD'], RS: ['rim', 4, 'RS'], CH: ['closed hat', 2, 'CH RD OH'], OH: ['open hat', 3, 'OH CY CR CH'], CB: ['cowbell', 4, 'CB'],
    LT: ['low tom', 4, 'LT MT HT'], MT: ['mid tom', 4, 'MT LT HT'], HT: ['high tom', 4, 'HT MT LT'], CY: ['cymbal', 4, 'CY CR OH'], CR: ['crash', 5, 'CR CY OH'], RD: ['ride', 2, 'RD CH'] };
  // the kind, its column in a pattern, the number of its level knob, and those of its other knobs
  const SOUNDS = [
    ...[['BD', 1, 3, { tone: 4, decay: 5 }], ['SD', 2, 6, { tone: 7, snap: 8 }], ['LT', 3, 9, { tune: 10, other: 11 }], ['MT', 4, 12, { tune: 13, other: 14 }], ['HT', 5, 15, { tune: 16, other: 17 }], ['RS', 6, 18, { other: 19 }], ['CP', 7, 20, { other: 21 }], ['CB', 8, 22, {}], ['CY', 9, 23, { tone: 24, decay: 25 }], ['OH', 10, 26, { decay: 27 }], ['CH', 11, 28, {}]].map(x => [0, ...x]),
    ...[['BD', 1, 3, { tune: 4, attack: 5, decay: 6 }], ['SD', 2, 7, { tune: 8, tone: 9, snap: 10 }], ['LT', 3, 11, { tune: 12, decay: 13 }], ['MT', 4, 14, { tune: 15, decay: 16 }], ['HT', 5, 17, { tune: 18, decay: 19 }], ['RS', 6, 20, {}], ['CP', 7, 21, {}], ['CH', 8, 22, { decay: 23 }], ['OH', 9, 22, { decay: 24 }], ['CR', 10, 25, { tune: 26 }], ['RD', 11, 27, { tune: 28 }]].map(x => [1, ...x]),
  ].map(([unit, kind, column, level, knobs]) => ({ unit, kind, column, level, knobs, weight: KIND[kind][1], label: (unit ? '909 ' : '808 ') + KIND[kind][0] }));

  // each returns the sound for its knobs (0 to 1), from scratch, at the machine's speed
  function make(sound, knob, seconds) {
    let seed = 90; const noise = () => { seed = seed * 1103515245 + 12345 & 0x7fffffff; return seed / 0x40000000 - 1; };
    const n = Math.round(seconds * RATE), wave = f => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = f(i / RATE); return o; }, E = Math.exp;
    const high = (x, f) => { const a = E(-2 * Math.PI * f / RATE), o = new Float32Array(n); let y = 0, p = 0; for (let i = 0; i < n; i++) { y = a * (y + x[i] - p); p = x[i]; o[i] = y; } return o; }, low = (x, f) => { const h = high(x, f); return x.map((v, i) => v - h[i]); };
    const tone = f => { let p = 0; return wave(t => { p += 2 * Math.PI * f(t) / RATE; return Math.sin(p); }); }, hiss = () => wave(noise), square = (f, t) => Math.sign(Math.sin(2 * Math.PI * f * t + .1));
    const mix = (...parts) => wave(() => 0).map((_, i) => parts.reduce((s, [x, g]) => s + x[i] * g(i / RATE), 0)), k = { tune: .5, tone: .5, decay: .5, attack: .5, snap: .5, other: 0, ...knob };
    const metal = (f, body) => high(wave(t => [205.3, 304.4, 369.6, 522.7, 540, 800].reduce((s, h) => s + square(h * f, t), 0) / 6 * body + .5 * noise()), 3200);
    const four = sound.unit == 1, bend = 2 ** (k.tune - .5);
    switch (sound.kind) {
      case 'BD': return four ? mix([tone(t => 50 * bend + 190 * E(-t / .022)), t => 1.3 * E(-t / (.07 + .16 * k.decay))], [low(hiss(), 3000), t => k.attack * .7 * E(-t / .006)]).map(v => Math.tanh(1.8 * v))
        : mix([tone(t => 48 + 130 * E(-t / .012)), t => 1.4 * E(-t / (.06 + .3 * k.decay))], [wave(t => E(-t / .002)), () => .1 + .4 * k.tone]).map(v => Math.tanh(1.4 * v));
      case 'SD': return four ? mix([tone(t => (170 + 90 * E(-t / .01)) * bend), t => .8 * E(-t / .06)], [high(hiss(), 1100), t => (.35 + .8 * k.snap) * E(-t / (.05 + .09 * k.tone))])
        : mix([tone(() => 185), t => .7 * (1 - .4 * k.tone) * E(-t / .05)], [tone(() => 330), t => .5 * (.6 + .6 * k.tone) * E(-t / .04)], [high(hiss(), 1500), t => (.2 + .9 * k.snap) * E(-t / .055)]);
      case 'LT': case 'MT': case 'HT': { const f = { LT: 90, MT: 130, HT: 180 }[sound.kind] * (four ? 1 : k.other ? 1.9 : 1) * bend; return four ? mix([tone(t => f + f * .8 * E(-t / .03)), t => E(-t / (.06 + .12 * k.decay))], [low(hiss(), 2500), t => .25 * E(-t / .01)]) : mix([tone(t => f + f * .25 * E(-t / .02)), t => E(-t / (k.other ? .06 : .11))]); }
      case 'RS': return four ? mix([tone(() => 480), t => E(-t / .012)], [tone(() => 1150), t => .8 * E(-t / .008)]) : k.other ? mix([tone(() => 2500), t => E(-t / .018)]) : mix([tone(() => 1700), t => E(-t / .009)], [tone(() => 480), t => .7 * E(-t / .009)]);
      case 'CP': { if (!four && k.other) return mix([high(hiss(), 3500), t => Math.min(1, t / .008) * E(-t / .018)]); const at = [0, .011, .022]; return low(high(mix([hiss(), t => at.reduce((s, d) => s + (t >= d ? E(-(t - d) / .006) : 0), 0) + (t > .032 ? .8 * E(-(t - .032) / (four ? .045 : .06)) : 0)]), four ? 1200 : 900), four ? 3600 : 2600); }
      case 'CB': return mix([low(wave(t => square(540, t) + square(800, t)), 2600), t => .6 * E(-t / .015) + .4 * E(-t / .09)]);
      case 'CH': return mix([metal(four ? 1.4 : 1, four ? .5 : 1), t => E(-t / (four ? .01 + .03 * k.decay : .016))]);
      case 'OH': return mix([metal(four ? 1.4 : 1, four ? .5 : 1), t => E(-t / (.03 + .13 * k.decay))]);
      case 'CY': return mix([metal(1, 1), t => E(-t / (.08 + .22 * k.decay))]);
      case 'CR': return mix([metal(1.7 * bend, .4), t => .5 * E(-t / .03) + .7 * E(-t / .2)]);
      case 'RD': return mix([metal(1.5 * bend, 1), t => .7 * E(-t / .015) + .4 * E(-t / .13)]);
    }
  }
  const LONG = { BD: .42, SD: .24, CP: .24, RS: .05, CH: .07, OH: .3, CB: .26, LT: .3, MT: .26, HT: .22, CY: .6, CR: .6, RD: .32 }, LOUD = { BD: 1, SD: .9, CP: .85, RS: .7, CH: .55, OH: .55, CB: .5, LT: .85, MT: .85, HT: .85, CY: .55, CR: .65, RD: .5 };

  // ================ the song as it sounds, step by step ================
  // options: fits(lengths) says if eight drums fit. drums: the ones on the disk now, { kind, length } each. kit: make one for this song. look: 0 to 3
  function convert(s, { fits, drums: now, kit = true, look = 0 }) {
    const tracks = s.tracks.map(l => { const by = {}; for (const [p, c, v] of l) (by[c] ||= []).push([p, v]); return by; });
    const moved = tracks.some((t, i) => i < 9 && Object.values(t).some(l => l.some(([p]) => p > 0)));
    const plays = tracks.slice(1, 5).some(t => [...t[1] || [], ...t[0] || []].some(([p]) => p > 0)) || s.arranged && moved;     // else it is a set of patterns, without an order
    const last = Math.max(0, ...s.tracks.flatMap(l => l.length ? [l[l.length - 1][0]] : [])), bars = plays ? clamp(Math.max(Math.floor(last / 32) + 1, Math.ceil(s.loop || 0)), 1, 1000) : SLOTS, size = bars * STEPS;
    const cache = {}, first = [s.mixer, s.synths[0].start, s.synths[1].start, s.drums[0].start, s.drums[1].start, s.delay, s.dist, s.pcf, s.comp];
    const knob = (t, c, at0) => cache[t + '.' + c] ||= (() => { const o = new Uint8Array(size), l = plays ? tracks[t][c] || [] : []; let v = at0 ?? first[t]?.[c] ?? 0, i = 0; for (let q = 0; q < size; q++) { while (i < l.length && l[i][0] <= q * 2) v = l[i++][1]; o[q] = v; } return o; })();
    const channel = (c, k) => knob(0, 6 + 6 * c + k, s.mixer[17 + 12 * c + k]), silent = 8;             // a channel's level, side, echo and distortion
    const heard = c => { const on = s.mixer[16 + 12 * c], a = knob(1 + c, 0), l = channel(c, 0); return Uint8Array.from(a, (v, q) => on && v && l[q] >= silent ? 1 : 0); };
    const place = c => {                                                                                  // for each step: the pattern, and how far in it
      const ps = (c < 2 ? s.synths[c] : s.drums[c - 2]).patterns, n = plays ? knob(1 + c, 1).map(v => v & 31) : Uint8Array.from({ length: size }, (_, q) => q >> 4), starts = new Set((plays ? tracks[1 + c][1] || [] : []).map(e => e[0] / 2)); let from = 0;
      return { n, at: Array.from(n, (p, q) => { if (starts.has(q) || q && p != n[q - 1] || !plays && !(q & 15)) from = q; return (q - from) % ps[p].length; }), ps }; };
    const median = (v, where) => { const l = []; for (let q = 0; q < size; q++) if (!where || where[q]) l.push(v[q]); return l.length ? l.sort((a, b) => a - b)[l.length >> 1] : v[0]; };
    const most = (v, where) => { let y = 0, n = 0; for (let q = 0; q < size; q++) if (!where || where[q]) { n++; if (v[q]) y++; } return n > 0 && y > n / 2; };
    const facts = { waves: 0, wobbles: 0, used: [], notes: 0, folded: 0, tuned: 0, hits: 0, dropped: 0, swapped: 0, knobs: 0 };

    // ---- bass and acid ----
    const on = [heard(0), heard(1), heard(2), heard(3)], parts = [], sets = [];
    for (const c of [0, 1]) {
      const { n, at, ps } = place(c), tune = knob(1 + c, 2), pitch = new Int16Array(size).fill(-999), flags = new Uint8Array(size), sums = [0, 0, 0];
      for (let q = 0; q < size; q++) { const x = ps[n[q]].steps[at[q]]; if (!x) continue; pitch[q] = x.note + Math.round((tune[q] - 64) * 12 / 64); flags[q] = x.accent << 1 | x.slide << 2; if (on[c][q]) for (const r of [0, 1, 2]) if (pitch[q] < 12 * r || pitch[q] > 12 * r + 23) sums[r] += 1; }
      const range = [0, 1, 2].sort((a, b) => sums[a] - sums[b] || a - b)[0], lo = 12 * range, list = [];
      for (let b = 0; b < bars; b++) {
        const o = new Uint8Array(32).fill(255, 0, 16); let sound = false;
        for (let q = 0; q < 16; q++) { const i = b * 16 + q; let p = pitch[i]; if (p < -500) continue; const f0 = p; while (p > lo + 23) p -= 12; while (p < lo) p += 12; if (on[c][i]) { sound = true; facts.notes++; if (p != f0) facts.folded++; if (tune[i] != 64) facts.tuned++; } p -= lo; o[q] = p % 12; o[16 + q] = (p >= 12 ? 1 : 0) | flags[i]; }
        list.push(plays && !sound ? null : { data: o, from: n[b * 16] }); }
      parts.push(list);
      // a knob that moves a lot stands at its average, if that is brighter than where it was most of the time
      const mean = v => { let s = 0, n = 0; for (let q = 0; q < size; q++) if (on[c][q]) { s += v[q]; n++; } return n ? s / n : 0; };
      // wave and wobble at every step: the pattern filter is TALK, distortion DIRTY. Turning a knob to and fro around the middle is no change
      const [who, power, reso, much, dist, square] = [knob(0, 2), knob(7, 0), knob(7, 2), knob(7, 3), knob(6, 0), knob(1 + c, 8)], [send] = [channel(c, 3)], wave = new Uint8Array(size), wobble = new Uint8Array(size); let sharp = false, deep = false, seen = false;
      for (let q = 0; q < size; q++) { if (!on[c][q]) { if (q) { wave[q] = wave[q - 1]; wobble[q] = wobble[q - 1]; } continue; } sharp = reso[q] >= (sharp ? 54 : 64); deep = much[q] >= (deep ? 18 : 24); const talks = who[q] == c + 1 && power[q] && sharp; wave[q] = talks ? 4 : send[q] && dist[q] ? 2 : square[q] ? 1 : 0; wobble[q] = talks && deep ? 2 : 0; if (!seen) { seen = true; wave.fill(wave[q], 0, q); wobble.fill(wobble[q], 0, q); } }
      const v = k => clamp(Math.round(Math.max(median(knob(1 + c, k), on[c]), k < 6 ? mean(knob(1 + c, k)) : 0) / 127 * 31), 0, 31), pcf = most(knob(0, 2).map((x, q) => x == c + 1 && knob(7, 0)[q]), on[c]), talk = pcf && median(knob(7, 2), on[c]) >= 64, dirt = most(channel(c, 3).map((x, q) => x && knob(6, 0)[q]), on[c]);
      sets.push({ range, wave: talk ? 4 : dirt ? 2 : most(knob(1 + c, 8), on[c]) ? 1 : 0, wobble: talk && median(knob(7, 3), on[c]) >= 24 ? 2 : 0, line: [wave, wobble], knobs: [v(3), v(4), v(5), v(6), v(7)], level: on[c].includes(1) ? median(channel(c, 0), on[c]) : 0, side: median(channel(c, 1), on[c]) });
    }

    // ---- drums: every hit, then which eight sounds, then which voice plays which ----
    const beats = [place(2), place(3)], hits = Array.from({ length: size }, () => 0), count = SOUNDS.map(() => 0), knobs = SOUNDS.map(() => []);
    SOUNDS.forEach((d, k) => { const { n, at, ps } = beats[d.unit], level = knob(3 + d.unit, d.level), at0 = on[2 + d.unit]; for (let q = 0; q < size; q++) if (at0[q] && level[q] >= silent && ps[n[q]].steps[at[q]][d.column]) { hits[q] |= 1 << k; count[k]++; knobs[k].push(q); } });
    facts.hits = count.reduce((a, b) => a + b, 0);
    // two sounds that nearly always play together become one
    const layer = SOUNDS.map((_, k) => [k]), both = (a, b) => hits.reduce((n, h) => n + (h >> a & h >> b & 1), 0), same = (a, b) => SOUNDS[a].kind == SOUNDS[b].kind || /^(SD CP|CP SD)$/.test(SOUNDS[a].kind + ' ' + SOUNDS[b].kind);
    if (kit) for (let a = 0; a < 22; a++) for (let b = 0; b < 22; b++) if (a != b && same(a, b) && count[a] && count[b] && layer[a].length == 1 && layer[b].length == 1 && (count[a] > count[b] || count[a] == count[b] && a < b)) { const n = both(a, b); if (n >= .8 * count[a]) { layer[a].push(b); layer[b] = []; } }
    const lead = SOUNDS.map((_, k) => layer.findIndex(l => l.includes(k))), use = SOUNDS.map((_, k) => layer[k].length ? count[k] : 0);
    const slotOf = Array(22).fill(-1), made = Array(8).fill(null), swapped = new Set(), gone = new Set(), NATIVE = { BD: 0, SD: 1, CP: 2, RS: 3, CH: 4, OH: 5, CB: 6, LT: 7, MT: 7, HT: 7, CY: 5, CR: 5, RD: 4 };
    const closest = (k, list) => { for (const want of KIND[SOUNDS[k].kind][2].split(' ')) { const f = list.filter(x => x.kind == want); if (f.length) return (f.find(x => x.unit == SOUNDS[k].unit) || f[0]).id; } return -1; };
    if (kit) {
      const chosen = use.map((n, k) => [n * Math.sqrt(SOUNDS[k].weight), k]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]), list = chosen.map(k => ({ kind: SOUNDS[k].kind, unit: SOUNDS[k].unit, id: k }));
      const plays1 = SOUNDS.map((_, k) => { if (!count[k]) return -1; const l = lead[k]; if (chosen.includes(l)) return l; const c = closest(k, list); return c; });
      const steps = new Map(); for (const h of hits) { if (!h) continue; let m = 0; for (let k = 0; k < 22; k++) if (h >> k & 1 && plays1[k] >= 0) m |= 1 << chosen.indexOf(plays1[k]); steps.set(m, (steps.get(m) || 0) + 1); }
      let best = null; const kick = chosen.findIndex(k => SOUNDS[k].kind == 'BD'), n = chosen.length,     // the busiest kick stays in the kick's row
         w = chosen.map(k => SOUNDS[k].weight), all = [...steps].reduce((a, [, c]) => a + c, 0) || 1;
      for (let mask = 0; mask < 1 << n; mask++) { let two = 0; for (let i = 0; i < n; i++) two += mask >> i & 1; if (two > 4 || n - two > 4 || kick >= 0 && mask >> kick & 1) continue;
        let cost = 0; for (const [m, c] of steps) for (const side of [m & mask, m & ~mask]) { let sum = 0, top = 0; for (let i = 0; i < n; i++) if (side >> i & 1) { sum += w[i]; top = Math.max(top, w[i]); } cost += (sum - top) * c; }
        for (let i = 0; i < n; i++) if ((NATIVE[SOUNDS[chosen[i]].kind] > 3) != !!(mask >> i & 1)) cost += .02 * all;                        // at home under its own name, if that costs next to nothing
        if (!best || cost < best.cost) best = { cost, mask }; }
      const free = [0, 1, 2, 3, 4, 5, 6, 7], put = (k, i) => { made[i] = k; free.splice(free.indexOf(i), 1); slotOf[k] = i; }, later = [];
      chosen.forEach((k, i) => { const v = best.mask >> i & 1, home = NATIVE[SOUNDS[k].kind]; if (home > 3 == !!v && free.includes(home)) put(k, home); else later.push([k, v]); });
      for (const [k, v] of later) put(k, free.filter(i => i > 3 == !!v)[v ? 0 : free.filter(i => i < 4).length - 1]);
      SOUNDS.forEach((_, k) => { if (count[k]) { const p = plays1[k]; if (p < 0) gone.add(k); else { slotOf[k] = slotOf[p]; if (p != lead[k]) swapped.add(k); } } });
    } else { const list = now.map((d, i) => ({ kind: d.kind, unit: d.unit, id: i })), any = k => { const c = closest(k, list); return c >= 0 ? c : closest(k, list.map(x => /^[LMH]T$/.test(x.kind) ? { ...x, kind: SOUNDS[k].kind } : x)); };
      SOUNDS.forEach((d, k) => { if (!count[k]) return; const c = /^[LMH]T$/.test(d.kind) ? any(k) : closest(k, list); if (c < 0) gone.add(k); else { slotOf[k] = c; if (list[c].kind != d.kind) swapped.add(k); } }); }
    const beat = []; for (let b = 0; b < bars; b++) { const o = new Uint8Array(32); for (let q = 0; q < 16; q++) { const h = hits[b * 16 + q]; if (!h) continue; const top = [-1, -1], got = [0, 0];
      for (let k = 0; k < 22; k++) if (h >> k & 1) { const i = slotOf[k]; if (i < 0) continue; const v = i >> 2; if (SOUNDS[k].weight > top[v]) { top[v] = SOUNDS[k].weight; got[v] = (i & 3) + 1; } }
      for (let k = 0; k < 22; k++) if (h >> k & 1) { const i = slotOf[k]; if (i < 0 || got[i >> 2] != (i & 3) + 1) facts.dropped++; else if (swapped.has(k)) facts.swapped++; }
      o[q] = got[0]; o[16 + q] = got[1]; }
      const p = beats.map(x => x.n[b * 16]), busy = beats.map((x, i) => on[2 + i][b * 16] ? x.ps[p[i]].steps.flat().filter(Boolean).length : 0); beat.push({ data: o, from: busy[1] > busy[0] ? p[1] : p[0] }); }
    parts.push(beat);

    // ---- the kit's sounds, with the knobs as they were most of the time ----
    let sounds = null; if (kit) {
      const mid = (k, c) => { const v = knob(3 + SOUNDS[k].unit, c), l = knobs[k].map(q => v[q]).sort((a, b) => a - b); return (l[l.length >> 1] ?? 64) / 127; }, level = k => mid(k, SOUNDS[k].level) * (() => { const v = channel(2 + SOUNDS[k].unit, 0), l = knobs[k].map(q => v[q]).sort((a, b) => a - b); return (l[l.length >> 1] ?? 100) / 127; })();
      const loud = made.map(k => k == null ? 0 : Math.max(...layer[k].map(level))), top = Math.max(.01, ...loud);
      sounds = made.map((k, i) => { if (k == null) return null; const l = layer[k], secs = Math.max(...l.map(x => LONG[SOUNDS[x].kind])), src = new Float32Array(Math.round(secs * RATE));
        for (const x of l) { const y = make(SOUNDS[x], Object.fromEntries(Object.entries(SOUNDS[x].knobs).map(([n, c]) => [n, mid(x, c)])), LONG[SOUNDS[x].kind]), p = y.reduce((a, v) => Math.max(a, Math.abs(v)), 1e-9), g = LOUD[SOUNDS[x].kind] * level(x); y.forEach((v, j) => src[j] += v / p * g); }
        const peak = src.reduce((a, v) => Math.max(a, Math.abs(v)), 1e-9); let end = src.length; while (end > 200 && Math.abs(src[end - 1]) < peak * .012) end--;
        return { name: l.map(x => SOUNDS[x].label).join(' + '), kind: SOUNDS[k].kind, unit: SOUNDS[k].unit, src: src.slice(0, end).map(v => v / peak), vol: clamp(LOUD[SOUNDS[k].kind] * Math.sqrt(loud[i] / top), .2, 1) }; });
      const lengths = m => sounds.map((d, i) => d ? Math.min(d.src.length, m) : now[i].length); let lo = 300, hi = 7936; if (!fits(lengths(hi))) { while (lo < hi) { const m = lo + hi + 1 >> 1; if (fits(lengths(m))) lo = m; else hi = m - 1; } } else lo = hi;
      if (!fits(lengths(lo))) fail('The drums that stay do not leave enough space for this kit');
      for (const d of sounds) if (d && d.src.length > lo) { d.src = d.src.slice(0, lo); const f = Math.round(lo * .35); for (let i = 0; i < f; i++) d.src[lo - 1 - i] *= i / f; facts.cut = true; }
    }

    // ================ into 32 patterns for each track, and a jam ================
    const weigh = beat.length, W = slot => { const k = SOUNDS.findIndex((_, k) => slotOf[k] == slot); return k < 0 ? 0 : SOUNDS[k].weight; }, ws = [0, 1, 2, 3, 4, 5, 6, 7].map(W);
    const apart = (t, a, b) => { let d = 0; for (let q = 0; q < 16; q++) { const x = a[q], y = b[q], m = a[q + 16], n = b[q + 16]; if (t < 2) { if (x != y) d += x == 255 || y == 255 ? 2 : 1.5; else if (x != 255) d += (m & 1) != (n & 1) ? 1 : m != n ? .25 : 0; } else d += (x != y ? Math.max(x && ws[x - 1], y && ws[y - 1]) / 4 : 0) + (m != n ? Math.max(m && ws[m + 3], n && ws[n + 3]) / 4 : 0); } return d; };
    let from = 0, to = bars; const quiet = b => !parts[0][b] && !parts[1][b] && !parts[2][b].data.some(Boolean); if (plays) { while (from < to - 1 && quiet(from)) from++; while (to > from + 1 && quiet(to - 1)) to--; }
    const table = [], rows = []; let merged = 0;
    parts.forEach((all, t) => {
      const list = all.slice(from, to), kinds = new Map(); list.forEach(x => { if (!x) return; const key = x.data.join(); const k = kinds.get(key); if (k) k.n++; else kinds.set(key, { ...x, n: 1, key }); });
      let set = [...kinds.values()]; if (!plays) set = set.filter(x => t < 2 ? x.data.subarray(0, 16).some(v => v != 255) : x.data.some(Boolean));
      const goes = new Map(set.map(x => [x.key, x]));
      if (set.length > SLOTS) {                                                                          // too many: the one that is missed least is played by its nearest
        const alive = new Set(set), near = x => { let b = null, d = 1e9; for (const y of alive) if (y != x) { const e = apart(t, x.data, y.data); if (e < d) { d = e; b = y; } } x.near = b; x.cost = d * x.n; }; set.forEach(near);
        while (alive.size > SLOTS) { let x = null; for (const y of alive) if (!x || y.cost < x.cost) x = y; alive.delete(x); merged += x.n; x.near.n += x.n; x.to = x.near; for (const y of alive) if (y.near == x) near(y); else if (y == x.near) y.cost = y.cost / (y.n - x.n) * y.n; }
        for (const [k, x] of goes) { let y = x; while (y.to) y = y.to; goes.set(k, y); } set = [...alive]; }
      const slots = Array(SLOTS).fill(null); set.sort((a, b) => b.n - a.n); for (const x of set) if (!slots[x.from]) { slots[x.from] = x; x.at = x.from; } for (const x of set) if (x.at == null) { x.at = slots.indexOf(null); slots[x.at] = x; }
      table.push(slots); const r = list.map(x => x ? goes.get(x.data.join())?.at ?? 0 : -1); let p = r.find(v => v >= 0) ?? 0; rows.push(r.map(v => p = v < 0 ? p : v));
    });
    let events = [], n = to - from, whole = n, eased = 0;
    if (plays) {
      const mute = [0, 1].map(c => { const o = []; for (let q = from * 4; q < to * 4; q++) { let v = 0; for (let k = 0; k < 4; k++) v += on[c][q * 4 + k]; o.push(v >= 2 ? 0 : 1); } return o; });
      const list = () => { const ev = [];
        for (let b = 0; b < n; b++) { const r = rows.map(x => x[b]), c = [0, 1, 2].filter(t => !b || r[t] != rows[t][b - 1]); if (c.length == 3 && r[0] == r[1] && r[1] == r[2]) ev.push([b * 16, 0x60 + r[0]]); else for (const t of c) ev.push([b * 16, t * 32 + r[t]]);
          for (let k = 0; k < 4; k++) { const i = b * 4 + k; for (const v of [0, 1]) if (!i || mute[v][i] != mute[v][i - 1]) ev.push([i * 4, 0x80 + v * 2 + mute[v][i]]); if (!i) ev.push([0, 0x84], [0, 0x86]); } } return ev; };
      events = list();
      if (events.length > EVENTS) for (const m of mute) for (let b = 0; b < n; b++) { const v = m[b * 4] + m[b * 4 + 1] + m[b * 4 + 2] + m[b * 4 + 3] > 2 ? 1 : 0; m.fill(v, b * 4, b * 4 + 4); }
      // still too many changes: leave out the smallest ones, then the end of the song
      for (events = list(); events.length > EVENTS; events = list()) { const small = [];
        for (const t of [0, 1, 2]) for (let a = 1; a < n;) { let z = a + 1; const r = rows[t]; while (z < n && r[z] == r[a]) z++; if (r[a] != r[a - 1]) { const d = apart(t, table[t][r[a]].data, table[t][r[a - 1]].data); if (d <= 8) small.push([d * (z - a) / (z < n && r[z] == r[a - 1] ? 2 : 1), t, a, z]); } a = z; }
        if (!small.length) break; small.sort((a, b) => a[0] - b[0]); const busy = [new Set(), new Set(), new Set()];
        for (const [, t, a, z] of small.slice(0, Math.max(1, (events.length - EVENTS) >> 1))) { if (busy[t].has(a) || busy[t].has(z)) continue; busy[t].add(a).add(z); rows[t].fill(rows[t][a - 1], a, z); eased++; } }
      if (events.length > EVENTS) { n = Math.max(1, Math.floor(events[EVENTS][0] / 16)); events = events.filter(e => e[0] < n * 16); }
      events.push([n * 16, 255]);
    }

    // ---- the song file: settings, patterns, jam ----
    const f = new Uint8Array(4608), sum = (a, b) => { let v = 0; for (let i = a; i < b; i++) v += f[i]; return v; }, tempo = clamp(Math.round(s.tempo), 60, 200);
    f.set([0x41, 0x39, 1, 0]); let show = [0, 0, 0]; if (plays) { const seen = new Map(); for (let b = 0; b < n; b++) { const k = rows.map(r => r[b]).join(), x = [0, 1].filter(c => on[c][(from + b) * 16]).length * 4 + (table[2][rows[2][b]]?.data.some(Boolean) ? 4 : 0); seen.set(k, (seen.get(k) || 0) + 1 + x * 8); } show = [...seen].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); } else show = table.map(t => Math.max(0, t.findIndex(Boolean)));
    const loudest = Math.max(1, sets[0].level, sets[1].level, ...[0, 1].map(u => on[2 + u].includes(1) ? median(channel(2 + u, 0), on[2 + u]) : 0)), volume = l => l ? l / loudest > .7 ? 3 : l / loudest > .4 ? 2 : 1 : 3, side = v => v < 32 ? 0 : v > 96 ? 2 : 1, beatLevel = Math.max(...[0, 1].map(u => on[2 + u].includes(1) ? median(channel(2 + u, 0), on[2 + u]) : 0));
    f.set([tempo, show[0] >> 3, look, ...show, 0, 0, 0, 0, volume(sets[0].level), volume(sets[1].level), volume(beatLevel), volume(beatLevel), side(sets[0].side), side(sets[1].side), ...sets.flatMap(x => [...x.knobs, x.wave, x.range, x.wobble])], 6);
    for (let t = 0; t < 3; t++) for (let p = 0; p < SLOTS; p++) f.set(table[t][p]?.data || (t < 2 ? new Uint8Array(32).fill(255, 0, 16) : new Uint8Array(32)), 256 + t * 1024 + p * 32);
    const total = sum(6, 3328); f[4] = total >> 8; f[5] = total;
    if (events.length) { events.forEach(([a, w], i) => f.set([a >> 8, a, w], 3334 + i * 3)); f.set([0x4A, 0x4D, 1, events.length], 3328); const j = total + events.length + sum(3334, 4096); f[3332] = j >> 8; f[3333] = j; }
    // ---- the knobs' moves, as slides: straight lines, as close as fits in one jam ----
    facts.slides = 0; const J = typeof Jam != 'undefined' ? Jam : require('./jam.js');
    if (events.length) {
      // the waves and wobbles, as changes. Short ones go first when there are many: the knobs need room too. What is silent doesn't count
      const runs = (v, c, long, least) => { let l = []; for (let q = 0; q < long; q++) { const i = from * 16 + q, p = l[l.length - 1]; if (!p || p.v != v[i]) l.push({ at: q, v: v[i], n: on[c][i] }); else p.n += on[c][i]; }
        while (l.length > 1) { let k = 0; l.forEach((x, i) => { if (x.n < l[k].n) k = i; }); if (l[k].n >= least) break; if (k) l[k - 1].n += l[k].n; else { l[1].at = 0; l[1].n += l[0].n; } l.splice(k, 1); l = l.filter((x, i) => { const p = l[i - 1]; if (p && p.v == x.v) { x.n += p.n; x.at = p.at; p.gone = true; } return true; }).filter(x => !x.gone); } return l.map(x => [x.at, x.v]); };
      const steady = long => { const kinds = [[0, 0, 0], [0, 2, 1], [1, 3, 0], [1, 5, 1]]; let least = 4, o; do { o = kinds.map(([c, , w]) => runs(sets[c].line[w], c, long, least)); least *= 2; } while (o.reduce((a, l) => a + l.length - 1, 0) > 48);
        const m = Array(6).fill(null); kinds.forEach(([c, box, w], i) => { if (o[i].length > 1 || o[i][0][1] != (w ? sets[c].wobble : sets[c].wave)) m[box] = o[i]; }); facts.waves = [0, 3].reduce((a, b) => a + (m[b] ? m[b].length - 1 : 0), 0); facts.wobbles = [2, 5].reduce((a, b) => a + (m[b] ? m[b].length - 1 : 0), 0); facts.used = [0, 1].flatMap(c => m[c * 3] ? m[c * 3].map(x => x[1]) : [sets[c].wave]); return m; };
      const long = n * 16, lines = [0, 1].flatMap(c => [3, 4, 5, 6, 7].map(k => { const v = knob(1 + c, k), o = []; let now = null; for (let q = 0; q < long; q++) { const i = from * 16 + q; if (on[c][i] || now == null) now = v[i] / 127 * 31; o.push(now); } const a = on[c].indexOf(1, from * 16) - from * 16; if (a > 0 && a < long) o.fill(o[a], 0, a); return o; }));
      const fit = (v, most) => { const keep = new Set([0, long - 1]), todo = [[0, long - 1]]; while (todo.length) { const [a, b] = todo.pop(); let d = most, at = -1; for (let q = a + 1; q < b; q++) { const e = Math.abs(v[q] - v[a] - (v[b] - v[a]) * (q - a) / (b - a)); if (e > d) { d = e; at = q; } } if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); } } return J.tidy([...keep].sort((a, b) => a - b).map(q => [q, clamp(Math.round(v[q]), 0, 31)])); };
      const moves = lines.map(v => Math.max(...v) - Math.min(...v) >= 1), boxes = steady(long), make = d => [...lines.map((v, k) => moves[k] ? fit(v, d) : null), ...boxes]; let d = .7, w = J.writeKnobs(make(d), long);
      while (!w.block) { if (d < 4) d *= 1.25; else { const l = make(d).map(x => x ? x.length : 0), k = l.slice(0, 10).indexOf(Math.max(...l.slice(0, 10))); moves[k] = false; facts.still = (facts.still || 0) + 1; } w = J.writeKnobs(make(d), long); }      // lines further off than that say nothing: the busiest knob stays where it was most of the time
      if (w.block && (w.used || boxes.some(Boolean))) { f.set(w.block, 4096); facts.block = true; facts.slides = w.used - facts.waves - facts.wobbles; facts.rough = d; }
    }
    facts.knobs = s.tracks.reduce((a, l, t) => a + l.filter(([p, c]) => p > 0 && !(t > 0 && t < 5 && c < 2) && !(t && t < 3 && c == 2)).length, 0);
    const swing = s.swing > 0 && [0, 1, 2, 3].some(c => on[c].includes(1) && place(c).ps.some((p, i) => p.swing && place(c).n.includes(i)));
    // the shuffle: how much from 0 to 127, for the patterns that have it on. Here three strengths, for everything
    if (swing) f[38] = s.swing < 43 ? 1 : s.swing < 86 ? 2 : 3;
    const all16 = f.subarray(6, 3328).reduce((a, v) => a + v, 0) & 65535; f[4] = all16 >> 8; f[5] = all16;
    if (events.length) { const j = all16 + f[3331] + sum(3334, 4096); f[3332] = j >> 8; f[3333] = j; if (facts.block) { const k = (j & 65535) + f[4099] + sum(4102, 4608); f[4100] = k >> 8; f[4101] = k; } }
    const echo = [0, 1, 2, 3].some(c => on[c].includes(1) && s.delay[0] && median(channel(c, 2), on[c]) > 10);
    return { file: f, kit: sounds, tempo, report: { ...facts, plays, bars: n, all: whole, merged, eased, events: Math.max(0, events.length - 1), moved: !!sounds && sounds.some((d, i) => d && NATIVE[d.kind] != i), swing, echo, tempo: s.tempo, patterns: table.map(t => t.filter(Boolean).length), gone: [...gone].map(k => SOUNDS[k].label), swapped: [...swapped].map(k => SOUNDS[k].label + ' > ' + (sounds ? sounds[slotOf[k]].name : KIND[now[slotOf[k]].kind][0])), sets } };
  }
  return { parse, convert, make, SOUNDS, KIND };
})();
if (typeof module != 'undefined') module.exports = Rebirth;
