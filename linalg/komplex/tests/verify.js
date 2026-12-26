// A 2. altéma ellenőrzése. A kiírt feladatszöveget független komplex aritmetikával újraszámoljuk
// (a feladatgenerátortól külön), és összevetjük a mezők helyes válaszával.
const fs = require('fs'), path = require('path'), LA = require('../../kozos/la.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const A = new Function('LA', html.split('// ENGINE START')[1].split('// ENGINE END')[0] + ';return {TOPICS, makeTask};')(LA);
let bad = 0; const strip = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#8202;/g, ' ').replace(/\s+/g, ' ').trim();
const fail = (m, q) => { if (bad++ < 25) console.log('HIBA:', m, q ? '| ' + strip(q.ask) + ' => ' + strip(q.ans) : ''); };
/* HTML -> beírható kifejezés */
const expr = h => { let p; h = h.replace(/&nbsp;|&#8202;|\u202f/g, ''); h = h.replace(/<span class="rt">√<span>(.*?)<\/span><\/span>/g, '√($1)');
  do { p = h; h = h.replace(/<span class="fr"><span class="nu">((?:(?!<span).)*?)<\/span><span class="de">((?:(?!<span).)*?)<\/span><\/span>/g, '(($1)/($2))'); } while (h !== p);
  return h.replace(/<sup>(.*?)<\/sup>/g, '^($1)').replace(/<[^>]+>/g, '').replace(/\s+/g, ''); };
const ev = h => { let e = typeof h === 'string' && /</.test(h) ? expr(h) : String(h).replace(/\s|\u202f/g, '');
  e = e.replace(/cos(.+?)\+i·sin\1/g, (_, a) => { const u = LA.parseC(a).z.re; return '(' + Math.cos(u).toFixed(15) + '+(' + Math.sin(u).toFixed(15) + ')·i)'; });
  const r = LA.parseC(e); if (r.err) throw Error(e + ': ' + r.err); return r.z; };
const eq = (a, b, t = 1e-7) => Math.hypot(a.re - b.re, a.im - b.im) <= t * Math.max(1, Math.hypot(b.re, b.im));
const mul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }), pow = (a, n) => { let z = { re: 1, im: 0 }; for (let i = 0; i < n; i++) z = mul(z, a); return z; };
const pol = (r, f) => ({ re: r * Math.cos(f), im: r * Math.sin(f) }), abs = z => Math.hypot(z.re, z.im), sub = (h, m) => expr(h).replace(/−/g, '-').replace(/(\d|\))(?=[xyab])/g, '$1*').replace(/[xyab]/g, c => '(' + m[c] + ')');
/* mezőellenőrző */
for (const [s, x, y] of [['3-2i', 3, -2], ['-1/2+√3/2·i', -.5, Math.sqrt(3) / 2], ['i', 0, 1], ['2√3+2i', 2 * Math.sqrt(3), 2], ['(−23−41i)/65', -23 / 65, -41 / 65], ['i√3', 0, Math.sqrt(3)], ['0,5i', 0, .5], ['5', 5, 0], ['2i+3', 3, 2], ['√3/2i', 0, Math.sqrt(3) / 2]]) if (!LA.cplx(x, y, s).chk(s).ok) fail('komplex mező: ' + s);
for (const s of ['(1+2i)(3-i)', '(1+2i)^2', 'i^3', '(3-5i)/(4+7i)', '1/(2+i)', '1/i', '3+', '√(-4)']) { const p = LA.cplx(5, 5, '').chk(s); if (p.ok || !p.info) fail('kiszámolatlan alakot nem jelez: ' + s); }
for (const [s, v, ok] of [['3π/4', .75 * Math.PI, 1], ['135°', .75 * Math.PI, 1], ['-5π/4', .75 * Math.PI, 1], ['495°', .75 * Math.PI, 1], ['3/4·π', .75 * Math.PI, 1], ['3pi/4', .75 * Math.PI, 1], ['135', .75 * Math.PI, 0], ['π/4', .75 * Math.PI, 0], ['0', 0, 1], ['2π', 0, 1], ['2,356', .75 * Math.PI, 0]]) if (LA.angle(v, '').chk(s).ok !== !!ok) fail('szögmező: ' + s);
if (LA.real(Math.SQRT2, '').chk('1,414').info === undefined) fail('közelítés jelzése');

let count = 0, ind = 0; const seen = {}, ex = {};
const slotV = s => s.kind === 'cplx' ? { re: s.val[0], im: s.val[1] } : { re: s.val, im: 0 };
for (const T of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 700; i++) {
  let q; try { q = A.makeTask(T.id, L, ''); } catch (e) { fail(T.id + L + ' ' + e.stack.slice(0, 200)); continue; } count++; (seen[q.code] = seen[q.code] || new Set()).add(L); if (i < 3) (ex[T.id + L] = ex[T.id + L] || []).push(strip(q.ask) + '  =>  ' + strip(q.ans));
  const all = JSON.stringify(q, (_, x) => typeof x === 'function' ? undefined : x); if (/undefined|NaN|\[object|Infinity|:null|a\(z\)|\+ −|− −|·−/.test(strip(all))) fail('hibás szöveg: ' + (strip(all).match(/.{40}(undefined|NaN|\[object|Infinity|:null|a\(z\)|\+ −|− −|·−).{20}/) || [''])[0], q);
  if (q.steps.filter(s => s.quick).length !== 1) fail('végeredmény-lépések száma', q);
  for (const s of q.steps) { if (!s.hint) fail('nincs segítség', q); if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); continue; } if (s.pt) { if (Math.abs(s.pt.x) > s.pt.plane.R || Math.abs(s.pt.y) > s.pt.plane.R) fail('pont a síkon kívül', q); continue; }
    if ([...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).join() !== s.slots.map((_, j) => j).join()) fail('mezők és helyek', q);
    for (const z of s.slots) { const c = LA.check(z, z.show); if (!c.ok) fail('a jó választ elutasítja: ' + z.show + ' ' + JSON.stringify(c), q); if (LA.check(z, '(' + z.show.replace('*i', '') + ')+7').ok) fail('rossz választ elfogad ' + z.show, q);
      if (z.kind !== 'cplx' && Math.abs(ev(z.show).re - z.val) > 1e-9) fail('mutatott érték', q); }
    if (s.say) s.say([null, null], [{ x: 99 }, { x: 98 }]); }
  const F = q.steps.find(s => s.quick), v = F.slots ? F.slots.map(slotV) : [{ re: F.pt.x, im: F.pt.y }], dm = (/<span class="disp">(.*)<\/span>$/.exec(q.ask) || [])[1], t = strip(q.ask); ind++;
  try {
    const kiertek = h => ev(h.replace(/&nbsp;/g, ''));
    if (q.code === 'ossz' || q.code === 'szorz' || q.code === 'alap' || q.code === 'masodf') {
      if (/Végezd el a műveletet|Számítsd ki/.test(t)) { if (!eq(kiertek(dm), v[0])) fail('művelet', q); }
      else if (/gyökvonást/.test(t)) { if (-(v[0].re ** 2) !== Number(expr(dm).match(/−(\d+)/)[1]) * -1) fail('gyök', q); }
      else if (/konjugált/.test(t)) { const z = kiertek(dm.split('=')[1]); if (!eq({ re: z.re, im: -z.im }, v[0])) fail('konjugált', q); }
      else if (/valós számokat/.test(t)) { const m = /ismeret|x/.test(expr(dm)) ? { x: v[0].re, y: v[1].re } : { a: v[0].re, b: v[1].re }; const [l, rr] = dm.split(' = '); const f = h => LA.parseC(sub(h, m)).z; if (!eq(f(l), f(rr))) fail('egyenlőség', q); }
      else if (/Milyen/.test(t)) { const xs = /Milyen x/.test(t); let z; for (const o of [1.7, -2.3]) { z = LA.parseC(sub(dm, xs ? { x: v[0].re, y: o } : { x: o, y: v[0].re })).z; if (Math.abs(/tisztán/.test(t) ? z.re : z.im) > 1e-9) fail('feltétel', q); } }
      else if (/két gyöke/.test(t)) { const [p, r] = q.ask.split('két gyöke')[1].split('. Mennyi')[0].split(' és ').map(ev); for (const x of [p, r]) { const y = mul(x, x), s = mul(v[0], x); if (!eq({ re: y.re - s.re + v[1].re, im: y.im - s.im + v[1].im }, { re: 0, im: 0 })) fail('Viète', q); } }
      else if (/Oldd meg/.test(t)) { const one = F.slots.length === 1; for (const g of [1, -1]) { const x = one ? { re: 0, im: g * v[0].re } : { re: v[0].re, im: g * v[1].re }; const z = LA.parseC(expr(dm).split('=')[0].replace(/−/g, '-').replace(/x/g, '(' + x.re.toFixed(14) + '+(' + x.im.toFixed(14) + ')*i)')).z; if (!eq(z, { re: 0, im: 0 }, 1e-6)) fail('nem gyök', q); } }
      else fail('nem ellenőrzött', q);
    } else if (q.code === 'ihat') { const m = expr(dm).match(/i\^\((\d+)\)$/); const n = +m[1]; let z = { re: 0, im: 0 }; if (/…/.test(t)) for (let k = 0; k <= n; k++) { const y = pow({ re: 0, im: 1 }, k); z.re += y.re; z.im += y.im; } else z = pow({ re: 0, im: 1 }, n); if (!eq(z, v[0])) fail('i hatvány', q); }
    else if (q.code === 'oszt') { if (!eq(ev(dm), v[0])) fail('hányados', q); }
    else if (q.code === 'absz') { const e = expr(dm).replace(/^z=/, '').replace(/\|/g, ''); if (Math.abs(abs(ev(e)) - v[0].re) > 1e-9) fail('abszolút érték', q); }
    else if (q.code === 'trig') { if (!eq(pol(v[0].re, v[1].re), ev(expr(dm).replace(/^z=/, '')))) fail('trigonometrikus alak', q); if (!eq(ev(expr(q.ans).replace(/^z=/, '')), pol(v[0].re, v[1].re))) fail('kiírt alak', q); }
    else if (q.code === 'kanon') { if (!eq(ev(expr(dm).replace(/^z=/, '')), v[0])) fail('kanonikus alak', q); }
    else if (q.code === 'trigm') { const p = expr(dm).split(/,(?=w=)/), z = ev(p[0].replace(/^z=/, '')), res = pol(v[0].re, v[1].re); let w; if (p[1]) { const y = ev(p[1].replace(/^w=/, '')); if (/Szorzás/.test(q.kind)) w = mul(z, y); else { const n = y.re ** 2 + y.im ** 2; w = mul(z, { re: y.re / n, im: -y.im / n }); } } else w = pow(z, +q.ask.match(/<sup>(\d+)<\/sup>/)[1]); if (!eq(w, res)) fail('trigonometrikus művelet', q); }
    else if (q.code === 'moivre') { const m = /^(.*)\^\((\d+)\)$/.exec(expr(dm)); if (!eq(pow(ev(m[1]), +m[2]), v[0])) fail('hatvány', q); }
    else if (q.code === 'gyokv') { const m = /^x\^\((\d+)\)=(.*)$/.exec(expr(dm)), w = ev(m[2]), n = +m[1], ro = Math.pow(abs(w), 1 / n); if (v.length !== n || new Set(v.map(a => a.re.toFixed(6))).size !== n) fail('gyökök száma', q); v.forEach(a => { if (!eq(pow(pol(ro, a.re), n), w)) fail('nem gyök', q); }); }
    else if (q.code === 'negyz') { const w = ev(expr(dm).split('=')[1]); if (!eq(mul(v[0], v[0]), w)) fail('négyzetgyök', q); }
    else if (q.code === 'sokszog') { const z = ev(/<span class="m">(.*?)<\/span>\. /.exec(q.ask)[1]), n = /háromszög/.test(t) ? 3 : /négyzet/.test(t) ? 4 : 6; v.forEach((c, j) => { const e = mul(z, pol(1, 2 * Math.PI * (j + 1) / n)); if (!eq(c, e)) fail('csúcs', q); }); }
    else if (q.code === 'sik') { ind--; const st = q.steps[0]; if (st.kind) fail('?'); const m = q.fig && [...q.fig.matchAll(/<circle style[^>]*cx="([\d.]+)" cy="([\d.]+)"|14?d="M([\d.]+) ([\d.]+)L/g)].map(x => ({ re: Math.round(((x[1] || x[3]) - 152) / 130 * 6), im: Math.round((152 - (x[2] || x[4])) / 130 * 6) }));
      if (/Melyik komplex/.test(t)) { ind++; if (!eq(m[0], v[0])) fail('ábra', q); } else if (/Jelöld be a számsíkon a számot/.test(t)) { ind++; if (!eq(ev(expr(dm).replace(/^z=/, '')), v[0])) fail('pont', q); }
      else if (/téglalap/.test(t)) { ind++; const z = ev(/<span class="m">(.*?)<\/span>\. M/.exec(q.ask)[1]); if (v.some(c => Math.abs(c.re) !== Math.abs(z.re) || Math.abs(c.im) !== Math.abs(z.im) || eq(c, z)) || new Set(v.map(c => c.re + ',' + c.im)).size !== 3) fail('téglalap', q); }
      else { const s0 = q.steps[0].slots; if (!s0) fail('sík', q); } }
    else fail('ismeretlen kód ' + q.code, q);
  } catch (e) { fail('kivétel ' + e.message.slice(0, 160), q); }
}
console.log(count + ' feladat ellenőrizve, ebből ' + ind + ' független számolással; ' + bad + ' hiba.');
console.log('Feladattípusok: ' + Object.entries(seen).map(([k, s]) => k + ' (' + [...s].join('') + ')').join(', '));
if (process.argv[2] === 'pelda') for (const k in ex) console.log('\n' + k + '\n  ' + ex[k].join('\n  '));
process.exit(bad ? 1 : 0);
