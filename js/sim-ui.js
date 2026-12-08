/* sim-ui.js — wires the ShiftAdd engine to the simulation page. */
(function () {
  'use strict';
  var E = window.ShiftAdd;
  var $ = function (id) { return document.getElementById(id); };

  var history = [];      // every state so far; last = current
  var timer = null;

  var el = {
    n: $('n'), fmt: $('fmt'), M: $('M'), Q: $('Q'), err: $('err'),
    regs: $('regs'), explain: $('explain'),
    adds: $('cAdds'), shifts: $('cShifts'), cycle: $('cCycle'), sc: $('cSC'),
    micro: $('micro'), cyc: $('cycle'), run: $('run'), back: $('back'), reset: $('reset'),
    speed: $('speed'), csv: $('csv'), body: document.querySelector('#trace tbody'),
    result: $('result')
  };

  /* ---------- input handling ---------- */
  function parse(text, fmt) {
    var t = String(text).trim().replace(/^0b/i, '');
    if (t === '') return NaN;
    if (fmt === 'bin') return /^[01]+$/.test(t) ? parseInt(t, 2) : NaN;
    return /^\d+$/.test(t) ? parseInt(t, 10) : NaN;
  }

  function showError(msg, fields) {
    el.err.textContent = msg || '';
    [el.M, el.Q].forEach(function (f) { f.classList.remove('invalid'); f.removeAttribute('aria-invalid'); });
    (fields || []).forEach(function (f) { f.classList.add('invalid'); f.setAttribute('aria-invalid', 'true'); });
  }

  function load() {
    stop();
    var n = parseInt(el.n.value, 10), fmt = el.fmt.value;
    var M = parse(el.M.value, fmt), Q = parse(el.Q.value, fmt);
    var bad = [];
    if (isNaN(M)) bad.push(el.M);
    if (isNaN(Q)) bad.push(el.Q);
    if (bad.length) {
      showError('Enter ' + (fmt === 'bin' ? 'binary digits (0/1 only)' : 'whole decimal numbers') + ' in the highlighted field(s).', bad);
      return false;
    }
    var msg = E.validate(n, M, Q);
    if (msg) {
      var max = Math.pow(2, n) - 1;
      showError(msg, [M > max || M < 0 ? el.M : null, Q > max || Q < 0 ? el.Q : null].filter(Boolean));
      return false;
    }
    showError('');
    history = [E.init(n, M, Q)];
    render(true);
    return true;
  }

  function reset() { if (history.length) { stop(); history = [history[0]]; render(true); } }

  function formatValues() {  // convert fields when the user flips the radix
    var n = parseInt(el.n.value, 10);
    ['M', 'Q'].forEach(function (k) {
      var v = parse(el[k].value, el.fmt.dataset.prev || 'dec');
      if (!isNaN(v)) el[k].value = el.fmt.value === 'bin' ? E.toBin(v, n) : String(v);
    });
    el.fmt.dataset.prev = el.fmt.value;
  }

  /* ---------- stepping ---------- */
  function cur() { return history[history.length - 1]; }
  function advance(oneMicro) {
    var s = cur();
    if (!s || s.phase === 'done') return false;
    var next = oneMicro ? [E.step(s)] : E.stepCycle(s);
    next.forEach(function (x) { history.push(x); });
    render(false);
    return cur().phase !== 'done';
  }
  function back() {
    stop();
    if (history.length > 1) { history.pop(); render(true); }
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; el.run.textContent = '▶ Run'; } }
  function toggleRun() {
    if (timer) { stop(); return; }
    if (!history.length && !load()) return;
    if (cur().phase === 'done') { history = [history[0]]; render(true); }
    el.run.textContent = '⏸ Pause';
    (function tick() {
      var more = advance(true);
      if (more) timer = setTimeout(tick, 1100 - parseInt(el.speed.value, 10) * 100);
      else stop();
    })();
  }

  /* ---------- rendering ---------- */
  function bitsHtml(value, width, opts) {
    opts = opts || {};
    var s = E.toBin(value, width), out = '';
    for (var i = 0; i < width; i++) {
      var idx = width - 1 - i, cls = 'bit';
      if (opts.hot === idx) cls += ' hot';
      if (opts.changed && opts.prev !== undefined && ((opts.prev >> idx) & 1) !== ((value >> idx) & 1)) cls += ' flash';
      out += '<span class="' + cls + '" title="bit ' + idx + '">' + s[i] + '</span>';
    }
    return '<div class="bits" role="img" aria-label="' + s + '">' + out + '</div>';
  }

  function reg(name, sub, value, width, extra, cls) {
    return '<div class="reg ' + (cls || '') + '"><div class="nm">' + name + ' <small>' + sub + '</small></div>' +
      bitsHtml(value, width, extra) + '<div class="val">' + value + ' (' + E.toBin(value, width) + ')</div></div>';
  }

  function renderRegs(s, prev) {
    var n = s.n;
    var q0hot = s.phase !== 'done' && s.phase === 'add' ? 0 : undefined;
    var ch = prev && prev !== s;
    el.regs.innerHTML =
      reg('M', 'multiplicand', s.M, n, {}, 'm') +
      '<div class="reg carry"><div class="nm">C <small>carry</small></div>' +
        bitsHtml(s.C, 1, { changed: ch, prev: prev ? prev.C : 0 }) + '<div class="val">&nbsp;</div></div>' +
      reg('A', 'accumulator', s.A, n, { changed: ch, prev: prev ? prev.A : 0 }) +
      '<div class="reg"><div class="nm">Q <small>multiplier</small></div>' +
        bitsHtml(s.Q, n, { hot: q0hot, changed: ch, prev: prev ? prev.Q : 0 }) +
        '<div class="q0-tag">' + (q0hot === 0 ? '↑ Q₀ = ' + (s.Q & 1) + ' decides' : '&nbsp;') + '</div>' +
        '<div class="val">' + s.Q + ' (' + E.toBin(s.Q, n) + ')</div></div>' +
      '<div class="reg sc"><div class="nm">SC <small>counter</small></div>' +
        bitsHtml(s.SC, Math.max(1, Math.ceil(Math.log2(E.MAX_N + 1))), { changed: ch, prev: prev ? prev.SC : 0 }) +
        '<div class="val">' + s.SC + '</div></div>';
  }

  function renderTable() {
    var n = history[0].n, rows = '';
    history.forEach(function (s, i) {
      var label, cls = s.action;
      if (s.action === 'init') label = 'Initial values';
      else if (s.action === 'add') label = 'Add: C,A ← A + M';
      else if (s.action === 'skip') label = 'Skip (Q₀ = 0)';
      else label = 'Shift right C,A,Q';
      var isCur = i === history.length - 1 ? ' cur' : '';
      var showQ0 = s.action === 'add' || s.action === 'skip' ? s.q0 : (s.action === 'shift' ? '' : '–');
      var cycle = s.action === 'init' ? '–' : s.cycle;
      rows += '<tr class="' + cls + isCur + '"><td>' + cycle + '</td><td>' + showQ0 + '</td><td class="act">' + label +
        '</td><td>' + s.C + '</td><td>' + E.toBin(s.A, n) + '</td><td>' + E.toBin(s.Q, n) + '</td><td>' + s.SC + '</td></tr>';
    });
    el.body.innerHTML = rows;
    var last = el.body.lastElementChild;
    if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest' });
  }

  function highlightFlow(s) {
    var on = {};
    if (s.phase === 'done') on.done = on.test = true;
    else if (s.action === 'init') on.init = true;
    else if (s.phase === 'shift') { on.dec = true; on[s.action] = true; }  // after add/skip, shift is next
    else if (s.action === 'shift') on.test = true;
    document.querySelectorAll('#flow .fnode').forEach(function (n) {
      n.classList.toggle('on', !!on[n.dataset.n]);
    });
  }

  function render(fresh) {
    var s = cur(), prev = history.length > 1 ? history[history.length - 2] : null;
    renderRegs(s, fresh ? null : prev);
    renderTable();
    highlightFlow(s);

    var pill = '<span class="phase-pill ' + (s.phase === 'done' ? 'done' : s.action) + '">' +
      (s.phase === 'done' ? 'DONE' : s.action.toUpperCase()) + '</span> ';
    var text = E.describe(s, prev);
    if (s.action !== 'init' && s.phase !== 'done' && s.phase === 'add') text += ' Next: examine Q₀ = ' + (s.Q & 1) + '.';
    if (s.action === 'init') text += ' Next: examine Q₀ = ' + (s.Q & 1) + '.';
    el.explain.innerHTML = pill + text;

    el.adds.textContent = s.adds; el.shifts.textContent = s.shifts;
    el.cycle.textContent = s.cycle; el.sc.textContent = s.SC;

    var done = s.phase === 'done';
    el.micro.disabled = el.cyc.disabled = done;
    el.back.disabled = history.length <= 1;
    el.csv.disabled = history.length <= 1;
    el.reset.disabled = history.length <= 1;
    el.result.classList.toggle('show', done);
    if (done) showResult(s);
  }

  function showResult(s) {
    var n = s.n, p = E.product(s), q0 = history[0].Q;  // s.Q now holds the low half of the product
    var exp = s.M * q0;
    $('prodBin').textContent = E.toBin(s.A, n) + ' ' + E.toBin(s.Q, n);
    $('prodDec').textContent = p;
    $('check').textContent = s.M + ' × ' + q0 + ' = ' + exp;
    var v = $('verdict'), ok = p === exp;
    v.textContent = ok ? '✓ matches' : '✗ mismatch'; v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    var ones = E.popcount(q0);
    $('insight').textContent = 'Q = ' + E.toBin(q0, n) + ' has ' + ones +
      ' one-bit' + (ones === 1 ? '' : 's') + ' → ' + s.adds + ' addition' + (s.adds === 1 ? '' : 's') +
      '. The shift count is always n = ' + n + ' → ' + s.shifts + ' shifts.';
  }

  function exportCsv() {
    var n = history[0].n, lines = ['cycle,Q0,operation,C,A,Q,SC'];
    history.forEach(function (s) {
      lines.push([s.action === 'init' ? 0 : s.cycle, s.q0 === null || s.action === 'shift' ? '' : s.q0, s.action, s.C,
        E.toBin(s.A, n), E.toBin(s.Q, n), s.SC].join(','));
    });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
    a.download = 'shift-add-trace.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function randomise() {
    var n = parseInt(el.n.value, 10), max = Math.pow(2, n);
    var M = Math.floor(Math.random() * max), Q = Math.floor(Math.random() * max);
    el.M.value = el.fmt.value === 'bin' ? E.toBin(M, n) : M;
    el.Q.value = el.fmt.value === 'bin' ? E.toBin(Q, n) : Q;
    load();
  }

  /* ---------- events ---------- */
  $('load').addEventListener('click', load);
  $('rand').addEventListener('click', randomise);
  el.micro.addEventListener('click', function () { stop(); advance(true); });
  el.cyc.addEventListener('click', function () { stop(); advance(false); });
  el.run.addEventListener('click', toggleRun);
  el.back.addEventListener('click', back);
  el.reset.addEventListener('click', reset);
  el.csv.addEventListener('click', exportCsv);
  el.fmt.dataset.prev = 'dec';
  el.fmt.addEventListener('change', formatValues);
  el.n.addEventListener('change', function () { load(); });
  [el.M, el.Q].forEach(function (f) {
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter') load(); });
  });

  load();
})();
