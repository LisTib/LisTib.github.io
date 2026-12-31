/*
 * Lineáris algebra – közös keret az altémák gyakorlóoldalaihoz.
 *
 * Egy altéma oldala csak a feladatait és a szabályait adja meg, a felületet ez a fájl építi fel:
 *   LA.page({ key, title, sub, types, make, rules, extra })
 *
 * Az oldal végén, a többi gyakorlóhoz hasonlóan: gamify.js + Gamify.init({ topic: 'la_...' }).
 *
 * Egy feladat (task):
 *   { code, kind, ask, fig?, steps: [...], solFig?, key }
 * Egy lépés (step):
 *   { lbl, line, slots: [...], hint, eq, note, quick?, say?(értékek) }     – kitöltendő mezők, a line-ban {0}, {1}, ...
 *     pair: true – a mezők sorrendje felcserélhető
 *     keys: [...] – a mezők alatti jelgombok; mezőtípusok: LA.real, LA.angle, LA.cplx
 *     quickOnly: true – csak a „Csak eredmény” módban jelenik meg
 *   { lbl, pt: { x, y, plane }, hint, eq, note, say?([x, y]) }              – pont kijelölése a számsíkon
 *   { lbl, choice: { opts: [{id, t}], a, why(id) }, hint, eq, note }       – választás
 * Mező (slot): { a: egész szám, lab, plain?, w? }  vagy  { chk(szöveg) -> {ok, msg, info}, show, lab, w }
 *   plain: csak kiszámolt szám jó; egyébként kifejezés is beírható (pl. 10!/(4!·3!)).
 */
const LA = (() => {
  'use strict';
  /* ===== Véletlen, számolás ===== */
  const r = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = a => a[r(0, a.length - 1)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const fact = n => { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; };
  const binom = (n, k) => { n = BigInt(n); k = BigInt(k); if (k < 0n || k > n) return 0n; let v = 1n; for (let i = 1n; i <= k; i++) v = v * (n - k + i) / i; return v; };

  /* ===== Kifejezések beolvasása: egész számok, + − · : ^ ! zárójel, „n alatt k” ===== */
  const bgcd = (a, b) => { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) [a, b] = [b, a % b]; return a; };
  const Q = (n, d) => { if (d === 0n) throw Error('0-val nem lehet osztani.'); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return { n: n / g, d: d / g }; };
  function parse(str) {
    const s = String(str).toLowerCase().replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/[:÷]/g, '/').replace(/\s+/g, '');
    let i = 0;
    const need = c => { if (s[i] !== c) throw Error('Hiányzik egy zárójel.'); i++; };
    const isInt = v => v.d === 1n;
    const cap = v => { if (v.n.toString().length > 1500) throw Error('Túl nagy szám.'); return v; };
    function expr() {
      const a = sum();
      if (!s.startsWith('alatt', i)) return a;
      i += 5; const b = sum();
      if (!isInt(a) || !isInt(b) || a.n < 0n || b.n < 0n || a.n > 300n) throw Error('Az „alatt” két oldalán nemnegatív egész szám álljon (legfeljebb 300).');
      return { n: binom(a.n, b.n), d: 1n };
    }
    function sum() {
      let a = term();
      while (s[i] === '+' || s[i] === '-') { const op = s[i++], b = term(); a = cap(Q(op === '+' ? a.n * b.d + b.n * a.d : a.n * b.d - b.n * a.d, a.d * b.d)); }
      return a;
    }
    function term() {
      let a = fac();
      while (s[i] === '*' || s[i] === '/') { const op = s[i++], b = fac(); a = cap(op === '*' ? Q(a.n * b.n, a.d * b.d) : Q(a.n * b.d, a.d * b.n)); }
      return a;
    }
    function fac() {
      if (s[i] === '-') { i++; const a = fac(); return { n: -a.n, d: a.d }; }
      if (s[i] === '+') { i++; return fac(); }
      const a = post();
      if (s[i] !== '^') return a;
      i++; const e = fac();
      if (!isInt(e) || e.n < 0n || e.n > 300n) throw Error('A kitevő 0 és 300 közötti egész legyen.');
      return cap({ n: a.n ** e.n, d: a.d ** e.n });
    }
    function post() {
      let a;
      if (s[i] === '(') { i++; a = expr(); need(')'); }
      else { const m = /^\d+/.exec(s.slice(i)); if (!m) throw Error('Ezt nem tudom értelmezni.'); if (m[0].length > 60) throw Error('Túl nagy szám.'); i += m[0].length; a = { n: BigInt(m[0]), d: 1n }; }
      while (s[i] === '!') { i++; if (!isInt(a) || a.n < 0n || a.n > 300n) throw Error('Faktoriális csak 0 és 300 közötti egész számból vehető itt.'); a = { n: fact(a.n), d: 1n }; }
      return a;
    }
    try {
      if (!s) return { empty: true };
      const v = expr();
      if (i < s.length) throw Error('Ezt nem tudom értelmezni: „' + s.slice(i, i + 8) + '”.');
      return { v, plain: /^[+-]?\d+$/.test(s) };
    } catch (e) { return { err: e instanceof RangeError ? 'Túl nagy szám.' : e.message }; }
  }
  /* Egy mező ellenőrzése: { ok, empty, info, msg, v } – info: nem számít hibának (pl. elgépelés) */
  function check(slot, raw) {
    if (!String(raw).trim()) return { ok: false, empty: true };
    if (slot.chk) return slot.chk(String(raw));
    const p = parse(raw);
    if (p.err) return { ok: false, info: p.err };
    const eq = p.v.d === 1n && p.v.n === BigInt(slot.a);
    if (eq && slot.plain && !p.plain) return { ok: false, info: 'Az érték jó, de most a kiszámolt számot írd be!' };
    return { ok: eq, v: p.v };
  }

  /* ===== Megjelenítés ===== */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* számok ezres tagolással, valódi mínuszjellel */
  const num = x => { const s = String(x), neg = s[0] === '-', a = neg ? s.slice(1) : s; return (neg ? '−' : '') + (a.length > 4 ? a.replace(/\B(?=(\d{3})+$)/g, '\u202f') : a); };
  const I = s => '<i>' + s + '</i>';
  const fr = (n, d) => '<span class="fr"><span class="nu">' + n + '</span><span class="de">' + d + '</span></span>';
  const bin = (n, k) => '<span class="bin"><span>' + n + '</span><span>' + k + '</span></span>';
  const mat = rows => '<span class="mat" style="grid-template-columns:repeat(' + rows[0].length + ',auto)">' + rows.map(R => R.map(c => '<span>' + c + '</span>').join('')).join('') + '</span>';
  /* névelő szám elé: az 1, az 5, az 5…, az 1000–1999 */
  const az = n => { const s = String(n); return (s[0] === '5' || (s[0] === '1' && s.length % 3 === 1)) ? 'az' : 'a'; };
  const fig = (svg, cap) => '<figure class="fig" style="margin-inline:0">' + svg + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
  const svg = (w, h, body, title) => '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(title || 'ábra') + '">' + body + '</svg>';

  /* ===== Valós és komplex értékek pontos alakban: 3/4, 2√3, 3π/4, 135°, −1/2 + √3/2·i ===== */
  const C = (re, im) => ({ re, im: im || 0 });
  const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  function parseC(str) {
    const s = String(str).toLowerCase().replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/[:÷]/g, '/').replace(/gyök|sqrt/g, '√').replace(/pi/g, 'π').replace(/,(?=\d)/g, '.').replace(/\s+/g, '');
    let i = 0;
    const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
    const div = (a, b) => { const n = b.re * b.re + b.im * b.im; if (!n) throw Error('0-val nem lehet osztani.'); return C((a.re * b.re + a.im * b.im) / n, (a.im * b.re - a.re * b.im) / n); };
    const sum = () => { let a = term(); while (s[i] === '+' || s[i] === '-') { const g = s[i++] === '+' ? 1 : -1, b = term(); a = C(a.re + g * b.re, a.im + g * b.im); } return a; };
    const term = () => { let a = fac(); for (;;) { if (s[i] === '*') { i++; a = mul(a, fac()); } else if (s[i] === '/') { i++; a = div(a, fac()); } else if (s[i] && /[(√πi\d]/.test(s[i])) a = mul(a, fac()); else return a; } };
    const fac = () => {
      if (s[i] === '-') { i++; const a = fac(); return C(-a.re, -a.im); }
      if (s[i] === '+') { i++; return fac(); }
      let a = atom();
      if (s[i] === '°') { i++; a = mul(a, C(Math.PI / 180)); }
      if (s[i] !== '^') return a;
      i++; const e = fac(); if (e.im || !Number.isInteger(e.re) || e.re < 0 || e.re > 200) throw Error('A kitevő 0 és 200 közötti egész legyen.');
      let z = C(1); for (let k = 0; k < e.re; k++) z = mul(z, a); return z;
    };
    const atom = () => {
      if (s[i] === '(') { i++; const a = sum(); if (s[i] !== ')') throw Error('Hiányzik egy zárójel.'); i++; return a; }
      if (s[i] === '√') { i++; const a = atom(); if (a.im || a.re < 0) throw Error('A gyökjel alatt itt nemnegatív valós szám álljon.'); return C(Math.sqrt(a.re)); }
      if (s[i] === 'π') { i++; return C(Math.PI); }
      if (s[i] === 'i') { i++; return C(0, 1); }
      const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw Error('Ezt nem tudom értelmezni.'); i += m[0].length; return C(Number(m[0]));
    };
    try { if (!s) return { empty: true }; const z = sum(); if (i < s.length) throw Error('Ezt nem tudom értelmezni: „' + s.slice(i, i + 8) + '”.'); if (!isFinite(z.re) || !isFinite(z.im)) throw Error('Túl nagy szám.'); return { z, s }; }
    catch (e) { return { err: e instanceof RangeError ? 'Túl hosszú kifejezés.' : e.message }; }
  }
  const approx = (p, x, y) => /\d\.\d/.test(p.s) && Math.abs(p.z.re - x) < .02 && Math.abs(p.z.im - (y || 0)) < .02;
  const EXACT = 'Közelítő értéket írtál. Pontos alak kell, például √3/2 vagy 5/6.';
  /* valós mező; opt.abs: az előjel mindegy */
  const real = (v, show, lab, opt = {}) => ({ lab, w: opt.w || '', show: String(show), val: v, kind: 'real', chk: raw => {
    const p = parseC(raw); if (p.err) return { ok: false, info: p.err };
    if (p.z.im) return { ok: false, msg: 'Ide valós szám kell, i nélkül.' };
    const x = p.z.re; if (near(x, v) || (opt.abs && near(-x, v))) return { ok: true, x };
    return approx(p, v) ? { ok: false, info: EXACT } : { ok: false, x };
  } });
  /* szög: radiánban (3π/4) vagy fokban (135°), 2π többszörösétől eltekintve */
  const angle = (v, show, lab) => ({ lab, show, val: v, kind: 'angle', chk: raw => {
    const p = parseC(raw); if (p.err) return { ok: false, info: p.err };
    if (p.z.im) return { ok: false, msg: 'Ide egy szög kell.' };
    const t = 2 * Math.PI, d = (((p.z.re - v) % t) + t) % t, same = q => Math.min(q, t - q) < 1e-7;
    if (same(d)) return { ok: true, x: p.z.re };
    if (!/[π°]/.test(p.s)) { const g = (((p.z.re * Math.PI / 180 - v) % t) + t) % t; if (same(g) || Math.abs(p.z.re) > 7) return { ok: false, info: 'Ha fokban számolsz, írd ki a ° jelet is. Radiánban így írd: 3π/4.' }; if (Math.min(d, t - d) < .02) return { ok: false, info: 'Közelítő értéket írtál. Pontos alak kell, például 3π/4 vagy 135°.' }; }
    return { ok: false, x: p.z.re };
  } });
  /* komplex szám kanonikus alakban, egy mezőben; opt.alt: másik elfogadott érték [re, im] */
  const cplx = (re, im, show, lab, opt = {}) => ({ lab: lab || 'komplex szám', w: opt.w || 'wide', show, val: [re, im], kind: 'cplx', chk: raw => {
    const p = parseC(raw); if (p.err) return { ok: false, info: p.err };
    if ((p.s.match(/i/g) || []).length > 1 || /i\)(?!\/\d+$)/.test(p.s) || /\([^()]*i[^()]*\)\^/.test(p.s) || /i\^/.test(p.s) || /\/i/.test(p.s) || (/i/.test(p.s) && /π|°/.test(p.s))) return { ok: false, info: 'Az eredményt kiszámolva, a + bi alakban add meg, például 3−2i vagy −1/2+√3/2·i.' };
    const z = p.z, eq = (a, b) => near(z.re, a) && near(z.im, b);
    if (eq(re, im) || (opt.alt && eq(...opt.alt))) return { ok: true, z };
    if (approx(p, re, im)) return { ok: false, info: EXACT };
    const m = re && im && eq(re, -im) ? 'A képzetes rész előjele hibás.' : re && im && eq(-re, im) ? 'A valós rész előjele hibás.' : (re || im) && eq(-re, -im) ? 'Mindkét előjel fordítva van.' : re !== im && eq(im, re) ? 'Felcserélted a valós és a képzetes részt.' : near(z.re, re) ? 'A valós rész jó, a képzetes még nem.' : near(z.im, im) ? 'A képzetes rész jó, a valós még nem.' : '';
    return { ok: false, z, msg: m };
  } });

  /* ===== Gauss-féle számsík =====
     o: { R: tengelyek félhossza, pts: [{x, y, lab, vec, cls, proj}], circle, poly, arc: szög (rad), pick,
     ax: ['x', 'y'] tengelyfeliratok, fill: kitöltött sokszög, line: [[x, y], [x, y]] egyenes, circ: {x, y, r} } */
  function plane(o) {
    const H = 130, c = 152, u = H / o.R, stp = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(q => o.R / q <= 7) || o.R / 5;
    const X = x => (c + x * u).toFixed(1), Y = y => (c - y * u).toFixed(1); let b = '';
    for (let q = -Math.floor(o.R / stp) * stp; q <= o.R + 1e-9; q += stp) { if (!q) continue;
      b += '<path class="soft" d="M' + X(q) + ' ' + (c - H) + 'V' + (c + H) + 'M' + (c - H) + ' ' + Y(q) + 'H' + (c + H) + '" fill="none"/>';
      if (q === stp || q % (stp * 2) === 0 && Math.abs(q) + stp <= o.R || o.R / stp <= 5) b += '<text x="' + X(q) + '" y="' + (c + 13) + '" text-anchor="middle" font-size="10" class="lab">' + num(q) + '</text><text x="' + (c - 5) + '" y="' + (Number(Y(q)) + 3.5) + '" text-anchor="end" font-size="10" class="lab">' + num(q) + '</text>'; }
    b += '<path d="M' + (c - H - 4) + ' ' + c + 'H' + (c + H + 6) + 'M' + c + ' ' + (c + H + 4) + 'V' + (c - H - 6) + '" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M' + (c + H + 12) + ' ' + c + 'l-8 -4v8zM' + c + ' ' + (c - H - 12) + 'l-4 8h8z" fill="currentColor"/>' +
      '<text class="lab" x="' + (c + H + 8) + '" y="' + (c - 9) + '" font-size="13" text-anchor="middle">' + (o.ax || ['Re'])[0] + '</text><text x="' + (c + 9) + '" y="' + (c - H - 2) + '" font-size="13">' + (o.ax || [0, 'Im'])[1] + '</text>';
    if (o.circle) b += '<circle cx="' + c + '" cy="' + c + '" r="' + (o.circle * u).toFixed(1) + '" fill="none" stroke="currentColor" stroke-dasharray="4 4" opacity=".7"/>';
    if (o.fill) b += '<polygon class="penf pen" fill-opacity=".22" stroke-width="1.8" points="' + o.fill.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>';
    if (o.circ) b += '<circle class="pen" cx="' + X(o.circ.x) + '" cy="' + Y(o.circ.y) + '" r="' + (o.circ.r * u).toFixed(1) + '" fill="none" stroke-width="2"/>';
    if (o.line) { const [p, q] = o.line, dx = q[0] - p[0], dy = q[1] - p[1], T = []; [[0, dx], [1, dy]].forEach(([i, d]) => { if (d) [-o.R, o.R].forEach(e => { const t = (e - p[i]) / d, w = [p[0] + t * dx, p[1] + t * dy]; if (Math.max(Math.abs(w[0]), Math.abs(w[1])) <= o.R + 1e-9) T.push([t, w]); }); }); T.sort((a, c) => a[0] - c[0]); if (T.length > 1) b += '<path class="pen" stroke-width="2" d="M' + [T[0], T[T.length - 1]].map(e => X(e[1][0]) + ' ' + Y(e[1][1])).join('L') + '"/>'; }
    (o.lines || []).forEach(({ p, q, cls }) => { const d = [q[0] - p[0], q[1] - p[1]], T = []; d.forEach((e, i) => { if (e) [-o.R, o.R].forEach(w => { const t = (w - p[i]) / e, z = [p[0] + t * d[0], p[1] + t * d[1]]; if (Math.max(Math.abs(z[0]), Math.abs(z[1])) <= o.R + 1e-9) T.push([t, z]); }); }); T.sort((a, c) => a[0] - c[0]); if (T.length > 1) b += '<path fill="none" stroke-width="' + (cls === 'thick' ? 6 : 2.2) + '" style="stroke:' + (cls === 'alt' ? 'currentColor' : 'var(--pen)') + '"' + (cls === 'thick' ? ' opacity=".35"' : cls === 'dash' ? ' stroke-dasharray="7 5"' : '') + ' d="M' + [T[0], T[T.length - 1]].map(e => X(e[1][0]) + ' ' + Y(e[1][1])).join('L') + '"/>'; });
    if (o.curve) b += '<path class="pen" fill="none" stroke-width="2.2" d="M' + o.curve.filter(w => Math.abs(w[1]) <= o.R).map(w => X(w[0]) + ' ' + Y(w[1])).join('L') + '"/>';
    (o.segs || []).forEach(([p, q]) => { b += '<path stroke="currentColor" stroke-dasharray="3 3" fill="none" d="M' + X(p[0]) + ' ' + Y(p[1]) + 'L' + X(q[0]) + ' ' + Y(q[1]) + '"/>'; });
    if (o.poly) b += '<polygon class="pen" points="' + o.poly.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="none" stroke-width="1.5"/>';
    if (o.arc) { const a = o.arc, q = 26, f = Math.abs(a - Math.PI) < .1 ? a * .35 : a / 2; b += '<path class="pen" d="M' + (c + q) + ' ' + c + 'A' + q + ' ' + q + ' 0 ' + (a > Math.PI ? 1 : 0) + ' 0 ' + (c + q * Math.cos(a)).toFixed(1) + ' ' + (c - q * Math.sin(a)).toFixed(1) + '" fill="none" stroke-width="2"/><text class="p lab" x="' + (c + 39 * Math.cos(f)).toFixed(1) + '" y="' + (c - 39 * Math.sin(f) + 5).toFixed(1) + '" text-anchor="middle" font-size="15" font-style="italic">φ</text>'; }
    (o.pts || []).forEach(p => { const x = c + p.x * u, y = c - p.y * u, L = Math.hypot(x - c, y - c) || 1, dx = (x - c) / L, dy = (y - c) / L, k = p.cls === 'alt' ? 'currentColor' : 'var(--pen)';
      if (p.proj) b += '<path d="M' + x.toFixed(1) + ' ' + c + 'V' + y.toFixed(1) + 'H' + c + '" fill="none" stroke="currentColor" stroke-dasharray="3 3" opacity=".7"/>';
      if (p.vec && L > 8) b += '<line x1="' + c + '" y1="' + c + '" x2="' + (x - dx * 6).toFixed(1) + '" y2="' + (y - dy * 6).toFixed(1) + '" style="stroke:' + k + '" stroke-width="2.2"/><path style="fill:' + k + '" d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + (x - dx * 11 - dy * 5).toFixed(1) + ' ' + (y - dy * 11 + dx * 5).toFixed(1) + 'L' + (x - dx * 11 + dy * 5).toFixed(1) + ' ' + (y - dy * 11 - dx * 5).toFixed(1) + 'z"/>';
      else b += '<circle style="fill:' + k + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.5"/>';
      if (p.lab) b += '<text class="lab" x="' + (p.side ? x - p.side * dy * 15 - dx * 4 : x + (dx || .7) * 13 + (Math.abs(dx) < .3 ? 9 : 0)).toFixed(1) + '" y="' + (p.side ? y + p.side * dx * 15 - dy * 4 + 5 : y + dy * 13 + 5 - (Math.abs(dy) < .3 ? 9 : 0)).toFixed(1) + '" text-anchor="middle" font-size="16" font-style="italic">' + p.lab + '</text>'; });
    if (o.pick) b += '<g id="pkM" hidden><circle class="penf" r="6"/></g><rect x="0" y="0" width="304" height="304" fill="transparent"/>';
    return '<svg viewBox="0 0 304 304" width="' + (o.pick ? 360 : 304) + '" height="' + (o.pick ? 360 : 304) + '"' + (o.pick ? ' id="pkS" tabindex="0" style="cursor:crosshair;touch-action:manipulation"' : '') + ' role="img" aria-label="' + esc(o.title || (o.ax ? 'koordináta-rendszer' : 'komplex számsík')) + '">' + b + '</svg>';
  }

  /* ===== Pontos valós szám: n·√q/d, szép szögek (a 3. altémától közösen használjuk) ===== */
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const nz = (a, b) => { let v; do { v = r(a, b); } while (!v); return v; };
  function R(n, q = 1, d = 1) {
    if (!n) { q = 1; d = 1; }
    for (let k = 2; k * k <= q; k++) while (q % (k * k) === 0) { q /= k * k; n *= k; }
    if (d < 0) { d = -d; n = -n; }
    const g = gcd(n, d) || 1; n = n / g + 0; d /= g;
    return { n, q, d, v: n * Math.sqrt(q) / d };
  }
  const toR = a => typeof a === 'number' ? R(a) : a;
  const mulR = (a, b) => { a = toR(a); b = toR(b); return R(a.n * b.n, a.q * b.q, a.d * b.d); };
  const divR = (a, b) => { b = toR(b); return mulR(a, R(b.d, b.q, b.n * b.q)); };
  const rt = s => '<span class="rt">√<span>' + s + '</span></span>';
  const rh = a => { a = toR(a); const A = Math.abs(a.n), t = a.q === 1 ? num(A) : (A === 1 ? '' : num(A)) + rt(a.q); return (a.n < 0 ? '−' : '') + (a.d === 1 ? t : fr(t, num(a.d))); };
  const rtx = a => { a = toR(a); return (a.q === 1 ? String(a.n) : (Math.abs(a.n) === 1 ? (a.n < 0 ? '-' : '') : a.n) + '√' + a.q) + (a.d === 1 ? '' : '/' + a.d); };
  const rs = (a, lab, opt) => real(toR(a).v, rtx(a), lab, opt);
  const ang = (p, q) => { const g = gcd(p, q) || 1; p /= g; q /= g; const t = (p === 1 ? '' : p) + 'π'; return { v: p * Math.PI / q, h: !p ? '0' : q === 1 ? t : fr(t, q), t: !p ? '0' : t + (q === 1 ? '' : '/' + q), deg: 180 * p / q }; };
  const as = (a, lab) => angle(a.v, a.t, lab);
  const cosT = k => { k = ((k % 24) + 24) % 24; if (k > 12) k = 24 - k; return k > 6 ? mulR(-1, cosT(12 - k)) : { 0: R(1), 2: R(1, 3, 2), 3: R(1, 2, 2), 4: R(1, 1, 2), 6: R(0) }[k]; };   // cos(k·π/12)
  const sinT = k => cosT(k - 6);
  const lin = (...a) => { let s = ''; a.forEach(([c, v]) => { if (!c) return; const k = Math.abs(c), t = v === '' ? num(k) : (k === 1 ? '' : num(k)) + v; s += (s ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : '') + t; }); return s || '0'; };

  /* ===== Determináns (egész vagy tetszőleges, + − · műveletű elemekkel) és mátrixok kiírása ===== */
  const det = m => m.length === 1 ? m[0][0] : m[0].reduce((q, x, j) => x ? q + (j % 2 ? -1 : 1) * x * det(m.slice(1).map(w => w.filter((_, k) => k !== j))) : q, 0);
  const grid = (m, cls) => '<span class="mat' + cls + '" style="grid-template-columns:repeat(' + m[0].length + ',auto)">' + m.map(w => w.map(x => '<span class="c">' + (typeof x === 'number' ? num(x) : x) + '</span>').join('')).join('') + '</span><!--/m-->';
  const matH = m => grid(m, ''), detH = m => grid(m, ' det');
  /* bővített mátrix: a k. oszlop elé függőleges vonal kerül */
  const augH = (m, k) => grid(m.map(w => w.map((x, j) => j === k ? '<i class="sep"></i>' + (typeof x === 'number' ? num(x) : x) : x)), '');

  /* ===== Térbeli ábra, húzással és a nyilakkal elforgatható =====
     o: { vecs: [{v, lab, cls: 'alt'|'soft', from}], polys: [[pont, ...]], box: pont (koordinátadoboz), pts: [{p, lab}], lines: [[p, q]], noGrid } */
  function spaceBody(o, th, ph) {
    const all = [...(o.vecs || []).flatMap(q => [q.from || [0, 0, 0], q.v.map((x, i) => x + (q.from ? q.from[i] : 0))]), ...(o.pts || []).map(q => q.p), ...(o.polys || []).flat(), ...(o.lines || []).flat(), ...(o.box ? [o.box] : [])];
    const L = o.R || Math.max(2, Math.ceil(Math.max(...all.flat().map(Math.abs)) + .3)), mid = o.noGrid ? [0, 1, 2].map(i => (Math.max(...all.map(p => p[i])) + Math.min(...all.map(p => p[i]))) / 2) : [0, 0, 0],
      nmax = Math.max(o.noGrid ? 0 : L * 1.16, ...all.map(p => Math.hypot(...p.map((x, i) => x - mid[i])))), u = 134 / (nmax * 1.02), c = 160;
    const P = p => { const [x, y, z] = p.map((q, i) => q - mid[i]); return [c + (-x * Math.sin(th) + y * Math.cos(th)) * u, c - (z * Math.cos(ph) - (x * Math.cos(th) + y * Math.sin(th)) * Math.sin(ph)) * u]; }, f = p => P(p).map(q => q.toFixed(1)).join(' ');
    const ln = (a, b, at) => '<path d="M' + f(a) + 'L' + f(b) + '" fill="none" ' + at + '/>', st = [1, 2, 5, 10, 20, 50, 100].find(q => L / q <= 6) || Math.ceil(L / 5); let b = '';
    if (!o.noGrid) for (let q = -Math.floor(L / st) * st; q <= L; q += st) b += ln([q, -L, 0], [q, L, 0], 'class="soft"') + ln([-L, q, 0], [L, q, 0], 'class="soft"');
    (o.polys || []).forEach(q => { b += '<path class="penf" fill-opacity=".22" d="M' + q.map(f).join('L') + 'Z"/>'; });
    const head = (a, z, col, w) => { const A = P(a), Z = P(z), d = Math.hypot(Z[0] - A[0], Z[1] - A[1]); if (d < 3) return '<circle style="fill:' + col + '" cx="' + Z[0].toFixed(1) + '" cy="' + Z[1].toFixed(1) + '" r="3.5"/>'; const dx = (Z[0] - A[0]) / d, dy = (Z[1] - A[1]) / d, h = Math.min(11, d * .6);
      return '<line x1="' + A[0].toFixed(1) + '" y1="' + A[1].toFixed(1) + '" x2="' + (Z[0] - dx * h * .6).toFixed(1) + '" y2="' + (Z[1] - dy * h * .6).toFixed(1) + '" style="stroke:' + col + '" stroke-width="' + w + '"/><path style="fill:' + col + '" d="M' + [[Z[0], Z[1]], [Z[0] - dx * h - dy * h * .42, Z[1] - dy * h + dx * h * .42], [Z[0] - dx * h + dy * h * .42, Z[1] - dy * h - dx * h * .42]].map(q => q.map(k => k.toFixed(1)).join(' ')).join('L') + 'z"/>'; };
    const tx = (p, t, o2 = '') => '<text class="lab" x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" ' + o2 + '>' + t + '</text>';
    if (!o.noGrid) [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, i) => { const E = e.map(q => q * L); b += ln(e.map(q => -q * L), [0, 0, 0], 'stroke="currentColor" opacity=".4"') + head([0, 0, 0], E, 'currentColor', 1.2); const z = P(e.map(q => q * L * 1.09)); b += tx([z[0], z[1] + 4], 'xyz'[i], 'font-size="15" font-style="italic"');
      for (let q = -Math.floor((L - .5) / st) * st; q < L - .4; q += st) { if (!q || (q < 0 && !(o.box && o.box[i] < 0))) continue; const t = P(e.map(k => k * q)); b += '<circle cx="' + t[0].toFixed(1) + '" cy="' + t[1].toFixed(1) + '" r="1.8" fill="currentColor"/>' + tx([t[0] + (i === 2 ? -9 : 0), t[1] + (i === 2 ? 3 : 12)], num(q), 'font-size="10"'); } });
    if (o.box) { const [x, y, z] = o.box, D = 'stroke="currentColor" stroke-dasharray="3 3" opacity=".8"'; b += [[[x, 0, 0], [x, y, 0]], [[0, y, 0], [x, y, 0]], [[x, y, 0], [x, y, z]], [[0, 0, z], [x, y, z]], [[0, 0, 0], [x, y, 0]]].map(q => ln(q[0], q[1], D)).join(''); }
    (o.lines || []).forEach(q => { b += ln(q[0], q[1], 'stroke="currentColor" stroke-dasharray="4 3" opacity=".75"'); });
    (o.pts || []).forEach(q => { const z = P(q.p); b += '<circle fill="currentColor" cx="' + z[0].toFixed(1) + '" cy="' + z[1].toFixed(1) + '" r="3.5"/>' + tx([z[0] + 9, z[1] - 7], q.lab, 'font-size="15" font-style="italic"'); });
    (o.vecs || []).forEach(q => { const A = q.from || [0, 0, 0], Z = q.v.map((x, i) => x + A[i]), col = q.cls === 'alt' ? 'currentColor' : q.cls === 'soft' ? 'var(--ink-soft)' : 'var(--pen)'; b += head(A, Z, col, 2.4); if (q.lab) { const s = P(A), z = P(Z), d = Math.hypot(z[0] - s[0], z[1] - s[1]) || 1; b += tx([z[0] + (z[0] - s[0]) / d * 13 + (Math.abs(z[0] - s[0]) < 9 ? 12 : 0), z[1] + (z[1] - s[1]) / d * 13 + 5], q.lab, 'font-size="16" font-weight="600" style="fill:' + col + '"'); } });
    return b;
  }
  /* kezdő nézet: olyan irány, ahonnan a vektorok és a tengelyek végpontjai minél jobban elkülönülnek */
  function bestView(o) {
    const V = (o.vecs || []).map(q => { const n = Math.hypot(...q.v) || 1; return q.v.map(x => x / n); }), K = o.noGrid ? [] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], pt = (o.pts || []).map(q => q.p), m = Math.max(1, ...pt.flat().map(Math.abs)); let b = null;
    if (!V.length && !pt.length) return [.55, .38];
    for (let t = .25; t <= 1.3; t += .15) for (let p = .28; p <= .8; p += .13) {
      const pr = ([x, y, z]) => [-x * Math.sin(t) + y * Math.cos(t), z * Math.cos(p) - (x * Math.cos(t) + y * Math.sin(t)) * Math.sin(p)], q = V.map(pr), k = K.map(pr), w = pt.map(x => pr(x.map(y => y / m))); let s = 9;
      const d = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]);
      q.forEach((a, i) => { s = Math.min(s, Math.hypot(...a) * .9); q.slice(i + 1).forEach(c => { s = Math.min(s, d(a, c)); }); k.forEach(c => { s = Math.min(s, d(a, c) * 1.6 + .05); }); });
      w.forEach((a, i) => w.slice(i + 1).forEach(c => { s = Math.min(s, d(a, c) * 1.3); }));
      s -= .06 * (Math.abs(t - .55) + Math.abs(p - .38)); if (!b || s > b[0]) b = [s, +t.toFixed(2), +p.toFixed(2)];
    }
    return b.slice(1);
  }
  const space = (o, cap, w = bestView(o)) => '<figure class="fig" style="margin-inline:0"><svg viewBox="0 0 320 320" width="380" height="380" class="sp" tabindex="0" role="img" aria-label="' + esc(o.title || 'térbeli ábra') + '" data-sp="' + esc(JSON.stringify(o)) + '" data-t="' + w[0] + '" data-p="' + w[1] + '">' + spaceBody(o, ...w) + '</svg><figcaption>' + (cap ? cap + ' ' : '') + '<span class="turn">↻ Húzással vagy a nyilakkal elforgatható.</span></figcaption></figure>';
  if (typeof document !== 'undefined') {
    const turn = (el, a, b) => { const t = el.dataset.t = Number(el.dataset.t) - a, p = el.dataset.p = Math.max(-1.5, Math.min(1.5, Number(el.dataset.p) + b)); el.innerHTML = spaceBody(JSON.parse(el.dataset.sp), Number(t), Number(p)); };
    let g = null;
    document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('svg.sp'); if (el) { g = { el, x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') e.preventDefault(); } });
    document.addEventListener('pointermove', e => { if (!g) return; turn(g.el, (e.clientX - g.x) * .011, e.pointerType === 'mouse' ? (e.clientY - g.y) * .011 : 0); g.x = e.clientX; g.y = e.clientY; });
    ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { g = null; }));
    document.addEventListener('keydown', e => { const el = e.target.closest && e.target.closest('svg.sp'), d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (el && d) { e.preventDefault(); turn(el, ...d); } });
  }

  /* a lépések levezetés-sorai */
  const rowsOf = task => task.steps.filter(s => !s.quickOnly).flatMap(s => (s.rows || (s.eq ? [{ eq: s.eq, note: s.note }] : [])).map(x => ({ ...x })));

  /* ===== Felület ===== */
  function page(cfg) {
    const $ = id => document.getElementById(id);
    const LEVELS = [{ id: 1, name: 'Könnyű' }, { id: 2, name: 'Közepes' }, { id: 3, name: 'Nehéz' }];
    const MODES = [{ id: 'step', name: 'Lépésenként' }, { id: 'quick', name: 'Csak eredmény' }];
    document.body.insertAdjacentHTML('afterbegin', `
<div class="wrap">
  <header class="top">
    <div class="brand"><p class="crumb">${cfg.area || 'Lineáris algebra'} · felsőfokú anyag</p><h1>${cfg.title}</h1><p>${cfg.sub}</p></div>
    <div class="tally" aria-label="Összesítés">
      <div class="chip"><small>Streak</small><b id="tStreak">0</b></div>
      <div class="chip"><small>Hibátlan</small><b id="tTotal">0 / 0</b></div>
    </div>
  </header>
  <div class="layout">
    <nav class="topics" id="topics" aria-label="Feladattípusok"></nav>
    <section class="work">
      <div class="opts">
        <div class="seg" role="radiogroup" aria-label="Nehézség" id="levels"><span>Nehézség</span></div>
        <div class="seg" role="radiogroup" aria-label="Mód" id="modes"><span>Mód</span></div>
      </div>
      <article class="sheet" aria-labelledby="qKind">
        <p class="kind" id="qKind"></p>
        <div class="ask" id="qAsk"></div>
        <div id="qFig"></div>
        <div class="scroll"><div class="rows" id="rows"></div></div>
        <div class="opbox" id="panel"></div>
        <div class="keys" id="helpKeys" aria-label="Jelek beírása" style="margin-top:10px"></div>
        <div class="actions">
          <button class="btn" id="bHint" type="button">Segítség</button>
          <button class="btn" id="bReveal" type="button" hidden>Megoldás megmutatása</button>
          <button class="btn primary" id="bNext" type="button" hidden>Következő feladat</button>
        </div>
        <div class="fb" id="fb" role="status" aria-live="polite"></div>
        <div class="solution" id="sol" hidden><h3 id="solT">Levezetés</h3><div class="scroll"><div class="rows" id="solRows"></div></div><div id="solFig"></div></div>
      </article>
      <aside class="rule" id="rule" aria-label="Elmélet"></aside>
      <div class="foot"><span>A haladás ezen az eszközön, a böngészőben marad meg.</span>
        <button class="linkbtn" id="bReset" type="button">Eredmények törlése</button></div>
    </section>
  </div>
</div>`);
    const G = () => window.Gamify;
    const ids = cfg.types.map(t => t.id);
    let state = { topic: ids[0], level: 1, mode: 'step', streak: 0, stats: {} };
    let cur = null, prevKey = '', ui = null, lastInput = null;
    try {
      const s = JSON.parse(localStorage.getItem(cfg.key) || 'null');
      if (s && typeof s === 'object') {
        if (ids.includes(s.topic)) state.topic = s.topic;
        if ([1, 2, 3].includes(s.level)) state.level = s.level;
        if (s.mode === 'quick') state.mode = 'quick';
        if (Number.isFinite(s.streak)) state.streak = s.streak;
        if (s.stats && typeof s.stats === 'object') state.stats = s.stats;
      }
    } catch (e) { /* nincs mentett adat */ }
    const save = () => { try { localStorage.setItem(cfg.key, JSON.stringify(state)); } catch (e) { /* nem baj */ } };
    const stat = id => state.stats[id] || { ok: 0, done: 0 };
    const setFb = (cls, msg) => { $('fb').className = 'fb ' + cls; $('fb').innerHTML = msg; };

    function renderTopics() {
      $('topics').innerHTML = cfg.types.map(t => { const s = stat(t.id);
        return '<button type="button" class="topic" data-id="' + t.id + '" aria-pressed="' + (t.id === state.topic) + '"><span class="nm">' + t.name +
          '</span><span class="sc">' + s.ok + ' / ' + s.done + '</span><span class="fm">' + t.ex + '</span></button>'; }).join('');
    }
    function renderSeg(boxId, items, curId) {
      const box = $(boxId); box.querySelectorAll('.lv').forEach(n => n.remove());
      items.forEach(l => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lv'; b.dataset.id = l.id; b.textContent = l.name;
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(l.id === curId)); box.appendChild(b); });
    }
    const renderOpts = () => { renderSeg('levels', LEVELS, state.level); renderSeg('modes', MODES, state.mode); };
    function renderTally() {
      let ok = 0, done = 0; Object.values(state.stats).forEach(s => { ok += s.ok; done += s.done; });
      $('tStreak').textContent = state.streak + (state.streak >= 2 ? ' 🔥' : ''); $('tTotal').textContent = ok + ' / ' + done;
    }
    /* A szabály neve elárulná a típust: ha azt a feladat kérdezi, csak segítségkérés vagy a végeredmény után látszik */
    function renderRule() {
      const R = cfg.rules[cur.code], open = $('rule').querySelector('details');
      const isOpen = open && open.open, locked = cur.secret && !ui.finished && (state.mode === 'quick' ? !ui.hint : !ui.typed);
      $('rule').innerHTML = (locked ? '<h2>Melyik képlet kell?</h2><p>Gondold végig: minden elemet felhasználunk? Számít a sorrend? Szerepelhet egy elem többször?</p>'
        : '<h2>' + R.title + '</h2><div class="big">' + R.big + '</div><p>' + R.text + '</p><p class="ref">A jegyzetben: ' + R.ref + '</p>') +
        (cfg.extra ? '<details' + (isOpen ? ' open' : '') + '><summary>' + cfg.extra.title + '</summary><div class="scroll">' + cfg.extra.html + '</div></details>' : '');
    }
    function drawRows(box, rows, finished) {
      box.innerHTML = rows.map((x, i) => '<div class="eq' + (x.auto ? ' auto' : '') + (finished && i === rows.length - 1 ? ' fin' : '') + '">' + x.eq.replace(/([·+×])(?![^<]*>)/g, '$1<wbr>') + '</div><div class="nt">' + (x.note || '') + '</div>').join('');
    }
    const steps = () => state.mode === 'step' ? cur.steps.filter(s => !s.quickOnly) : cur.steps.filter(s => s.quick);
    const step = () => steps()[ui.i];

    function newTask() {
      cur = cfg.make(state.topic, state.level, prevKey); prevKey = cur.key;
      ui = { i: 0, errors: 0, finished: false, hint: false, typed: false, vals: {}, okd: {}, badOpts: [], rows: [] };
      if (G()) G().newTask();
      $('qKind').textContent = cur.kind; $('qAsk').innerHTML = cur.ask; $('qFig').innerHTML = cur.fig || '';
      $('bHint').hidden = false; $('bReveal').hidden = true; $('bNext').hidden = true; $('sol').hidden = true;
      setFb('', ''); renderRule(); renderStep();
    }
    const slotHtml = (s, i) => '<input class="slot ' + (s.w || '') + '" id="s' + i + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + esc(s.lab || 'válasz') + '">';
    function renderStep() {
      drawRows($('rows'), ui.rows, ui.finished);
      const P = $('panel'), S = step(); P.hidden = ui.finished;
      const K = $('helpKeys'); K.hidden = ui.finished || !S || !!S.choice || !!S.pt;
      if (ui.finished) return;
      if (S.choice) {
        P.innerHTML = '<span class="lbl">' + S.lbl + '</span><div class="opts2">' + S.choice.opts.map(o => '<button type="button" class="opt" data-o="' + o.id + '">' + o.t + '</button>').join('') + '</div>';
        const f = P.querySelector('.opt'); if (ui.i > 0 && f) f.focus({ preventScroll: true });
        return;
      }
      if (S.pt) { renderPick(P, S); return; }
      P.innerHTML = '<span class="lbl">' + S.lbl + '</span><div class="mline' + (S.wrap ? ' wrapln' : '') + '">' +
        S.line.replace(/\{(\d+)\}/g, (_, i) => slotHtml(S.slots[i], i)) + '</div>' + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') +
        '<div class="keys"><button class="btn primary sm" id="bStep" type="button">Ellenőrzés</button></div>';
      const expr = S.slots.some(s => !s.plain && !s.chk), cyc = S.slots.some(s => s.chk);
      K.innerHTML = (S.keys ? S.keys : expr ? ['−', '·', ':', '^', '!', '(', ')', ' alatt '] : cyc ? ['(', ')', ' '] : ['−'])
        .map(k => '<button type="button" class="key" data-k="' + k + '">' + (k === ' ' ? 'szóköz' : k.trim()) + '</button>').join('');
      S.slots.forEach((s, i) => { const el = $('s' + i);
        el.addEventListener('focus', () => { lastInput = el; });
        el.addEventListener('input', () => el.classList.remove('bad'));
        el.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault();
          const empty = S.slots.map((_, j) => $('s' + j)).find(x => x !== el && !x.readOnly && !x.value.trim());
          if (el.value.trim() && empty) empty.focus(); else checkStep(); }); });
      const first = $('s0'); if (first) { lastInput = first; first.focus({ preventScroll: true }); }
    }
    /* pont kijelölése: kattintással vagy a nyílbillentyűkkel, egész koordinátákra ugrik */
    function renderPick(P, S) {
      ui.pick = null; const o = S.pt.plane, u = 130 / o.R;
      P.innerHTML = '<span class="lbl">' + S.lbl + '</span><div>' + plane({ ...o, pick: true }) + '</div><p class="tip">Kattints a megfelelő rácspontra! Billentyűzettel a nyilakkal mozgathatod, és Enterrel ellenőrizheted.</p><div class="keys"><button class="btn primary sm" id="bStep" type="button">Ellenőrzés</button></div>';
      const sv = $('pkS'), put = (x, y) => { const lim = v => Math.max(-o.R, Math.min(o.R, v)); ui.pick = [lim(x), lim(y)]; $('pkM').removeAttribute('hidden'); $('pkM').setAttribute('transform', 'translate(' + (152 + ui.pick[0] * u) + ' ' + (152 - ui.pick[1] * u) + ')'); };
      sv.addEventListener('click', e => { const b = sv.getBoundingClientRect(), k = 304 / b.width; put(Math.round(((e.clientX - b.left) * k - 152) / u), Math.round((152 - (e.clientY - b.top) * k) / u)); });
      sv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); const q = ui.pick || [0, 0]; put(q[0] + d[0], q[1] + d[1]); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); checkStep(); } });
      ui.put = put;
    }
    function wrong(msg) { ui.errors++; ui.hint = ui.hint || state.mode === 'quick'; renderRule(); setFb('bad', msg); if (ui.errors >= 2) $('bReveal').hidden = false; }
    function advance() {
      const S = step();
      if (S.choice) ui.typed = true;
      if (state.mode === 'step') ui.rows.push(...rowsOf({ steps: [S] }));
      ui.i++; ui.badOpts = []; renderRule();
      if (ui.i >= steps().length) finish(false); else renderStep();
    }
    function checkStep() {
      if (ui.finished) return;
      if (step().pt) { const S = step(), q = ui.pick; if (!q) { setFb('info', 'Előbb jelölj ki egy pontot a számsíkon!'); return; }
        if (q[0] === S.pt.x && q[1] === S.pt.y) { setFb('', ''); advance(); return; }
        wrong((S.say && S.say(q)) || (q[0] === S.pt.y && q[1] === S.pt.x ? 'Felcserélted a tengelyeket: a valós részt vízszintesen, a képzetes részt függőlegesen mérjük.' : q[0] === S.pt.x ? 'Vízszintesen jó helyen vagy, függőlegesen még nem.' : q[1] === S.pt.y ? 'Függőlegesen jó helyen vagy, vízszintesen még nem.' : 'Ez még nem a keresett pont. A valós részt a Re tengelyen, a képzetes részt az Im tengelyen mérd!')); return; }
      const S = step(), els = S.slots.map((_, i) => $('s' + i));
      let res = S.slots.map((s, i) => check(s, els[i].value));
      if (S.pair) {                                             // a mezők sorrendje tetszőleges
        const free = new Set(S.slots.map((_, i) => i));
        res = els.map((el, i) => { const own = res[i]; if (own.empty || own.info) return own;
          for (const j of free) { const c = check(S.slots[j], el.value); if (c.ok) { free.delete(j); return c; } }
          return own.ok ? { ok: false, msg: 'Ugyanaz az érték kétszer szerepel.' } : own; });
      }
      const j = res.findIndex(x => x.empty); if (j >= 0) { setFb('info', S.slots.length > 1 ? 'Töltsd ki az összes mezőt!' : 'Írd be a választ!'); els[j].focus(); return; }
      const k = res.findIndex(x => x.info); if (k >= 0) { setFb('info', res[k].info); els[k].focus(); els[k].select(); return; }
      if (res.every(x => x.ok)) { setFb('', ''); advance(); return; }
      res.forEach((x, i) => { if (x.ok) { els[i].classList.add('ok'); els[i].readOnly = true; } else els[i].classList.add('bad'); });
      const b = res.findIndex(x => !x.ok); els[b].focus(); els[b].select();
      const vals = res.map(x => x.v && x.v.d === 1n ? x.v.n : null);
      wrong((S.say && S.say(vals, res)) || res[b].msg || (S.slots.length > 1 ? 'A pirossal jelölt mező még nem jó.' : 'Ez még nem jó.') + ' Ha elakadtál, kérj segítséget.');
    }
    function finish(revealed) {
      const credit = !revealed && ui.errors === 0; ui.finished = true;
      const s = stat(state.topic); state.stats[state.topic] = { ok: s.ok + (credit ? 1 : 0), done: s.done + 1 };
      state.streak = credit ? state.streak + 1 : 0; save(); renderTopics(); renderTally(); renderRule();
      if (G()) G().report({ task: cur.code, correct: credit });
      renderStep();
      $('bHint').hidden = true; $('bReveal').hidden = true; $('bNext').hidden = false;
      const quick = state.mode === 'quick';
      if (quick || cur.solFig) {
        $('sol').hidden = false; $('solT').textContent = quick ? 'Levezetés' : 'Ábra';
        drawRows($('solRows'), quick ? rowsOf(cur) : [], true); $('solFig').innerHTML = cur.solFig || '';
      }
      const ans = ' Az eredmény: <span class="m">' + cur.ans + '</span>';
      if (revealed) setFb('info', 'A megoldást a program mutatta meg.' + ans + ' Ez a feladat nem számít hibátlannak.');
      else setFb('ok', (credit ? 'Kész, hibátlanul!' : 'Kész!') + ans);
      $('bNext').focus({ preventScroll: true });
    }
    function reveal() {
      if (ui.finished) return;
      if (state.mode === 'step') steps().slice(ui.i).forEach(S => ui.rows.push(...rowsOf({ steps: [S] }).map(x => ({ ...x, auto: true }))));
      finish(true);
    }

    $('panel').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || ui.finished) return;
      if (b.id === 'bStep') { checkStep(); return; }
      const S = step(); if (!b.dataset.o || !S.choice || b.classList.contains('bad')) return;
      if (b.dataset.o === String(S.choice.a)) { setFb('ok', S.choice.good || 'Így van!'); advance(); }
      else { b.classList.add('bad'); wrong(S.choice.why ? S.choice.why(b.dataset.o) : 'Nem ez az.'); }
    });
    $('helpKeys').addEventListener('pointerdown', e => { if (e.target.closest('.key')) e.preventDefault(); });
    $('helpKeys').addEventListener('click', e => {
      const b = e.target.closest('.key'); if (!b) return;
      const el = lastInput && document.body.contains(lastInput) && !lastInput.readOnly ? lastInput : document.querySelector('#panel .slot:not([readonly])');
      if (!el) return;
      el.setRangeText(b.dataset.k, el.selectionStart, el.selectionEnd, 'end'); el.classList.remove('bad'); el.focus();
    });
    $('topics').addEventListener('click', e => { const b = e.target.closest('.topic'); if (b) { state.topic = b.dataset.id; save(); renderTopics(); newTask(); } });
    $('levels').addEventListener('click', e => { const b = e.target.closest('.lv'); if (b) { state.level = Number(b.dataset.id); save(); renderOpts(); newTask(); } });
    $('modes').addEventListener('click', e => { const b = e.target.closest('.lv'); if (b) { state.mode = b.dataset.id; save(); renderOpts(); newTask(); } });
    $('bHint').addEventListener('click', () => { ui.hint = true; renderRule(); setFb('info', (state.mode === 'quick' && cur.hint) || step().hint || 'Nézd meg a szabályt a feladat alatt.'); });
    $('bReveal').addEventListener('click', reveal);
    $('bNext').addEventListener('click', newTask);
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && ui.finished && !e.target.closest('button, a, summary')) { e.preventDefault(); newTask(); } });
    let armed = null;
    $('bReset').addEventListener('click', () => { const b = $('bReset'), off = () => { clearTimeout(armed); armed = null; b.textContent = 'Eredmények törlése'; b.classList.remove('warn'); };
      if (!armed) { b.textContent = 'Biztosan törlöd? Kattints még egyszer.'; b.classList.add('warn'); armed = setTimeout(off, 4000); return; }
      off(); state.stats = {}; state.streak = 0; save(); renderTopics(); renderTally(); });
    renderTopics(); renderOpts(); renderTally(); newTask();
    window.__la = { get task() { return cur; }, get ui() { return ui; }, get step() { return step(); } };   // teszteléshez
  }
  return { r, pick, shuffle, range, fact, binom, parse, check, esc, num, I, fr, bin, mat, az, fig, svg, rowsOf, parseC, real, angle, cplx, plane, space, gcd, nz, R, toR, mulR, divR, rt, rh, rtx, rs, ang, as, cosT, sinT, lin, det, detH, matH, augH, page };
})();
if (typeof module !== 'undefined') module.exports = LA;
