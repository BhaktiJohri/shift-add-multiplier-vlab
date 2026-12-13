/* practice.js: the learner performs the operations. Each choice is checked (ADD or SHIFT?), then, with
   "Predict the registers" on, the learner types the new C, A and Q before the diagram shows them.
   Finally the product is entered and validated against M × Q. */
(function () {
  'use strict';
  var E = window.ShiftAdd, $ = function (id) { return document.getElementById(id); };
  var TASKS = [
    { label: '4-bit: 13 × 11', n: 4, M: 13, Q: 11 }, { label: '4-bit: 9 × 6', n: 4, M: 9, Q: 6 },
    { label: '5-bit: 25 × 19', n: 5, M: 25, Q: 19 }, { label: '6-bit: 45 × 27', n: 6, M: 45, Q: 27 }
  ];
  var task, s, dp, mistakes, hints, steps, submitted, pending, activeTab = 0;

  function say(msg, cls) {
    var li = document.createElement('li');
    if (cls) li.className = cls;
    li.textContent = msg;
    $('log').insertBefore(li, $('log').firstChild);
  }
  function setTab(i) { [].forEach.call($('tabs').children, function (b, j) { b.setAttribute('aria-selected', String(i === j)); }); }

  function start(t, tab) {
    task = t; activeTab = tab; setTab(tab);
    $('ptitle').textContent = 'Practice: multiply ' + task.M + ' × ' + task.Q + ' with ' + task.n + '-bit registers';
    s = E.init(task.n, task.M, task.Q);
    mistakes = 0; hints = 0; steps = 0; submitted = false; pending = null;
    dp = Datapath.create($('stage'), task.n, { practice: true });
    $('log').innerHTML = ''; $('ans').value = ''; $('verdict').textContent = ''; $('err').textContent = '';
    render(null);
    say('Ready. Decide: add or shift?');
  }

  function render(prev) {
    dp.update(s, prev);
    var done = s.phase === 'done';
    $('what').innerHTML = done ? 'SC = 0. The product is in <b>A,Q</b>. Read it and enter it below.'
      : pending ? 'Step done. Now work out what the registers hold, and type it in.'
      : 'Cycle <b>' + (s.cycle + (s.phase === 'shift' ? 0 : 1)) + '</b> of ' + s.n + '. Choose the next operation.';
    $('opAdd').disabled = $('opShift').disabled = done || !!pending;
    $('predictOn').disabled = !!pending;
    $('predict').style.display = pending ? 'block' : 'none';
    $('answerBox').style.display = done ? 'block' : 'none';
    $('submit').disabled = !done || submitted;
  }

  function choose(nxt, label) {
    if ($('predictOn').checked) {
      pending = { next: nxt, label: label, from: s };
      $('ptext').textContent = label === 'ADD' ? 'ADD is right. Type the new C and A in binary.' : 'SHIFT is right. Type the new C, A and Q in binary.';
      $('qRow').style.display = label === 'ADD' ? 'none' : 'flex';
      $('pC').value = $('pA').value = $('pQ').value = ''; $('perr').textContent = '';
      say(label + ' is correct. Now predict the registers.', 'ok');
      render(null);
      $('pA').focus();
    } else {
      commit(nxt, label);
    }
  }
  function commit(nxt, label) {
    var prev = s;
    s = nxt; pending = null; steps++;
    say(label === 'ADD' ? 'ADD done. A is now ' + E.toBin(s.A, s.n) + ', C = ' + s.C + '.' : 'SHIFT done. SC = ' + s.SC + '.', 'ok');
    render(prev);
  }

  function add() {
    if (s.phase === 'shift') { mistake('M has already been added in this cycle. Press SHIFT.'); return; }
    if ((s.Q & 1) === 0) { mistake('Q₀ = 0, so there is nothing to add. Press SHIFT.'); return; }
    choose(E.step(s), 'ADD');
  }
  function shift() {
    if (s.phase === 'add' && (s.Q & 1) === 1) { mistake('Q₀ = 1, so M must be added to A before the shift.'); return; }
    var nxt = s.phase === 'add' ? E.step(E.step(s)) : E.step(s);     // Q₀ = 0: the skip is implicit
    choose(nxt, 'SHIFT');
  }
  function mistake(msg) { mistakes++; say('✗ ' + msg, 'bad'); }

  function check() {
    var n = s.n, nx = pending.next, isAdd = pending.label === 'ADD', bad = [];
    var c = $('pC').value.trim(), a = $('pA').value.trim(), q = $('pQ').value.trim();
    $('perr').className = 'err';
    var fmt = function (v, len, name) {
      return (!/^[01]+$/.test(v) || v.length !== len) ? name + ' needs ' + len + ' binary digit' + (len > 1 ? 's' : '') + ' (0 or 1).' : '';
    };
    var e = fmt(c, 1, 'C') || fmt(a, n, 'A') || (isAdd ? '' : fmt(q, n, 'Q'));
    if (e) { $('perr').textContent = e; return; }
    if (c !== String(nx.C)) bad.push('C');
    if (a !== E.toBin(nx.A, n)) bad.push('A');
    if (!isAdd && q !== E.toBin(nx.Q, n)) bad.push('Q');
    if (bad.length) {
      mistakes++; $('perr').textContent = bad.join(' and ') + ' not right. Try again, or press Hint.';
      say('✗ Prediction wrong: ' + bad.join(', ') + '.', 'bad'); return;
    }
    $('perr').textContent = '';
    commit(nx, pending.label);
  }
  function hint() {
    hints++;
    var f = pending.from, n = f.n;
    $('perr').className = 'err hintm';
    $('perr').textContent = pending.label === 'ADD'
      ? 'A + M = ' + E.toBin(f.A, n) + ' + ' + E.toBin(f.M, n) + ' = ' + E.toBin(pending.next.C * Math.pow(2, n) + pending.next.A, n + 1) + '. The extra left bit is C, the rest is A.'
      : 'Move every bit of C,A,Q one place right: C goes into the top of A, the last bit of A goes into the top of Q, and C becomes 0.';
    say('Hint used.');
  }

  function submit() {
    var t = $('ans').value.trim();
    if (!/^\d+$/.test(t)) { $('err').textContent = 'Enter the product as a whole decimal number.'; return; }
    $('err').textContent = '';
    var ans = parseInt(t, 10), exp = task.M * task.Q, ok = ans === exp;
    submitted = true; $('submit').disabled = true;
    $('verdict').className = 'verdict ' + (ok ? 'ok' : 'bad');
    var extra = mistakes + ' mistake' + (mistakes === 1 ? '' : 's') + ', ' + hints + ' hint' + (hints === 1 ? '' : 's');
    $('verdict').textContent = ok ? '✓ Correct: ' + exp + ' (' + extra + ')'
      : '✗ Not correct: you entered ' + ans + '. The register pair A,Q = ' + E.toBin(s.A, s.n) + ' ' + E.toBin(s.Q, s.n) + ' holds ' + exp + ' (' + task.M + ' × ' + task.Q + '). Read it again.';
    var log = [];
    try { log = JSON.parse(localStorage.getItem('sam-perf') || '[]'); } catch (e) {}
    log.push({ task: task.label, steps: steps, mistakes: mistakes, hints: hints, answer: ans, expected: exp, ok: ok });
    try { localStorage.setItem('sam-perf', JSON.stringify(log.slice(-50))); } catch (e) {}
  }

  TASKS.forEach(function (t, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = t.label;
    b.addEventListener('click', function () { start(t, i); });
    $('tabs').appendChild(b);
  });
  var rb = document.createElement('button');
  rb.type = 'button'; rb.setAttribute('role', 'tab'); rb.textContent = 'New random task';
  rb.addEventListener('click', function () {
    var n = 4 + Math.floor(Math.random() * 5), max = Math.pow(2, n) - 1;
    var M = 1 + Math.floor(Math.random() * max), Q = 1 + Math.floor(Math.random() * max);
    start({ label: 'Random ' + n + '-bit: ' + M + ' × ' + Q, n: n, M: M, Q: Q }, TASKS.length);
  });
  $('tabs').appendChild(rb);

  $('opAdd').addEventListener('click', add);
  $('opShift').addEventListener('click', shift);
  $('pCheck').addEventListener('click', check);
  $('pHint').addEventListener('click', hint);
  ['pC', 'pA', 'pQ'].forEach(function (id) { $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); }); });
  $('submit').addEventListener('click', submit);
  $('reset').addEventListener('click', function () { start(task, activeTab); });
  $('ans').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !$('submit').disabled) submit(); });
  start(TASKS[0], 0);
})();
