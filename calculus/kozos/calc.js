/*
 * Calculus – a közös keret (../../linalg/kozos/la.js) kiegészítése függvényt váró válaszmezőkkel.
 * Az altémák oldalai a la.js után töltik be, a felületet ugyanúgy az LA.page({ area: 'Calculus', ... }) építi fel.
 *
 *   CA.func(f, show, lab, opt)   – függvény (pl. derivált): bármilyen egyenértékű alak jó
 *       opt: { v: 'x' változó, dom: [a, b] vizsgált intervallum, w }
 *   CA.prim(F, show, lab, opt)   – határozatlan integrál: a + C kötelező, az állandó eltérés nem számít
 *   CA.lim(ért, show, lab, opt)  – határérték vagy pontos szám: véges érték, Infinity, -Infinity vagy 'nincs'
 *   CA.set(S, lab)               – számhalmaz intervallumokkal, S: CA.SET.gt(a), .closed(a, b), .out(a, b), ...
 *   CA.graph({ X, Y, cur, pts }) – grafikon (SVG); CA.LIM, CA.PW: határérték és szakaszos függvény kiírása
 *   CA.KEYS, CA.KEYS_C, CA.KEYS_SET, CA.KEYS_LIM – jelgombok a lépések keys mezőjéhez
 * f és F: JS-függvény vagy ugyanolyan szöveg, amilyet a tanuló is beírhat.
 */
const CA = (() => {
  'use strict';
  const cot = Math.tan;
  const FN = {
    arcctg: x => Math.PI / 2 - Math.atan(x), arcsin: Math.asin, arccos: Math.acos, arctg: Math.atan, arctan: Math.atan,
    arsh: Math.asinh, arch: Math.acosh, arth: Math.atanh, sin: Math.sin, cos: Math.cos, ctg: x => 1 / cot(x), cot: x => 1 / cot(x),
    tg: Math.tan, tan: Math.tan, cth: x => 1 / Math.tanh(x), sh: Math.sinh, ch: Math.cosh, th: Math.tanh,
    exp: Math.exp, ln: x => x > 0 ? Math.log(x) : NaN, lg: x => x > 0 ? Math.log10(x) : NaN,
  };
  const NAMES = Object.keys(FN).sort((a, b) => b.length - a.length);
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const norm = str => String(str).toLowerCase()
    .replace(/([²³⁴⁵⁶⁷⁸⁹])√/g, (_, c) => '§' + SUP.indexOf(c) + '√')
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => c === '⁻' ? '-' : SUP.indexOf(c)).join('') + ')')
    .replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/[:÷]/g, '/').replace(/gyök|sqrt/g, '√').replace(/pi/g, 'π')
    .replace(/(\d),(?=\d)/g, '$1.').replace(/\s+/g, '');

  /* Beolvasás: { f(x, c), s, hasV, hasC } vagy { err } vagy { empty } */
  function parse(str, v = 'x') {
    const s = norm(str); let i = 0, depth = 0, abs = 0, hasV = false, hasC = false;
    const fnAt = () => NAMES.find(n => s.startsWith(n, i)) || (s.startsWith('log', i) ? 'log' : '');
    const starts = () => s[i] !== undefined && (/[\d(√πe§]/.test(s[i]) || s[i] === v || s[i] === 'c' || !!fnAt());
    const sum = () => {
      if (++depth > 60) throw Error('Túl hosszú kifejezés.');
      let a = term();
      while (s[i] === '+' || s[i] === '-') { const p = s[i++] === '+', l = a, b = term(); a = p ? (x, c) => l(x, c) + b(x, c) : (x, c) => l(x, c) - b(x, c); }
      depth--; return a;
    };
    const mul = (l, b) => (x, c) => l(x, c) * b(x, c);
    const term = () => { let a = fac(); for (;;) { if (s[i] === '*') { i++; a = mul(a, fac()); } else if (s[i] === '/') { i++; const l = a, b = fac(); a = (x, c) => l(x, c) / b(x, c); } else if (starts() || (s[i] === '|' && !abs)) a = mul(a, fac()); else return a; } };
    const fac = () => {
      if (s[i] === '-') { i++; const a = fac(); return (x, c) => -a(x, c); }
      if (s[i] === '+') { i++; return fac(); }
      return power(atom());
    };
    const power = a => { if (s[i] !== '^') return a; i++; const e = fac(); return (x, c) => Math.pow(a(x, c), e(x, c)); };
    /* zárójel nélküli argumentum: sin 2x → sin(2x), de sin x·cos x → (sin x)·(cos x) */
    const arg = () => {
      if (s[i] === '(') return atom();
      if (s[i] === '-') throw Error('A függvény negatív argumentumát tedd zárójelbe, például sin(−x).');
      if (!starts()) throw Error('A függvénynév után hiányzik, hogy minek a függvénye.');
      let a = power(atom()); while (starts() && !fnAt()) a = mul(a, power(atom())); return a;
    };
    const atom = () => {
      const h = s[i];
      if (h === undefined) throw Error('A kifejezés vége hiányzik.');
      if (h === '(') { i++; const a = sum(); if (s[i] !== ')') throw Error('Hiányzik egy zárójel.'); i++; return a; }
      if (h === '|') { i++; abs++; const a = sum(); abs--; if (s[i] !== '|') throw Error('Hiányzik az abszolútérték záró jele.'); i++; return (x, c) => Math.abs(a(x, c)); }
      if (h === '√') { i++; const a = atom(); return (x, c) => Math.sqrt(a(x, c)); }
      if (h === '§') { const k = +s[i + 1]; i += 3; const a = atom(); return (x, c) => { const y = a(x, c); return k % 2 && y < 0 ? -Math.pow(-y, 1 / k) : Math.pow(y, 1 / k); }; }
      const n = fnAt();
      if (n) {
        i += n.length; let g = FN[n], e = null;
        if (n === 'log') { const m = /^_?(\d+)(?=[(a-z√|])/.exec(s.slice(i)); if (!m || +m[1] < 2) throw Error('A logaritmus alapját is írd ki, például log2(x). A természetes alapú jele ln, a tízes alapúé lg.'); i += m[0].length; const b = Math.log(+m[1]); g = x => x > 0 ? Math.log(x) / b : NaN; }
        if (s[i] === '^') { i++; if (s[i] === '-' || s.startsWith('(-', i)) throw Error('Itt nem egyértelmű a negatív kitevő: írj törtet, például 1/sin(x), vagy inverzfüggvényt, például arcsin(x).'); e = atom(); }
        const a = s[i] === '|' ? atom() : arg();
        return e ? (x, c) => Math.pow(g(a(x, c)), e(x, c)) : (x, c) => g(a(x, c));
      }
      if (h === v) { i++; hasV = true; return x => x; }
      if (h === 'c') { i++; hasC = true; return (x, c) => c; }
      if (h === 'π') { i++; return () => Math.PI; }
      if (h === 'e') { i++; return () => Math.E; }
      const m = /^\d+(\.\d+)?/.exec(s.slice(i));
      if (!m) throw Error(/[a-záéíóöőúüű]/.test(h) ? 'Ismeretlen betű vagy függvény: „' + /^[a-záéíóöőúüű]+/.exec(s.slice(i))[0].slice(0, 10) + '”. A változó itt: ' + v + '.' : 'Ezt nem tudom értelmezni: „' + s.slice(i, i + 8) + '”.');
      i += m[0].length; const q = Number(m[0]); return () => q;
    };
    try {
      if (!s) return { empty: true };
      if (s.length > 300) throw Error('Túl hosszú kifejezés.');
      const f = sum();
      if (i < s.length) throw Error(s[i] === ')' ? 'Több a záró zárójel, mint a nyitó.' : 'Ezt nem tudom értelmezni: „' + s.slice(i, i + 8) + '”.');
      return { f: (x, c = 0) => f(x, c), s, hasV, hasC };
    } catch (e) { return { err: e instanceof RangeError ? 'Túl hosszú kifejezés.' : e.message }; }
  }

  /* Összehasonlítás: rögzített, „csúnya” helyeken számolva, hogy ne legyen véletlen egyezés */
  const FR = [.0371, .1093, .1717, .2389, .3071, .3697, .4327, .5279, .5923, .6581, .7213, .7841, .8467, .9109, .9689];
  const fin = Number.isFinite, near = (a, b) => Math.abs(a - b) <= 1e-8 * Math.max(Math.abs(a), Math.abs(b)) + 1e-11;   // relatív, hogy a nagyon kis értékű függvényeknél se legyen téves egyezés
  const toF = (f, v) => { if (typeof f === 'function') return f; const p = parse(f, v); if (!p.f) throw Error('hibás minta: ' + f + ' ' + p.err); return p.f; };
  function sample(f, dom) {
    const [a, b] = dom || [-4, 4], P = FR.map(t => a + t * (b - a)).filter(x => fin(f(x)) && Math.abs(f(x)) < 1e9);
    if (P.length < 4) throw Error('túl kevés vizsgálható hely: adj meg dom intervallumot');
    return P;
  }
  const TRAP = (s, v) => new RegExp('\\^-?\\d+(\\.\\d+)?' + v).test(s) ? 'A kitevőt tedd zárójelbe! Az e^2x jelentése e²·x, a másik ezt így írd: e^(2x).'
    : /\^-?\d+\/\d/.test(s) ? 'A törtkitevőt tedd zárójelbe! Az x^1/2 jelentése x¹:2, a gyököt így írd: x^(1/2).' : '';
  const DOMMSG = 'Ahol mindkettő értelmezhető, ott jó, de a válaszod szűkebb tartományon érvényes. Nem hiányzik egy abszolútérték?';

  const func = (f0, show, lab, opt = {}) => {
    const v = opt.v || 'x', f = toF(f0, v), P = sample(f, opt.dom);
    return { lab: lab || 'függvény', w: opt.w || 'wide', show, val: f, kind: 'func', chk: raw => {
      const p = parse(raw, v); if (p.err) return { ok: false, info: p.err };
      if (p.hasC) return { ok: false, info: 'Ide nem kell C állandó.' };
      const g = P.map(x => p.f(x)), both = P.map((x, i) => [f(x), g[i]]).filter(q => fin(q[1])), same = both.length > 2 && both.every(q => near(...q));
      if (same) return both.length === P.length ? { ok: true } : { ok: false, msg: DOMMSG };
      const trap = TRAP(p.s, v); if (trap) return { ok: false, info: trap };
      return { ok: false, msg: both.length > 2 && both.every(q => near(q[0], -q[1])) ? 'Csak az előjel hibás.' : '' };
    } };
  };
  const prim = (F0, show, lab, opt = {}) => {
    const v = opt.v || 'x', F = toF(F0, v), P = sample(F, opt.dom);
    return { lab: lab || 'primitív függvény', w: opt.w || 'wide', show, val: F, kind: 'prim', chk: raw => {
      const p = parse(raw, v); if (p.err) return { ok: false, info: p.err };
      const Q = P.filter(x => fin(p.f(x, 0))), d = Q.map(x => p.f(x, 0) - F(x)), big = Math.max(1, ...Q.map(x => Math.abs(F(x))));
      const same = Q.length > 2 && d.every(y => Math.abs(y - d[0]) <= 1e-7 * big);
      if (!same) { const trap = TRAP(p.s, v); return trap ? { ok: false, info: trap } : { ok: false }; }
      if (Q.length < P.length) return { ok: false, msg: DOMMSG };
      if (!p.hasC) return { ok: false, info: 'A függvény jó, de a határozatlan integrálhoz hozzátartozik a + C is.' };
      const k = Q.map(x => p.f(x, 1) - p.f(x, 0)), k3 = p.f(Q[0], 3) - p.f(Q[0], 0);
      return Math.abs(k[0]) > 1e-7 && k.every(y => Math.abs(y - k[0]) < 1e-6) && Math.abs(k3 - 3 * k[0]) < 1e-6 ? { ok: true } : { ok: false, msg: 'A C állandót egyszerűen add hozzá a függvényhez: … + C.' };
    } };
  };
  const lim = (a, show, lab, opt = {}) => ({ lab: lab || 'határérték', w: opt.w || '', show, val: a, kind: 'lim', chk: raw => {
    const s = norm(raw).replace(/végtelen|infinity|inf/g, '∞').replace(/^\+/, '');
    if (/^(nincs|nemlétezik|∄)$/.test(s)) return { ok: a === 'nincs', msg: 'De van határértéke.' };
    if (s === '∞' || s === '-∞') { const w = s === '∞' ? Infinity : -Infinity; return { ok: a === w, msg: a === -w ? 'Végtelen, de az előjele más.' : '' }; }
    if (s.includes('∞')) return { ok: false, info: 'A végtelen önmagában álljon: ∞ vagy −∞.' };
    const p = parse(raw); if (p.err) return { ok: false, info: p.err };
    if (p.hasV || p.hasC) return { ok: false, msg: 'Ide egy szám kell, változó nélkül.' };
    const y = p.f(0); if (!fin(y)) return { ok: false, info: 'Ennek a kifejezésnek nincs értéke.' };
    if (typeof a !== 'number' || !fin(a)) return { ok: false, x: y };
    if (Math.abs(y - a) <= 1e-9 * Math.max(1, Math.abs(a))) return { ok: true, x: y };
    if (/\d\.\d/.test(p.s) && Math.abs(y - a) < .02) return { ok: false, info: 'Közelítő értéket írtál. Pontos alak kell, például 1/3, √2 vagy ln2.' };
    return { ok: false, x: y, msg: a && near(y, -a) ? 'Csak az előjel hibás.' : '' };
  } });

  /* ===== Számhalmazok (értelmezési tartomány, értékkészlet) =====
     Halmaz: [{ a, b, ca, cb }] növekvő sorrendben; a, b: LA.R szám vagy ±Infinity, ca/cb: zárt-e a vége. */
  const LA_ = typeof LA !== 'undefined' ? LA : require('../../linalg/kozos/la.js');
  const val = a => typeof a === 'number' ? a : a.v, iv = (a, b, ca, cb) => ({ a, b, ca: !!ca, cb: !!cb });
  const SET = {
    R: () => [iv(-Infinity, Infinity)], gt: a => [iv(a, Infinity)], ge: a => [iv(a, Infinity, 1)], lt: a => [iv(-Infinity, a)], le: a => [iv(-Infinity, a, 0, 1)],
    open: (a, b) => [iv(a, b)], closed: (a, b) => [iv(a, b, 1, 1)],
    out: (a, b, c) => [iv(-Infinity, a, 0, c), iv(b, Infinity, c)],
    /* egy pont kivétele */
    minus: (S, p) => S.flatMap(q => val(p) > val(q.a) && val(p) < val(q.b) ? [iv(q.a, p, q.ca, 0), iv(p, q.b, 0, q.cb)] : [{ ...q, ca: q.ca && val(p) !== val(q.a), cb: q.cb && val(p) !== val(q.b) }]),
    has: (S, x) => S.some(q => (x > val(q.a) || (q.ca && x === val(q.a))) && (x < val(q.b) || (q.cb && x === val(q.b)))),
  };
  const isR = S => S.length === 1 && S[0].a === -Infinity && S[0].b === Infinity;
  const endH = a => a === Infinity ? '+∞' : a === -Infinity ? '−∞' : a.h || LA_.rh(a), endT = a => a === Infinity ? '∞' : a === -Infinity ? '-∞' : a.t || LA_.rtx(a);
  const setH = S => isR(S) ? 'ℝ' : S.map(q => '<span style="white-space:nowrap">' + (q.ca ? '[' : '(') + endH(q.a) + ', ' + endH(q.b) + (q.cb ? ']' : ')') + '</span>').join(' ∪ ');
  const setT = S => isR(S) ? 'ℝ' : S.map(q => (q.ca ? '[' : '(') + endT(q.a) + ', ' + endT(q.b) + (q.cb ? ']' : ')')).join(' ∪ ');
  /* vizsgált intervallum a függvénymezőkhöz egy halmazból */
  const domOf = S => { const A = val(S[0].a), B = val(S[S.length - 1].b), f = Number.isFinite; const m = S.flatMap(q => [val(q.a), val(q.b)]).filter(f); return f(A) && f(B) ? [A, B] : f(A) ? [A, Math.max(...m) + 5] : f(B) ? [Math.min(...m) - 5, B] : m.length ? [Math.min(...m) - 4, Math.max(...m) + 4] : [-4, 4]; };
  function parseSet(raw) {
    let s = String(raw).toLowerCase().replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/végtelen|inf(inity)?/g, '∞').replace(/^[a-z]∈/, '').replace(/valós(számok)?|ℝ/g, 'r').replace(/∖/g, '\\').replace(/vagy|unió|u(?=[(\[\]])/g, '∪');
    try {
      if (!s) return { empty: true };
      if (/[<>≤≥≠=]/.test(s)) throw Error('Intervallummal add meg, például [3, ∞) vagy (−∞, 1) ∪ (1, ∞).');
      const end = t => { t = t.replace(/^\+/, ''); if (t === '∞') return Infinity; if (t === '-∞') return -Infinity; const p = parse(t); if (p.empty) throw Error('Az intervallumnak két végpontja van.'); if (p.err) throw Error(p.err); if (p.hasV || p.hasC || !Number.isFinite(p.f(0))) throw Error('A végpont szám vagy ∞ legyen.'); return p.f(0); };
      const S = []; let dec = false;
      const m = /^r[\\\-/]\{(.+)\}$/.exec(s);
      if (s === 'r') return { S: SET.R() };
      if (m) { let T = SET.R(); (m[1].includes(';') ? m[1].split(';') : m[1].split(',')).map(end).sort((a, b) => a - b).forEach(p => { T = SET.minus(T, p); }); return { S: T, dec: /\d[.]\d/.test(s) }; }
      for (const t of s.split('∪')) {
        const L = t[0], Z = t[t.length - 1];
        if (t.length < 3 || !'([]'.includes(L) || !')]['.includes(Z)) throw Error('Az intervallumot így írd: (a, b), [a, b), (a, b] vagy [a, b]. Több intervallum közé ∪ jel kerül.');
        const c = t.slice(1, -1), q = c.includes(';') ? c.split(';') : c.split(',');
        if (q.length !== 2) throw Error(q.length < 2 ? 'Az intervallum két végpontja közé vessző kell.' : 'Nem egyértelmű, melyik vessző választja el a végpontokat. Használj törtet vagy pontosvesszőt.');
        const [a, b] = q.map(end), o = iv(a, b, L === '[', Z === ']'); dec = dec || /\d[.,]\d/.test(q[0]) || /\d[.,]\d/.test(q[1]);
        if ((o.ca && !Number.isFinite(a)) || (o.cb && !Number.isFinite(b))) throw Error('A végtelennél mindig nyitott az intervallum: ( vagy ) kell.');
        if (a >= b) throw Error('Az intervallum elején a kisebb szám álljon.');
        S.push(o);
      }
      S.sort((p, q) => p.a - q.a || q.ca - p.ca); const T = [];                                        // összeérő részek egyesítése
      for (const q of S) { const l = T[T.length - 1]; if (l && (q.a < l.b || (q.a === l.b && (q.ca || l.cb)))) { if (q.b > l.b || (q.b === l.b && q.cb)) { l.b = q.b; l.cb = q.cb; } } else T.push({ ...q }); }
      return { S: T, dec };
    } catch (e) { return { err: e.message }; }
  }
  const set = (S0, lab, opt = {}) => ({ lab: lab || 'halmaz', w: 'xwide set', show: setT(S0), val: S0, kind: 'set', chk: raw => {
    const p = parseSet(raw); if (p.err) return { ok: false, info: p.err };
    if (opt.alt) { const z = set(opt.alt, lab, { loose: opt.loose }).chk(raw); if (z.ok) return z; }
    const T = p.S, cl = (x, y) => x === y || Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y)), ends = T.length === S0.length && T.every((q, i) => cl(q.a, val(S0[i].a)) && cl(q.b, val(S0[i].b)));
    if (ends) return opt.loose || T.every((q, i) => q.ca === S0[i].ca && q.cb === S0[i].cb) ? { ok: true } : { ok: false, msg: 'A végpontok jók. Gondold át, melyik végpont tartozik a halmazhoz: [ ] zárt, ( ) nyitott.' };
    if (p.dec && T.length === S0.length && T.every((q, i) => cl(q.a, val(S0[i].a)) || (Math.abs(q.a - val(S0[i].a)) < .02)) && T.every((q, i) => cl(q.b, val(S0[i].b)) || Math.abs(q.b - val(S0[i].b)) < .02)) return { ok: false, info: 'Közelítő értéket írtál. A végpontokat törtként add meg.' };
    return { ok: false, msg: S0.length > 1 && T.length === 1 ? 'Ez a halmaz több részből áll: használd az ∪ jelet!' : '' };
  } });

  /* ===== Grafikon =====
     o: { X: [a, b], Y: [a, b], cur: [{ f, a, b, cls: 'alt' | 'dash', lab }], vl, hl: függőleges, vízszintes szaggatott egyenesek, free: a két tengely léptéke eltérhet, pts: [{ x, y, open, lab }], title } */
  function graph(o) {
    const [x0, x1] = o.X, [y0, y1] = o.Y, W = 300, u = W / (x1 - x0), v = o.free ? 240 / (y1 - y0) : Math.min(u, 300 / (y1 - y0)), H = v * (y1 - y0), px = 20, py = 20;
    const X = x => (px + (x - x0) * u).toFixed(1), Y = y => (py + (y1 - y) * v).toFixed(1), st = n => [1, 2, 5, 10, 20, 50].find(q => n / q <= 9) || 100; let b = '';
    const sx = st(x1 - x0), sy = st(y1 - y0), ax = Math.max(x0, Math.min(x1, 0)), ay = Math.max(y0, Math.min(y1, 0));
    for (let q = Math.ceil(x0 / sx) * sx; q <= x1; q += sx) b += '<path class="soft" d="M' + X(q) + ' ' + Y(y0) + 'V' + Y(y1) + '"/>' + (q ? '<text class="lab" x="' + X(q) + '" y="' + (+Y(ay) + 13) + '" font-size="10" text-anchor="middle">' + LA_.num(q) + '</text>' : '');
    for (let q = Math.ceil(y0 / sy) * sy; q <= y1; q += sy) b += '<path class="soft" d="M' + X(x0) + ' ' + Y(q) + 'H' + X(x1) + '"/>' + (q ? '<text class="lab" x="' + (+X(ax) - 5) + '" y="' + (+Y(q) + 3.5) + '" font-size="10" text-anchor="end">' + LA_.num(q) + '</text>' : '');
    b += '<path d="M' + X(x0) + ' ' + Y(ay) + 'H' + (px + W + 8) + 'M' + X(ax) + ' ' + Y(y0) + 'V' + (py - 8) + '" stroke="currentColor" stroke-width="1.4" fill="none"/><path fill="currentColor" d="M' + (px + W + 14) + ' ' + Y(ay) + 'l-8 -4v8zM' + X(ax) + ' ' + (py - 14) + 'l-4 8h8z"/>' +
      '<text class="lab" x="' + (px + W + 11) + '" y="' + (+Y(ay) - 8) + '" font-size="14" font-style="italic" text-anchor="middle">x</text><text class="lab" x="' + (+X(ax) + 12) + '" y="' + (py - 4) + '" font-size="14" font-style="italic">y</text>';
    (o.vl || []).forEach(q => { b += '<path fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4" d="M' + X(q) + ' ' + Y(y0) + 'V' + Y(y1) + '"/>'; });
    (o.hl || []).forEach(q => { b += '<path fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4" d="M' + X(x0) + ' ' + Y(q) + 'H' + X(x1) + '"/>'; });
    /* fill: [{ f, g, a, b }] – a két görbe közötti síkrész árnyékolása */
    (o.fill || []).forEach(c => { const cl = y => Math.max(y0, Math.min(y1, y)), N = 80, xs = Array.from({ length: N + 1 }, (_, i) => c.a + (c.b - c.a) * i / N), pt = h => x => X(x) + ' ' + Y(cl(h(x))); b += '<path stroke="none" style="fill:var(--pen)" fill-opacity=".18" d="M' + xs.map(pt(c.f)).join('L') + 'L' + xs.reverse().map(pt(c.g)).join('L') + 'Z"/>'; });
    const inY = y => y >= y0 - 1e-9 && y <= y1 + 1e-9; let lb = '';
    (o.cur || []).forEach(c => { const a = Math.max(x0, c.a ?? x0), z = Math.min(x1, c.b ?? x1), N = 300; let d = '', p = null, last = null;
      for (let i = 0; i <= N; i++) { const x = a + (z - a) * (1 - Math.cos(Math.PI * i / N)) / 2, y = c.f(x);   /* a végeknél sűrűbben, hogy a végtelenbe tartó ág is kifusson */ if (!Number.isFinite(y)) { p = null; continue; }
        const q = [x, y], cut = (s, t) => { const e = t[1] > y1 || s[1] > y1 ? y1 : y0, k = (e - s[1]) / (t[1] - s[1]); return [s[0] + k * (t[0] - s[0]), e]; };
        if (inY(y)) { if (!p) d += 'M' + X(x) + ' ' + Y(y); else if (!inY(p[1])) { const w = cut(p, q); d += 'M' + X(w[0]) + ' ' + Y(w[1]) + 'L' + X(x) + ' ' + Y(y); } else d += 'L' + X(x) + ' ' + Y(y); last = q; }
        else if (p && inY(p[1])) { const w = cut(p, q); d += 'L' + X(w[0]) + ' ' + Y(w[1]); last = w; }
        p = q; }
      const col = c.cls ? 'currentColor' : 'var(--pen)';
      b += '<path fill="none" d="' + d + '" stroke-width="' + (c.cls === 'dash' ? 1.3 : 2.4) + '" style="stroke:' + col + '"' + (c.cls === 'dash' ? ' stroke-dasharray="5 4" opacity=".75"' : '') + '/>';
      if (c.lab && last) { const rx = +X(last[0]), ry = +Y(last[1]), R = rx > px + W - 40; lb += '<text class="lab" font-size="14" font-style="italic" style="fill:' + col + '" text-anchor="' + (R ? 'end' : 'start') + '" x="' + (R ? rx - 4 : rx + 6) + '" y="' + Math.max(py + 14, Math.min(py + H - 6, ry + (R ? -8 : 14))).toFixed(1) + '">' + c.lab + '</text>'; } });
    (o.pts || []).forEach(p => { b += '<circle cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r="4.5" stroke-width="2" style="stroke:var(--pen);fill:' + (p.open ? 'var(--sheet)' : 'var(--pen)') + '"/>' + (p.lab ? '<text class="lab" font-size="12" x="' + (+X(p.x) + 8) + '" y="' + (+Y(p.y) - 8) + '">' + p.lab + '</text>' : ''); });
    return '<svg class="gr" viewBox="0 0 340 ' + (H + 40).toFixed(0) + '" width="340" height="' + (H + 40).toFixed(0) + '" role="img" aria-label="' + LA_.esc(o.title || 'grafikon') + '">' + b + lb + '</svg>';
  }

  /* ===== Kiírás ===== */
  const LIM = (to, e, side) => '<span class="lm"><span>lim</span><small><i>x</i>→' + to + (side ? '<sup>' + side + '</sup>' : '') + '</small></span>' + e;
  const PW = rows => '<span class="pw">' + rows.map(q => '<span>' + q[0] + ',</span><span>ha ' + q[1] + '</span>').join('') + '</span>';

  const KEYS = ['^', '√', '(', ')', '/', '·', 'sin(', 'cos(', 'tg(', 'ln(', 'e^(', 'π'];
  /* ===== Segédek az altémák oldalaihoz: const { M, D, S, ... } = CA.kit; ===== */
  const kit = (() => {
    const { R, rh, rtx, lin, num, I } = LA_, sup = q => '<sup>' + q + '</sup>', x_ = I('x');
    const M = q => '<span class="m">' + q + '</span>', D = q => ' <span class="disp">' + q + '</span>', nw = q => '<span style="white-space:nowrap">' + q + '</span>';
    /* polinom együtthatói csökkenő fokszám szerint: kiírás, beírható szöveg, érték */
    const pw = (n, v) => n ? v + (n > 1 ? sup(n) : '') : '', ph = (c, v = x_) => lin(...c.map((k, i) => [k, pw(c.length - 1 - i, v)]));
    const pt = (c, v = 'x') => c.reduce((q, k, i) => { const n = c.length - 1 - i; if (!k) return q; const a = Math.abs(k), t = n ? (a === 1 ? '' : a) + v + (n > 1 ? '^' + n : '') : String(a); return q + (q ? (k < 0 ? '-' : '+') : k < 0 ? '-' : '') + t; }, '') || '0';
    const pv = (c, x) => c.reduce((q, k) => q * x + k, 0), pmul = (a, b) => { const c = Array(a.length + b.length - 1).fill(0); a.forEach((p, i) => b.forEach((q, j) => { c[i + j] += p * q; })); return c.map(q => q || 0); };
    const addR = (a, b) => R(a.n * b.d + b.n * a.d, 1, a.d * b.d);
    const T = (code, kind, ask, ans, steps, o = {}) => ({ code, kind, ask, ans, steps, v: ans, ...o });
    const S = (lbl, line, slots, hint, eq, note, o = {}) => ({ lbl, line, slots, hint, eq, note: note || '', keys: KEYS, wrap: true, ...o });
    const pn = a => { const v = typeof a === 'number' ? R(a) : a; return v.v < 0 ? '(' + rh(v) + ')' : rh(v); };
    const maker = TOPICS => (topic, level, prevKey) => { const t = TOPICS.find(q => q.id === topic); let q, g = 0; do { q = t.gen(level); q.key = q.ask + q.v + (q.fig || ''); } while (q.key === prevKey && ++g < 30); return q; };
    const par = q => '(' + q + ')', pe = q => /[ −]/.test(q) ? par(q) : q, pro = (a, b) => /[ −]/.test(b) ? pe(a) + pe(b) : pe(b) + pe(a);
    const CH = (lbl, opts, a, why, hint, eq, note, o = {}) => ({ lbl, choice: { opts: opts.map(([id, t]) => ({ id, t })), a, why }, hint, eq, note: note || '', ...o });
    /* határérték-értékek: LA.R szám, ±Infinity, 'nincs' vagy { v, h, t } (például π-s érték) */
    const vh = a => a === Infinity ? '+∞' : a === -Infinity ? '−∞' : a === 'nincs' ? '<span style="font-family:var(--f-body);font-size:.85em">nem létezik</span>' : a.h || rh(a);
    const vs = (a, lab) => Number.isInteger(a) ? lim(a, String(a), lab) : a === Infinity ? lim(a, '∞', lab) : a === -Infinity ? lim(a, '-∞', lab) : a === 'nincs' ? lim(a, 'nincs', lab) : lim(a.v, a.t || rtx(a), lab);
    const same = (a, b) => (typeof a === 'object' ? a.v : a) === (typeof b === 'object' ? b.v : b), both = (a, b) => same(a, b) ? a : 'nincs';
    const eqv = (l, a) => l + (a === 'nincs' ? ' ' : ' = ') + vh(a);
    /* d + p·π/q alakú érték */
    const piv = (d, p, q) => { if (!p) return R(d); const c = R(p, 1, q), n = Math.abs(c.n), k = (n === 1 ? '' : n) + 'π', h = c.d === 1 ? k : fr_(k, c.d), t = k + (c.d === 1 ? '' : '/' + c.d), g = c.n < 0; return { v: d + c.v * Math.PI, h: d ? num(d) + (g ? ' − ' : ' + ') + h : (g ? '−' : '') + h, t: d ? d + (g ? '-' : '+') + t : (g ? '-' : '') + t }; };
    const cand = [[.35, 2.2], [1.2, 3.1], [2.1, 4.3], [-1.1, .9], [-2.9, -1.2], [3.2, 6.1], [.1, .9], [5.1, 9.2], [-6.3, -3.1], [.02, .4], [1.02, 1.5]], okv = y => Number.isFinite(y) && Math.abs(y) < 1e6;
    const autoDom = (...ts) => { const F = ts.map(t => typeof t === 'function' ? t : parse(t).f); return cand.find(([a, b]) => F.every(f => FR.every(q => okv(f(a + q * (b - a))))) && FR.some(q => Math.abs(F[F.length - 1](a + q * (b - a))) > 1e-3)); };
    const sfr = (n, d) => (n < 0 ? '−' : '') + LA_.fr(num(Math.abs(n)), d), sj = a => a.filter(q => q && q !== '0').reduce((q, t) => !q ? t : t[0] === '−' ? q + ' − ' + t.slice(1) : q + ' + ' + t, '') || '0', flat = q => { let p; do { p = q; q = q.replace(/<sup[^>]*>(?:(?!<\/?sup|<\/?span).)*<\/sup>|<span[^>]*>(?:(?!<\/?sup|<\/?span).)*<\/span>/g, '#').replace(/\([^()]*\)/g, '#').replace(/<\/?i>/g, ''); } while (p !== q); return q; }, topOp = q => / [+−] /.test(flat(q)), pz = q => topOp(q) || q[0] === '−' ? par(q) : q;
    const co = (c, e) => (c === 1 ? '' : c === -1 ? '−' : num(c) + (/^<sup class="ix/.test(e) ? '·' : '')) + e, rtn = (n, h) => (n === 2 ? '' : '<sup class="ix">' + n + '</sup>') + LA_.rt(h), KD = ['^', '√', '(', ')', '/', '·', '−', 'sin(', 'cos(', 'tg(', 'ln(', 'e^('];
    const fr_ = LA_.fr, KV = { keys: ['−', '/', '∞', '−∞', 'nincs'], tip: 'Végtelen: ∞ vagy −∞. Ha a határérték nem létezik, írd be: nincs.' }, KN = { keys: ['−', '/'] }, KF = { keys: ['^', '√', '(', ')', '/', '·', '−', '|'] };
    return { topOp, autoDom, sfr, sj, pz, co, rtn, KD, par, pe, pro, CH, vh, vs, same, both, eqv, piv, KV, KN, KF, M, D, nw, sup, sub: q => '<sub>' + q + '</sub>', x_, ph, pt, pv, pmul, addR, T, S, Q: { quick: true }, QO: { quick: true, quickOnly: true }, pn, maker, lr: (a, lab) => lim(a.v, rtx(a), lab), int: (a, lab) => lim(a, String(a), lab) };
  })();
  return { kit, parse, func, prim, lim, SET, set, setH, setT, parseSet, domOf, graph, LIM, PW, KEYS, KEYS_C: [...KEYS, '|', '+C'], KEYS_LIM: ['∞', '−∞', 'nincs', '/', '√', '(', ')', 'e', 'π', 'ln('],
    KEYS_SET: ['(', ')', '[', ']', ',', '∪', '−∞', '∞', '−', '/', 'ℝ'] };
})();
if (typeof module !== 'undefined') module.exports = CA;
