// Integrálos altémák közös ellenőrzése: minden kiírt „∫ … → …” és „∫ … = … + C” állítást numerikus deriválással próbál ki.
const { text, strip, fn, disp, D1 } = require('./util.js'), fin = Number.isFinite, XS = Array.from({ length: 700 }, (_, i) => ((i * 263) % 700) * .0411 - 14.03);
/* F′ = f minden vizsgálható helyen (legalább négyen) */
const der = (F, f, xs = XS) => { let k = 0; for (const x of xs) { const h = 1e-4, y = D1(F, x, h), z = D1(F, x, 3 * h), w = f(x); if (![y, z, w].every(fin) || Math.abs(y - z) > 1e-6 * Math.max(1, Math.abs(y)) || Math.abs(w) > 1e12 || Math.abs(F(x)) > 1e12) continue; if (Math.abs(y - w) > 1e-5 * Math.max(1, Math.abs(w), Math.abs(F(x)))) return false; if (++k > 40) break; } return k > 3; };
const same = (f, g, xs = XS) => { let k = 0; for (const x of xs) { const a = f(x), b = g(x); if (!fin(a) || !fin(b) || Math.abs(a) > 1e12) continue; if (Math.abs(a - b) > 1e-7 * Math.max(1, Math.abs(a))) return false; if (++k > 40) break; } return k > 3; };
const integrand = q => { const t = text(disp(q)), m = /^∫(.*) dx$/.exec(t); if (!m) throw Error('nincs integrál: ' + t); return fn(m[1]); };
/* minden levezetéssor: ∫a dv → b, ∫a dx = b + C, ∫a dx = ∫b du */
function claims(q) {
  let n = 0, g = null; for (const s of q.steps) { const l = /u = (.*)! Fejezd/.exec(text(s.lbl.replace(/<span class="m">|/g, ''))); if (l) g = fn(l[1].replace(/<\/span>$/, '')); for (const row of s.rows ? s.rows.map(z => z.eq) : [s.eq || '']) { const whole = text(row); const u = /^u = (.*?)(, |$)/.exec(whole); if (u && !/ax/.test(whole)) { try { g = fn(u[1]); } catch (e) { g = null; } }
    for (const p of row.split(/,<br>|, &nbsp; |; &nbsp;/)) { const t = text(p); let m;
      if ((m = /^∫(.*) d([xu]) → (.*)$/.exec(t)) && !/fg/.test(m[1])) { n++; if (!der(fn(m[3], m[2]), fn(m[1], m[2]))) throw Error('hamis: ' + t); }
      else if ((m = /^∫(.*?) dx = ∫(.*) du$/.exec(t))) { n++; if (!g) throw Error('nincs u'); const a = fn(m[1]), b = fn(m[2], 'u'); if (!same(a, x => b(g(x)) * D1(g, x, 1e-4), XS.filter(x => fin(g(x)) && fin(g(x - .001)) && fin(g(x + .001))))) throw Error('hamis helyettesítés: ' + t); }
      else if ((m = /^∫(.*) dx = ([^∫]*) \+ C$/.exec(t))) { n++; if (!der(fn(m[2]), fn(m[1]))) throw Error('hamis: ' + t); } } } }
  return n; }
/* a feladat végeredménye: a mező és a kiírt válasz is primitív függvény */
const result = q => { const f = integrand(q), F = q.steps[q.steps.length - 1].slots[0].val; if (!der(F, f)) return 'a mező nem primitív függvény'; if (!der(fn(text(q.ans).replace(/ \+ C$/, '')), f)) return 'a kiírt eredmény hibás'; return true; };
module.exports = { der, same, integrand, claims, result };
