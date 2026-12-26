// A 4. altéma ellenőrzése: a kiírt feladatból kiolvassuk a mátrixokat, és a generátortól független
// számítással (Gauss-elimináció lebegőpontosan, illetve geometriai képletek) összevetjük a helyes válasszal.
const fs = require('fs'), path = require('path'), LA = require('../../kozos/la.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const A = new Function('LA', html.split('// ENGINE START')[1].split('// ENGINE END')[0] + ';return {TOPICS, makeTask};')(LA);
let bad = 0; const strip = s => String(s).replace(/<!--.*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const fail = (m, q) => { if (bad++ < 25) console.log('HIBA:', m, q ? '| ' + q.kind + ' | ' + strip(q.ask) + ' => ' + strip(q.ans) : ''); };
const expr = h => { let p; h = h.replace(/&nbsp;|\u202f/g, '').replace(/<span class="rt">√<span>(.*?)<\/span><\/span>/g, '√($1)'); do { p = h; h = h.replace(/<span class="fr"><span class="nu">((?:(?!<span).)*?)<\/span><span class="de">((?:(?!<span).)*?)<\/span><\/span>/g, '(($1)/($2))'); } while (h !== p); return h.replace(/<sup>(.*?)<\/sup>/g, '^($1)').replace(/<[^>]+>/g, '').replace(/−/g, '-').trim(); };
const ev = (s, m = {}) => { const p = LA.parseC(s.replace(/[a-hx]|i/g, c => c in m ? '(' + m[c] + ')' : c)); if (p.err) throw Error(s + ': ' + p.err); return p.z.re; };
const mats = h => [...h.matchAll(/<span class="mat[^"]*" style="grid-template-columns:repeat\((\d),auto\)">(.*?)<\/span><!--\/m-->/gs)].map(x => { const c = x[2].split('<span class="c">').slice(1).map(expr), n = +x[1]; return Array.from({ length: c.length / n }, (_, i) => c.slice(i * n, i * n + n)); });
const num = (m, s) => m.map(w => w.map(x => ev(x, s)));
function gdet(m) { m = m.map(w => w.slice()); let d = 1; const n = m.length; for (let c = 0; c < n; c++) { let p = c; for (let i = c; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i; if (Math.abs(m[p][c]) < 1e-11) return 0; if (p !== c) { [m[p], m[c]] = [m[c], m[p]]; d = -d; } d *= m[c][c]; for (let i = c + 1; i < n; i++) { const f = m[i][c] / m[c][c]; for (let j = c; j < n; j++) m[i][j] -= f * m[c][j]; } } return d; }
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const cyc = p => { let g = 1; const s = new Set(); p.forEach((_, i) => { let k = 0, j = i; while (!s.has(j)) { s.add(j); j = p[j] - 1; k++; } if (k && k % 2 === 0) g = -g; }); return g; };   // előjel a ciklusokból
let count = 0, ind = 0; const seen = {}, ex = {};
for (const T of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 600; i++) {
  let q; try { q = A.makeTask(T.id, L, ''); } catch (e) { fail(T.id + L + ' ' + e.stack.slice(0, 220)); continue; } count++; (seen[q.code] = seen[q.code] || new Set()).add(L); if (i < 4) (ex[T.id + L] = ex[T.id + L] || []).push(q.kind + ': ' + strip(q.ask) + '  =>  ' + strip(q.ans));
  const all = strip(JSON.stringify(q, (k, x) => typeof x === 'function' || k === 'fig' || k === 'solFig' || k === 'show' || k === 'val' || k === 'id' || k === 'a' ? undefined : typeof x === 'string' ? x.replace(/<span class="mat/g, '|$&') : x)), w0 = /.{0,50}(undefined|NaN|\[object|Infinity|a\(z\)|\+ −|− −|·−|-\d).{0,20}/.exec(all); if (w0) fail('hibás szöveg: ' + w0[0], q);
  if (/NaN|undefined/.test((q.fig || '') + (q.solFig || ''))) fail('hibás ábra', q);
  if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
  for (const s of q.steps) { if (!s.hint) fail('nincs segítség: ' + s.lbl, q); if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); s.choice.opts.forEach(o => s.choice.why(String(o.id))); continue; }
    if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek ' + s.line, q);
    for (const z of s.slots) { if (!LA.check(z, z.show).ok) fail('jó választ elutasít ' + z.show, q); if (LA.check(z, '(' + z.show + ')+1').ok) fail('rossz választ elfogad ' + z.show, q); }
    if (s.say) s.say([], s.slots.map(() => ({ x: 77 })));
    /* a lépésekben kiírt „determináns = {k}” sorok is stimmeljenek */
    const mm = [...s.line.matchAll(/<span class="mat det"((?:(?!<!--\/m-->).)*)<\/span><!--\/m--> = \{(\d)\}/gs)]; for (const x of mm) { if (/\{\d/.test(x[1])) continue; const m = num(mats('<span class="mat det"' + x[1] + '</span><!--/m-->')[0]); if (!near(s.slots[+x[2]].val, gdet(m))) fail('lépés determinánsa', q); }
    if (/\{0\}/.test(s.line) && mats(s.line.replace(/\{(\d+)\}/g, (_, k) => s.slots[+k].show)).length === 1 && q.code === 'elim') { const m = num(mats(s.line.replace(/\{(\d+)\}/g, (_, k) => s.slots[+k].show))[0]), d0 = gdet(num(mats(q.ask)[0])); if (!near(Math.abs(gdet(m)), Math.abs(d0))) fail('az átalakítás elrontja az értéket', q); } }
  const F = q.steps.find(s => s.quick), v = F.slots && F.slots.map(z => z.val), t = expr(q.ask), H = mats(q.ask); let ok;
  try {
    const pts = [...t.matchAll(/(?:P\d|[A-D])\(([^()]*;[^()]*)\)/g)].map(x => x[1].split(';').map(x => ev(x)));
    if (['d2', 'd3', 'haromsz', 'nulla', 'vander', 'kifejt', 'elim'].includes(q.code)) ok = near(v[0], gdet(num(H[0])));
    else if (q.code === 'elojel' || q.code === 'szorzat') {
      if (q.code === 'elojel') { const c = q.ask.match(/class="mat"[^>]*>(.*)<\/span><\/span>/)[1].split('</span>').map(x => x.replace(/<[^>]+>/g, '')).filter(x => x), b = c.slice(c.length / 2); if (v.length === 1) ok = v[0] === cyc(b.map(Number)); else { const p = b.map(x => x === 'i' ? v[0] : x === 'j' ? v[1] : +x); ok = cyc(p) === 1 && new Set(p).size === p.length; } }
      else { const c = [...q.ask.matchAll(/<sub>(\d)(\d)<\/sub>/g)].map(x => [+x[1], +x[2]]).sort((a, b) => a[0] - b[0]), p = c.map(x => x[1]), good = new Set(p).size === p.length; ok = v ? v[0] === cyc(p) : F.choice.a === (!good ? 'n' : cyc(p) > 0 ? 'p' : 'm'); } }
    else if (q.code === 'aldet') { const [, i, j] = q.ask.match(/<sub>(\d)(\d)<\/sub>/).map(Number), m = num(H[0]), e = 1e-3, m2 = m.map(w => w.slice()); m2[i - 1][j - 1] += 1; ok = near(v[0], gdet(m2) - gdet(m)); }        // a determináns növekménye
    else if (q.code === 'tulajd') { if (H.length) { const s = {}; 'abcdefghi'.split('').forEach(c => { s[c] = LA.r(-9, 9) + .5; }); const d0 = +t.replace(/\s/g, '').match(/=(-?\d+),/)[1], g = m => m.map(w => w.map(x => ev(x, s))), k = gdet(g(H[0])); if (Math.abs(k) < 1) { ind++; continue; } ok = near(v[0], gdet(g(H[1])) / k * d0); } else { const [, n, d0, k] = t.match(/(\d)×\d-\S+ és det\(A\) = (-?\d+)\. Mennyi det\((-?\d*)A/); const kk = k === '-' ? -1 : +k; ok = near(v[0], gdet(Array.from({ length: +n }, (_, i) => Array.from({ length: +n }, (_, j) => i === j ? kk * (i ? 1 : +d0) : 0)))); } }
    else if (q.code === 'ismeretlen') { const z = /értéke (-?\d+)\?/.exec(t), goal = z ? +z[1] : 0; ok = v.every(x => near(gdet(num(H[0], { x })), goal)) && (v.length === 1 || v[0] !== v[1]); }
    else if (q.code === 'egyutth') { const f = x => gdet(num(H[0], { x })), h = [-2, -1, 0, 1, 2].map(f); const c4 = (h[0] - 4 * h[1] + 6 * h[2] - 4 * h[3] + h[4]) / 24, c3 = (-h[0] + 2 * h[1] - 2 * h[3] + h[4]) / 12; ok = near(v[0], c4) && Math.abs(v[1] - c3) < 1e-5; }
    else if (q.code === 'szorzas') { const [a, b] = H.map(m => num(m)), mu = (x, y) => x.map(w => y[0].map((_, j) => w.reduce((s, e, k) => s + e * y[k][j], 0))), e = (/det\((.*?)\)\?/.exec(t) || [0, 'A·B'])[1]; let P = mu(a, b); if (/\^/.test(e)) P = mu(a, P); if (/^2/.test(e)) P = P.map(w => w.map(x => 2 * x)); if (/^-/.test(e)) P = P.map(w => w.map(x => -x)); ok = near(v[0], gdet(P)); }
    else if (q.code === 'terulet') { if (/Paralelogramma/.test(q.kind)) { const [a, b] = [...t.matchAll(/[ab]\((.*?)\)/g)].map(x => x[1].split(';').map(x => ev(x))); ok = near(v[0], Math.sqrt((a[0] ** 2 + a[1] ** 2) * (b[0] ** 2 + b[1] ** 2) - (a[0] * b[0] + a[1] * b[1]) ** 2)); } else { let l; if (pts.length === 3) { const d = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1]); l = [d(pts[0], pts[1]), d(pts[1], pts[2]), d(pts[0], pts[2])]; } else l = t.match(/oldalai (\d+), (\d+) és (\d+)/).slice(1).map(Number); const s = (l[0] + l[1] + l[2]) / 2; ok = Math.abs(v[0] - Math.sqrt(Math.max(0, s * (s - l[0]) * (s - l[1]) * (s - l[2])))) < 1e-4; if (H.length && !near(-gdet(num(H[0])) / 16, v[0] ** 2)) ok = false; } }
    else if (q.code === 'egyenes') { if (F.choice) { const [p, r, s] = pts, c = (r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0]); ok = F.choice.a === (c ? 'n' : 'i'); } else ok = pts.every(p => near(v[0] * p[0] + v[1] * p[1] + v[2], 0)) && near(gdet(num([['x', 'b', '1'], ...H[0].slice(1)], { x: 2, b: 5 })), 2 * v[0] + 5 * v[1] + v[2]); }
    else if (q.code === 'kor') ok = pts.length === 3 && pts.every(p => near(p[0] ** 2 + p[1] ** 2 + v[0] * p[0] + v[1] * p[1] + v[2], 0)) && H[0].slice(1).every((w, i) => near(ev(w[0]), pts[i][0] ** 2 + pts[i][1] ** 2));
    else if (q.code === 'terfogat') ok = near(v[0], Math.abs(gdet(pts.map(p => [...p, 1]))) / 6);
    else throw Error('ismeretlen kód');
    ind++; if (!ok) fail('rossz eredmény ' + v, q);
  } catch (e) { fail('kivétel ' + e.message.slice(0, 150), q); }
}
console.log(count + ' feladat ellenőrizve, ebből ' + ind + ' független számolással; ' + bad + ' hiba.');
console.log('Feladattípusok: ' + Object.entries(seen).map(([k, s]) => k + ' (' + [...s].join('') + ')').join(', '));
if (process.argv[2] === 'pelda') for (const k in ex) console.log('\n' + k + '\n  ' + ex[k].join('\n  '));
process.exit(bad ? 1 : 0);
