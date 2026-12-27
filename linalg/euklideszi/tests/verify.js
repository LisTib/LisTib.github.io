// A 12. altéma ellenőrzése: a kiírt szövegből kiolvasott mátrixokkal, a generátortól független számítással.
const fs = require('fs'), path = require('path'), LA = require('../../kozos/la.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const A = new Function('LA', html.split('// ENGINE START')[1].split('// ENGINE END')[0] + ';return {TOPICS, makeTask};')(LA);
let bad = 0; const fc = {}, strip = s => String(s).replace(/<!--.*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const fail = (m, q) => { const k = (q ? q.code : '') + m.slice(0, 14); fc[k] = (fc[k] || 0) + 1; bad++; if (fc[k] < 3) console.log('HIBA:', m, q ? '| ' + q.kind + ' | ' + strip(q.ask) + ' => ' + strip(q.ans) : ''); };
const expr = h => { let p; h = h.replace(/&nbsp;/g, ' ').replace(/\u202f/g, ''); do { p = h; h = h.replace(/<span class="fr"><span class="nu">((?:(?!<span).)*?)<\/span><span class="de">((?:(?!<span).)*?)<\/span><\/span>/g, '(($1)/($2))'); } while (h !== p); return h.replace(/<!--.*?-->/g, '').replace(/<sup>(.*?)<\/sup>/g, '^($1)').replace(/<[^>]+>/g, '').replace(/−/g, '-').replace(/\s+/g, ' ').trim(); };
const cv = s => { const p = LA.parseC(s); if (p.err) throw Error(s + ': ' + p.err); return p.z.re; };
const ev = (s, m = {}) => cv(s.replace(/([a-zλμφψ])(\d?)/g, (_, c, d) => { if (!(c + d in m)) throw Error('ismeretlen ' + c + d + ' itt: ' + s); return '(' + m[c + d] + ')'; }));
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), eq = (a, b) => a.length === b.length && a.every((x, i) => near(x, b[i])), eqM = (a, b) => a.length === b.length && a.every((w, i) => eq(w, b[i]));
const ap = (m, v) => m.map(w => w.reduce((s, x, i) => s + x * v[i], 0)), T = m => m[0].map((_, j) => m.map(w => w[j])), mul = (a, b) => a.map(w => T(b).map(c => w.reduce((s, x, i) => s + x * c[i], 0))), I = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
const lc = (k, v) => v[0].map((_, i) => v.reduce((s, w, j) => s + k[j] * w[i], 0)), tr = m => m.reduce((s, w, i) => s + w[i], 0);
function rref(m) { m = m.map(w => w.slice()); let r = 0, d = 1; for (let c = 0; c < m[0].length && r < m.length; c++) { let p = r; for (let i = r; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i; if (Math.abs(m[p][c]) < 1e-9) { d = 0; continue; } if (p !== r) d = -d; [m[p], m[r]] = [m[r], m[p]]; d *= m[r][c]; const t = m[r][c]; m[r] = m[r].map(x => x / t); for (let i = 0; i < m.length; i++) if (i !== r) { const f = m[i][c]; m[i] = m[i].map((x, j) => x - f * m[r][j]); } r++; } return { r, d, m }; }
const rank = m => rref(m).r, det = m => rref(m).r < m.length ? 0 : rref(m).d, inv = m => rref(m.map((w, i) => [...w, ...I(m.length)[i]])).m.map(w => w.slice(m.length));
const shape = (v, n) => Array.from({ length: v.length / n }, (_, i) => v.slice(i * n, i * n + n));
const matsRaw = h => [...h.matchAll(/<span class="mat[^"]*" style="grid-template-columns:repeat\((\d),auto\)">(.*?)<\/span><!--\/m-->/gs)].map(x => shape(x[2].split('<span class="c">').slice(1).map(expr), +x[1]));
const vec = (t, n) => { const m = new RegExp(n + ' = \\(([^()]*(?:\\([^()]*\\)[^()]*)*)\\)').exec(t); return m && m[1].split(';').map(x => ev(x.trim())); };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), sh = (m, l) => m.map((w, i) => w.map((x, j) => i === j ? x - l : x)), z0 = m => m.flat().every(x => near(x, 0)), pow = (m, n) => n < 0 ? pow(inv(m), -n) : n === 0 ? I(m.length) : mul(m, pow(m, n - 1)), addM = (a, b, k = 1) => a.map((w, i) => w.map((x, j) => x + k * b[i][j]));
const nz1 = v => v.some(x => Math.abs(x) > 1e-9);
const nums = s => s.split(';').map(x => cv(x.trim())), nv = t => { const o = {}; for (const m of t.matchAll(/([a-z]′?\d?) = \((-?[\d; -]+)\)/g)) if (m[2].includes(';')) o[m[1]] = nums(m[2]); return o; };
const val = z => typeof z.val === 'number' ? z.val : Array.isArray(z.val) ? z.val : cv(expr(z.show)), B2 = (m, u, v) => dot(u, ap(m, v)), tp = m => T(m), isS = m => eqM(m, T(m));
const PO = s => x => ev(s, { x }), DP = f => x => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4, IN = (f, b) => { let s = 0; const n = 200; for (let i = 0; i < n; i++) { const a = b * i / n, c = b * (i + 1) / n; s += (c - a) / 6 * (f(a) + 4 * f((a + c) / 2) + f(c)); } return s; }, nr = (a, b) => Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b));
/* sajátértékek Jacobi-módszerrel, a generátor képleteitől függetlenül */
const eigS = m => { m = m.map(w => w.slice()); const n = m.length; for (let s = 0; s < 60; s++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(m[p][q]) < 1e-14) continue; const f = .5 * Math.atan2(2 * m[p][q], m[q][q] - m[p][p]), c = Math.cos(f), z = Math.sin(f), J = I(n); J[p][p] = J[q][q] = c; J[p][q] = z; J[q][p] = -z; m = mul(mul(T(J), m), J); } return m.map((w, i) => w[i]).sort((a, b) => a - b); };
const inert = m => { const e = eigS(m); return [e.filter(x => x > 1e-7).length, e.filter(x => x < -1e-7).length, e.filter(x => Math.abs(x) <= 1e-7).length]; }, defn = m => { const [p, n, z] = inert(m); return p && n ? 'in' : z ? (p ? 'ps' : 'ns') : p ? 'pd' : 'nd'; };
/* komplex számok a szövegből */
const cc = s => { const p = LA.parseC(expr(s)); if (p.err) throw Error('komplex: ' + s); return [p.z.re, p.z.im]; }, cj = a => [a[0], -a[1]], cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], ca = (a, b) => [a[0] + b[0], a[1] + b[1]], cvec = (t, n) => new RegExp(n + ' = \\(([^()]*)\\)').exec(t)[1].split(';').map(cc);
/* komplex skaláris szorzat, mátrixműveletek a definíció szerint */
const sp = (z, w) => z.reduce((s, x, i) => ca(s, cm(cj(x), w[i])), [0, 0]), cmul = (a, b) => a.map(w => b[0].map((_, j) => w.reduce((s, x, k) => ca(s, cm(x, b[k][j])), [0, 0]))), cH = m => m[0].map((_, j) => m.map(w => cj(w[j]))), ceq = (a, b) => a.every((w, i) => w.every((x, j) => near(x[0], b[i][j][0]) && near(x[1], b[i][j][1]))), cI = [[[1, 0], [0, 0]], [[0, 0], [1, 0]]], ctip = m => { const h = cH(m), p = cmul(m, h), q = cmul(h, m); return ceq(m, h) && ceq(p, cI) ? '?' : ceq(m, h) ? 'on' : ceq(p, cI) ? 'un' : ceq(p, q) ? 'no' : 'ne'; };
const vecOf = (t, n) => nums(new RegExp(n + ' = \\(((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*)\\)').exec(t)[1]), sc = (k, u) => u.map(x => k * x), add = (a, b) => a.map((x, i) => x + b[i]), nm = m => m.map(w => w.map(cv));
let count = 0, ind = 0, ste = 0; const seen = {};
for (const Tt of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 600; i++) {
  let q; try { q = A.makeTask(Tt.id, L, ''); } catch (e) { fail(Tt.id + L + ' ' + e.stack.slice(0, 260)); continue; } count++; (seen[q.code] = seen[q.code] || new Set()).add(L);
  const all = strip(JSON.stringify(q, (k, x) => typeof x === 'function' || ['fig', 'solFig', 'show', 'val', 'id', 'a', 'lab'].includes(k) ? undefined : typeof x === 'string' ? x.replace(/<span class="mat/g, '|$&').replace(/<span class="c">/g, ' ; $&') : x)), w0 = /.{0,50}(undefined|NaN|\[object|Infinity|a\(z\)|\+ −|− −|·−|-\d|(?<![\wáéíóöőúüű])a [15](?=[.×\-])|(?<![\wáéíóöőúüű])az [2346789](?=[.× ])|[356]-es |3-szer |(?<!A )\+ [;=]).{0,20}/.exec(all); if (w0) fail('hibás szöveg: ' + w0[0], q);
  if (/NaN|undefined|Infinity/.test((q.fig || '') + (q.solFig || ''))) fail('hibás ábra', q);
  if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
  for (const s of q.steps) { if (!s.hint) fail('nincs segítség: ' + s.lbl, q); if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); if (new Set(s.choice.opts.map(o => o.t)).size !== s.choice.opts.length) fail('ismétlődő válasz', q); s.choice.opts.forEach(o => { if (o.id !== s.choice.a && !(s.choice.why(String(o.id)) || '').length) fail('nincs magyarázat: ' + o.t, q); }); continue; }
    if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).sort((a, b) => a - b).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek ' + s.line, q);
    for (const z of s.slots) { if (!LA.check(z, z.show).ok) fail('jó választ elutasít ' + z.show, q); if (LA.check(z, '(' + z.show + ')+77').ok) fail('rossz választ elfogad ' + z.show, q); }
    if (s.say) s.say([], s.slots.map(() => ({ x: 777 }))); }
  const F = q.steps.find(s => s.quick);
  const v = F.slots && F.slots.map(val), t = expr(q.ask), ch = F.choice && F.choice.a, sl = i => q.steps[i].slots.map(val), S0 = q.steps[0].slots && sl(0); let ok = false;
  try {
    const Mr = matsRaw(q.ask), real_ = Mr.length && !Mr[0].flat().some(x => /[?i]/.test(x)), A1 = real_ && nm(Mr[0]), X_ = k => vecOf(t, k), POL = k => PO(new RegExp(k + '\\(x\\) = (.*?)(?: és| polinom|\\?)').exec(t)[1]), K = () => +/integrálja 0-tól (\d)-ig/.exec(t)[1]; let m;
    if (q.code === 'belso') { const e = /S\(x, y\) = (.*)$/.exec(t)[1], g = (a, b) => ev(e.replace(/x(\d)y(\d)/g, (_, i, j) => '(' + a[i - 1] + ')·(' + b[j - 1] + ')').replace(/(\d)\(/g, '$1·(')), G = I(2).map(a => I(2).map(b => g(a, b))); ok = eqM(shape(S0, 2), G) && ch === (!isS(G) ? 'ns' : defn(G) === 'pd' ? 'bs' : 'np'); }
    else if (q.code === 'belmat') { const [a, b] = Mr.map(nm); ok = near(v[0], tr(mul(T(a), b))) && near(v[1] ** 2, tr(mul(T(a), a))) && v[1] > 0; }
    else if (q.code === 'belpol') { const f = POL('p'), g = POL('q'); ok = nr(v[0], IN(x => f(x) * g(x), K())) && [0, 1, -2].every(x => near(S0[0] * x * x + S0[1] * x + S0[2], f(x) * g(x))); }
    else if (q.code === 'belpar') { m = /= (\d*)x1y1 ([+-]) (\d*)x1y2 \+ \(s ([+-]) (\d+)\)x2y1 \+ tx2y2/.exec(t); const n = s => s === '' ? 1 : +s, b = (m[2] === '-' ? -1 : 1) * n(m[3]), G = s => [[n(m[1]), b], [v[0] + (m[4] === '-' ? -1 : 1) * m[5], s]]; ok = isS(G(0)) && defn(G(v[1])) === 'pd' && defn(G(v[1] - 1)) !== 'pd' && Number.isInteger(v[1]); }
    else if (q.code === 'hossz') { const x = X_('x'), y = X_('y'); ok = eq(v, [Math.hypot(...x), Math.hypot(...x.map((z, i) => z - y[i]))]); }
    else if (q.code === 'hosszg') { const x = X_('x'); ok = defn(A1) === 'pd' && isS(A1) && near(v[0], Math.sqrt(B2(A1, x, x))) && eq(S0, ap(A1, x)); }
    else if (q.code === 'hosszp') { const f = POL('p'); ok = nr(v[0], Math.sqrt(IN(x => f(x) ** 2, K()))); }
    else if (q.code === 'szog' || q.code === 'szogc' || q.code === 'szogg') { const x = X_('x'), y = X_('y'), G = A1 || I(x.length), c = B2(G, x, y) / Math.sqrt(B2(G, x, x) * B2(G, y, y)); ok = isS(G) && defn(G) === 'pd' && (q.code === 'szogg') === !!A1 && (q.code === 'szogc' ? near(v[0], c) : near(Math.cos(v[0]), c) && v[0] >= 0 && v[0] <= Math.PI && F.slots[0].show === Math.round(v[0] * 180 / Math.PI) + '°') && eq(S0, [B2(G, x, y), B2(G, x, x), B2(G, y, y)]); }
    else if (q.code === 'onkoord' || q.code === 'onkoord3') { const n = q.code === 'onkoord' ? 2 : 3, E = I(n).map((_, i) => X_('e' + (i + 1))); ok = eqM(mul(E, T(E)), I(n)) && eq(lc(v, E), X_('x')); }
    else if (q.code === 'onb') { const e1 = X_('e1'), e2 = X_('e2'), a = v.slice(0, 2), b = v.slice(2), al = dot(e1, a) / dot(e1, e1); ok = eqM(mul([a, b], T([a, b])), I(2)) && al > 0 && rank([a, e1]) === 1 && dot(b, e2) > 0 && near(dot(S0, e1), 0) && rank([S0.map((x, i) => x - e2[i]), e1]) === 1; }
    else if (q.code === 'khossz') { const z = cvec(t, 'z'); ok = near(v[0], Math.sqrt(z.reduce((s, x) => s + x[0] ** 2 + x[1] ** 2, 0))); }
    else if (q.code === 'kort') { const z = cvec(t, 'z'), w = /w = \(([^()]*)\)/.exec(t)[1].split(';').map(x => x.trim() === 't' ? v[0] : cc(x)); ok = eq(sp(z, w), [0, 0]) && /t/.test(/w = \(([^()]*)\)/.exec(t)[1]); }
    else if (q.code === 'kgs') { const z = cvec(t, 'z'), w = cvec(t, 'w'), ro = sl(1)[0]; ok = eq(sp(z, v), [0, 0]) && v.every((x, i) => eq(x, ca(w[i], cm(ro, z[i])))) && eq(S0[0], sp(z, w)) && near(S0[1], sp(z, z)[0]); }
    else if (q.code === 'adj') { const X = Mr[0].map(w => w.map(cc)); ok = ceq(shape(v, 2), cH(X)); }
    else if (q.code === 'adjb') { const X = Mr[0].map(w => w.map(cc)), x = cvec(t, 'x'), y = cvec(t, 'y'); ok = eq(v[0], sp(x, cmul(X, y.map(z => [z])).map(w => w[0]))); }
    else if (q.code === 'adjg') { const [G, A2] = Mr.map(nm), H = shape(v, 2); ok = isS(G) && defn(G) === 'pd' && [[1, 0], [0, 1], [2, -3]].every(x => [[1, 0], [0, 1], [5, 1]].every(y => near(B2(G, x, ap(A2, y)), B2(G, ap(H, x), y)))) && eqM(shape(S0, 2), mul(T(A2), G)); }
    else if (q.code === 'tipus') { ok = ctip(A1.map(w => w.map(x => [x, 0]))) === ch && eq(S0, [...mul(A1, T(A1)).flat(), ...mul(T(A1), A1).flat()]); }
    else if (q.code === 'tipusk') { const X = Mr[0].map(w => w.map(cc)); ok = ctip(X) === ch && ceq(shape(S0, 2), cH(X)); }
    else if (q.code === 'ortkieg') { let k = 0; const X = Mr[0].map(w => w.map(x => x === '?' ? v[k++] : cv(x))); ok = k === 3 && eqM(mul(T(X), X), I(3)) && near(det(X), 1); }
    else if (q.code === 'sajo') { const x = X_('v1'), w = [-x[1], x[0]]; ok = isS(A1) && eq(ap(A1, x), sc(v[0], x)) && eq(ap(A1, w), sc(v[1], w)) && v[0] !== v[1]; }
    else if (q.code === 'sajb') { const a = v.slice(0, 2), b = v.slice(2), l = S0; ok = l[0] < l[1] && a[0] > 0 && b[0] > 0 && eqM(mul([a, b], T([a, b])), I(2)) && ap(A1, a).every((x, i) => Math.abs(x - l[0] * a[i]) < 1e-6) && ap(A1, b).every((x, i) => Math.abs(x - l[1] * b[i]) < 1e-6); }
    else if (q.code === 'sajo3') { const w = [...F.line.replace(/\{(\d+)\}/g, (_, k) => F.slots[+k].show).matchAll(/\(([^()]*;[^()]*)\)/g)].map(z => z[1].split(';').map(x => cv(expr(x))))[0], c = /az? (\d)\. koordinátája (-?\d+)/.exec(t), a = X_('v1'), b = X_('v2'); ok = isS(A1) && near(dot(w, a), 0) && near(dot(w, b), 0) && eq(ap(A1, w), sc(v[2], w)) && w[c[1] - 1] === +c[2] && +c[2] !== 0 && eq(ap(A1, a), sc(S0[0], a)) && eq(ap(A1, b), sc(S0[1], b)) && new Set([...S0, v[2]]).size === 3; }
    else if (q.code === 'vetegy') { const x = X_('x'), a = X_('a'), p = v.slice(0, 2), o = v.slice(2); ok = eq(add(p, o), x) && near(dot(o, a), 0) && rank([p, a]) === 1; }
    else if (q.code === 'vetmat') { const a = X_('a'), M2 = shape(v, 3), sik = /síkra/.test(t); ok = eq(ap(M2, a), sik ? [0, 0, 0] : a) && [[a[1], -a[0], 0], [0, a[2], -a[1]], [a[2], 0, -a[0]]].every(w => near(dot(w, a), 0) && eq(ap(M2, w), sik ? w : [0, 0, 0])); }
    else if (q.code === 'vetsik') { const x = X_('x'), a = X_('u'), b = X_('v'), d = v.map((z, i) => x[i] - z); ok = near(dot(d, a), 0) && near(dot(d, b), 0) && rank([a, b]) === 2 && rank([a, b, v]) === 2; }
    else if (q.code === 'specA') { const [p, r1] = Mr.map(nm); m = /A = (-?\d*)P1 ([+-]) (\d*)P2|A = (-?\d*)P([12])\./.exec(t); const n = s => s === '' ? 1 : s === '-' ? -1 : +s, l = m[5] ? (m[5] === '1' ? [n(m[4]), 0] : [0, n(m[4])]) : [n(m[1]), (m[2] === '-' ? -1 : 1) * n(m[3])]; ok = eqM(mul(p, p), p) && eqM(mul(r1, r1), r1) && z0(mul(p, r1)) && eqM(shape(v, 2), p.map((w, i) => w.map((x, j) => l[0] * x + l[1] * r1[i][j]))); }
    else if (q.code === 'spec') { const p = shape(v.slice(0, 4), 2), r1 = shape(v.slice(4), 2), l = S0; ok = l[0] < l[1] && isS(p) && isS(r1) && eqM(mul(p, p), p) && eqM(mul(r1, r1), r1) && z0(mul(p, r1)) && eqM(p.map((w, i) => w.map((x, j) => x + r1[i][j])), I(2)) && eqM(p.map((w, i) => w.map((x, j) => l[0] * x + l[1] * r1[i][j])), A1); }
    else if (q.code === 'spechat') { const n = +/az A\^\((\d)\) mátrixot/.exec(t)[1]; let R1 = I(2); for (let i = 0; i < n; i++) R1 = mul(R1, A1); const p = shape(sl(1), 2); ok = eqM(shape(v, 2), R1) && eqM(mul(p, p), p) && eqM(mul(A1, p), p.map(w => w.map(x => S0[0] * x))) && S0[0] < S0[1]; }
    else throw Error('nincs ellenőrző: ' + q.code);
  } catch (e) { fail('ellenőrző: ' + e.stack.slice(0, 200), q); continue; }
  if (ok) ind++; else fail('rossz végeredmény ' + strip(JSON.stringify(v || ch)), q);
}
const RU = html.split('const RULES = {')[1]; for (const c of Object.keys(seen)) if (!new RegExp('\\n  ' + c + ': \\{').test(RU)) { bad++; console.log('HIBA: nincs szabálykártya:', c); }
console.log(count + ' feladat, függetlenül ellenőrzött végeredmény: ' + ind + ', hibák: ' + bad);
console.log(Object.entries(seen).map(([k, s]) => k + ' ' + [...s].join('')).join(', '));
process.exit(bad ? 1 : 0);
