/* sim-ui.js — wires ShiftAdd (engine) and Datapath (diagram) to the simulation page. */
(function () {
  'use strict';
  var E = window.ShiftAdd;
  var $ = function (id) { return document.getElementById(id); };

  var n = 4, fmt = 'dec';
  var history = [];            // every state so far; last = current
  var dp = null;               // datapath diagram for the current n
  var timer = null;

  var el = {
    stage: $('stage'), M: $('M'), Q: $('Q'), err: $('err'), nSeg: $('nSeg'), fmtSeg: $('fmtSeg'),
    what: $('what'), prog: $('prog'), adds: $('sAdds'), shifts: $('sShifts'), step: $('sStep'),
    micro: $('micro'), cyc: $('cycle'), run: $('run'), back: $('back'), reset: $('reset'),
    speed: $('speed'), csv: $('csv'), body: document.querySelector('#trace tbody'),
    result: $('result'), hint: $('editHint'), chips: $('chips')
  };

  var PRESETS = [
    { n: 4, M: 13, Q: 11 }, { n: 4, M: 15, Q: 15 }, { n: 4, M: 9, Q: 6 },
    { n: 6, M: 45, Q: 27 }, { n: 8, M: 200, Q: 173 }, { n: 5, M: 21, Q: 0 }
  ];

  /* ---------- input handling ---------- */
  function parse(text, f) {
    var t = String(text).trim().replace(/^0b/i, '');
    if (t === '') return NaN;
    if (f === 'bin') return /^[01]+$/.test(t) ? parseInt(t, 2) : NaN;
    return /^\d+$/.test(t) ? parseInt(t, 10) : NaN;
  }
  function fmtVal(v) { return fmt === 'bin' ? E.toBin(v, n) : String(v); }
  function setFields(M, Q) { el.M.value = fmtVal(M); el.Q.value = fmtVal(Q); }

  function showError(msg, fields) {
    el.err.textContent = msg || '';
    [el.M, el.Q].forEach(function (f) { f.classList.remove('invalid'); f.removeAttribute('aria-invalid'); });
    (fields || []).forEach(function (f) { f.classList.add('invalid'); f.setAttribute('aria-invalid', 'true'); });
  }

  function buildDatapath() {
    dp = Datapath.create(el.stage, n, { onToggle: toggleBit });
  }

  function load() {
    stop();
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt);
    var bad = [];
    if (isNaN(M)) bad.push(el.M);
    if (isNaN(Q)) bad.push(el.Q);
    if (bad.length) {
      showError('Enter ' + (fmt === 'bin' ? 'binary digits (0 and 1 only)' : 'whole decimal numbers') + ' in the highlighted field' + (bad.length > 1 ? 's' : '') + '.', bad);
      return false;
    }
    var msg = E.validate(n, M, Q), max = Math.pow(2, n) - 1;
    if (msg) {
      showError(msg, [M > max ? el.M : null, Q > max ? el.Q : null].filter(Boolean));
      return false;
    }
    showError('');
    history = [E.init(n, M, Q)];
    render(true);
    return true;
  }

  function setN(newN, keepValues) {
    stop();
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt), max = Math.pow(2, newN) - 1;
    n = newN;
    [].forEach.call(el.nSeg.children, function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n)); });
    if (keepValues !== false) {                       // fit existing values to the new width
      M = isNaN(M) ? 0 : Math.min(M, max); Q = isNaN(Q) ? 0 : Math.min(Q, max);
      setFields(M, Q);
    }
    buildDatapath();
    load();
  }

  function setFmt(f) {
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt);
    fmt = f;
    [].forEach.call(el.fmtSeg.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.fmt === fmt)); });
    if (!isNaN(M) && !isNaN(Q)) setFields(M, Q);
  }

  function toggleBit(reg, bit) {
    if (history.length > 1) return;
    var s = history[0], M = s.M, Q = s.Q;
    if (reg === 'M') M ^= (1 << bit); else Q ^= (1 << bit);
    setFields(M, Q); showError('');
    history = [E.init(n, M, Q)];
    render(true);
  }

  function applyPreset(p) {
    if (p.n !== n) { el.M.value = '0'; el.Q.value = '0'; n = p.n; }
    [].forEach.call(el.nSeg.children, function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n)); });
    setFields(p.M, p.Q);
    buildDatapath();
    load();
  }

  /* ---------- stepping ---------- */
  function cur() { return history[history.length - 1]; }
  function advance(oneMicro) {
    var s = cur();
    if (!s || s.phase === 'done') return false;
    (oneMicro ? [E.step(s)] : E.stepCycle(s)).forEach(function (x) { history.push(x); });
    render(false);
    return cur().phase !== 'done';
  }
  function back() { stop(); if (history.length > 1) { history.pop(); render(true); } }
  function reset() { stop(); if (history.length > 1) { history = [history[0]]; render(true); } }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } el.run.textContent = '▶ Play'; }
  function toggleRun() {
    if (timer) { stop(); return; }
    if (cur().phase === 'done') { history = [history[0]]; render(true); }
    el.run.textContent = '⏸ Pause';
    (function tick() {
      var more = advance(true);
      if (more) timer = setTimeout(tick, 1250 - parseInt(el.speed.value, 10) * 110);
      else stop();
    })();
  }

  /* ---------- narration ---------- */
  function narrate(s, prev) {
    var b = E.toBin;
    var tag = function (k, t) { return '<span class="tag ' + k + '">' + t + '</span>'; };
    var eq = function (t) { return '<span class="eq">' + t + '</span>'; };
    var small = function (t) { return t ? '<small>' + t + '</small>' : ''; };
    var nextHint = '';
    if (s.phase === 'add') {
      nextHint = (s.Q & 1)
        ? 'Predict: ' + eq('Q₀ = 1') + ' so the next step will <b>add M to A</b>.'
        : 'Predict: ' + eq('Q₀ = 0') + ' so the next step will <b>skip</b> the addition.';
    } else if (s.phase === 'shift') {
      nextHint = 'Next: shift C, A and Q right by one place.';
    }
    switch (s.action) {
      case 'init':
        return tag('init', 'READY') + 'Registers loaded: A = ' + eq(b(0, s.n)) + ', C = ' + eq('0') + ', counter SC = ' + eq(s.n) + '.' + small(nextHint);
      case 'add':
        return tag('add', 'ADD') + 'Q₀ was 1, so M is added to A: ' + eq(b(prev.A, s.n) + ' + ' + b(s.M, s.n) + ' = ' + b(s.sum, s.n + 1)) +
          small('The extra left bit (' + s.C + ') goes into C and the low ' + s.n + ' bits go into A. ' + nextHint);
      case 'skip':
        return tag('skip', 'SKIP') + 'Q₀ was 0, so nothing is added. A and C stay unchanged.' + small(nextHint);
      case 'shift':
        return tag('shift', 'SHIFT') + 'C, A and Q moved one place right: C → top of A, last bit of A → top of Q. Counter SC is now ' + eq(s.SC) + '.' +
          small(s.phase === 'done' ? 'SC reached 0, so the multiplication is finished. The product is in A,Q.' : nextHint);
    }
    return '';
  }

  /* ---------- rendering ---------- */
  function renderTable() {
    var n0 = history[0].n, rows = '';
    history.forEach(function (s, i) {
      var isCur = i === history.length - 1, cls = [];
      var cycle, q0, op;
      if (s.action === 'init') { cycle = '–'; q0 = ''; op = '<span class="tag init">LOAD</span>'; cls.push('cyc'); }
      else if (s.action === 'shift') { cycle = '↳'; q0 = ''; op = '<span class="tag shift">SHIFT</span> right'; cls.push('sub'); }
      else { cycle = s.cycle; q0 = s.q0; op = '<span class="tag ' + s.action + '">' + s.action.toUpperCase() + '</span> ' + (s.action === 'add' ? 'C,A ← A + M' : 'no addition'); cls.push('cyc'); }
      if (isCur) cls.push('cur');
      if (isCur && s.phase === 'done') cls.push('final');
      var dim = function (v) { return v === '' ? '<td class="empty">·</td>' : '<td class="mono">' + v + '</td>'; };
      rows += '<tr class="' + cls.join(' ') + '"><td class="mono">' + cycle + '</td>' + dim(q0) + '<td>' + op + '</td>' +
        '<td class="mono">' + s.C + '</td><td class="bits">' + E.toBin(s.A, n0) + '</td><td class="bits">' + E.toBin(s.Q, n0) + '</td><td class="mono">' + s.SC + '</td></tr>';
    });
    el.body.innerHTML = rows;
    var wrap = el.body.closest('.tracewrap'), last = el.body.lastElementChild;
    if (wrap && last) wrap.scrollTop = Math.max(0, last.offsetTop - wrap.clientHeight + last.offsetHeight + 40);
  }

  function highlightFlow(s) {
    var on = {};
    if (s.phase === 'done') on.done = on.test = true;
    else if (s.action === 'init') on.init = true;
    else if (s.phase === 'shift') { on.dec = true; on[s.action] = true; }
    else if (s.action === 'shift') on.test = true;
    document.querySelectorAll('#flow .fnode').forEach(function (x) { x.classList.toggle('on', !!on[x.dataset.n]); });
  }

  function render(fresh) {
    var s = cur(), prev = history.length > 1 ? history[history.length - 2] : null;
    dp.update(s, fresh ? null : prev);
    dp.setEditable(history.length === 1);
    el.hint.style.visibility = history.length === 1 ? 'visible' : 'hidden';
    el.what.innerHTML = narrate(s, prev);
    el.adds.textContent = s.adds; el.shifts.textContent = s.shifts;
    el.step.textContent = (history.length - 1) + '/' + (2 * s.n);
    el.prog.style.width = ((history.length - 1) / (2 * s.n) * 100) + '%';
    renderTable();
    highlightFlow(s);

    var done = s.phase === 'done';
    el.micro.disabled = el.cyc.disabled = done;
    el.back.disabled = el.reset.disabled = history.length <= 1;
    el.csv.disabled = history.length <= 1;
    el.result.classList.toggle('show', done);
    if (done) showResult(s);
  }

  function showResult(s) {
    var q0 = history[0].Q, p = E.product(s), exp = s.M * q0, ok = p === exp;   // s.Q now holds the product's low half
    $('pA').textContent = E.toBin(s.A, s.n); $('pQ').textContent = E.toBin(s.Q, s.n);
    $('pDec').textContent = p;
    $('check').textContent = s.M + ' × ' + q0 + ' = ' + exp;
    var v = $('verdict');
    v.textContent = ok ? '✓ Matches M × Q' : '✗ Does not match'; v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    el.result.classList.toggle('bad', !ok);
    var ones = E.popcount(q0);
    $('insight').innerHTML = 'Q = <span class="mono">' + E.toBin(q0, s.n) + '</span> has <b>' + ones + '</b> one-bit' + (ones === 1 ? '' : 's') +
      ', so M was added <b>' + s.adds + '</b> time' + (s.adds === 1 ? '' : 's') + '. The shift always happens <b>n = ' + s.n + '</b> times, here ' + s.shifts + '.';
  }

  function exportCsv() {
    var n0 = history[0].n, lines = ['cycle,Q0,operation,C,A,Q,SC'];
    history.forEach(function (s) {
      lines.push([s.action === 'init' ? 0 : s.cycle, s.action === 'add' || s.action === 'skip' ? s.q0 : '', s.action, s.C,
        E.toBin(s.A, n0), E.toBin(s.Q, n0), s.SC].join(','));
    });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
    a.download = 'shift-add-trace.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function randomise() {
    var max = Math.pow(2, n);
    setFields(Math.floor(Math.random() * max), Math.floor(Math.random() * max));
    load();
  }

  /* ---------- wiring ---------- */
  for (var k = E.MIN_N; k <= E.MAX_N; k++) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = k; b.dataset.n = k; b.setAttribute('aria-pressed', String(k === n));
    el.nSeg.appendChild(b);
  }
  el.nSeg.addEventListener('click', function (e) { var t = e.target.closest('button'); if (t) setN(Number(t.dataset.n)); });
  el.fmtSeg.addEventListener('click', function (e) { var t = e.target.closest('button'); if (t) setFmt(t.dataset.fmt); });
  PRESETS.forEach(function (p) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'chip'; c.textContent = p.M + ' × ' + p.Q + (p.n !== 4 ? '  (n=' + p.n + ')' : '');
    c.addEventListener('click', function () { applyPreset(p); });
    el.chips.appendChild(c);
  });

  function showView(which) {
    var dpView = which === 'dp';
    $('stage').hidden = !dpView; $('flowview').hidden = dpView;
    $('tab-dp').setAttribute('aria-selected', String(dpView)); $('tab-fl').setAttribute('aria-selected', String(!dpView));
  }
  $('tab-dp').addEventListener('click', function () { showView('dp'); });
  $('tab-fl').addEventListener('click', function () { showView('fl'); });

  $('load').addEventListener('click', load);
  $('rand').addEventListener('click', randomise);
  el.micro.addEventListener('click', function () { stop(); advance(true); });
  el.cyc.addEventListener('click', function () { stop(); advance(false); });
  el.run.addEventListener('click', toggleRun);
  el.back.addEventListener('click', back);
  el.reset.addEventListener('click', reset);
  el.csv.addEventListener('click', exportCsv);
  [el.M, el.Q].forEach(function (f) { f.addEventListener('keydown', function (e) { if (e.key === 'Enter') load(); }); });
  document.addEventListener('keydown', function (e) {
    var t = e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA' || t === 'BUTTON' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); stop(); advance(true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
  });

  buildDatapath();
  load();
})();
