// Reads the drums, colours and texts of an Acid-90 disk, and writes a new disk with other ones.
// Nothing here knows fixed addresses: every place is found by what is on the disk, or it says that it was not found.
const Disk = (() => {
  const RATE = 3579545 / 354, REST = 40, PEAK = 39, GAP = 256;          // drum samples: 0 to 79 around 40. Silence follows each one
  const sector = (t, s) => (t * 18 + s - 1) * 256, FAT = sector(17, 2), DIR = sector(17, 3);
  const word = (b, i) => b[i] << 8 | b[i + 1], setWord = (b, i, v) => { b[i] = v >> 8; b[i + 1] = v; };
  const fail = what => { throw Error('This disk is not one the Studio knows: ' + what); };

  // ---- files ----
  function file(d, name) {
    const want = name.padEnd(8) + 'BIN';
    for (let e = DIR; e < DIR + 72 * 32; e += 32) {
      if (String.fromCharCode(...d.subarray(e, e + 11)) != want) continue;
      const sectors = [], granules = [];
      for (let g = d[e + 13]; ;) {
        if (g > 67 || granules.length > 67) fail(name + ' is damaged');
        granules.push(g); const v = d[FAT + g], t = (g >> 1) + (g >= 34), s = g & 1 ? 10 : 1;
        for (let j = 0; j < 9; j++) sectors.push(sector(t, s + j));
        if (v >= 0xC0) { sectors.length -= 9 - (v & 15); break; } g = v;
      }
      const raw = new Uint8Array(sectors.length * 256); sectors.forEach((o, i) => raw.set(d.subarray(o, o + 256), i * 256));
      const n = word(raw, 1); if (raw[0] || raw[5 + n] != 255) fail(name + ' has more than one part');
      return { name, e, granules, at: word(raw, 3), exec: word(raw, 8 + n), body: raw.slice(5, 5 + n) };
    }
    fail(name + ' is missing');
  }
  function store(d, f, body) {                                          // into the granules the file has already
    const raw = new Uint8Array(body.length + 10), n = body.length;
    setWord(raw, 1, n); setWord(raw, 3, f.at); raw.set(body, 5); raw[5 + n] = 255; setWord(raw, 8 + n, f.exec);
    const need = Math.ceil(raw.length / 2304); if (need > f.granules.length) throw Error(f.name + ' does not fit on the disk');
    f.granules.forEach((g, i) => {
      if (i >= need) { d[FAT + g] = 255; return; }
      const part = raw.subarray(i * 2304, i * 2304 + 2304), t = (g >> 1) + (g >= 34); d.set(part, sector(t, g & 1 ? 10 : 1));
      d[FAT + g] = i + 1 < need ? f.granules[i + 1] : 0xC0 + Math.ceil(part.length / 256);
    });
    setWord(d, f.e + 14, raw.length % 256 || 256);
  }
  function total(b) {                                                   // as BOOT adds up a file: words, turning the sum each time
    let s = 0; for (let i = 0; i < b.length; i += 2) s = ((s << 1 | s >> 15) + (b[i] << 8 | (b[i + 1] || 0))) & 65535;
    return [Math.ceil(b.length / 2), s];
  }
  function find(b, pattern, what) {                                     // numbers, or null for any byte. It must be there exactly once
    const at = []; for (let i = 0; i + pattern.length <= b.length; i++) if (pattern.every((v, j) => v == null || b[i + j] == v)) at.push(i);
    if (at.length != 1) fail(what); return at[0];
  }

  // ---- colours: '320' is red 3, green 2, blue 0 ----
  const reg = c => { const [r, g, b] = c; return (r >> 1) << 5 | (g >> 1) << 4 | (b >> 1) << 3 | (r & 1) << 2 | (g & 1) << 1 | (b & 1); };
  const colour = n => [2, 1, 0].map(k => 2 * (n >> 3 + k & 1) + (n >> k & 1)).join('');
  const each = (c, f) => [...c].map(n => f(+n)).join('');
  // 16 colours, the four tracks brighter for a hit, darker for a mute, and the beat light darker
  const skin = p => Uint8Array.from([...p, ...p.slice(7, 11).map(c => each(c, n => Math.min(3, n + 1))), ...p.slice(7, 11).map(c => each(c, n => n >> 1)), each(p[13], n => n >> 1)], reg);

  // ---- drums: eight sounds in three pages of 8K, none over the edge ----
  function plan(lengths, caps) {                                        // which page each goes in, or null
    const left = [...caps], where = [], order = lengths.map((n, i) => i).sort((a, b) => lengths[b] - lengths[a]);
    const go = k => { if (k == 8) return true; const i = order[k], n = lengths[i] + GAP;
      for (let p = 0; p < 3; p++) if (left[p] >= n) { left[p] -= n; where[i] = p; if (go(k + 1)) return true; left[p] += n; } return false; };
    return lengths.reduce((a, n) => a + n + GAP, 0) <= caps[0] + caps[1] + caps[2] && go(0) ? where : null;
  }
  function pages(drums, caps, first) {
    const where = plan(drums.map(d => d.length), caps); if (!where) return null;
    const mem = [0, 1, 2].map(() => new Uint8Array(8192).fill(REST)), end = [GAP, 0, 0], table = new Uint8Array(48);
    drums.forEach((d, i) => { const p = where[i], a = end[p]; mem[p].set(d, a); end[p] += d.length + GAP;
      table[i * 6] = first + p; setWord(table, i * 6 + 1, 0x6000 + a); setWord(table, i * 6 + 3, 0x6000 + a + d.length); });
    return { mem, end, table };
  }

  // ---- text pictures: runs, 128 + n bytes as they are, 0 ends ----
  function unpack(b, i) { const o = []; for (let n; n = b[i++];) if (n < 128) { while (n--) o.push(b[i]); i++; } else for (n &= 127; n--;) o.push(b[i++]); return [o, i]; }
  function pack(b) {
    const out = [], run = i => { let k = 1; while (k < 127 && b[i + k] === b[i] && i + k < b.length) k++; return k; };
    for (let i = 0; i < b.length;) { const n = run(i); if (n > 2) { out.push(n, b[i]); i += n; continue; }
      let k = i; while (k < b.length && k - i < 127 && run(k) < 3) k++; out.push(128 + k - i, ...b.slice(i, k)); i = k; }
    return [...out, 0];
  }
  const NAME = 20, clean = s => s.normalize('NFD').toUpperCase().replace(/[\u0300-\u036F]/g, '').replace(/[^A-Z0-9 !&'().,:+*#?-]/g, '').slice(0, NAME);

  function tableAt(c) {                                                 // where the program keeps its list of drums: page, start, end, 0
    for (let i = 0; i + 48 <= c.length; i++) { let ok = true; for (let j = 0; j < 48 && ok; j += 6) { const a = word(c, i + j + 1), b = word(c, i + j + 3); ok = c[i + j] >= 0x22 && c[i + j] <= 0x24 && a >= 0x6000 && a < b && b <= 0x7F00 && !c[i + j + 5]; } if (ok) return i; }
    fail('the list of drums'); }
  function title(boot, into, name) {                                    // the edition name on the loading screen
    const s = find(boot.body, [0x8E, null, null, 0xCE, 0x40, 0, 0x8D, null, 0xCE, 0x40, 1], 'the loading screen'), art = word(boot.body, s + 1) - boot.at;
    const [chars, i] = unpack(boot.body, art), [inks, end] = unpack(boot.body, i); if (chars.length != 960 || inks.length != 960) fail('the loading screen');
    const row = 11 * 40, line = name.padStart(name.length + (40 - name.length >> 1)).padEnd(40); for (let x = 0; x < 40; x++) { chars[row + x] = line.charCodeAt(x); inks[row + x] = 0; }
    const all = [...pack(chars), ...pack(inks)]; if (all.length > end - art) throw Error('The edition name does not fit on the loading screen'); into.set(all, art); }
  function checked(check, was, sums) {                                  // CHECK knows the sum of BOOT
    const [w, s] = total(was), ck = check.slice(), a = find(ck, [0x10, 0x8E, w >> 8, w & 255], 'the check of BOOT'), b = find(ck, [0x10, 0x83, s >> 8, s & 255], 'the check of BOOT');
    setWord(ck, a + 2, total(sums)[0]); setWord(ck, b + 2, total(sums)[1]); return ck; }

  // ---- a disk as the Studio sees it ----
  function open(d) {
    const code1 = file(d, 'CODE1'), code2 = file(d, 'CODE2'), boot = file(d, 'BOOT'), check = file(d, 'CHECK'), help = file(d, 'HELP'), drum = [0, 1, 2].map(i => file(d, 'DRUM' + i)), wave = [0, 1, 2, 3, 4, 5, 6, 7].map(i => file(d, 'W' + i));
    if (wave.some(f => f.body.length != 8192)) fail('the waves');
    const c = code1.body, k = find(code2.body, [0x9E, null, 0x30, 0x88, 0x19, 0x8C, null, null], 'the colours key');
    const skins = word(code2.body, k + 6) - 100; if (skins < 0 || skins + 100 > c.length) fail('the colours');
    const v1 = find(c, [0xEE, 3, 0xDF, null, 0xEE, 1, 0x1A, 0x50, 0xF7, 0xFF, 0xA3, 0xEF, 0x9F, null, null], 'the first drum voice');
    const v2 = find(c, [0xEC, 3, 0xC3, 0x20, 0, 0xDD, null], 'the second drum voice'), v3 = find(c, [0xF7, 0xFF, 0xA4, 0xEF, 0x9F, null, null], 'the second drum voice');
    const table = tableAt(c);
    const drums = []; for (let i = table; i < table + 48; i += 6) drums.push(drum[c[i] - 0x22].body.slice(word(c, i + 1) - 0x6000, word(c, i + 3) - 0x6000));
    const looks = [0, 1, 2, 3].map(i => Array.from(c.subarray(skins + i * 25, skins + i * 25 + 16), colour));
    // where the program keeps its jam
    const code = [c, code2.body, help.body], one = (ps, what) => { for (const p of ps) for (const b of code) try { return [b, find(b, p, what)]; } catch {} fail(what); }, _ = null;
    const [jb, j] = one([[0x96, _, 0x27, _, 0x85, 1, 0x26, _, 0x9E, _, 0x30, 1, 0x9F, _, 0x8C, 0xFF, 0], [0x96, _, 0x27, _, 0x44, 0x25, _, 0x9E, _, 0x30, 1, 0x9F, _, 0x8C, 0xFF, 0]], 'the time of the jam');
    const [kb, l] = one([[0x8E, 0xD8, 0, 0x9F, _, 0xBD, _, _, 0x4D, 0x26, _, 0x0F, _, 0x0F, _, 0x86, 2, 0x8E, 0, _], [0x8E, 0xD8, 0, 0x9F, _, 0x4D, 0x26, _, 0x0F, _, 0x0F, _, 0x86, 2, 0x8E, 0, _]], 'the list of the jam'), [mb, m] = one([[0x34, 6, 0x8E, 0, _, 0xA6, 0x85, 0x58, 0x34, 2, 0xEA, 0xE0, 0xCA, 0x80]], 'the mutes of the jam'), [sb, s] = one([[0xD6, _, 0x5C, 0xD7, _, 0x39]], 'the number of the song');
    const [pb, p0] = one([[0x86, 15, 0x97, _, 0xCC, 3, 0x83, 0xDD, _, 0xCC, 3, 0x84, 0xDD, _, 0x86, 1, 0x97, _, 0x39], [0x86, 15, 0x97, _, 0xCC, 3, 0x83, 0xDD, _, 0x86, 1, 0x97, _, 0x39]], 'the start of the music');
    const entry = [2, _, _, 6, _, _, 2, _, _, 6, _, _, 2, _, _], [vb, v0] = one([[...entry, 1, _, _, 0], [...entry, 0]], 'the settings of a song'), knobs = [word(vb, v0 + 4), word(vb, v0 + 10)], shapes = knobs.map(a => a + 5), boxes = [shapes[0], word(vb, v0 + 7), word(vb, v0 + 7) + 1, shapes[1], word(vb, v0 + 13), word(vb, v0 + 13) + 1];
    // since 1.2 a jam has knobs and a song has swing. Before that: moves and swing are 0
    const moves = kb[l + 5] == 0xBD ? 1 : 0, n = moves ? 3 : 0, time = jb[j] && jb[j + 4] == 0x85 ? 9 : 8, swing = vb[v0 + 15] == 1 ? word(vb, v0 + 16) : 0, bpm = word(vb, v0 - 17);
    if (moves && !swing) fail('the settings of a song');
    const jam = { state: jb[j + 1], time: jb[j + time], next: kb[l + 4], count: kb[l + 9 + n], cur: kb[l + 16 + n], mutes: mb[m + 4], song: sb[s + 4], playing: pb[p0 + (pb[p0 + 9] == 0xCC ? 17 : 12)], step: pb[p0 + 3], moves, knobs, boxes, swing, bpm };
    try { const [bb, k] = one([[0x96, _, 0x4C, 0x84, 3, 0x97, _, 0x39]], 'the bank'); jam.bank = bb[k + 1]; } catch { jam.bank = 0; }      // the bank on the screen, for the phone's buttons
    // a page of memory, but no more than its file can hold. The last silence need not be on the disk: the program makes it
    const caps = drum.map((f, i) => Math.min(8192, f.granules.length * 2304 - 10 + GAP) - (i ? 0 : GAP));
    return { d, files: { code1, code2, boot, check, help, drum, wave }, waves: wave.map(f => f.body), skins, table, caps, drums, looks, places: { skin: code2.body[k + 1], end1: c[v1 + 3], end2: c[v2 + 6], play1: word(c, v1 + 13), play2: word(c, v3 + 5), jam, shapes } };
  }
  // the edition name on a disk, or nothing when its help page still says what the first one, o, says
  const named = (o, p) => { const t = x => Array.from({ length: 21 }, (_, i) => String.fromCharCode(x.files.help.body[(15 + i) * 2] & 127)).join(''), a = t(p); return a == t(o) ? '' : clean(a).trim(); };
  const fits = (o, lengths) => !!plan(lengths, o.caps);
  // the longest that drum i can be beside the others
  function room(o, lengths, i) { let lo = 0, hi = 7936; while (lo < hi) { const m = lo + hi + 1 >> 1, l = [...lengths]; l[i] = m; if (fits(o, l)) lo = m; else hi = m - 1; } return lo; }

  function build(o, { looks, drums, name, waves = o.waves }, songsFrom) {
    const d = (songsFrom || o.d).slice(), { code1, boot, check, help, drum, wave } = o.files, sums = boot.body.slice(), changed = [];
    const put = (f, body) => { if (body.length % 2) { const b = new Uint8Array(body.length + 1); b.set(body); body = b; }
      const [w, s] = total(f.body), [nw, ns] = total(body), at = find(boot.body, [w >> 8, w & 255, s >> 8, s & 255], 'the sum of ' + f.name);
      setWord(sums, at, nw); setWord(sums, at + 2, ns); store(d, f, body); changed.push([f.name, body]); };
    const p = pages(drums, o.caps, 0x22); if (!p) throw Error('The drums are too long together');
    const code = code1.body.slice(); looks.forEach((l, i) => code.set(skin(l), o.skins + i * 25)); code.set(p.table, o.table); put(code1, code);
    drum.forEach((f, i) => put(f, p.mem[i].subarray(0, Math.max(2, Math.min(p.end[i], f.granules.length * 2304 - 10)))));
    wave.forEach((f, i) => put(f, waves[i]));                           // always: the disk with the songs may have older ones
    name = clean(name || '').trim();
    const h = help.body.slice(), text = name.padEnd(21); if (name) for (let i = 0; i < 21; i++) h[(15 + i) * 2] = text.charCodeAt(i);
    put(help, h);                                                       // also without a name: the disk with the songs may have an older one
    if (name) title(boot, sums, name);
    const ck = checked(check.body, boot.body, sums); store(d, boot, sums); store(d, check, ck);
    for (const [n, body] of [...changed, ['BOOT', sums], ['CHECK', ck]]) { const got = file(d, n).body; if (got.length != body.length || got.some((v, i) => v != body[i])) throw Error(n + ' was not written correctly'); }
    return d;
  }
  // the same changes for a machine that is running: where in its memory, and what
  function live(o, { looks, drums }) {
    const code = 0x20 * 8192, p = pages(drums, o.caps, 0x22); if (!p) return null;
    return { looks: [[code + o.skins, Uint8Array.from(looks.flatMap(l => [...skin(l)]))]], drums: [...p.mem.map((m, i) => [(0x22 + i) * 8192, m]), [code + o.table, p.table]] };
  }
  return { RATE, REST, PEAK, NAME, named, open, build, live, fits, room, skin, reg, colour, clean, total, file, plan, pages, tableAt, title, checked, setWord, word };
})();
if (typeof module != 'undefined') module.exports = Disk;
