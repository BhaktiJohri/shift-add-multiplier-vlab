/* Self-check quizzes (pretest / posttest). Each page sets <body data-quiz="pre|post">. */
(function () {
  var QUIZZES = {
    pre: [
      { q: 'What is the decimal value of the unsigned binary number 1011?',
        o: ['9', '11', '13', '10'], a: 1,
        why: '1011 = 1×8 + 0×4 + 1×2 + 1×1 = 11.' },
      { q: 'What is the largest unsigned integer that fits in 4 bits?',
        o: ['8', '16', '15', '31'], a: 2,
        why: 'n bits hold 0 … 2ⁿ − 1, so 4 bits hold 0 … 15 (1111).' },
      { q: 'Shifting the 4-bit value 0110 right by one place (a 0 enters at the left) gives:',
        o: ['1100', '0011', '0111', '1011'], a: 1,
        why: 'A right shift moves every bit one place to the right, which halves the number: 6 → 3 = 0011.' },
      { q: 'How many bits are enough to hold the product of two unsigned n-bit numbers?',
        o: ['n', 'n + 1', '2n', 'n²'], a: 2,
        why: 'The largest product is (2ⁿ − 1)² < 2²ⁿ, so 2n bits always suffice.' },
      { q: 'In binary, 1 + 1 equals:',
        o: ['11', '2', '10 (sum 0, carry 1)', '0 with no carry'], a: 2,
        why: 'Binary has no digit 2: 1 + 1 = 10₂, i.e. sum bit 0 and a carry of 1 into the next column.' }
    ],
    post: [
      { q: 'For an n = 6 bit multiplier, how many right shifts are performed in total?',
        o: ['It depends on the number of 1s in Q', '6', '12', '3'], a: 1,
        why: 'The counter starts at n and one shift happens every cycle regardless of Q, so exactly n = 6 shifts.' },
      { q: 'How many additions occur when Q = 1011?',
        o: ['4', '2', '1', '3'], a: 3,
        why: 'An addition happens only in cycles where the current Q₀ is 1. 1011 contains three 1-bits, so 3 additions.' },
      { q: 'Which bit decides whether M is added to A in a given cycle?',
        o: ['The most significant bit of M', 'Q₀, the least significant bit of Q', 'The carry flip-flop C', 'The top bit of A'], a: 1,
        why: 'The control unit looks at Q₀. Q is shifted right each cycle, so every multiplier bit reaches Q₀ in turn.' },
      { q: 'What is the role of the carry flip-flop C?',
        o: ['It stores the carry-out of A + M and is shifted into the top bit of A',
            'It counts the clock cycles',
            'It stores the sign of the product',
            'It holds a copy of M'], a: 0,
        why: 'A + M can need n + 1 bits. C keeps that extra bit and the right shift of C,A,Q moves it into A’s top bit.' },
      { q: 'With n = 4, M = 0011 and Q = 0101, which 8-bit value is in A,Q at the end?',
        o: ['00001111', '00010101', '00001001', '00000101'], a: 0,
        why: '3 × 5 = 15 = 00001111. Q = 0101 has two 1-bits, so two additions of M occur, at weights 1 and 4: 3 + 12 = 15.' }
    ]
  };

  var kind = document.body.getAttribute('data-quiz');
  var data = QUIZZES[kind];
  var root = document.getElementById('quiz');
  if (!data || !root) return;
  var LETTERS = 'ABCD';

  var cards = data.map(function (item, i) {
    var opts = item.o.map(function (t, j) {
      return '<label class="opt"><span class="k">' + LETTERS[j] + '</span><input type="radio" name="q' + i + '" value="' + j + '"><span>' + t + '</span></label>';
    }).join('');
    return '<fieldset class="qcard" id="q' + i + '">' +
      '<legend class="stem">' + (i + 1) + '. ' + item.q + '</legend>' + opts + '<div class="why"></div></fieldset>';
  }).join('');

  root.innerHTML =
    '<div class="qprog"><span id="answered">0 of ' + data.length + ' answered</span><span class="bar"><i id="qbar"></i></span></div>' + cards +
    '<div class="quiz-actions"><button class="pill-btn" id="submit" type="button">Check answers</button>' +
    '<button class="pill-btn alt" id="retry" type="button" hidden>Try again</button><span class="score" id="score" role="status"></span></div>';

  var submit = document.getElementById('submit'), retry = document.getElementById('retry');
  var score = document.getElementById('score'), answered = document.getElementById('answered'), bar = document.getElementById('qbar');

  function count() { return root.querySelectorAll('input:checked').length; }
  root.addEventListener('change', function () {
    var c = count();
    answered.textContent = c + ' of ' + data.length + ' answered';
    bar.style.width = (c / data.length * 100) + '%';
  });

  submit.addEventListener('click', function () {
    var left = data.length - count();
    if (left) { score.textContent = 'Answer all ' + data.length + ' questions first (' + left + ' left).'; return; }
    var right = 0;
    data.forEach(function (item, i) {
      var box = document.getElementById('q' + i);
      var pick = box.querySelector('input:checked');
      var ok = Number(pick.value) === item.a;
      if (ok) right++;
      box.classList.add('checked', ok ? 'right' : 'wrong');
      var labels = box.querySelectorAll('.opt');
      labels[Number(pick.value)].classList.add('picked');
      labels[item.a].classList.add('answer');
      box.querySelector('.why').textContent = (ok ? 'Correct. ' : 'Not quite. ') + item.why;
      box.querySelectorAll('input').forEach(function (r) { r.disabled = true; });
    });
    score.textContent = 'Score: ' + right + ' / ' + data.length;
    submit.hidden = true; retry.hidden = false;
  });

  retry.addEventListener('click', function () {
    data.forEach(function (item, i) {
      var box = document.getElementById('q' + i);
      box.className = 'qcard';
      box.querySelectorAll('.opt').forEach(function (l) { l.className = 'opt'; });
      box.querySelectorAll('input').forEach(function (r) { r.checked = false; r.disabled = false; });
    });
    score.textContent = ''; answered.textContent = '0 of ' + data.length + ' answered'; bar.style.width = '0';
    submit.hidden = false; retry.hidden = true;
    root.scrollIntoView({ block: 'start' });
  });
})();
