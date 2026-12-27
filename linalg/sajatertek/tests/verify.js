// A 9. altéma ellenőrzése: a kiírt szövegből kiolvasott mátrixokkal, a generátortól független számítással.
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
/* det(A − xI) kiértékelése és összevetése egy polinommal több helyen */
const chi = (m, f) => [-3, -1.5, 0, .7, 2, 5].every(x => near(det(sh(m, x)) || 0, f(x)));
/* A és I polinomja: „A^(2) + 3A − 5I” → függvény egy számra (λ), ill. mátrixra */
const terms = s => { const o = []; let u = 0, m; s = s.replace(/\s/g, ''); const re = /([+-]?)(\d*)(A(?:\^\((-?\d+)\))?|I)/g; while ((m = re.exec(s))) { u += m[0].length; o.push([(m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1), m[3] === 'I' ? 0 : m[4] ? +m[4] : 1]); } if (u !== s.length) throw Error('kifejezés: ' + s); return o; };
const pS = (T_, l) => T_.reduce((s, [k, e]) => s + k * l ** e, 0), pM = (T_, m) => T_.reduce((s, [k, e]) => addM(s, pow(m, e), k), m.map(w => w.map(() => 0)));
/* a megoldás beírt vektorai: a rögzített koordinátákkal együtt */
const vecs = (s, n) => [...s.line.replace(/\{(\d+)\}/g, (_, k) => s.slots[+k].show).matchAll(/\(([^()]*;[^()]*)\)/g)].map(z => z[1].split(';').map(x => cv(expr(x)))).filter(v => v.length === n);
const nonz = v => v.some(x => Math.abs(x) > 1e-9), isE = (m, v, l) => nonz(v) && eq(ap(m, v), v.map(x => l * x));
/* Jordan-alak: alakja jó, és minden λ-ra, k-ra ugyanakkorák a rangok, mint az eredetinél */
const jshape = J => J.every((w, i) => w.every((x, j) => i === j || (i === j + 1 ? x === 0 || (x === 1 && J[i][i] === J[j][j]) : x === 0))) && J.every((w, i) => !i || J[i][i] >= J[i - 1][i - 1]) && (() => { const b = []; J.forEach((w, i) => { if (i && J[i][i - 1]) b[b.length - 1][1]++; else b.push([J[i][i], 1]); }); return b.every((x, i) => !i || b[i - 1][0] !== x[0] || b[i - 1][1] >= x[1]) && b; })();
const jsame = (A1, J) => [...new Set(J.map((w, i) => w[i]))].every(l => [1, 2, 3, 4].every(k => rank(pow(sh(A1, l), k)) === rank(pow(sh(J, l), k)))) && near(tr(A1), tr(J)) && near(det(A1), det(J));
const jform = F => { const h = F.line.replace(/\{(\d+)\}/g, (_, k) => F.slots[+k].show); return matsRaw(h)[0].map(w => w.map(cv)); };
let count = 0, ind = 0, ste = 0; const seen = {};
for (const Tt of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 600; i++) {
  let q; try { q = A.makeTask(Tt.id, L, ''); } catch (e) { fail(Tt.id + L + ' ' + e.stack.slice(0, 260)); continue; } count++; (seen[q.code] = seen[q.code] || new Set()).add(L);
  const all = strip(JSON.stringify(q, (k, x) => typeof x === 'function' || ['fig', 'solFig', 'show', 'val', 'id', 'a', 'lab'].includes(k) ? undefined : typeof x === 'string' ? x.replace(/<span class="mat/g, '|$&').replace(/<span class="c">/g, ' ; $&') : x)), w0 = /.{0,50}(undefined|NaN|\[object|Infinity|a\(z\)|\+ −|− −|·−|-\d|(?<![\wáéíóöőúüű])a [15](?=[.×\-])|(?<![\wáéíóöőúüű])az [2346789](?=[.× ])|[356]-es |3-szer |\+ [;=]).{0,20}/.exec(all); if (w0) fail('hibás szöveg: ' + w0[0], q);
  if (/NaN|undefined|Infinity/.test((q.fig || '') + (q.solFig || ''))) fail('hibás ábra', q);
  if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
  for (const s of q.steps) { if (!s.hint) fail('nincs segítség: ' + s.lbl, q); if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); if (new Set(s.choice.opts.map(o => o.t)).size !== s.choice.opts.length) fail('ismétlődő válasz', q); s.choice.opts.forEach(o => { if (o.id !== s.choice.a && !(s.choice.why(String(o.id)) || '').length) fail('nincs magyarázat: ' + o.t, q); }); continue; }
    if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).sort((a, b) => a - b).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek ' + s.line, q);
    for (const z of s.slots) { if (!LA.check(z, z.show).ok) fail('jó választ elutasít ' + z.show, q); if (LA.check(z, '(' + z.show + ')+77').ok) fail('rossz választ elfogad ' + z.show, q); }
    if (s.say) s.say([], s.slots.map(() => ({ x: 777 }))); }
  const F = q.steps.find(s => s.quick);
  const v = F.slots && F.slots.map(z => typeof z.val === 'number' ? z.val : cv(expr(z.show))), t = expr(q.ask), ch = F.choice && F.choice.a; let ok = false;
  try {
    const Ms = matsRaw(q.ask), A1 = Ms[0] && !Ms[0].flat().includes('t') && Ms[0].map(w => w.map(cv)), LA_ = [...t.matchAll(/λ(\d?) = (-?\d+)/g)].map(m => +m[2]);
    /* közbenső lépések */
    for (const s of q.steps) { if (!s.slots) continue; const w = s.slots.map(z => typeof z.val === 'number' ? z.val : cv(expr(z.show))), l = expr(s.line), e = expr(s.lbl); let g = null;
      if (A1 && /^kA\(x\) = x\^\(2\)/.test(l)) g = chi(A1, x => x * x + w[0] * x + w[1]);
      else if (A1 && /^tr\(A\) = \{0\} +det\(A\) = \{1\}/.test(l)) g = near(w[0], tr(A1)) && near(w[1], det(A1));
      else if (A1 && /mátrixot!$/.test(e) && /^Írd fel az A/.test(e)) { const c = /A ([+-]) (\d*)I/.exec(e), k = (c[1] === '+' ? 1 : -1) * (c[2] ? +c[2] : 1); g = eqM(shape(w, A1.length), addM(A1, I(A1.length), k)); }
      else if (/^Hány dimenziós ehhez/.test(e)) g = near(w[0], 3 - rank(sh(A1, +/sajátértékei (-?\d+) \(k/.exec(t)[1])));
      else if (A1 && /Mik a sajátértékek\?/.test(e) && q.code !== 'sajkom' && q.code !== 'sajirr') g = near(w[0] + w[1], tr(A1)) && near(w[0] * w[1], det(A1));
      else if (/diszkriminánsa/.test(e)) g = near(w[0], tr(A1) ** 2 - 4 * det(A1));
      if (g === false) fail('közbenső lépés: ' + e, q); if (g) ste++; }
    if (q.code === 'sajvek0') { const u = vec(t, 'v'), w = ap(A1, u), l = ch === 'n' ? null : +ch.slice(1); ok = eq(q.steps[0].slots.map(z => z.val), w) && (l === null ? rank([u, w]) === 2 : isE(A1, u, l)); }
    else if (q.code === 'abra') { const p0 = [...q.fig.matchAll(/<line x1="152" y1="152" [^>]*><path style="[^"]*" d="M([\d.]+) ([\d.]+)L/g)]; let p = p0.map(m => [+m[1] - 152, 152 - m[2]]); /* képpontból vissza a rács egész koordinátáira */ const u = [3, 4, 5, 6, 7, 8, 9, 10, 11].map(R0 => 130 / R0).find(k => p.flat().every(x => Math.abs(x / k - Math.round(x / k)) < .02)); if (!u) throw Error('nincs rács'); p = p.map(w => w.map(x => Math.round(x / u))); const im = p.slice(0, 3), or = p.slice(3), c = [0, 1, 2].filter(i => Math.abs(im[i][0] * or[i][1] - im[i][1] * or[i][0]) < 1e-9); /* a három képhez tényleg tartozik közös lineáris leképezés */ const M1 = mul(T([im[0], im[1]]), inv(T([or[0], or[1]]))), lin3 = ap(M1, or[2]).every((x, i) => near(x, im[2][i])); ok = p.length === 6 && lin3 && c.length === 1 && 'abc'[c[0]] === q.steps[0].choice.a && Math.abs(dot(im[c[0]], or[c[0]]) / dot(or[c[0]], or[c[0]]) - v[0]) < .02; }
    else if (q.code === 'sajpar') { const m = Ms[0].map(w => w.map(x => x === 't' ? v[1] : cv(x))), u = vec(t, 'v'); ok = isE(m, u, v[0]); }
    else if (q.code === 'karpol') ok = A1.length === 2 ? chi(A1, x => x * x + v[0] * x + v[1]) : chi(A1, x => -(x ** 3) + v[0] * x * x + v[1] * x + v[2]);
    else if (q.code === 'sajert') ok = v[0] !== v[1] && v.every(l => near(det(sh(A1, l)) || 0, 0));
    else if (q.code === 'sajert3') { const l = [LA_[0], ...v]; ok = new Set(l).size === 3 && l.every(x => near(det(sh(A1, x)) || 0, 0)); }
    else if (q.code === 'sajirr') ok = v[1] > 0 && [v[0] + v[1], v[0] - v[1]].every(l => Math.abs(det(sh(A1, l)) || 0) < 1e-6);
    else if (q.code === 'sajkom') { const T1 = tr(A1), D1 = det(A1), [a, b] = v; ok = b > 0 && near(a * a - b * b - T1 * a + D1, 0) && near(2 * a * b - T1 * b, 0); }
    else if (q.code === 'sajvek') { const u = vecs(F, A1.length)[0], c = /amelynek az? (\d)\. koordinátája (-?\d+)/.exec(t); ok = isE(A1, u, LA_[0]) && u[c[1] - 1] === +c[2] && rank(sh(A1, LA_[0])) === A1.length - 1; }
    else if (q.code === 'sajalt') { const B = vecs(F, 3); ok = B.length === 2 && rank(B) === 2 && B.every(u => isE(A1, u, LA_[0])) && rank(sh(A1, LA_[0])) === 1; }
    else if (q.code === 'geosik') { let m, G; const P = d => T(I(2).map(e => d.map(x => x * dot(e, d) / dot(d, d)))), d = /x tengelyre/.test(t) ? [1, 0] : /y tengelyre/.test(t) ? [0, 1] : /y = x egy/.test(t) ? [1, 1] : /y = 2x egy/.test(t) ? [1, 2] : null; if (/középpontos/.test(t)) G = [[-1, 0], [0, -1]]; else if ((m = /x koordinátát (-?\d+)-sz\S+, az y koordinátát (-?\d+)-sz/.exec(t))) G = [[+m[1], 0], [0, +m[2]]]; else G = /vetítés/.test(t) ? P(d) : addM(P(d).map(w => w.map(x => 2 * x)), I(2), -1); ok = near(v[0] + v[1], tr(G)) && near(v[0] * v[1], det(G) || 0); }
    else if (q.code === 'geoter') { const dg = (a, b, c) => [[a, 0, 0], [0, b, 0], [0, 0, c]]; let G, m; if (/síkra való tükrözés/.test(t)) G = dg(1, 1, -1); else if (/síkra való merőleges/.test(t)) G = dg(1, 1, 0); else if (/tengelyre való tükrözés/.test(t)) G = dg(1, -1, -1); else if (/tengelyre való merőleges/.test(t)) G = dg(1, 0, 0); else if (/középpontos/.test(t)) G = dg(-1, -1, -1); else if ((m = /(\d+)°/.exec(t))) { const a = m[1] * Math.PI / 180; G = [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]]; } else G = /nulla/.test(t) ? dg(0, 0, 0) : dg(1, 1, 1); ok = eq(v, [1, -1, 0].map(l => 3 - rank(sh(G, l)))); }
    else if (q.code === 'vekszor') { const n = vec(t, 'n'), u = vecs(F, 3)[0], c = /amelynek az? (\d)\. koordinátája (-?\d+)/.exec(t); const x = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]]; ok = v[0] === 0 && nonz(u) && !nonz(x) && u[c[1] - 1] === +c[2]; }
    else if (q.code === 'nyujt') { const n = vec(t, 'n'), m = /\)n ([+-]) (\d*)v/.exec(t), k = (m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1), f = u => u.map((x, i) => dot(u, n) * n[i] + k * x), p = [n[1], -n[0], 0]; ok = eq(f(n), n.map(x => v[0] * x)) && nonz(p) && eq(f(p), p.map(x => v[1] * x)); }
    else if (q.code === 'nyomdet') { let m; if ((m = /sajátértékei (-?\d+) és (-?\d+)/.exec(t))) ok = v[0] === +m[1] + +m[2] && near(v[1], m[1] * m[2]); else { m = /tr\(A\) = (-?\d+) és det\(A\) = (-?\d+)/.exec(t); ok = near(v[0] + v[1], +m[1]) && near(v[0] * v[1], +m[2]); } }
    else if (q.code === 'harmadik') { const m = /sajátértéke (-?\d+) és (-?\d+), a nyoma (-?\d+)/.exec(t).slice(1).map(Number); ok = m[0] + m[1] + v[0] === m[2] && near(v[1], m[0] * m[1] * v[0]); }
    else if (q.code === 'fuggv') { const e = /sajátértéke az? (.*) mátrixnak\?/.exec(t)[1]; ok = near(v[0], pS(terms(e), LA_[0])); }
    else if (q.code === 'fvdet') { const l = /sajátértékei (.*?)\. Mennyi/.exec(t)[1].split(';').map(Number), m = /(det|tr)\((.*)\)\?/.exec(t), X = [[1, 1, 0], [0, 1, 2], [1, 0, 1]], G = mul(mul(X, l.map((x, i) => l.map((_, j) => i === j ? x : 0))), inv(X)), H = pM(terms(m[2]), G); ok = Math.abs(v[0] - (m[1] === 'det' ? det(H) || 0 : tr(H))) < 1e-5 * Math.max(1, Math.abs(v[0])); }
    else if (q.code === 'diag') { const l = q.steps[1].slots.map(z => z.val), U = vecs(F, 2); ok = l[0] < l[1] && U.length === 2 && U.every((u, i) => isE(A1, u, l[i])); }
    else if (q.code === 'rekon') { const m = shape(v, 2), l = LA_; ok = isE(m, vec(t, 'v1'), l[0]) && isE(m, vec(t, 'v2'), l[1]) && l[0] !== l[1]; }
    else if (q.code === 'diage') { const m = /sajátértékei (-?\d+) \(kétszeres\) és (-?\d+)/.exec(t).slice(1).map(Number), d = m.map(l => 3 - rank(sh(A1, l))); ok = near(2 * m[0] + m[1], tr(A1)) && near(m[0] ** 2 * m[1], det(A1) || 0) && (d[0] + d[1] === 3 ? 'i' : 'n') === ch && eq(q.steps[q.steps.length - 2].slots.map(z => z.val), [3 - d[0], d[0]]); }
    else if (q.code === 'hatvany') { const [X, D1] = Ms.map(m => m.map(w => w.map(cv))), n = +/az A\^\((\d)\)/.exec(t)[1]; ok = eqM(shape(v, 2), pow(mul(mul(X, D1), inv(X)), n)); }
    else if (q.code === 'hatvec') { const X = T([vec(t, 'v1'), vec(t, 'v2')]), l = [...t.matchAll(/sajátérték: (-?\d+)/g)].map(m => +m[1]), m = mul(mul(X, [[l[0], 0], [0, l[1]]]), inv(X)), n = +/Mennyi A\^\((\d)\)u/.exec(t)[1]; ok = eq(v, ap(pow(m, n), vec(t, 'u'))); }
    else if (q.code === 'rekur') { let a = +/f0 = (-?\d+)/.exec(t)[1], b = +/f1 = (-?\d+)/.exec(t)[1]; const e = /fn\+1 = (.*?) Mennyi f(\d)/.exec(t), f = (p, r) => { const s = e[1].replace(/fn-1/g, 'y').replace(/fn/g, 'x'); return ev(s, { x: p, y: r }); }; for (let k = 1; k < +e[2]; k++) [a, b] = [b, f(b, a)]; ok = near(v[0], b); }
    else if (q.code === 'cayley') { const k = +/az A\^\((-?\d)\) mátrixot/.exec(t)[1]; ok = eqM(pow(A1, k), addM(A1.map(w => w.map(x => x * v[0])), I(2), v[1])); }
    else if (q.code === 'minpol') { const g = s => [...s.matchAll(/\(x ([+-]) (\d+)\)(?:\^\((\d)\))?|x(?:\^\((\d)\))?/g)].map(m => m[1] ? [m[1] === '-' ? +m[2] : -m[2], +(m[3] || 1)] : [0, +(m[4] || 1)]), k = g(/kA\(x\) = -(.*?)\. Mi/.exec(t)[1]), o = F.choice.opts.map(x => [x.id, g(expr(x.t))]), ap1 = f => f.reduce((s, [l, e]) => mul(s, pow(sh(A1, l), e)), I(3)), deg = f => f.reduce((s, x) => s + x[1], 0); const good = o.filter(x => z0(ap1(x[1]))).sort((a, b) => deg(a[1]) - deg(b[1])); ok = chi(A1, x => -k.reduce((s, [l, e]) => s * (x - l) ** e, 1)) && good[0][0] === ch; const P1 = q.steps[0].slots.map(z => z.val); ok = ok && eqM(shape(P1, 3), mul(sh(A1, k[0][0]), sh(A1, k[1][0]))); }
    else if (q.code === 'jordan2' || q.code === 'jordan3') { const J = jform(F); ok = !!jshape(J) && jsame(A1, J); }
    else if (q.code === 'jorblokk') { const J = jform(F), b = jshape(J), g = s => [...s.matchAll(/\(x ([+-]) (\d+)\)(?:\^\((\d)\))?|x(?:\^\((\d)\))?/g)].map(m => m[1] ? [m[1] === '-' ? +m[2] : -m[2], +(m[3] || 1)] : [0, +(m[4] || 1)]), k = g(/polinomja -?(.*?), minimál/.exec(t)[1]), m = g(/minimálpolinomja (.*?), és/.exec(t)[1]), d = /az? (-?\d+) sajátértékhez (\d) dimenziós/.exec(t), n = J.length;
      ok = !!b && n === +/Egy (\d)×/.exec(t)[1] && chi(J, x => (n % 2 ? -1 : 1) * k.reduce((s, [l, e]) => s * (x - l) ** e, 1)) && m.every(([l, e]) => { const nul = r => rank(pow(sh(J, l), r)); return nul(e) === nul(e + 1) && (e === 1 || nul(e - 1) > nul(e)); }) && n - rank(sh(J, +d[1])) === +d[2];
      /* az adatok egyértelműen meghatározzák az alakot */ const mu = k.find(x => x[0] === +d[1])[1], mx = m.find(x => x[0] === +d[1])[1], parts = (N, M1, c) => c === 0 ? +(N === 0) : Array.from({ length: Math.min(N, M1) }, (_, i) => parts(N - i - 1, i + 1, c - 1)).reduce((s, x) => s + x, 0); ok = ok && parts(mu - mx, mx, d[2] - 1) === 1; }
    else throw Error('nincs ellenőrző: ' + q.code);
  } catch (e) { fail('ellenőrző: ' + e.stack.slice(0, 200), q); continue; }
  if (ok) ind++; else fail('rossz végeredmény ' + strip(JSON.stringify(v || ch)), q);
}
const RU = html.split('const RULES = {')[1]; for (const c of Object.keys(seen)) if (!new RegExp('\\n  ' + c + ': \\{').test(RU)) { bad++; console.log('HIBA: nincs szabálykártya:', c); }
console.log(count + ' feladat, függetlenül ellenőrzött végeredmény: ' + ind + ', közbenső lépés: ' + ste + ', hibák: ' + bad);
console.log(Object.entries(seen).map(([k, s]) => k + ' ' + [...s].join('')).join(', '));
process.exit(bad ? 1 : 0);
