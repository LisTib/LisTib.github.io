// A 10. altéma ellenőrzése: a kiírt szövegből kiolvasott mátrixokkal, a generátortól független számítással.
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
const F_ = (s, n) => { const X = ['x', 'y', 'z', 'w'].slice(0, n), at = u => ev(s, Object.fromEntries(X.map((x, i) => [x, u[i]]))); const c = I(n).map(e => at(e)); if (!near(at(Array(n).fill(0)), 0)) throw Error('állandó tag: ' + s); return c; };
/* „α(x; y) = 3x - 2y” képletek → együtthatók */
const fnls = t => { const o = {}; for (const m of t.matchAll(/([αβγ])\((x(?:; [yzw])*)\) = ((?:[-+ ]|\(\(-?\d+\)\/\(\d+\)\)|\d|[xyzw](?![a-z(]))+)/g)) o[m[1]] = F_(m[3].trim(), m[2].split(';').length); return o; };
const nums = s => s.split(';').map(x => cv(x.trim())), nv = t => { const o = {}; for (const m of t.matchAll(/([bef]\d|[uvw]) = \((-?[\d; -]+)\)/g)) o[m[1]] = nums(m[2]); return o; };
/* „3e1 - 2e2” → [3, -2] adott nevekkel */
const lk = (s, names) => { let u = s; names.forEach((n, i) => { u = u.split(n).join('xyzw'[i]); }); return F_(u, names.length); };
const st_ = names => names.map(n => n + '^(∗)');
/* polinom és funkcionáljai numerikusan */
const PO = s => x => ev(s, { x }), DP = f => x => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4, IN = (f, b) => { let s = 0; const n = 200; for (let i = 0; i < n; i++) { const a = b * i / n, c = b * (i + 1) / n; s += (c - a) / 6 * (f(a) + 4 * f((a + c) / 2) + f(c)); } return s; };
const FP = (e, f) => { const g = e.replace(/p(′?)\((-?\d+)\)/g, (_, d, x) => '(' + (d ? Math.round(DP(f)(+x) * 1e4) / 1e4 : f(+x)) + ')'); return ev(g.replace(/·/g, '*').replace(/\*/g, '·')); };
const PF = t => { let m; return (m = /integrálja 0-tól (\d+)-ig/.exec(t)) ? f => IN(f, +m[1]) : (m = /legyen α\(p\) = (.*?)\. (Mik|Írd)/.exec(t)) ? f => FP(m[1], f) : null; }, nr = (a, b) => Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b));
/* szintvonalas ábra: a feliratokból és a vonalakból visszaszámolt funkcionál, ill. a nyilak */
const figA = q => { const u = 130 / 4, L = [...q.fig.matchAll(/<path fill="none" stroke-width="2\.2"[^>]* d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map(m => [[(m[1] - 152) / u, (152 - m[2]) / u], [(m[3] - 152) / u, (152 - m[4]) / u]]), G = [...q.fig.matchAll(/<g data-k="(-?\d+)">.*?<text class="p" x="([\d.]+)" y="([\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => ({ k: +m[1], t: cv(expr(m[4])), p: [(m[2] - 152) / u, (152 - m[3] + 5) / u] }));
  const dist = (p, [a, b]) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (G.length < 5 || L.length !== G.length || G.some(g => g.k !== g.t || L.filter(l => dist(g.p, l) < .02).length !== 1)) throw Error('ábra: feliratok');
  if (G.some(g => Math.hypot(...g.p.map(x => 0 * x)) || Math.abs(g.p[0]) > 4.1 || Math.abs(g.p[1]) > 4.1)) throw Error('ábra: felirat kívül'); for (const g of G) for (const h of G) if (g !== h && Math.abs(g.p[0] - h.p[0]) < .55 && Math.abs(g.p[1] - h.p[1]) < .45) throw Error('ábra: egymáson lévő feliratok');
  const g1 = G.find(g => g.k === 1), g2 = G.find(g => g.k === 2) || G.find(g => g.k === -1), l1 = L.find(l => dist(g1.p, l) < .02), f = ap(inv(l1), [1, 1]).map(x => Math.round(x)); if (!G.every(g => Math.abs(dot(f, g.p) - g.k) < .06) || dist(g2.p, l1) < .1) throw Error('ábra: nem lineáris');
  const V_ = [...q.fig.matchAll(/<line x1="152" y1="152" [^>]*><path style="[^"]*" d="M([\d.]+) ([\d.]+)L/g)].map(m => [Math.round((m[1] - 152) / u), Math.round((152 - m[2]) / u)]); for (const g of G) for (const w of V_) if (Math.hypot(g.p[0] - w[0], g.p[1] - w[1]) < .4) throw Error('ábra: felirat a nyílon'); return { f, V: V_ }; };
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
  const v = F.slots && F.slots.map(z => typeof z.val === 'number' ? z.val : cv(expr(z.show))), t = expr(q.ask).replace(/<br>/g, ' '), ch = F.choice && F.choice.a, S0 = q.steps[0].slots && q.steps[0].slots.map(z => typeof z.val === 'number' ? z.val : cv(expr(z.show))); let ok = false;
  try {
    const f = /^linp?$/.test(q.code) ? {} : fnls(expr(q.ask.replace(/<br>/g, ' . '))), N = nv(t), nn = Object.keys(N), B_ = nn.filter(k => /^b/.test(k)).map(k => N[k]); let m;
    if (q.code === 'lin') { const e = /α\([^()]*\) = (.*?) Próbáld/.exec(t)[1], Ms = matsRaw(q.ask).map(w => w.map(z => z.map(cv))); let g, A1, A2, add, z0;
      if (Ms.length === 2) { [A1, A2] = Ms; add = (a, b) => a.map((w, i) => w.map((x, j) => x + b[i][j])); z0 = [[0, 0], [0, 0]]; g = X => { if (/elemeinek/.test(e)) return X.flat().reduce((s, x) => s + x, 0); return ev(e.replace(/tr\(X\)/, '(' + tr(X) + ')').replace(/det\(X\)/, '(' + (X[0][0] * X[1][1] - X[0][1] * X[1][0]) + ')')); }; }
      else if (/polinomok/.test(t)) { const p = /f = (.*?), g = (.*?)\.$/.exec(t); A1 = PO(p[1]); A2 = PO(p[2]); add = (a, b) => x => a(x) + b(x); z0 = () => 0; g = p => FP(e, p); }
      else { const X = /α\(([xyz; ]+)\)/.exec(t)[1].split('; '); A1 = N.u; A2 = N.v; add = (a, b) => a.map((x, i) => x + b[i]); z0 = A1.map(() => 0); g = u => { const o = Object.fromEntries(X.map((x, i) => [x, u[i]])), k = /^\|(.*)\|$/.exec(e); return k ? Math.abs(ev(k[1], o)) : ev(e, o); }; }
      const a = [g(A1), g(A2), g(add(A1, A2))]; ok = a.every((x, i) => nr(x, S0[i])) && ch === (!nr(g(z0), 0) ? 'null' : nr(a[0] + a[1], a[2]) ? 'ok' : 'nem');
      if (ok && ch === 'ok') { /* más vektorokon is */ const T1 = add(A1, add(A1, A2)), T2 = add(A2, A2); ok = nr(g(add(T1, T2)), g(T1) + g(T2)) && nr(g(add(T1, T1)), 2 * g(T1)); } }
    else if (q.code === 'linp') { const e = /α\(x; y\) = (.*)$/.exec(t)[1], u = nums(/mennyi α\((.*?)\)\?/.exec(t)[1]), e0 = e.replace(/ (?=[·|])/g, ''), g = (x, y) => ev(e0.replace(/\|y\|/, '·(' + Math.abs(y) + ')'), { x, y, p: v[0], q: v[1] }); ok = near(g(0, 0), 0) && near(g(3, 2) + g(-1, -5), g(2, -3)) && near(g(-2, 4) + g(5, 1), g(3, 5)) && near(g(...u), v[2]) && !near(ev(e.replace(/\|y\|/, '·(2)'), { x: 0, y: 2, p: v[0] + 1, q: v[1] }), 0) === !/xy/.test(e); }
    else if (q.code === 'kozep') { const a = nums(/értéke a \((.*?)\) vektoron/.exec(t)[1]); ok = near(v[1], a.reduce((s, x) => s + x) / a.length); }
    else if (q.code === 'nyom') { const X = matsRaw(q.ask)[0].map(w => w.map(cv)); ok = near(v[0], ev(/α\(X\) = (.*?)\. Mennyi/.exec(t)[1].replace(/·?tr\(X\)/, '·(' + tr(X) + ')').replace(/^·/, '').replace(/^-·/, '-'))); }
    else if (q.code === 'kiert') ok = nr(FP(/α\(p\) = (.*?)\. Mennyi/.exec(t)[1], PO(/p\(x\) = (.*?) polinomon/.exec(t)[1])), v[0]);
    else if (q.code === 'hatar') { m = /értéke az an = (.*?) sorozaton, és mennyi a bn = (.*?)an sorozaton/.exec(t); const L1 = ev(m[1], { n: 1e9 }), k = m[2] === '' ? 1 : m[2] === '-' ? -1 : +m[2]; ok = nr(L1, v[0]) && nr(k * L1, v[1]); }
    else if (q.code === 'sor') { const a = nums(/értéke a (.*?); … mértani/.exec(t)[1]), h = a[1] / a[0]; let s = 0, x = a[0]; for (let i = 0; i < 400; i++) { s += x; x *= h; } ok = near(a[2], a[1] * h) && Math.abs(h) < 1 && near(s, v[0]); }
    else if (q.code === 'vetit') { const e = nums(/ahol e a \((.*?)\) irányú/.exec(t)[1]), a = nums(/Mennyi α\((.*?)\)\?/.exec(t)[1]); ok = near(v[0], dot(e, a) / Math.hypot(...e)) && eq(S0, e.map(x => x / Math.hypot(...e))); }
    else if (q.code === 'komb') { const a = [...t.matchAll(/α\(([uvw])\) = (-?\d+)/g)]; ok = near(v[0], ev(/Mennyi α\((.*?)\)\?/.exec(t)[1], Object.fromEntries(a.map(z => [z[1], z[2]])))); }
    else if (q.code === 'muv') { const e = /a γ = (.*?) funkcionált/.exec(t)[1].replace(/α/g, 'a').replace(/β/g, 'b'), c = f.α.map((x, i) => ev(e, { a: x, b: f.β[i] })); ok = eq(v, [...c, dot(c, N.v)]); }
    else if (q.code === 'visszaf') { const E = [...t.matchAll(/α\(([^()]*)\) = (-?\d+)/g)].map(z => [lk(z[1].replace(/u/g, 'U').replace(/v/g, 'V'), ['U', 'V']), +z[2]]), a = ap(inv(E.map(z => z[0])), E.map(z => z[1])); ok = eq(S0, a) && near(v[0], ev(/Mennyi α\((.*?)\)\?/.exec(t)[1], { u: a[0], v: a[1] })); }
    else if (q.code === 'bazert') { const n = (/az (e1.*?) bázisvektorokon/.exec(t)[1]).split(', '), a = nums(/rendre (.*?)\. Mennyi/.exec(t)[1]); ok = n.length === a.length && near(v[0], dot(a, lk(/ha v = (.*?)\?/.exec(t)[1], n))); }
    else if (q.code === 'bazuj' || q.code === 'keplet') { const E = [...t.matchAll(/α\(([^()]*)\) = (-?\d+)/g)].map(z => [nums(z[1]), +z[2]]), a = ap(inv(E.map(z => z[0])), E.map(z => z[1])); if (q.code === 'keplet') ok = eq(v, a); else { const w = nums(/Mennyi α\((.*?)\)\?/.exec(t)[1]); ok = near(v[0], dot(a, w)) && eq(lc(S0, E.map(z => z[0])), w); } }
    else if (q.code === 'szint') { const g = figA(q), e = dot(g.f, g.V[0]), k = /és α\((-?\d*)v\)/.exec(t)[1]; ok = g.V.length === 1 && v[0] === e && near(v[1], (k === '-' ? -1 : +k) * e); }
    else if (q.code === 'szinteh') { const g = figA(q), w = nums(/számítsd ki α\((.*?)\) értékét/.exec(t)[1]); ok = eq(v, [...g.f, dot(g.f, w)]); }
    else if (q.code === 'szintd') { const g = figA(q), c = lk(/számítsd ki α\((.*?)\) értékét/.exec(t)[1], ['b1', 'b2']), e = g.V.map(w => dot(g.f, w)); ok = g.V.length === 2 && rank(g.V) === 2 && eq(v, [...e, dot(e, c)]); }
    else if (q.code === 'magt') { const w = /v = \((.*?)\) vektor/.exec(t)[1].split(';').map(x => ev(x.trim(), { t: v[0] })); ok = near(dot(f.α, w), 0) && f.α.every(x => x); }
    else if (q.code === 'magb') { const w = [[v[0], 1, 0], [v[1], 0, 1]]; ok = w.every(u => near(dot(f.α, u), 0)); }
    else if (q.code === 'magk') { const w = [...F.line.replace(/\{(\d+)\}/g, (_, k) => F.slots[+k].show).matchAll(/\(([^()]*;[^()]*)\)/g)].map(z => z[1].split(';').map(x => cv(expr(x))))[0], c = /az? (\d)\. koordinátája (-?\d+)/.exec(t); ok = near(dot(f.α, w), 0) && near(dot(f.β, w), 0) && w[c[1] - 1] === +c[2] && c[2] !== '0' && rank([f.α, f.β]) === 2; }
    else if (q.code === 'dual2') { const Y = shape(v, 2); ok = B_.length === 2 && eqM(mul(Y, T(B_)), I(2)) && near(S0[0], det(T(B_))); }
    else if (q.code === 'dual3') { const i = +/duális bázis (\d)\. elemét/.exec(t)[1]; ok = B_.length === 3 && B_.every((b, j) => near(dot(v, b), +(j === i - 1))) && near(q.steps[1].slots[0].val, dot(S0, B_[i - 1])); }
    else if (q.code === 'kdual') { const Y = inv(T(B_)); /* α = Σ v_i b_i*, ahol b_i* az inverz sora */ ok = v.length === B_.length && eq(lc(v, Y), f.α); }
    else if (q.code === 'kpol') { const g = PF(t); ok = v.every((x, i) => nr(g(z => z ** i), x)); }
    else if (q.code === 'kfunk') { const g = PF(t), [a, b] = [.../a p\((-?\d+)\) és a p\((-?\d+)\)/.exec(t).slice(1)].map(Number); ok = a !== b && [z => 1, z => z, z => 3 - 2 * z].every(p => nr(g(p), v[0] * p(a) + v[1] * p(b))) && [z => 1, z => z].every((p, i) => nr(g(p), S0[i])); }
    else if (/^csere/.test(q.code)) { const fb = [1, 2].map(i => lk(new RegExp('f' + i + ' = ([^.,=]*?)(?: és|\\.|,)').exec(t)[1], ['e1', 'e2'])), S = T(fb), ab = n => lk(new RegExp('α = ([^.,=]*?)(?: funkcionált| és|\\.)').exec(t)[1], st_(n));
      if (q.code === 'cserev') ok = eq(fb.map(w => dot(w, v)), ab(['f1', 'f2'])); else { const a = ab(['e1', 'e2']), nu = mul([a], S)[0]; if (q.code === 'csere') ok = eq(v, nu); else { const w = lk(/v = ([^.,=]*?)\. Mik/.exec(t)[1], ['e1', 'e2']), c = ap(inv(S), w); ok = eq(S0, nu) && eq(v, [...c, dot(a, w)]) && near(dot(nu, c), dot(a, w)); } } }
    else if (q.code === 'dimd' || q.code === 'dimm') { let d; if ((m = /ℝ\^\((\d)\) → ℝ\^\((\d)\)/.exec(t)) || (m = /a valós (\d)×(\d)/.exec(t))) d = m[1] * m[2]; else if ((m = /legfeljebb (\d+)\. fokú/.exec(t))) d = +m[1] + 1; else if ((m = /szimmetrikus (\d)×/.exec(t))) d = Array.from({ length: +m[1] }, (_, i) => i + 1).reduce((s, x) => s + x); else d = +/ℝ\^\((\d)\) tér/.exec(t)[1]; const nul = / amely a nulla/.test(t); ok = q.code === 'dimd' ? eq(v, [d, d]) : S0[0] === d && eq(v, nul ? [0, d] : [1, d - 1]); }
    else if (q.code === 'dimk') { const m3 = [f.α, f.β, f.γ]; ok = m3.every(Boolean) && v[0] === rank(m3) && v[1] === m3[0].length - rank(m3); }
    else throw Error('nincs ellenőrző: ' + q.code);
  } catch (e) { fail('ellenőrző: ' + e.stack.slice(0, 200), q); continue; }
  if (ok) ind++; else fail('rossz végeredmény ' + strip(JSON.stringify(v || ch)), q);
}
const RU = html.split('const RULES = {')[1]; for (const c of Object.keys(seen)) if (!new RegExp('\\n  ' + c + ': \\{').test(RU)) { bad++; console.log('HIBA: nincs szabálykártya:', c); }
console.log(count + ' feladat, függetlenül ellenőrzött végeredmény: ' + ind + ', hibák: ' + bad);
console.log(Object.entries(seen).map(([k, s]) => k + ' ' + [...s].join('')).join(', '));
process.exit(bad ? 1 : 0);
