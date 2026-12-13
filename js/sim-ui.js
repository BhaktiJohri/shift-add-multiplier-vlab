/* sim-ui.js — Demo page: wires ShiftAdd (engine) and Datapath (diagram) to the page. */
(function () {
  'use strict';
  var E = window.ShiftAdd, $ = function (id) { return document.getElementById(id); };
  var n = 4, fmt = 'dec', history = [], dp = null, timer = null;
  var el = { stage: $('stage'), n: $('n'), fmt: $('fmt'), M: $('M'), Q: $('Q'), err: $('err'), what: $('what'), prog: $('prog'),
    adds: $('sAdds'), shifts: $('sShifts'), step: $('sStep'), micro: $('micro'), cyc: $('cycle'), run: $('run'), back: $('back'),
    reset: $('reset'), speed: $('speed'), csv: $('csv'), body: document.querySelector('#trace tbody'), result: $('result') };
  var TASKS = [
    { label: '4-bit: 13 × 11', n: 4, M: 13, Q: 11 }, { label: '4-bit: 15 × 15 (carry)', n: 4, M: 15, Q: 15 },
    { label: '6-bit: 45 × 27', n: 6, M: 45, Q: 27 }, { label: '8-bit: 200 × 173', n: 8, M: 200, Q: 173 }
  ];

  function parse(t, f) {
    t = String(t).trim().replace(/^0b/i, '');
    if (t === '') return NaN;
    return f === 'bin' ? (/^[01]+$/.test(t) ? parseInt(t, 2) : NaN) : (/^\d+$/.test(t) ? parseInt(t, 10) : NaN);
  }
  function show(v) { return fmt === 'bin' ? E.toBin(v, n) : String(v); }
  function setFields(M, Q) { el.M.value = show(M); el.Q.value = show(Q); }
  function showError(msg, bad) {
    el.err.textContent = msg || '';
    [el.M, el.Q].forEach(function (f) { f.classList.remove('invalid'); });
    (bad || []).forEach(function (f) { f.classList.add('invalid'); });
  }

  function build() { dp = Datapath.create(el.stage, n, { onToggle: toggleBit }); }

  function load() {
    stop();
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt), bad = [];
    if (isNaN(M)) bad.push(el.M);
    if (isNaN(Q)) bad.push(el.Q);
    if (bad.length) { showError('Enter ' + (fmt === 'bin' ? 'binary digits (0 and 1 only)' : 'whole decimal numbers') + ' in the highlighted field(s).', bad); return false; }
    var msg = E.validate(n, M, Q), max = Math.pow(2, n) - 1;
    if (msg) { showError(msg, [M > max ? el.M : null, Q > max ? el.Q : null].filter(Boolean)); return false; }
    showError('');
    history = [E.init(n, M, Q)];
    render(true);
    return true;
  }

  function setN(k) {
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt), max = Math.pow(2, k) - 1;
    n = k; el.n.value = k;
    setFields(isNaN(M) ? 0 : Math.min(M, max), isNaN(Q) ? 0 : Math.min(Q, max));
    build(); load();
  }

  function toggleBit(reg, bit) {
    if (history.length > 1) return;
    var s = history[0], M = s.M, Q = s.Q;
    if (reg === 'M') M ^= (1 << bit); else Q ^= (1 << bit);
    setFields(M, Q); showError('');
    history = [E.init(n, M, Q)]; render(true);
  }

  function selectTask(i) {
    var t = TASKS[i];
    [].forEach.call($('tabs').children, function (b, j) { b.setAttribute('aria-selected', String(i === j)); });
    stop(); n = t.n; el.n.value = n; setFields(t.M, t.Q); build(); load();
  }

  function cur() { return history[history.length - 1]; }
  function advance(one) {
    var s = cur();
    if (s.phase === 'done') return false;
    (one ? [E.step(s)] : E.stepCycle(s)).forEach(function (x) { history.push(x); });
    render(false);
    return cur().phase !== 'done';
  }
  function back() { stop(); if (history.length > 1) { history.pop(); render(true); } }
  function reset() { stop(); if (history.length > 1) { history = [history[0]]; render(true); } }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } el.run.textContent = 'Start'; }
  function toggleRun() {
    if (timer) { stop(); return; }
    if (cur().phase === 'done') { history = [history[0]]; render(true); }
    el.run.textContent = 'Pause';
    (function tick() {
      if (advance(true)) timer = setTimeout(tick, parseInt(el.speed.value, 10)); else stop();
    })();
  }

  function narrate(s, prev) {
    var b = E.toBin;
    var tag = function (k, t) { return '<span class="tag ' + k + '">' + t + '</span> '; };
    var eq = function (t) { return '<span class="eq">' + t + '</span>'; };
    var small = function (t) { return t ? '<small>' + t + '</small>' : ''; };
    var next = s.phase === 'add' ? 'Predict: ' + eq('Q₀ = ' + (s.Q & 1)) + (s.Q & 1 ? ' → the next step will <b>add M to A</b>.' : ' → the next step will <b>skip</b> the addition.')
      : s.phase === 'shift' ? 'Next: shift C, A and Q right by one place.' : '';
    switch (s.action) {
      case 'init': return tag('init', 'READY') + 'A = ' + eq(b(0, s.n)) + ', C = ' + eq('0') + ', SC = ' + eq(s.n) + '.' + small(next);
      case 'add': return tag('add', 'ADD') + 'Q₀ was 1, so M is added to A: ' + eq(b(prev.A, s.n) + ' + ' + b(s.M, s.n) + ' = ' + b(s.sum, s.n + 1)) + small('The extra left bit (' + s.C + ') goes to C; the low ' + s.n + ' bits go to A. ' + next);
      case 'skip': return tag('skip', 'SKIP') + 'Q₀ was 0, so nothing is added.' + small(next);
      case 'shift': return tag('shift', 'SHIFT') + 'C,A,Q moved one place right (C → top of A, last bit of A → top of Q). SC = ' + eq(s.SC) + '.' + small(s.phase === 'done' ? 'SC reached 0: the product is in A,Q.' : next);
    }
    return '';
  }

  function renderTable() {
    var n0 = history[0].n, rows = '';
    history.forEach(function (s, i) {
      var cls = [], cycle, q0 = '', op;
      if (s.action === 'init') { cycle = '–'; op = '<span class="tag init">LOAD</span>'; cls.push('cyc'); }
      else if (s.action === 'shift') { cycle = '↳'; op = '<span class="tag shift">SHIFT</span> right'; cls.push('sub'); }
      else { cycle = s.cycle; q0 = s.q0; op = '<span class="tag ' + s.action + '">' + s.action.toUpperCase() + '</span> ' + (s.action === 'add' ? 'C,A ← A + M' : 'no addition'); cls.push('cyc'); }
      if (i === history.length - 1) { cls.push('cur'); if (s.phase === 'done') cls.push('final'); }
      rows += '<tr class="' + cls.join(' ') + '"><td class="mono">' + cycle + '</td>' + (q0 === '' ? '<td class="empty">·</td>' : '<td class="mono">' + q0 + '</td>') +
        '<td>' + op + '</td><td class="mono">' + s.C + '</td><td class="bits">' + E.toBin(s.A, n0) + '</td><td class="bits">' + E.toBin(s.Q, n0) + '</td><td class="mono">' + s.SC + '</td></tr>';
    });
    el.body.innerHTML = rows;
  }

  /* Paper view + invariant: after k finished cycles, (C,A)·2^k + (product bits already in Q) = M × (lowest k bits of the multiplier). */
  function renderPaper(s) {
    var n0 = s.n, Q0 = history[0].Q, M = s.M, k = s.shifts, w = 2 * n0, html = '';
    var pad = function (str, left, right) { return new Array(left + 1).join(' ') + str + new Array(right + 1).join(' '); };
    html += '<div class="prow head"><span class="lbl">M</span><span class="pb">' + pad(E.toBin(M, n0), n0, 0) + '</span></div>';
    html += '<div class="prow head"><span class="lbl">Q</span><span class="pb">' + pad(E.toBin(Q0, n0), n0, 0) + '</span></div><div class="prow rule"></div>';
    for (var i = 0; i < n0; i++) {
      var bit = (Q0 >> i) & 1, st = i < k ? 'done' : (i === k && s.phase === 'shift' ? 'cur' : 'fut');
      html += '<div class="prow ' + st + '"><span class="lbl">cycle ' + (i + 1) + ' · Q₀ = ' + bit + '</span><span class="pb">' +
        pad(bit ? E.toBin(M, n0) : new Array(n0 + 1).join('0'), n0 - i, i) + '</span></div>';
    }
    var partial = M * (Q0 & (Math.pow(2, k) - 1));
    html += '<div class="prow rule"></div><div class="prow total"><span class="lbl">' + (s.phase === 'done' ? 'sum = product' : 'rows so far') + '</span><span class="pb">' +
      pad(E.toBin(s.phase === 'done' ? M * Q0 : partial, w), 0, 0) + '</span> <span class="dec">= ' + (s.phase === 'done' ? M * Q0 : partial) + '</span></div>';
    $('paper').innerHTML = html;
    var inv = $('inv');
    if (s.phase === 'shift') { inv.innerHTML = 'Mid-cycle: M has been added; the shift comes next, then the check below will hold again.'; inv.className = 'inv'; return; }
    var ca = s.C * Math.pow(2, n0) + s.A, low = k ? (s.Q >> (n0 - k)) : 0, lhs = ca * Math.pow(2, k) + low, rhs = partial;
    inv.className = 'inv ' + (lhs === rhs ? 'ok' : 'bad');
    inv.innerHTML = k === 0 ? '<b>Check:</b> nothing done yet, so C,A = 0 and the rows so far add up to 0.'
      : '<b>Check after ' + k + ' cycle' + (k > 1 ? 's' : '') + ':</b> <span class="mono">(C,A) × 2<sup>' + k + '</sup> + product bits in Q = ' + ca + ' × ' + Math.pow(2, k) + ' + ' + low + ' = ' + lhs +
        '</span> equals <span class="mono">M × (lowest ' + k + ' bit' + (k > 1 ? 's' : '') + ' of Q) = ' + M + ' × ' + (Q0 & (Math.pow(2, k) - 1)) + ' = ' + rhs + '</span> ' + (lhs === rhs ? '✓' : '✗');
  }

  /* Bit-by-bit view of the most recent addition: carry rippling from bit 0 up to the carry-out that goes to C. */
  function renderAdder() {
    var n0 = history[0].n, idx = -1, i;
    for (i = history.length - 1; i > 0; i--) { if (history[i].action === 'add') { idx = i; break; } }
    var note = $('adderNote'), view = $('adderView');
    if (idx < 0) {
      note.textContent = 'The adder has not been used yet. When Q₀ = 1, A + M is worked out here one bit at a time, starting at bit 0.';
      view.innerHTML = ''; view.style.display = 'none'; return;
    }
    view.style.display = '';
    var s = history[idx], before = history[idx - 1], a = before.A, m = s.M, carry = 0, ci = [], sm = [], b;
    for (b = 0; b < n0; b++) {
      var x = (a >> b) & 1, y = (m >> b) & 1;
      ci[b] = carry; sm[b] = x ^ y ^ carry; carry = (x & y) | (carry & (x ^ y));
    }
    var cells = function (fn) { var t = ''; for (var j = n0 - 1; j >= 0; j--) t += fn(j) + '  '; return t; };
    var live = idx === history.length - 1;
    note.innerHTML = (live ? 'Cycle ' + s.cycle + ': ' : 'Last addition (cycle ' + s.cycle + '): ') + 'each column adds A, M and the carry coming in from the right. The carry out of the top column does not fit in A, so it is stored in <b>C</b>.';
    var head = '<div class="adr"><span class="lbl">bit</span><span class="cb">C  ' + cells(function (j) { return j; }) + '</span></div>';
    var rowCarry = '<div class="adr"><span class="lbl">carry in</span><span class="cb carry">   ' + cells(function (j) { return ci[j]; }) + '</span></div>';
    var rowA = '<div class="adr"><span class="lbl">A</span><span class="cb">   ' + cells(function (j) { return (a >> j) & 1; }) + '</span></div>';
    var rowM = '<div class="adr"><span class="lbl">+ M</span><span class="cb">   ' + cells(function (j) { return (m >> j) & 1; }) + '</span></div>';
    var rowS = '<div class="adr sum"><span class="lbl">sum</span><span class="cb"><span class="cout">' + carry + '</span>  <span class="sa">' + cells(function (j) { return sm[j]; }) + '</span></span></div>';
    view.innerHTML = head + rowCarry + rowA + rowM + '<div class="adr rule"></div>' + rowS;
    view.setAttribute('data-sum', (carry * Math.pow(2, n0) + sm.reduce(function (acc, v, j) { return acc + v * Math.pow(2, j); }, 0)));
  }

  function render(fresh) {
    var s = cur(), prev = history.length > 1 ? history[history.length - 2] : null;
    dp.update(s, fresh ? null : prev);
    dp.setEditable(history.length === 1);
    el.what.innerHTML = narrate(s, prev);
    el.adds.textContent = s.adds; el.shifts.textContent = s.shifts;
    el.step.textContent = (history.length - 1) + '/' + (2 * s.n);
    el.prog.style.width = ((history.length - 1) / (2 * s.n) * 100) + '%';
    renderTable(); renderPaper(s); renderAdder();
    Timing.render($('timing'), s.n, s.M, history[0].Q, history.length - 1);
    var done = s.phase === 'done';
    el.micro.disabled = el.cyc.disabled = done;
    el.back.disabled = el.reset.disabled = el.csv.disabled = history.length <= 1;
    el.result.classList.toggle('show', done);
    if (done) {
      var q0 = history[0].Q, p = E.product(s), exp = s.M * q0, ok = p === exp, ones = E.popcount(q0);
      $('pA').textContent = E.toBin(s.A, s.n); $('pQ').textContent = E.toBin(s.Q, s.n); $('pDec').textContent = p;
      $('check').textContent = s.M + ' × ' + q0 + ' = ' + exp;
      $('verdict').textContent = ok ? '✓ Matches M × Q' : '✗ Does not match'; $('verdict').className = 'verdict ' + (ok ? 'ok' : 'bad');
      el.result.classList.toggle('bad', !ok);
      $('insight').innerHTML = 'Q has <b>' + ones + '</b> one-bit' + (ones === 1 ? '' : 's') + ' → <b>' + s.adds + '</b> addition' + (s.adds === 1 ? '' : 's') + '; shifts are always n = ' + s.n + '.';
    }
  }

  function exportCsv() {
    var n0 = history[0].n, lines = ['cycle,Q0,operation,C,A,Q,SC'];
    history.forEach(function (s) {
      lines.push([s.action === 'init' ? 0 : s.cycle, s.action === 'add' || s.action === 'skip' ? s.q0 : '', s.action, s.C, E.toBin(s.A, n0), E.toBin(s.Q, n0), s.SC].join(','));
    });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
    a.download = 'shift-add-trace.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  TASKS.forEach(function (t, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.textContent = t.label;
    b.addEventListener('click', function () { selectTask(i); });
    $('tabs').appendChild(b);
  });
  el.n.addEventListener('change', function () { stop(); setN(parseInt(el.n.value, 10)); [].forEach.call($('tabs').children, function (b) { b.setAttribute('aria-selected', 'false'); }); });
  el.fmt.addEventListener('change', function () {
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt);
    fmt = el.fmt.value; if (!isNaN(M) && !isNaN(Q)) setFields(M, Q);
  });
  $('load').addEventListener('click', load);
  $('rand').addEventListener('click', function () { var m = Math.pow(2, n); setFields(Math.floor(Math.random() * m), Math.floor(Math.random() * m)); load(); });
  el.micro.addEventListener('click', function () { stop(); advance(true); });
  el.cyc.addEventListener('click', function () { stop(); advance(false); });
  el.run.addEventListener('click', toggleRun);
  el.back.addEventListener('click', back); el.reset.addEventListener('click', reset); el.csv.addEventListener('click', exportCsv);
  [el.M, el.Q].forEach(function (f) { f.addEventListener('keydown', function (e) { if (e.key === 'Enter') load(); }); });
  document.addEventListener('keydown', function (e) {
    var t = e.target.tagName;
    if (/INPUT|SELECT|TEXTAREA|BUTTON/.test(t) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); stop(); advance(true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
  });

  selectTask(0);
})();
