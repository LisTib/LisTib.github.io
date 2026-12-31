// A függvényt váró válaszmezők ellenőrzése:  node calculus/kozos/tests/verify.js
const CA = require('../calc.js'), LA = require('../../../linalg/kozos/la.js');
let n = 0, bad = 0;
const t = (slot, raw, want) => { n++; const c = LA.check(slot, raw), got = c.ok ? 'ok' : c.info ? 'info' : 'rossz'; if (got !== want) { bad++; console.log('HIBA:', raw, '→', got, c.info || c.msg || '', '| várt:', want); } };
const V = (s, x, y) => { n++; const p = CA.parse(s), g = p.err || p.f(x); if (!(Math.abs(g - y) < 1e-9)) { bad++; console.log('HIBA:', s, '→', g, '| várt:', y); } };
const S = Math.sin, K = Math.cos, L = Math.log, E = Math.exp;
V('sin 2x', .7, S(1.4)); V('sin x cos x', .7, S(.7) * K(.7)); V('sin x·cos x', .7, S(.7) * K(.7)); V('sin(x)cos(x)', .7, S(.7) * K(.7));
V('sin^2 x', .7, S(.7) ** 2); V('sin²x', .7, S(.7) ** 2); V('sin(x)^2', .7, S(.7) ** 2); V('sin x^2', .7, S(.49)); V('3sin²(2x)', .7, 3 * S(1.4) ** 2);
V('ln x / x', .7, L(.7) / .7); V('ln|x|', -.7, L(.7)); V('e^(2x)', .7, E(1.4)); V('e^-x', .7, E(-.7)); V('e^x·x', .7, E(.7) * .7); V('xe^x', .7, E(.7) * .7);
V('-x^2', 3, -9); V('2^-1', 0, .5); V('x^3^2', 1.1, 1.1 ** 9); V('x⁻²', 2, .25); V('0,5x', 3, 1.5); V('√(x+1)', 3, 2); V('√x', 9, 3); V('2√3x', 1, 2 * Math.sqrt(3));
V('log2(x)', 8, 3); V('log_2(8)', 0, 3); V('lg(1000)', 0, 3); V('ch(x)', 1, Math.cosh(1)); V('arcctg(x)', 1, Math.PI / 4); V('1/cos^2(x)', .7, K(.7) ** -2); V('exp(x)', 1, Math.E); V('(x+1)(x-1)', 3, 8); V('|x-2|·3', 1, 3); V('5·3−2', 0, 13); V('3|x|', -2, 6); V('³√x', 8, 2); V('⁵√(3x+2)', 10, 2); V('2·³√x^2', 8, 8); V('³√(x)', -8, -2); V('1/(5·⁵√(x^4))', 1, .2);  V('|x||x-1|', -2, 6); V('2|x|^3/|x|', -2, 8); V('||x|-3|', 1, 2);
const d = CA.func('2x·cos(x)-x^2·sin(x)', '2x·cos(x)-x^2·sin(x)');
t(d, 'x(2cosx − x sinx)', 'ok'); t(d, '2x cos x - x² sin x', 'ok'); t(d, '2x·cos x + x²·sin x', 'rossz'); t(d, '-2x cos x + x^2 sin x', 'rossz'); t(d, '2x·cos(x', 'info'); t(d, 'y+1', 'info'); t(d, '', 'rossz');
const e = CA.func(x => 2 * E(2 * x), '2e^(2x)'); t(e, '2e^(2x)', 'ok'); t(e, '2e^2x', 'info'); t(e, '2(e^x)^2', 'ok'); t(e, 'e^(2x)', 'rossz');
const q = CA.func('1/(2√x)', '1/(2√x)', '', { dom: [0, 5] }); t(q, '1/2·x^(-1/2)', 'ok'); t(q, '1/2·x^-1/2', 'info'); t(q, '√x/(2x)', 'ok'); t(q, '1/2√x', 'rossz');
const tg = CA.func('1/cos²x', '1/cos²x'); t(tg, '1+tg²x', 'ok'); t(tg, 'tg²x', 'rossz');
const I = CA.prim('ln|x|', 'ln|x|+C'); t(I, 'ln|x|+C', 'ok'); t(I, 'ln|3x| + c', 'ok'); t(I, 'ln|x|', 'info'); t(I, 'ln x + C', 'rossz'); t(I, 'C·ln|x|', 'rossz'); t(I, '1/x+C', 'rossz'); t(I, 'ln|x|+C·x', 'rossz');
const J = CA.prim('sin²x/2', 'sin²x/2+C'); t(J, '-cos²(x)/2 + C', 'ok'); t(J, '-cos(2x)/4+C', 'ok'); t(J, 'cos(2x)/4+C', 'rossz');
const f = CA.func('3t^2', '3t^2', '', { v: 't' }); t(f, '3t²', 'ok'); t(f, '3x²', 'info');
const sm = CA.func('5^(x-9)', '5^(x-9)', '', { dom: [-1, 2] }); t(sm, '5^x/5^9', 'ok'); t(sm, '1,01·5^(x-9)', 'rossz'); t(sm, '0', 'rossz');
const inf = CA.lim(Infinity, '∞'); t(inf, '∞', 'ok'); t(inf, '+végtelen', 'ok'); t(inf, '-∞', 'rossz'); t(inf, '1000', 'rossz');
const m = CA.lim(1 / 3, '1/3'); t(m, '1/3', 'ok'); t(m, '0,33', 'info'); t(m, '∞', 'rossz'); t(m, 'x/3', 'rossz'); t(CA.lim(Math.E ** 2, 'e^2'), 'e^2', 'ok'); t(CA.lim('nincs', 'nincs'), 'nincs', 'ok'); t(CA.lim('nincs', 'nincs'), '0', 'rossz'); t(CA.lim(0, '0'), 'nincs', 'rossz');
const R = LA.R, ST = CA.SET, S1 = CA.set(ST.out(R(-1, 1, 3), 1)), S2 = CA.set(ST.minus(ST.ge(R(3)), R(13, 1, 4))), S3 = CA.set(ST.R()), S4 = CA.set(ST.minus(ST.R(), R(0))), S5 = CA.set(ST.closed(R(1), R(3)));
t(S1, '(−∞, −1/3) ∪ (1, +∞)', 'ok'); t(S1, ']-∞;-1/3[ U ]1;∞[', 'ok'); t(S1, '(1,∞)∪(-∞,-1/3)', 'ok'); t(S1, '(-∞,-1/3]∪(1,∞)', 'rossz'); t(S1, '[-∞,-1/3)∪(1,∞)', 'info'); t(S1, '(-1/3,1)', 'rossz'); t(S1, 'x>1', 'info'); t(S1, '(-∞;-0,33)∪(1;∞)', 'info');
t(S2, '[3,13/4)∪(13/4,∞)', 'ok'); t(S2, '[3;3,25)∪(3,25;∞)', 'ok'); t(S2, '[3,∞)', 'rossz'); t(S3, 'R', 'ok'); t(S3, '(-∞,∞)', 'ok'); t(S3, 'R\\{0}', 'rossz'); t(S3, '(-∞,1]∪(1,∞)', 'ok'); t(S3, '(-∞,1)∪(1,∞)', 'rossz');
t(S4, 'ℝ∖{0}', 'ok'); t(S4, '(-∞,0)u(0,∞)', 'ok'); t(S5, '[1,3]', 'ok'); t(S5, '[1;3[', 'rossz'); t(S5, '[3,1]', 'info'); t(S5, '1,3', 'info');
for (const s of [S1, S2, S3, S4, S5, d, e, q, tg, I, J, inf, m]) { t(s, s.show, 'ok'); n++; if (LA.check(s, '(' + s.show + ')+77x').ok) { bad++; console.log('HIBA: elfogad +77x', s.show); } }
console.log(n + ' próba, ' + bad + ' hiba'); process.exit(bad ? 1 : 0);
