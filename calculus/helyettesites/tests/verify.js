// node calculus/helyettesites/tests/verify.js
const { run, text, fn, D1 } = require('../../kozos/tests/util.js'), { der, same, integrand, claims, result } = require('../../kozos/tests/int.js');
/* független módszerbecslés a képlet szövegéből */
const method = t => { t = t.replace(/ /g, ''); const nr = /√\(x\)/.test(t); if (/^e\^\([^)]*x\)[·]?(sin|cos)x$/.test(t)) return 'cik'; if (nr && !/\/\(√\(x\)\)\)$/.test(t) && !/^\(\d+−√/.test(t)) return 'gyo'; if (/^\(\(x[+−]\d+\)\^\(2\)\)|^\(\(\(x[+−]\d+\)\^\(2\)\)\/\(x\)|tg\^\(2\)x$|^\(\(x\^\(2\)\)\/\(x\^\(2\)\+1\)\)$|^\(\d+−√\(x\)\)\^\(2\)$/.test(t)) return 'lin'; if (/^(e\^\(\d+x|\(\d+x[^)]*\)\^|\(\(1\)\/\((cos\^\(2\)\()?\d+x|cos\()/.test(t)) return 'bel'; if (/^x·e\^\(\d+x\)$|^x·sinx$|^x\^\(\d\)·lnx$|^lnx$|^arctgx$/.test(t)) return 'par'; return 'hel'; };
run(__dirname, q => {
  const S = q.steps, f = integrand(q); if (!claims(q)) return 'nincs ellenőrizhető sor';
  if (/^va/.test(q.code)) { const m = method(/^∫(.*) dx$/.exec(text(CA_disp(q)))[1]); return S[0].choice.a === m || 'módszer: ' + m; }
  if (/^uh/.test(q.code)) { const g = fn(/^u = (.*)$/.exec(text(S[0].eq))[1]), F = S[3].slots[0].val, w = S[2].slots[0].val; if (!der(g, S[1].slots[0].val)) return 'du/dx'; if (!same(f, x => w(g(x)) * S[1].slots[0].val(x))) return 'új integrandus'; if (!der(F, w)) return 'F(u)'; const bad = S[0].choice.opts.filter(o => o.id !== 'g').map(o => text(o.t.replace(/<\/?span class="m">/, ''))); if (new Set(S[0].choice.opts.map(o => o.t)).size !== S[0].choice.opts.length) return 'azonos válaszok'; }
  if (/^pk/.test(q.code)) { const [A, B] = S[0].slots.map(z => z.val), J = S[S.length - 2].slots[0].val; if (!der(J, x => A(x) * B(x))) return 'megmaradó integrál'; }
  if (/^xg/.test(q.code)) { const g = fn(/^x = (.*?), +dx = /.exec(text(S[0].eq))[1], 'u'), w = S[1].slots[0].val, d = S[0].slots[1].val; if (!same(g, S[0].slots[0].val, [.3, .8, 1.7, 2.2]) || ![.3, .8, 1.7].every(u => Math.abs(D1(g, u, 1e-4) - d(u)) < 1e-6 && Math.abs(f(g(u)) * d(u) - w(u)) < 1e-6)) return 'x = g(u)'; }
  return result(q);
}, 400);
function CA_disp(q) { return require('../../kozos/tests/util.js').disp(q); }
