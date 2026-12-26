/*
 * Lineáris algebra – közös keret az altémák gyakorlóoldalaihoz.
 *
 * Egy altéma oldala csak a feladatait és a szabályait adja meg, a felületet ez a fájl építi fel:
 *   LA.page({ key, title, sub, types, make, rules, extra })
 *
 * Az oldal végén, a többi gyakorlóhoz hasonlóan: gamify.js + Gamify.init({ topic: 'la_...' }).
 *
 * Egy feladat (task):
 *   { code, kind, ask, fig?, steps: [...], solFig?, key }
 * Egy lépés (step):
 *   { lbl, line, slots: [...], hint, eq, note, quick?, say?(értékek) }     – kitöltendő mezők, a line-ban {0}, {1}, ...
 *     pair: true – két mező, amelyek sorrendje felcserélhető
 *   { lbl, choice: { opts: [{id, t}], a, why(id) }, hint, eq, note }       – választás
 * Mező (slot): { a: egész szám, lab, plain?, w? }  vagy  { chk(szöveg) -> {ok, msg, info}, show, lab, w }
 *   plain: csak kiszámolt szám jó; egyébként kifejezés is beírható (pl. 10!/(4!·3!)).
 */
const LA = (() => {
  'use strict';
  /* ===== Véletlen, számolás ===== */
  const r = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = a => a[r(0, a.length - 1)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const fact = n => { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; };
  const binom = (n, k) => { n = BigInt(n); k = BigInt(k); if (k < 0n || k > n) return 0n; let v = 1n; for (let i = 1n; i <= k; i++) v = v * (n - k + i) / i; return v; };

  /* ===== Kifejezések beolvasása: egész számok, + − · : ^ ! zárójel, „n alatt k” ===== */
  const bgcd = (a, b) => { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) [a, b] = [b, a % b]; return a; };
  const Q = (n, d) => { if (d === 0n) throw Error('0-val nem lehet osztani.'); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return { n: n / g, d: d / g }; };
  function parse(str) {
    const s = String(str).toLowerCase().replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/[:÷]/g, '/').replace(/\s+/g, '');
    let i = 0;
    const need = c => { if (s[i] !== c) throw Error('Hiányzik egy zárójel.'); i++; };
    const isInt = v => v.d === 1n;
    const cap = v => { if (v.n.toString().length > 1500) throw Error('Túl nagy szám.'); return v; };
    function expr() {
      const a = sum();
      if (!s.startsWith('alatt', i)) return a;
      i += 5; const b = sum();
      if (!isInt(a) || !isInt(b) || a.n < 0n || b.n < 0n || a.n > 300n) throw Error('Az „alatt” két oldalán nemnegatív egész szám álljon (legfeljebb 300).');
      return { n: binom(a.n, b.n), d: 1n };
    }
    function sum() {
      let a = term();
      while (s[i] === '+' || s[i] === '-') { const op = s[i++], b = term(); a = cap(Q(op === '+' ? a.n * b.d + b.n * a.d : a.n * b.d - b.n * a.d, a.d * b.d)); }
      return a;
    }
    function term() {
      let a = fac();
      while (s[i] === '*' || s[i] === '/') { const op = s[i++], b = fac(); a = cap(op === '*' ? Q(a.n * b.n, a.d * b.d) : Q(a.n * b.d, a.d * b.n)); }
      return a;
    }
    function fac() {
      if (s[i] === '-') { i++; const a = fac(); return { n: -a.n, d: a.d }; }
      if (s[i] === '+') { i++; return fac(); }
      const a = post();
      if (s[i] !== '^') return a;
      i++; const e = fac();
      if (!isInt(e) || e.n < 0n || e.n > 300n) throw Error('A kitevő 0 és 300 közötti egész legyen.');
      return cap({ n: a.n ** e.n, d: a.d ** e.n });
    }
    function post() {
      let a;
      if (s[i] === '(') { i++; a = expr(); need(')'); }
      else { const m = /^\d+/.exec(s.slice(i)); if (!m) throw Error('Ezt nem tudom értelmezni.'); if (m[0].length > 60) throw Error('Túl nagy szám.'); i += m[0].length; a = { n: BigInt(m[0]), d: 1n }; }
      while (s[i] === '!') { i++; if (!isInt(a) || a.n < 0n || a.n > 300n) throw Error('Faktoriális csak 0 és 300 közötti egész számból vehető itt.'); a = { n: fact(a.n), d: 1n }; }
      return a;
    }
    try {
      if (!s) return { empty: true };
      const v = expr();
      if (i < s.length) throw Error('Ezt nem tudom értelmezni: „' + s.slice(i, i + 8) + '”.');
      return { v, plain: /^[+-]?\d+$/.test(s) };
    } catch (e) { return { err: e instanceof RangeError ? 'Túl nagy szám.' : e.message }; }
  }
  /* Egy mező ellenőrzése: { ok, empty, info, msg, v } – info: nem számít hibának (pl. elgépelés) */
  function check(slot, raw) {
    if (!String(raw).trim()) return { ok: false, empty: true };
    if (slot.chk) return slot.chk(String(raw));
    const p = parse(raw);
    if (p.err) return { ok: false, info: p.err };
    const eq = p.v.d === 1n && p.v.n === BigInt(slot.a);
    if (eq && slot.plain && !p.plain) return { ok: false, info: 'Az érték jó, de most a kiszámolt számot írd be!' };
    return { ok: eq, v: p.v };
  }

  /* ===== Megjelenítés ===== */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* számok ezres tagolással, valódi mínuszjellel */
  const num = x => { const s = String(x), neg = s[0] === '-', a = neg ? s.slice(1) : s; return (neg ? '−' : '') + (a.length > 4 ? a.replace(/\B(?=(\d{3})+$)/g, '\u202f') : a); };
  const I = s => '<i>' + s + '</i>';
  const fr = (n, d) => '<span class="fr"><span class="nu">' + n + '</span><span class="de">' + d + '</span></span>';
  const bin = (n, k) => '<span class="bin"><span>' + n + '</span><span>' + k + '</span></span>';
  const mat = rows => '<span class="mat" style="grid-template-columns:repeat(' + rows[0].length + ',auto)">' + rows.map(R => R.map(c => '<span>' + c + '</span>').join('')).join('') + '</span>';
  /* névelő szám elé: az 1, az 5, az 5…, az 1000–1999 */
  const az = n => { const s = String(n); return (s[0] === '5' || (s[0] === '1' && s.length % 3 === 1)) ? 'az' : 'a'; };
  const fig = (svg, cap) => '<figure class="fig" style="margin-inline:0">' + svg + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
  const svg = (w, h, body, title) => '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(title || 'ábra') + '">' + body + '</svg>';

  /* a lépések levezetés-sorai */
  const rowsOf = task => task.steps.flatMap(s => (s.rows || (s.eq ? [{ eq: s.eq, note: s.note }] : [])).map(x => ({ ...x })));

  /* ===== Felület ===== */
  function page(cfg) {
    const $ = id => document.getElementById(id);
    const LEVELS = [{ id: 1, name: 'Könnyű' }, { id: 2, name: 'Közepes' }, { id: 3, name: 'Nehéz' }];
    const MODES = [{ id: 'step', name: 'Lépésenként' }, { id: 'quick', name: 'Csak eredmény' }];
    document.body.insertAdjacentHTML('afterbegin', `
<div class="wrap">
  <header class="top">
    <div class="brand"><p class="crumb">Lineáris algebra · felsőfokú anyag</p><h1>${cfg.title}</h1><p>${cfg.sub}</p></div>
    <div class="tally" aria-label="Összesítés">
      <div class="chip"><small>Streak</small><b id="tStreak">0</b></div>
      <div class="chip"><small>Hibátlan</small><b id="tTotal">0 / 0</b></div>
    </div>
  </header>
  <div class="layout">
    <nav class="topics" id="topics" aria-label="Feladattípusok"></nav>
    <section class="work">
      <div class="opts">
        <div class="seg" role="radiogroup" aria-label="Nehézség" id="levels"><span>Nehézség</span></div>
        <div class="seg" role="radiogroup" aria-label="Mód" id="modes"><span>Mód</span></div>
      </div>
      <article class="sheet" aria-labelledby="qKind">
        <p class="kind" id="qKind"></p>
        <div class="ask" id="qAsk"></div>
        <div id="qFig"></div>
        <div class="scroll"><div class="rows" id="rows"></div></div>
        <div class="opbox" id="panel"></div>
        <div class="keys" id="helpKeys" aria-label="Jelek beírása" style="margin-top:10px"></div>
        <div class="actions">
          <button class="btn" id="bHint" type="button">Segítség</button>
          <button class="btn" id="bReveal" type="button" hidden>Megoldás megmutatása</button>
          <button class="btn primary" id="bNext" type="button" hidden>Következő feladat</button>
        </div>
        <div class="fb" id="fb" role="status" aria-live="polite"></div>
        <div class="solution" id="sol" hidden><h3 id="solT">Levezetés</h3><div class="scroll"><div class="rows" id="solRows"></div></div><div id="solFig"></div></div>
      </article>
      <aside class="rule" id="rule" aria-label="Elmélet"></aside>
      <div class="foot"><span>A haladás ezen az eszközön, a böngészőben marad meg.</span>
        <button class="linkbtn" id="bReset" type="button">Eredmények törlése</button></div>
    </section>
  </div>
</div>`);
    const G = () => window.Gamify;
    const ids = cfg.types.map(t => t.id);
    let state = { topic: ids[0], level: 1, mode: 'step', streak: 0, stats: {} };
    let cur = null, prevKey = '', ui = null, lastInput = null;
    try {
      const s = JSON.parse(localStorage.getItem(cfg.key) || 'null');
      if (s && typeof s === 'object') {
        if (ids.includes(s.topic)) state.topic = s.topic;
        if ([1, 2, 3].includes(s.level)) state.level = s.level;
        if (s.mode === 'quick') state.mode = 'quick';
        if (Number.isFinite(s.streak)) state.streak = s.streak;
        if (s.stats && typeof s.stats === 'object') state.stats = s.stats;
      }
    } catch (e) { /* nincs mentett adat */ }
    const save = () => { try { localStorage.setItem(cfg.key, JSON.stringify(state)); } catch (e) { /* nem baj */ } };
    const stat = id => state.stats[id] || { ok: 0, done: 0 };
    const setFb = (cls, msg) => { $('fb').className = 'fb ' + cls; $('fb').innerHTML = msg; };

    function renderTopics() {
      $('topics').innerHTML = cfg.types.map(t => { const s = stat(t.id);
        return '<button type="button" class="topic" data-id="' + t.id + '" aria-pressed="' + (t.id === state.topic) + '"><span class="nm">' + t.name +
          '</span><span class="sc">' + s.ok + ' / ' + s.done + '</span><span class="fm">' + t.ex + '</span></button>'; }).join('');
    }
    function renderSeg(boxId, items, curId) {
      const box = $(boxId); box.querySelectorAll('.lv').forEach(n => n.remove());
      items.forEach(l => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lv'; b.dataset.id = l.id; b.textContent = l.name;
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(l.id === curId)); box.appendChild(b); });
    }
    const renderOpts = () => { renderSeg('levels', LEVELS, state.level); renderSeg('modes', MODES, state.mode); };
    function renderTally() {
      let ok = 0, done = 0; Object.values(state.stats).forEach(s => { ok += s.ok; done += s.done; });
      $('tStreak').textContent = state.streak + (state.streak >= 2 ? ' 🔥' : ''); $('tTotal').textContent = ok + ' / ' + done;
    }
    /* A szabály neve elárulná a típust: ha azt a feladat kérdezi, csak segítségkérés vagy a végeredmény után látszik */
    function renderRule() {
      const R = cfg.rules[cur.code], open = $('rule').querySelector('details');
      const isOpen = open && open.open, locked = cur.secret && !ui.finished && (state.mode === 'quick' ? !ui.hint : !ui.typed);
      $('rule').innerHTML = (locked ? '<h2>Melyik képlet kell?</h2><p>Gondold végig: minden elemet felhasználunk? Számít a sorrend? Szerepelhet egy elem többször?</p>'
        : '<h2>' + R.title + '</h2><div class="big">' + R.big + '</div><p>' + R.text + '</p><p class="ref">A jegyzetben: ' + R.ref + '</p>') +
        (cfg.extra ? '<details' + (isOpen ? ' open' : '') + '><summary>' + cfg.extra.title + '</summary><div class="scroll">' + cfg.extra.html + '</div></details>' : '');
    }
    function drawRows(box, rows, finished) {
      box.innerHTML = rows.map((x, i) => '<div class="eq' + (x.auto ? ' auto' : '') + (finished && i === rows.length - 1 ? ' fin' : '') + '">' + x.eq + '</div><div class="nt">' + (x.note || '') + '</div>').join('');
    }
    const steps = () => state.mode === 'step' ? cur.steps : cur.steps.filter(s => s.quick);
    const step = () => steps()[ui.i];

    function newTask() {
      cur = cfg.make(state.topic, state.level, prevKey); prevKey = cur.key;
      ui = { i: 0, errors: 0, finished: false, hint: false, typed: false, vals: {}, okd: {}, badOpts: [], rows: [] };
      if (G()) G().newTask();
      $('qKind').textContent = cur.kind; $('qAsk').innerHTML = cur.ask; $('qFig').innerHTML = cur.fig || '';
      $('bHint').hidden = false; $('bReveal').hidden = true; $('bNext').hidden = true; $('sol').hidden = true;
      setFb('', ''); renderRule(); renderStep();
    }
    const slotHtml = (s, i) => '<input class="slot ' + (s.w || '') + '" id="s' + i + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + esc(s.lab || 'válasz') + '">';
    function renderStep() {
      drawRows($('rows'), ui.rows, ui.finished);
      const P = $('panel'), S = step(); P.hidden = ui.finished;
      const K = $('helpKeys'); K.hidden = ui.finished || !S || !!S.choice;
      if (ui.finished) return;
      if (S.choice) {
        P.innerHTML = '<span class="lbl">' + S.lbl + '</span><div class="opts2">' + S.choice.opts.map(o => '<button type="button" class="opt" data-o="' + o.id + '">' + o.t + '</button>').join('') + '</div>';
        const f = P.querySelector('.opt'); if (ui.i > 0 && f) f.focus({ preventScroll: true });
        return;
      }
      P.innerHTML = '<span class="lbl">' + S.lbl + '</span><div class="mline' + (S.wrap ? ' wrapln' : '') + '">' +
        S.line.replace(/\{(\d+)\}/g, (_, i) => slotHtml(S.slots[i], i)) + '</div>' + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') +
        '<div class="keys"><button class="btn primary sm" id="bStep" type="button">Ellenőrzés</button></div>';
      const expr = S.slots.some(s => !s.plain && !s.chk), cyc = S.slots.some(s => s.chk);
      K.innerHTML = (expr ? ['−', '·', ':', '^', '!', '(', ')', ' alatt '] : cyc ? ['(', ')', ' '] : ['−'])
        .map(k => '<button type="button" class="key" data-k="' + k + '">' + (k === ' ' ? 'szóköz' : k.trim()) + '</button>').join('');
      S.slots.forEach((s, i) => { const el = $('s' + i);
        el.addEventListener('focus', () => { lastInput = el; });
        el.addEventListener('input', () => el.classList.remove('bad'));
        el.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault();
          const empty = S.slots.map((_, j) => $('s' + j)).find(x => x !== el && !x.readOnly && !x.value.trim());
          if (el.value.trim() && empty) empty.focus(); else checkStep(); }); });
      const first = $('s0'); if (first) { lastInput = first; first.focus({ preventScroll: true }); }
    }
    function wrong(msg) { ui.errors++; ui.hint = ui.hint || state.mode === 'quick'; renderRule(); setFb('bad', msg); if (ui.errors >= 2) $('bReveal').hidden = false; }
    function advance() {
      const S = step();
      if (S.choice) ui.typed = true;
      if (state.mode === 'step') ui.rows.push(...rowsOf({ steps: [S] }));
      ui.i++; ui.badOpts = []; renderRule();
      if (ui.i >= steps().length) finish(false); else renderStep();
    }
    function checkStep() {
      if (ui.finished) return;
      const S = step(), els = S.slots.map((_, i) => $('s' + i));
      let res = S.slots.map((s, i) => check(s, els[i].value));
      if (S.pair && !res.every(x => x.ok)) {                    // felcserélhető tényezők
        const sw = [check(S.slots[1], els[0].value), check(S.slots[0], els[1].value)];
        if (sw.filter(x => x.ok).length > res.filter(x => x.ok).length) res = sw;
      }
      const j = res.findIndex(x => x.empty); if (j >= 0) { setFb('info', S.slots.length > 1 ? 'Töltsd ki az összes mezőt!' : 'Írd be a választ!'); els[j].focus(); return; }
      const k = res.findIndex(x => x.info); if (k >= 0) { setFb('info', res[k].info); els[k].focus(); els[k].select(); return; }
      if (res.every(x => x.ok)) { setFb('', ''); advance(); return; }
      res.forEach((x, i) => { if (x.ok) { els[i].classList.add('ok'); els[i].readOnly = true; } else els[i].classList.add('bad'); });
      const b = res.findIndex(x => !x.ok); els[b].focus(); els[b].select();
      const vals = res.map(x => x.v && x.v.d === 1n ? x.v.n : null);
      wrong((S.say && S.say(vals, res)) || res[b].msg || (S.slots.length > 1 ? 'A pirossal jelölt mező még nem jó.' : 'Ez még nem jó.') + ' Ha elakadtál, kérj segítséget.');
    }
    function finish(revealed) {
      const credit = !revealed && ui.errors === 0; ui.finished = true;
      const s = stat(state.topic); state.stats[state.topic] = { ok: s.ok + (credit ? 1 : 0), done: s.done + 1 };
      state.streak = credit ? state.streak + 1 : 0; save(); renderTopics(); renderTally(); renderRule();
      if (G()) G().report({ task: cur.code, correct: credit });
      renderStep();
      $('bHint').hidden = true; $('bReveal').hidden = true; $('bNext').hidden = false;
      const quick = state.mode === 'quick';
      if (quick || cur.solFig) {
        $('sol').hidden = false; $('solT').textContent = quick ? 'Levezetés' : 'Ábra';
        drawRows($('solRows'), quick ? rowsOf(cur) : [], true); $('solFig').innerHTML = cur.solFig || '';
      }
      const ans = ' Az eredmény: <span class="m">' + cur.ans + '</span>';
      if (revealed) setFb('info', 'A megoldást a program mutatta meg.' + ans + ' Ez a feladat nem számít hibátlannak.');
      else setFb('ok', (credit ? 'Kész, hibátlanul!' : 'Kész!') + ans);
      $('bNext').focus({ preventScroll: true });
    }
    function reveal() {
      if (ui.finished) return;
      if (state.mode === 'step') cur.steps.slice(ui.i).forEach(S => ui.rows.push(...rowsOf({ steps: [S] }).map(x => ({ ...x, auto: true }))));
      finish(true);
    }

    $('panel').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || ui.finished) return;
      if (b.id === 'bStep') { checkStep(); return; }
      const S = step(); if (!b.dataset.o || !S.choice || b.classList.contains('bad')) return;
      if (b.dataset.o === String(S.choice.a)) { setFb('ok', S.choice.good || 'Így van!'); advance(); }
      else { b.classList.add('bad'); wrong(S.choice.why ? S.choice.why(b.dataset.o) : 'Nem ez az.'); }
    });
    $('helpKeys').addEventListener('pointerdown', e => { if (e.target.closest('.key')) e.preventDefault(); });
    $('helpKeys').addEventListener('click', e => {
      const b = e.target.closest('.key'); if (!b) return;
      const el = lastInput && document.body.contains(lastInput) && !lastInput.readOnly ? lastInput : document.querySelector('#panel .slot:not([readonly])');
      if (!el) return;
      el.setRangeText(b.dataset.k, el.selectionStart, el.selectionEnd, 'end'); el.classList.remove('bad'); el.focus();
    });
    $('topics').addEventListener('click', e => { const b = e.target.closest('.topic'); if (b) { state.topic = b.dataset.id; save(); renderTopics(); newTask(); } });
    $('levels').addEventListener('click', e => { const b = e.target.closest('.lv'); if (b) { state.level = Number(b.dataset.id); save(); renderOpts(); newTask(); } });
    $('modes').addEventListener('click', e => { const b = e.target.closest('.lv'); if (b) { state.mode = b.dataset.id; save(); renderOpts(); newTask(); } });
    $('bHint').addEventListener('click', () => { ui.hint = true; renderRule(); setFb('info', (state.mode === 'quick' && cur.hint) || step().hint || 'Nézd meg a szabályt a feladat alatt.'); });
    $('bReveal').addEventListener('click', reveal);
    $('bNext').addEventListener('click', newTask);
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && ui.finished && !e.target.closest('button, a, summary')) { e.preventDefault(); newTask(); } });
    let armed = null;
    $('bReset').addEventListener('click', () => { const b = $('bReset'), off = () => { clearTimeout(armed); armed = null; b.textContent = 'Eredmények törlése'; b.classList.remove('warn'); };
      if (!armed) { b.textContent = 'Biztosan törlöd? Kattints még egyszer.'; b.classList.add('warn'); armed = setTimeout(off, 4000); return; }
      off(); state.stats = {}; state.streak = 0; save(); renderTopics(); renderTally(); });
    renderTopics(); renderOpts(); renderTally(); newTask();
    window.__la = { get task() { return cur; }, get ui() { return ui; }, get step() { return step(); } };   // teszteléshez
  }
  return { r, pick, shuffle, range, fact, binom, parse, check, esc, num, I, fr, bin, mat, az, fig, svg, rowsOf, page };
})();
if (typeof module !== 'undefined') module.exports = LA;
