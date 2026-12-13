/* practice.js — learner performs the add / shift operations; the validator checks each choice and the final product. */
(function () {
  'use strict';
  var E = window.ShiftAdd, $ = function (id) { return document.getElementById(id); };
  var TASKS = [
    { label: '4-bit: 13 × 11', n: 4, M: 13, Q: 11 }, { label: '4-bit: 9 × 6', n: 4, M: 9, Q: 6 },
    { label: '5-bit: 25 × 19', n: 5, M: 25, Q: 19 }, { label: '6-bit: 45 × 27', n: 6, M: 45, Q: 27 }
  ];
  var task, s, orig, dp, mistakes, steps, submitted, idx = 0;

  function say(msg, cls) {
    var li = document.createElement('li');
    if (cls) li.className = cls;
    li.textContent = msg;
    $('log').insertBefore(li, $('log').firstChild);
  }

  function start(i) {
    idx = i; task = TASKS[i];
    [].forEach.call($('tabs').children, function (b, j) { b.setAttribute('aria-selected', String(i === j)); });
    $('ptitle').textContent = 'Practice: multiply ' + task.M + ' × ' + task.Q + ' with ' + task.n + '-bit registers';
    s = orig = E.init(task.n, task.M, task.Q);
    mistakes = 0; steps = 0; submitted = false;
    dp = Datapath.create($('stage'), task.n, { practice: true });
    $('log').innerHTML = ''; $('ans').value = ''; $('verdict').textContent = ''; $('err').textContent = '';
    render(null);
    say('Ready. Decide: add or shift?');
  }

  function render(prev) {
    dp.update(s, prev);
    var done = s.phase === 'done';
    $('what').innerHTML = done ? 'SC = 0. The product is in <b>A,Q</b>. Read it and enter it below.'
      : 'Cycle <b>' + (s.cycle + (s.phase === 'shift' ? 0 : 1)) + '</b> of ' + s.n + '. Choose the next operation.';
    $('opAdd').disabled = $('opShift').disabled = done;
    $('answerBox').style.display = done ? 'block' : 'none';
    $('submit').disabled = !done || submitted;
  }

  function add() {
    var prev = s;
    if (s.phase === 'shift') { mistake('M has already been added in this cycle. Press SHIFT.'); return; }
    if ((s.Q & 1) === 0) { mistake('Q₀ = 0, so there is nothing to add. Press SHIFT.'); return; }
    s = E.step(s); steps++; say('ADD correct: Q₀ = 1, C,A ← A + M.', 'ok'); render(prev);
  }
  function shift() {
    var prev = s;
    if (s.phase === 'add' && (s.Q & 1) === 1) { mistake('Q₀ = 1, so M must be added to A before the shift.'); return; }
    if (s.phase === 'add') { s = E.step(s); steps++; }            // Q₀ = 0: the skip is implicit
    s = E.step(s); steps++;
    say('SHIFT correct. SC = ' + s.SC + '.', 'ok'); render(prev);
  }
  function mistake(msg) { mistakes++; say('✗ ' + msg, 'bad'); }

  function submit() {
    var t = $('ans').value.trim();
    if (!/^\d+$/.test(t)) { $('err').textContent = 'Enter the product as a whole decimal number.'; return; }
    $('err').textContent = '';
    var ans = parseInt(t, 10), exp = task.M * task.Q, ok = ans === exp;
    submitted = true; $('submit').disabled = true;
    $('verdict').className = 'verdict ' + (ok ? 'ok' : 'bad');
    $('verdict').textContent = ok ? '✓ Correct: ' + exp + ' (' + mistakes + ' mistake' + (mistakes === 1 ? '' : 's') + ')'
      : '✗ Not correct: you entered ' + ans + '. The register pair A,Q = ' + E.toBin(s.A, s.n) + ' ' + E.toBin(s.Q, s.n) + ' holds ' + exp + ' (' + task.M + ' × ' + task.Q + '). Read it again.';
    var log = [];
    try { log = JSON.parse(localStorage.getItem('sam-perf') || '[]'); } catch (e) {}
    log.push({ task: task.label, steps: steps, mistakes: mistakes, answer: ans, expected: exp, ok: ok });
    try { localStorage.setItem('sam-perf', JSON.stringify(log.slice(-50))); } catch (e) {}
  }

  TASKS.forEach(function (t, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = t.label;
    b.addEventListener('click', function () { start(i); });
    $('tabs').appendChild(b);
  });
  $('opAdd').addEventListener('click', add);
  $('opShift').addEventListener('click', shift);
  $('submit').addEventListener('click', submit);
  $('reset').addEventListener('click', function () { start(idx); });
  $('ans').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !$('submit').disabled) submit(); });
  start(0);
})();
