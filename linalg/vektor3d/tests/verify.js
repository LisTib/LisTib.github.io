// A 3. altéma ellenőrzése: a kiírt feladatszövegből kiolvassuk az adatokat, és a generátortól független
// lebegőpontos vektorszámítással összevetjük a mezők helyes válaszával.
const fs = require('fs'), path = require('path'), LA = require('../../kozos/la.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const A = new Function('LA', html.split('// ENGINE START')[1].split('// ENGINE END')[0] + ';return {TOPICS, makeTask};')(LA);
let bad = 0; const strip = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const fail = (m, q) => { if (bad++ < 25) console.log('HIBA:', m, q ? '| ' + q.kind + ' | ' + strip(q.ask) + ' => ' + strip(q.ans) : ''); };
const expr = h => { let p; h = h.replace(/&nbsp;|\u202f/g, '').replace(/<span class="rt">√<span>(.*?)<\/span><\/span>/g, '√($1)'); do { p = h; h = h.replace(/<span class="fr"><span class="nu">((?:(?!<span).)*?)<\/span><span class="de">((?:(?!<span).)*?)<\/span><\/span>/g, '(($1)/($2))'); } while (h !== p); return h.replace(/<sup>(.*?)<\/sup>/g, '^($1)').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/−/g, '-'); };
const ev = s => { const p = LA.parseC(s); if (p.err) throw Error(s + ': ' + p.err); return p.z.re; };
const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0), sub = (u, v) => u.map((x, i) => x - v[i]), len = u => Math.sqrt(dot(u, u)), det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
const E3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], cr = (a, b) => E3.map(e => det(e, a, b)), comb = (...t) => [0, 1, 2].map(i => t.reduce((s, [k, v]) => s + k * v[i], 0));
/* lineáris kifejezés értéke vektorokkal: „2a - 3b + c" */
const lcv = (s, m) => comb(...[...s.replace(/[()\s]/g, '').matchAll(/([+-]?\d*)([a-cuv])/g)].map(x => [x[1] === '' || x[1] === '+' ? 1 : x[1] === '-' ? -1 : +x[1], m[x[2]]]));
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b)), eqv = (u, v) => u.length === v.length && u.every((x, i) => near(x, v[i]));
let count = 0, ind = 0; const seen = {}, ex = {};
for (const T of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 600; i++) {
  let q; try { q = A.makeTask(T.id, L, ''); } catch (e) { fail(T.id + L + ' ' + e.stack.slice(0, 220)); continue; } count++; (seen[q.code] = seen[q.code] || new Set()).add(L); if (i < 4) (ex[T.id + L] = ex[T.id + L] || []).push(q.kind + ': ' + strip(q.ask) + '  =>  ' + strip(q.ans));
  const all = strip(JSON.stringify(q, (k, x) => typeof x === 'function' || k === 'fig' || k === 'solFig' ? undefined : x)); const w0 = /.{0,40}(undefined|NaN|\[object|Infinity|a\(z\)|\+ −|− −|·−|-\d|\b1·? ?[abc]\b).{0,20}/.exec(all.replace(/"(id|a)":"[^"]*"/g, '').replace(/"show":"[^"]*"/g, '').replace(/"val":-?[\d.e-]+/g, '')); if (w0) fail('hibás szöveg: ' + w0[0], q);
  if (/NaN|undefined/.test((q.fig || '') + (q.solFig || ''))) fail('hibás ábra', q);
  if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
  for (const s of q.steps) { if (!s.hint) fail('nincs segítség: ' + s.lbl, q); if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); s.choice.opts.forEach(o => s.choice.why(String(o.id))); continue; }
    if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek ' + s.line, q);
    for (const z of s.slots) { if (!LA.check(z, z.show).ok) fail('jó választ elutasít ' + z.show, q); if (LA.check(z, '(' + z.show + ')+1').ok) fail('rossz választ elfogad ' + z.show, q); }
    if (s.say) { s.say([], s.slots.map(z => ({ x: -z.val }))); s.say([], s.slots.map(() => ({ x: 77 }))); } }
  const F = q.steps.find(s => s.quick), v = F.slots && F.slots.map(z => z.val), t = expr(q.ask).replace(/√\((\d+)\)/g, '√$1'), m = {}, P = {};
  try {
    for (const x of t.matchAll(/([abc]) = \(([^()]*;[^()]*;[^()]*)\)/g)) if (!/x/.test(x[2])) m[x[1]] = x[2].split(';').map(ev);
    for (const x of t.matchAll(/([A-D])\(([^()]*;[^()]*;[^()]*)\)/g)) P[x[1]] = x[2].split(';').map(ev);
    const { a, b, c } = m, len2 = {}; for (const x of t.matchAll(/\|([ab])\| = (.+?)(?=, |!|$| és|\?)/g)) len2[x[1]] = ev(x[2]); let ok; const Vv = s => t.includes(s);
    if (q.kind === 'Vektor koordinátái' && q.fig) { ok = eqv(v, JSON.parse(q.fig.match(/data-sp="(.*?)"/)[1].replace(/&quot;/g, '"')).box); }
    else if (q.kind === 'Vektor koordinátái') ok = eqv(v, sub(P.B, P.A));
    else if (q.kind === 'Végpont meghatározása') ok = eqv(sub(v, P.A), t.match(/AB = \((.*?)\)/)[1].split(';').map(ev));
    else if (/negyedik/.test(q.kind)) ok = eqv(sub(v, P.A), sub(P.C, P.B));
    else if (q.kind === 'Osztópont') { const [p, r] = t.match(/PB = (\d) : (\d)/).slice(1).map(Number); ok = eqv(comb([r, sub(v, P.A)]), comb([p, sub(P.B, v)])); }
    else if (q.code === 'muv') ok = eqv(v, lcv(/! (.*?) = \?/.exec(t)[1], m));
    else if (q.code === 'kifej') { const w = LA.shuffle([[1, 2, 5], [3, -1, 2], [0, 4, 1]]), M = { a: w[0], b: w[1], c: w[2] }, res = comb(...v.map((k, j) => [k, w[j]])); let W;
      if (/kocka/.test(t)) { const C = { O: [0, 0, 0], A: M.a, B: M.b, C: M.c, D: comb([1, M.a], [1, M.b]), E: comb([1, M.a], [1, M.c]), F: comb([1, M.b], [1, M.c]), G: comb([1, M.a], [1, M.b], [1, M.c]) }, z = t.match(/velük az? ([A-Z])([A-Z]) /); W = sub(C[z[2]], C[z[1]]); }
      else if (/tetraéder/.test(t)) { const C = { A: M.a, B: M.b, C: M.c, D: [0, 0, 0] }, z = t.match(/([A-D])([A-D]) ([+-]) ([A-D])([A-D])$/); W = comb([1, sub(C[z[2]], C[z[1]])], [z[3] === '+' ? 1 : -1, sub(C[z[5]], C[z[4]])]); }
      else { const u = lcv(/u = (.*?) és/.exec(t)[1], M), vv = lcv(/v = (.*?)\./.exec(t)[1], M); W = lcv(t.split('!')[1], { u, v: vv }); } ok = eqv(res, W); }
    else if (q.code === 'hossz' && /Hossz a skalár/.test(q.kind)) { const f = ev(/szöge (.*?)\?/.exec(t)[1]), a1 = [len2.a, 0, 0], b1 = [len2.b * Math.cos(f), len2.b * Math.sin(f), 0]; ok = near(v[0], len(lcv(/a (.*?) vektor, ha/.exec(t)[1], { a: a1, b: b1 }))); }
    else if (q.code === 'hossz') ok = near(v[0], len(a || sub(P.B, P.A)));
    else if (q.code === 'egyseg') ok = near(len(v), 1) && near(dot(v, a), len(a));
    else if (q.code === 'skalar') { const e = /! ?(\(.*) = \?/.exec(t); if (!e) ok = near(v[0], dot(a, b)); else if (/\^/.test(e[1])) { const u = lcv(e[1].split('^')[0], m); ok = near(v[0], dot(u, u)); } else { const z = e[1].split('·'); ok = near(v[0], dot(lcv(z[0], m), lcv(z[1], m))); } }
    else if (q.code === 'skaldef') ok = near(v[0], len2.a * len2.b * Math.cos(ev(/φ = (.*?)!/.exec(t)[1])));
    else if (q.code === 'szog') { if (/egységvektorok/.test(t)) { const z = /ha (.*?) merőleges a következő vektorra: (.*?)\?/.exec(t), M = { a: [1, 0, 0], b: [Math.cos(v[0]), Math.sin(v[0]), 0] }; ok = Math.abs(dot(lcv(z[1], M), lcv(z[2], M))) < 1e-9; } else if (a) ok = Math.abs(Math.cos(v[0]) - dot(a, b) / len(a) / len(b)) < 1e-9 && v[0] >= 0 && v[0] <= Math.PI + 1e-9; else ok = near(Math.cos(v[0]) * len2.a * len2.b, ev(/a·b = (.*)$/.exec(t)[1])); }
    else if (q.code === 'meroleges') { const z = [...t.matchAll(/[ab] = \(([^()]*)\)/g)].map(x => x[1].split(';').map(y => ev(y.replace('x', '(' + v[0] + ')')))); ok = near(dot(z[0], z[1]), 0) && (!/pozitív/.test(t) || v[0] > 0); }
    else if (q.code === 'vetulet') { const pl = /merőleges összetevőt/.test(t) ? sub(a, v) : v; ok = cr(pl, b).every(x => near(x, 0)) && near(dot(sub(a, pl), b), 0); }
    else if (q.code === 'vektszor') { if (/bázis/.test(t)) { const z = [...t.split('!')[1].matchAll(/(-?\d*)([ijk])/g)].map(x => comb([x[1] === '' ? 1 : x[1] === '-' ? -1 : +x[1], E3['ijk'.indexOf(x[2])]])); ok = eqv(v, cr(z[0], z[1])); } else if (/valahányszorosa/.test(t)) { const M = { a: [1, 2, 5], b: [3, -1, 2] }, z = t.split('. ')[1].split('×'); const zz = t.slice(t.lastIndexOf('valahányszorosa.') + 16).split('×'); ok = eqv(comb([v[0], cr(M.a, M.b)]), cr(lcv(zz[0], M), lcv(zz[1], M))); } else if (/kocka/.test(t)) ok = near(len(v), len(a)) && near(len(a), len(b)) && near(dot(a, b), 0) && near(dot(v, a), 0) && near(dot(v, b), 0) && det(a, b, v) > 0; else ok = eqv(v, cr(a, b)); }
    else if (q.code === 'kettos') ok = eqv(v, /\(a × b\) × c/.test(t) ? cr(cr(a, b), c) : cr(a, cr(b, c)));
    else if (q.code === 'terulet') { if (/szögük/.test(t)) ok = near(v[0], len2.a * len2.b * Math.sin(ev(/szögük (.*?)\?/.exec(t)[1])) / (/háromszög/.test(t) ? 2 : 1)); else if (a) ok = near(v[0], Math.sqrt(dot(a, a) * dot(b, b) - dot(a, b) ** 2)); else { const x = len(sub(P.B, P.A)), y = len(sub(P.C, P.A)), z = len(sub(P.C, P.B)), s = (x + y + z) / 2, H = Math.sqrt(Math.max(0, s * (s - x) * (s - y) * (s - z))); ok = Math.abs(v[0] - (/magasság/.test(t) ? 2 * H / z : H)) < 1e-5; } }
    else if (q.code === 'vegyes') { if (F.choice) { const d = det(a, b, c); ok = F.choice.a === (d > 0 ? 'j' : d < 0 ? 'b' : 's'); } else if (/síkban/.test(t)) { const z = /c = \(([^()]*)\)/.exec(t)[1].split(';').map(y => ev(y.replace('x', '(' + v[0] + ')'))); ok = near(det(a, b, z), 0); } else ok = near(v[0], det(a, b, c)); }
    else if (q.code === 'terfogat') { const d = Math.abs(det(a, b, c)); ok = near(v[0], /magasság/.test(t) ? d / len(cr(a, b)) : /tetraéder/.test(t) ? d / 6 : d); }
    else throw Error('ismeretlen kód');
    ind++; if (!ok) fail('rossz eredmény ' + v, q);
  } catch (e) { fail('kivétel ' + e.message.slice(0, 150), q); }
}
console.log(count + ' feladat ellenőrizve, ebből ' + ind + ' független számolással; ' + bad + ' hiba.');
console.log('Feladattípusok: ' + Object.entries(seen).map(([k, s]) => k + ' (' + [...s].join('') + ')').join(', '));
if (process.argv[2] === 'pelda') for (const k in ex) console.log('\n' + k + '\n  ' + ex[k].join('\n  '));
process.exit(bad ? 1 : 0);
