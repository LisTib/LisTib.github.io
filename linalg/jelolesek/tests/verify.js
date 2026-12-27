// A bevezető altéma (Függelék) ellenőrzése: a kiírt szövegből kiolvasott mátrixokkal, a generátortól független számítással.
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
const nums = s => s.split(';').map(x => cv(x.trim())), val = z => typeof z.val === 'number' ? z.val : cv(expr(z.show)), nm = m => m.map(w => w.map(cv));
/* a szumma- és produktumjeleket ⟦jel|alsó|felső⟧ alakban olvassuk ki a kész HTML-ből, és a definíció szerint, tagonként kiértékeljük */
const SGR = /<span class="sg"><span class="hi">(.*?)<\/span><span class="op">(.)<\/span><span class="lo">(.*?)<\/span><\/span>/g, txt = h => expr(String(h).replace(SGR, (_, hi, op, lo) => '⟦' + op + '|' + lo.replace(/&lt;/g, '‹').replace(/\|/g, '∣') + '|' + hi + '⟧')).replace(/<br>/g, ' ');
const eps_ = (a, b, c) => a === b || b === c || a === c ? 0 : (() => { let s = 1; const p = [a, b, c]; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (p[i] > p[j]) s = -s; return s; })();
/* indexelt mennyiségek behelyettesítése: x_ij, a_i, δ, ε a jelölt alsó indexekből */
const RAW = h => String(h).replace(SGR, (_, hi, op, lo) => '⟦' + op + '|' + lo.replace(/&lt;/g, '‹').replace(/\|/g, '∣') + '|' + hi + '⟧').replace(/<sub>(.*?)<\/sub>/g, (_, s) => '_{' + s.replace(/<[^>]+>/g, '') + '}'), raw = h => expr(RAW(h));
const ix = (s, m) => { const o = s.includes(',') ? s.split(',') : s.match(/[a-z]|\d/g); return o.map(q => { const r1 = /^([a-z]|\d+)(?:\+(\d))?$/.exec(q.trim()); if (!r1) throw Error('index ' + s); const b = /\d/.test(r1[1]) ? +r1[1] : m[r1[1]]; if (b === undefined) throw Error('ismeretlen index ' + s); return b + (r1[2] ? +r1[2] : 0); }); };
const body_ = (s, m, D1) => { s = s.replace(/([a-zδε])_\{(.*?)\}/g, (_, n, q) => { const I_ = ix(q, m); if (n === 'δ') return '(' + +(I_[0] === I_[1]) + ')'; if (n === 'ε') return '(' + eps_(...I_) + ')'; const X = D1[n]; if (!X) throw Error('nincs adat: ' + n); return '(' + I_.reduce((q1, i) => q1[i - 1], X) + ')'; }); if ('i' in m) s = s.replace(/\(-1\)\^\(i\)/, '(' + (m.i % 2 ? -1 : 1) + ')'); return ev(s, m); };
function calc(s, m = {}, D1 = {}) { s = s.trim(); const g = /⟦(.)\|(.*?)\|(.*?)⟧/.exec(s); if (!g) return body_(s, m, D1); if (g.index) throw Error('jel előtti rész: ' + s); const rest = s.slice(g[0].length), op = g[1], lo = g[2].trim(), hi = g[3].trim(), add = (a, b) => op === 'Σ' ? a + b : a * b; let out = op === 'Σ' ? 0 : 1, k;
  const num1 = q => /^-?\d+$/.test(q) ? +q : m[q];
  if ((k = /^([a-z]) = (-?\d+|[a-z])$/.exec(lo))) { const a = num1(k[2]), b = num1(hi); if (a === undefined || b === undefined) throw Error('határ ' + g[0]); for (let i = a; i <= b; i++) out = add(out, calc(rest, { ...m, [k[1]]: i }, D1)); return out; }
  if ((k = /^([a-z]), ([a-z]), ([a-z]) = 1$/.exec(lo))) { for (let a = 1; a <= +hi; a++) for (let b = 1; b <= +hi; b++) for (let c = 1; c <= +hi; c++) out = add(out, calc(rest, { ...m, [k[1]]: a, [k[2]]: b, [k[3]]: c }, D1)); return out; }
  if ((k = /^1 ≤ i ≤ (\d+)(?: és (\d+) ∣ i|, i ≠ (\d+))$/.exec(lo))) { for (let i = 1; i <= +k[1]; i++) if (k[2] ? i % k[2] === 0 : i !== +k[3]) out = add(out, calc(rest, { ...m, i }, D1)); return out; }
  if ((k = /^1 ≤ ([ij]) (‹|≤) ([ij]) ≤ (\d)$/.exec(lo)) || /^i \+ j = \d$/.test(lo)) { const n = k ? +k[4] : lo.slice(-1) - 1; for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) { const o = { i, j }; if (k ? (k[2] === '‹' ? o[k[1]] < o[k[3]] : o[k[1]] <= o[k[3]]) : i + j === n + 1) out = add(out, calc(rest, o, D1)); } return out; }
  throw Error('ismeretlen feltétel: ' + lo); }
const nr = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b)) + 1e-9;
/* a D(...) kiemelt kifejezései */
const disps = q => [...q.ask.matchAll(/<span class="disp">(.*?)<\/span>(?= [A-ZÁÉÍÓÖŐÚÜŰ]|$)/gs)].map(m => m[1]);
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
  const v = F.slots && F.slots.map(val), sl = i => q.steps[i].slots.map(val), S0 = q.steps[0].slots && sl(0), t = raw(q.ask), n1 = q.steps.length; let ok = false;
  try {
    const Mr = matsRaw(q.ask).map(nm), dd = disps(q).slice(-1)[0], e = dd && raw(dd.replace(/<span style="white-space:nowrap">[XA]?<i>[XA]<\/i> = <span class="mat.*?<!--\/m--><\/span>/s, '')).trim(); let m;
    if (q.code === 'szum' || q.code === 'szumf' || q.code === 'szumn' || q.code === 'prod' || q.code === 'prodt') { ok = nr(calc(e), v[0]); if (/^(szum|szumf|prod)$/.test(q.code)) ok = ok && nr(S0.reduce((a, b) => q.code === 'prod' ? a * b : a + b), v[0]) && S0.length === (q.code === 'szumf' ? S0.length : (m = /= (-?\d+)\|(-?\d+)⟧/.exec(e))[2] - m[1] + 1); }
    else if (q.code === 'felir' || q.code === 'felmer') { const k = e.split(' + … + '), a = k[0].split(' + ').map(cv), z = cv(k[1]), f = q.code === 'felir' ? i => v[0] * i + v[1] : i => v[0] * v[1] ** i, o = q.code === 'felir' ? 1 : 0; ok = a.length === 3 && a.every((x, i) => near(x, f(i + o))) && near(f(v[2]), z) && Number.isInteger(v[2]) && v[2] > 3; }
    else if (q.code === 'indt') { m = /⟦Σ\|i = (-?\d+)\|(-?\d+)⟧(.*)$/.exec(e); const T1 = []; for (let i = +m[1]; i <= +m[2]; i++) T1.push(body_(m[3], { i }, {})); ok = v[2] === T1.length && S0[0] === v[2] && T1.every((x, j) => near(x, v[0] * (j + 1) + v[1])); }
    else if (q.code === 'ures') { const p = e.split(/ +(?=⟦)/); ok = p.length === 3 && p.every((x, i) => near(calc(x), v[i])) && v[0] === 0 && v[1] === 1; }
    else if (q.code === 'szab') { /* próbaszámok a megadott összeggel és szorzattal */ const n = +/⟦Σ\|i = 1\|(\d)⟧/.exec(t)[1], s = +/x_\{i\} = (-?\d+) és/.exec(t)[1], p = +/⟧x_\{i\} = (-?\d+)\. Mennyi/.exec(t)[1], X = Array(n).fill(0).map((_, i) => i + 1), Y = Array(n).fill(0).map((_, i) => i + 2); X[n - 1] = s - X.slice(0, -1).reduce((a, b) => a + b, 0); Y[n - 1] = p / Y.slice(0, -1).reduce((a, b) => a * b, 1); const g = e.split(/ +(?=⟦)/); ok = nr(calc(g[0], {}, { x: X }), v[0]) && nr(calc(g[1], {}, { x: Y }), v[1]); }
    else if (/^ketto$|^kettot$|^deltas$/.test(q.code)) { const X = Mr[0], g = e.slice(e.indexOf('⟦')); ok = nr(calc(g, {}, { x: X }), v[0]); if (q.code === 'ketto') ok = ok && eq(S0, X.map(w => w.reduce((a, b) => a + b))) && eq(sl(1), T(X).map(w => w.reduce((a, b) => a + b))); if (q.code === 'kettot') ok = ok && S0[0] === calc(g.replace(/x_\{ij\}$/, '1')); if (q.code === 'deltas') ok = ok && eq(S0, X.map((w, i) => w[i])); }
    else if (q.code === 'kettok') { ok = nr(calc(e), v[0]) && [1, 2, 7].every(i => near(calc(e.slice(e.indexOf('⟧') + 1), { i }), S0[0] * i + S0[1])); }
    else if (q.code === 'kettosz') ok = nr(calc(e), v[0]) && near(S0[0] * S0[1], v[0]);
    else if (q.code === 'delta') { const a = [...t.matchAll(/a_\{(\d)\} = (-?\d+)/g)].map(z => +z[2]); ok = e.split(/; +/).every((x, i) => near(calc(x, {}, { a }), v[i])) && e.split(/; +/).length === 3; }
    else if (q.code === 'deltav') { m = /^(⟦.*\)) ([+-]) (\d+)$/.exec(e); const kr = m && /δ_\{i,i\}\)$/.test(m[1]); ok = nr(kr ? calc(m[1]) + (m[2] === '-' ? -1 : 1) * m[3] : calc(e), v[1]); if (/i\^/.test(e)) { const g = +/δ_\{i,(\d+)\}/.exec(e)[1]; ok = ok && v[0] === g; } else ok = ok && v[0] === 1; }
    else if (q.code === 'deltam') { const x = /elemei a_\{ij\} = (.*)!$/.exec(t)[1]; ok = eqM(shape(v, 3), [1, 2, 3].map(i => [1, 2, 3].map(j => body_(x, { i, j }, {})))); }
    else if (q.code === 'epsz') ok = e.split(/; +/).every((x, i) => near(calc(x), v[i])) && v.length === 3;
    else if (q.code === 'epszv') { const g = k => nums(new RegExp(k + ' = \\(([^()]*)\\)').exec(t)[1]), a = g('a'), b = g('b'), k = +/vektor (\d)\. koordinátája/.exec(t)[1], w = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; ok = near(calc(e, {}, { a, b }), v[0]) && near(w[k - 1], v[0]) && near(S0[0] - S0[1], v[0]); }
    else if (q.code === 'epszd') { const X = Mr[0]; ok = near(v[0], det(X) || 0) && near(calc(e.slice(e.indexOf('⟦')), {}, { a: X }), v[0]) && near(S0[0] - S0[1], v[0]); }
    else if (q.code === 'epszk') ok = near(calc(e), v[0]) && near(S0[0] - S0[1], v[0]);
    else throw Error('nincs ellenőrző: ' + q.code);
  } catch (e) { fail('ellenőrző: ' + e.stack.slice(0, 200), q); continue; }
  if (ok) ind++; else fail('rossz végeredmény ' + strip(JSON.stringify(v || ch)), q);
}
const RU = html.split('const RULES = {')[1]; for (const c of Object.keys(seen)) if (!new RegExp('\\n  ' + c + ': \\{').test(RU)) { bad++; console.log('HIBA: nincs szabálykártya:', c); }
console.log(count + ' feladat, függetlenül ellenőrzött végeredmény: ' + ind + ', hibák: ' + bad);
console.log(Object.entries(seen).map(([k, s]) => k + ' ' + [...s].join('')).join(', '));
process.exit(bad ? 1 : 0);
