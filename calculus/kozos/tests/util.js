// Közös rész az altémák ellenőrzéséhez: a kiírt HTML-ből olvassa vissza a függvényeket, és minden feladaton általános próbát végez.
const fs = require('fs'), path = require('path');
global.LA = require('../../../linalg/kozos/la.js'); global.CA = require('../calc.js');
const strip = s => String(s).replace(/<!--.*?-->/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
/* képlet HTML-ből beírható szöveg: törtek, gyökök, kitevők */
function text(h) {
  let p; h = String(h).replace(/&nbsp;/g, ' ').replace(/\u202f/g, '').replace(/<i>(.*?)<\/i>/g, '$1');
  h = h.replace(/<span class="ig">∫<\/span>/g, '∫');
  do { p = h; h = h.replace(/<sup class="ix">(\d)<\/sup><span class="rt">√<span>((?:(?!<).)*)<\/span><\/span>/g, '($2)^(1/$1)').replace(/<sup>((?:(?!<).)*)<\/sup>/g, '^($1)').replace(/(?<!class="ix">\d<\/sup>)<span class="rt">√<span>((?:(?!<).)*)<\/span><\/span>/g, '√($1)').replace(/<span class="fr"><span class="nu">((?:(?!<).)*)<\/span><span class="de">((?:(?!<).)*)<\/span><\/span>/g, '(($1)/($2))').replace(/<sub>((?:(?!<).)*)<\/sub>/g, '_$1').replace(/<small class="il"><span>((?:(?!<).)*)<\/span><span>((?:(?!<).)*)<\/span><\/small>/g, '{$2;$1}').replace(/<span style="white-space:nowrap">((?:(?!<).)*)<\/span>/g, '$1'); } while (h !== p);
  return h.replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}
const fn = (s, v = 'x') => { const q = CA.parse(s, v); if (!q.f) throw Error('nem olvasható: ' + s + ' – ' + q.err); return q.f; };
const disp = q => { const m = [...q.ask.matchAll(/<span class="disp">(.*?)<\/span>$/gs)].pop(); return m && m[1]; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
function run(dir, check, N = 500, plain = /^(limszab|limpol|trsin|limrac|limgy)$/) {
  const html = fs.readFileSync(path.join(dir, '..', 'index.html'), 'utf8'), A = new Function('LA', 'CA', html.split('// ENGINE START')[1].split('// ENGINE END')[0] + ';return {TOPICS, makeTask};')(LA, CA);
  const rules = html.split('const RULES = {')[1].split('\n};')[0]; let n = 0, ind = 0, bad = 0; const seen = {}, cnt = {};
  const fail = (m, q) => { bad++; const k = (q ? q.code : '') + m.slice(0, 20); cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] < 3) console.log('HIBA:', q ? q.code + ' |' : '', m, q ? '| ' + strip(q.ask) + ' => ' + strip(q.ans) : ''); };
  for (const t of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < N; i++) {
    let q; try { q = A.makeTask(t.id, L, ''); } catch (e) { fail(t.id + L + ' ' + e.stack.slice(0, 200)); continue; } n++; (seen[q.code] = seen[q.code] || new Set()).add(L);
    if (!new RegExp('(^|[ ,{\\n])' + q.code + ': ').test(rules)) fail('nincs szabály', q);
    const all = JSON.stringify(q, (k, x) => typeof x === 'function' || k === 'val' ? undefined : x); if (/NaN|undefined|null|Infinity|\[object/.test(all)) fail('hibás szöveg ' + /.{30}(NaN|undefined|null|Infinity|\[object)/.exec(all)[0], q);
    if (/(^|[^\d,.])1(<i>|·<i>)|\+ −|− −|--|−0(?!,)|·1<|\+ 0(?!\d)/.test((q.ask + q.steps.map(s => s.eq).join('|')).replace(/ style=".*?"/g, '')) && !plain.test(q.code)) fail('csúnya kiírás ' + strip(q.steps.map(s => s.eq).join(' | ')).slice(0, 200), q);
    if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
    for (const s of q.steps) {
      if (!s.hint) fail('nincs segítség', q); if (!s.quickOnly && !s.eq) fail('nincs levezetéssor', q);
      if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); s.choice.why('x'); continue; }
      if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).sort((a, b) => a - b).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek', q);
      for (const z of s.slots) { if (!LA.check(z, z.show).ok) fail('jó választ elutasít: ' + z.show, q); if (LA.check(z, '(' + z.show + (z.kind === 'prim' ? ')+7·x' : ')+77')).ok) fail('rossz választ elfogad: ' + z.show, q); if (z.kind === 'prim' && (LA.check(z, z.show.replace(/\+C$/, '')).ok || !/\+C$/.test(z.show))) fail('a + C hiányát elfogadja: ' + z.show, q); if (z.kind === 'func') { const w = LA.check(z, '(' + z.show + ')·1,01'); if (w.ok && !(Math.abs(z.val(1.3)) < 1e-12)) fail('közeli rossz választ elfogad: ' + z.show, q); } }
      /* a levezetéssorban szereplő „= képlet” is legyen azonos a mező elvárt függvényével */
      if (s.eq && s.slots.length === 1 && s.slots[0].kind === 'func') { const v = s.slots[0].lab.includes('y-nal') ? 'y' : q.code === 'felpar' ? 'p' : 'x', last = text(s.eq).replace(/, +d[xu] = .*$/, '').split(/ = |: | ≤ | ≈ | → /).pop().replace(/^∫(?:\{[^}]*\})?(.*) du$/, '$1'); let ok = false; try { ok = LA.check(s.slots[0], last).ok || (/szorzat|tényező|a nevező$/.test(s.slots[0].lab) || q.code === 'trcos'); } catch (e) { ok = false; } if (!ok) fail('a levezetéssor eltér a mezőtől: ' + last + ' ≠ ' + s.slots[0].show + ' ' + v, q); }
    }
    try { const r = check(q, L); if (r === true) ind++; else fail(r || 'az eredmény nem egyezik', q); } catch (e) { fail('ellenőrző: ' + e.message, q); }
  }
  console.log(n + ' feladat, függetlenül ellenőrzött végeredmény: ' + ind + ', hibák: ' + bad); console.log(Object.entries(seen).map(([k, v]) => k + ' ' + [...v].join('')).join(', '));
  process.exit(bad ? 1 : 0);
}
/* a határérték jele a kiírásban: [hely szövege, a képlet többi része] */
const LM = /<span class="lm"><span>lim<\/span><small><i>x<\/i>→(.*?)<\/small><\/span>/, n_ = s => fn(text(s).replace(/−/g, '-'))(0);
/* f értéke tart-e v-hez a megadott pontsorozaton (v: szám, ±Infinity) */
const tends = (f, xs, v, eps = 1e-4) => { const y = xs.map(x => f(x)).filter(q => !Number.isNaN(q)); if (y.length < 2) return false; const l = y[y.length - 1], k = y[y.length - 2]; return v === Infinity ? l > 500 && l >= k : v === -Infinity ? l < -500 && l <= k : near(l, v, eps) || Math.abs(l - v) < eps; };
const at = (x0, s) => [1e-3, 1e-4, 1e-5].map(h => x0 + s * h), inf = s => [1e4, 1e5, 1e6].map(x => s * x);
const slot = a => typeof a === 'object' ? a.v : a;
/* numerikus derivált (n-edik is), a képletektől függetlenül */
const D1 = (f, x, h = 1e-3) => (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h);
const Dn = (f, x, n, h = .03) => { const d = k => { let s = 0, b = 1; for (let i = 0; i <= n; i++) { s += (i % 2 ? -1 : 1) * b * f(x + (n / 2 - i) * k); b = b * (n - i) / (i + 1); } return s / k ** n; }; return (4 * d(h) - d(2 * h)) / 3; };
/* g a f deriváltja-e: legalább négy értelmes helyen egyezik, és sehol sem tér el */
const PTS = Array.from({ length: 130 }, (_, i) => -9.013 + i * .1397);
const isDer = (f, g, n = 1, tol = 1e-5) => { let k = 0; for (const x of PTS) { const y = n === 1 ? D1(f, x) : Dn(f, x, n), z = n === 1 ? D1(f, x, 5e-4) : Dn(f, x, n, .02), w = g(x); if (![y, z, w].every(Number.isFinite) || Math.abs(y) > 1e6 || Math.abs(f(x)) > 1e7 || !near(y, z, tol / 3)) continue; if (Math.abs(y - w) > tol * Math.max(1, Math.abs(y), Math.abs(f(x)))) return false; k++; } return k > 3; };
module.exports = { D1, Dn, isDer, PTS, LM, n_, tends, at, inf, run, text, strip, fn, disp, near };
