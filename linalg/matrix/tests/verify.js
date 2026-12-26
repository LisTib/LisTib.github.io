// Az 5. altéma ellenőrzése: a kiírt feladatból kiolvasott mátrixokkal, a generátortól független számítással.
const fs = require('fs'), path = require('path'), LA = require('../../kozos/la.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const A = new Function('LA', html.split('// ENGINE START')[1].split('// ENGINE END')[0] + ';return {TOPICS, makeTask};')(LA);
let bad = 0; const strip = s => String(s).replace(/<!--.*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const fail = (m, q) => { if (bad++ < 25) console.log('HIBA:', m, q ? '| ' + q.kind + ' | ' + strip(q.ask) + ' => ' + strip(q.ans) : ''); };
const expr = h => { let p; h = h.replace(/&nbsp;|\u202f/g, ''); do { p = h; h = h.replace(/<span class="fr"><span class="nu">((?:(?!<span).)*?)<\/span><span class="de">((?:(?!<span).)*?)<\/span><\/span>/g, '(($1)/($2))'); } while (h !== p); return h.replace(/<!--.*?-->/g, '').replace(/<sup>(.*?)<\/sup>/g, '^($1)').replace(/<[^>]+>/g, '').replace(/−/g, '-').trim(); };
const cv = s => { const p = LA.parseC(s); if (p.err) throw Error(s + ': ' + p.err); return p.z; }, ev = (s, m = {}) => cv(s.replace(/[xy]/g, c => '(' + m[c] + ')')).re;
const matsRaw = h => [...h.matchAll(/<span class="mat[^"]*" style="grid-template-columns:repeat\((\d),auto\)">(.*?)<\/span><!--\/m-->/gs)].map(x => { const c = x[2].split('<span class="c">').slice(1).map(expr), n = +x[1]; return Array.from({ length: c.length / n }, (_, i) => c.slice(i * n, i * n + n)); });
const N = (m, s) => m.map(w => w.map(x => ev(x, s))), mul = (a, b) => a.map(w => b[0].map((_, j) => w.reduce((s, x, k) => s + x * b[k][j], 0))), tr = m => m.reduce((s, w, i) => s + w[i], 0), tp = m => m[0].map((_, j) => m.map(w => w[j])), add = (a, b, k = 1) => a.map((w, i) => w.map((x, j) => x + k * b[i][j])), sc = (k, a) => a.map(w => w.map(x => k * x)), eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b)), eq = (a, b) => a.length === b.length && a.every((w, i) => w.length === b[i].length && w.every((x, j) => near(x, b[i][j]))), shape = (v, n) => Array.from({ length: v.length / n }, (_, i) => v.slice(i * n, i * n + n));
function rank(m) { m = m.map(w => w.slice()); let r = 0; for (let c = 0; c < m[0].length && r < m.length; c++) { let p = r; for (let i = r; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i; if (Math.abs(m[p][c]) < 1e-9) continue; [m[p], m[r]] = [m[r], m[p]]; for (let i = r + 1; i < m.length; i++) { const f = m[i][c] / m[r][c]; for (let j = c; j < m[0].length; j++) m[i][j] -= f * m[r][j]; } r++; } return r; }
const ABC = 'AÁBCDEÉFGHIÍJKLMNOÓÖŐPQRSTUÚÜŰVWXYZ', mod = x => ((x % 35) + 35) % 35;
/* a gráf élei az ábrából */
const graph = f => { const P = [...f.matchAll(/<circle class="node" cx="(\d+)" cy="(\d+)"/g)].map(x => x[1] + ' ' + x[2]), G = P.map(() => P.map(() => 0)); for (const x of f.matchAll(/d="M(\d+ \d+)Q[\d.\-]+ [\d.\-]+ (\d+ \d+)"/g)) { const i = P.indexOf(x[1]), j = P.indexOf(x[2]); G[i][j]++; G[j][i]++; } return G; };
let count = 0, ind = 0; const seen = {}, ex = {};
for (const Tt of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 600; i++) {
  let q; try { q = A.makeTask(Tt.id, L, ''); } catch (e) { fail(Tt.id + L + ' ' + e.stack.slice(0, 220)); continue; } count++; (seen[q.code] = seen[q.code] || new Set()).add(L); if (i < 3) (ex[Tt.id + L] = ex[Tt.id + L] || []).push(q.kind + ': ' + strip(q.ask) + '  =>  ' + strip(q.ans));
  const all = strip(JSON.stringify(q, (k, x) => typeof x === 'function' || ['fig', 'solFig', 'show', 'val', 'id', 'a', 'lab'].includes(k) ? undefined : typeof x === 'string' ? x.replace(/<span class="mat/g, '|$&').replace(/<span class="c">/g, ' ; $&') : x)), w0 = /.{0,50}(undefined|NaN|\[object|Infinity|a\(z\)|(?<![\wáéíóöőúüű])a [15](?=[.×-])|(?<![\wáéíóöőúüű])az [2346789](?!\d* hossz)|\+ −|− −|·−|-\d).{0,20}/.exec(all); if (w0) fail('hibás szöveg: ' + w0[0], q);
  if (/NaN|undefined/.test((q.fig || '') + (q.solFig || ''))) fail('hibás ábra', q);
  if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
  for (const s of q.steps) { if (!s.hint) fail('nincs segítség: ' + s.lbl, q); if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); if (new Set(s.choice.opts.map(o => o.id)).size !== s.choice.opts.length) fail('ismétlődő válasz', q); s.choice.opts.forEach(o => { if (o.id !== s.choice.a && !s.choice.why(String(o.id))) fail('nincs magyarázat', q); }); continue; }
    if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek ' + s.line, q);
    for (const z of s.slots) { if (!LA.check(z, z.show).ok) fail('jó választ elutasít ' + z.show, q); if (LA.check(z, z.kind === 'text' ? z.show + 'A' : '(' + z.show.replace(/(\d*)i/, '$1') + ')+77').ok) fail('rossz választ elfogad ' + z.show, q); }
    if (s.say) s.say([], s.slots.map(() => ({ x: 777 }))); }
  const F = q.steps.find(s => s.quick), v = F.slots && F.slots.map(z => z.val), t = expr(q.ask), H = matsRaw(q.ask), last = F.slots && matsRaw(F.line.replace(/\{(\d+)\}/g, (_, k) => F.slots[+k].show)); let ok;
  try {
    const m = {}; if (!['adjung', 'egyenlo', 'szing'].includes(q.code)) { const nm = [...q.ask.matchAll(/<i>([A-Z])<\/i>(?:<sup>−1<\/sup>)? = <span class="mat/g)].map(x => x[1]); nm.forEach((n, k) => { m[n] = N(H[k]); }); } const { A: a, B: b, C: c } = m, R = last && last.length && !['adjung', 'graf', 'titok'].includes(q.code) ? N(last[last.length - 1]) : null;
    if (q.code === 'meret') { const [, p, r] = t.match(/az a(\d)(\d) eleme/).map(Number); ok = v[0] === a.length && v[1] === a[0].length && v[2] === a[p - 1][r - 1]; }
    else if (q.code === 'egyenlo') { const s = { x: v[0], y: v[1] }; ok = eq(N(H[0], s), N(H[1])); }
    else if (q.code === 'tipus') { const n = a.length, P = { sym: x => eq(x, tp(x)), anti: x => eq(x, sc(-1, tp(x))), diag: x => x.every((w, i) => w.every((y, j) => i === j || !y)), up: x => x.every((w, i) => w.every((y, j) => i <= j || !y)), low: x => x.every((w, i) => w.every((y, j) => i >= j || !y)), nil: x => { let p = x; for (let k = 1; k < n; k++) p = mul(p, x); return p.flat().every(y => !y); }, proj: x => eq(mul(x, x), x), ort: x => eq(mul(tp(x), x), eye(n)) }; ok = F.choice.opts.every(o => P[o.id](a) === (o.id === F.choice.a)); }
    else if (q.code === 'skalar') { const k = t.match(/ki az? (-?\d*)A/)[1]; ok = eq(R, sc(k === '-' ? -1 : +k, a)); }
    else if (q.code === 'ossz') { const e = /ki az (A [+-] B) mátrix/.exec(t) || /mátrixot! *(-?\d*A.*?B)/.exec(t), c = [...e[1].replace(/\s/g, '').matchAll(/([+-]?\d*)([AB])/g)].map(x => x[1] === '' || x[1] === '+' ? 1 : x[1] === '-' ? -1 : +x[1]); ok = eq(R, add(sc(c[0], a), b, c[1])); }
    else if (q.code === 'mateq1') { const e = /egyenlet\? *(-?\d*)X ([+-]) A = B/.exec(t), k = e[1] === '' ? 1 : e[1] === '-' ? -1 : +e[1]; ok = eq(add(sc(k, R), a, e[2] === '+' ? 1 : -1), b); }
    else if (q.code === 'szorzmeret') { const [x, y, z, w] = t.match(/(\d)×(\d)-\S+, a B mátrix (\d)×(\d)/).slice(1).map(Number); ok = F.choice.a === (y === z ? x + '×' + w : 'n'); }
    else if (q.code === 'szorz') ok = eq(R, mul(a, b));
    else if (q.code === 'kommut') ok = eq(R, add(mul(a, b), mul(b, a), -1)) && near(tr(R), 0);
    else if (q.code === 'hatv') { if (m.N) { const p = mul(m.N, m.N); ok = eq(R, p) && mul(p, m.N).flat().every(x => !x) && p.flat().some(x => x) && v[9] === 3; } else { const n = +/A\^\((\d+)\)/.exec(t)[1]; let p = eye(a.length); for (let k = 0; k < n; k++) p = mul(p, a); ok = eq(R, p); } }
    else if (q.code === 'polinom') { const f = /f\(x\) = (.*?)!/.exec(t)[1]; const g = x => ev(f, { x }), q0 = g(0), p1 = g(1) - 1 - q0; ok = eq(R, add(add(mul(a, a), a, p1), eye(2), q0)); }
    else if (q.code === 'transz') ok = eq(R, /\^\(T\)·A/.test(t) ? mul(tp(a), a) : b ? (() => { const s = add(a, tp(b), /A \+ B/.test(t) ? 1 : -1); return mul(s, s); })() : tp(a));
    else if (q.code === 'nyom') { if (/\d-(es|as|ös|os), tr/.test(t)) { const n = +t.match(/(\d)×/)[1], ta = +t.match(/tr\(A\) = (-?\d+)/)[1], tb = +t.match(/tr\(B\) = (-?\d+)/)[1], e = t.match(/Mennyi tr\((.*)\)\?/)[1].replace(/\s/g, ''), k = s => { const x = new RegExp('([+-]?\\d*)' + s).exec(e); return !x ? 0 : x[1] === '' || x[1] === '+' ? 1 : x[1] === '-' ? -1 : +x[1]; }; const X = eye(n).map(w => w.slice()); X[0][0] = ta - n + 1; const Y = eye(n).map(w => w.slice()); Y[n - 1][n - 1] = tb - n + 1; Y[0][n - 1] = 7; ok = near(v[0], tr(add(add(sc(k('A'), X), tp(Y), k('B')), eye(n), k('I')))); } else ok = near(v[0], b ? tr(mul(b, a)) : tr(a)); }
    else if (q.code === 'adjung') { const Z = H[0].map(w => w.map(cv)), P = F.slots.map(s => s.val), nn = Z.length; ok = P.every((z, k) => { const w = Z[k % nn][Math.floor(k / nn)]; return near(z[0], w.re) && near(z[1], -w.im); }); }
    else if (q.code === 'inv' || q.code === 'inv3') ok = eq(mul(a, R), eye(a.length)) && eq(mul(R, a), eye(a.length));
    else if (q.code === 'szing') ok = rank(N(H[0], { x: v[0] })) < 2 && rank(N(H[0], { x: v[0] + 1 })) === 2;
    else if (q.code === 'invszorz') { const inv = x => { const d = x[0][0] * x[1][1] - x[0][1] * x[1][0]; return [[x[1][1] / d, -x[0][1] / d], [-x[1][0] / d, x[0][0] / d]]; }; ok = eq(mul(mul(inv(a), inv(b)), R), eye(2)); }
    else if (q.code === 'mateq') { const e = /megoldás\? *(.*?) = B/.exec(t)[1]; let l = /A·X/.test(e) ? mul(a, R) : mul(R, a); if (c) l = add(l, c, /\+ C/.test(e) ? 1 : -1); ok = eq(l, b); }
    else if (q.code === 'rang') { ok = v[0] === rank(a) && q.steps[0].slots.length > 0 && rank(N(matsRaw(q.steps[0].line.replace(/\{(\d+)\}/g, (_, k) => q.steps[0].slots[+k].show))[0])) === rank(a); }
    else if (q.code === 'graf') { const G = graph(q.fig); if (/szomszédsági mátrixát/.test(t)) ok = eq(N(last[0]), G); else { const [, len, x, y] = t.match(/Hány (\d) él hosszú séta vezet az? (\d)\. csúcsból az? (\d)\./).map(Number); const go = (p, k) => k === 0 ? +(p === y - 1) : G[p].reduce((s, e, w) => s + e * (e ? go(w, k - 1) : 0), 0); ok = v[0] === go(x - 1, len); } }
    else if (q.code === 'titok') { const enc = w => { let o = ''; for (let k = 0; k < w.length; k += 2) o += mul(a, [[ABC.indexOf(w[k])], [ABC.indexOf(w[k + 1])]]).map(x => ABC[mod(x[0])]).join(''); return o; }; const s = F.slots[0].show; ok = /Kódold/.test(t) ? enc(/Kódold a (\S+) betű/.exec(t)[1]) === s : enc(s) === /üzenetet: (\S+?)!/.exec(t)[1]; if (ABC.length !== 35) ok = false; }
    else if (q.code === 'rugo') { const [, k1] = t.match(/F1 = (\d+)\(x1/).map(Number), [, k2] = t.match(/F3 = -(\d+)\(x2/).map(Number), f = x => { const F1 = k1 * (x[0] - x[1]), F3 = -k2 * (x[1] - x[2]); return [F1, -F1 - F3, F3]; }; if (v.length === 3) { const x = [1, 2, 3].map(i => +t.match(new RegExp('x' + i + ' = (-?\\d+)'))[1]); ok = f(x).every((y, k) => near(y, v[k])); } else ok = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [2, -3, 5]].every(x => f(x).every((y, k) => near(y, R[k].reduce((s, e, j) => s + e * x[j], 0)))); }
    else throw Error('ismeretlen kód');
    ind++; if (!ok) fail('rossz eredmény', q);
  } catch (e) { fail('kivétel ' + e.message.slice(0, 150), q); }
}
const RT = html.split('const RULES = {')[1].split('LA.page(')[0]; for (const c in seen) if (!new RegExp('^\\s*' + c + ': \\{ title', 'm').test(RT)) fail('nincs szabálykártya: ' + c);
console.log(count + ' feladat ellenőrizve, ebből ' + ind + ' független számolással; ' + bad + ' hiba.');
console.log('Feladattípusok: ' + Object.entries(seen).map(([k, s]) => k + ' (' + [...s].join('') + ')').join(', '));
if (process.argv[2] === 'pelda') for (const k in ex) console.log('\n' + k + '\n  ' + ex[k].join('\n  '));
process.exit(bad ? 1 : 0);
