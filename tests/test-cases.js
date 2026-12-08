/*
 * test-cases.js — verification of engine.js against hand-calculated values.
 * Runs in Node (node tests/test-cases.js) and in the browser (tests/tests.html).
 *
 * Every trace row below was worked out by hand on paper BEFORE being typed in
 * (see docs/test-verification.md). Row format: [action, C, A, Q, SC] after each
 * micro-operation, where action is add | skip | shift.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../js/engine.js'));
  else root.runAllTests = factory(root.ShiftAdd);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  var HAND_CASES = [
    {
      name: 'TC1  n=4, M=13 (1101), Q=11 (1011)  ->  143',
      n: 4, M: 13, Q: 11, product: 143, productBin: '10001111', adds: 3, shifts: 4,
      trace: [
        ['add',   0, '1101', '1011', 4],
        ['shift', 0, '0110', '1101', 3],
        ['add',   1, '0011', '1101', 3],
        ['shift', 0, '1001', '1110', 2],
        ['skip',  0, '1001', '1110', 2],
        ['shift', 0, '0100', '1111', 1],
        ['add',   1, '0001', '1111', 1],
        ['shift', 0, '1000', '1111', 0]
      ]
    },
    {
      name: 'TC2  n=4, M=15 (1111), Q=15 (1111)  ->  225 (largest 4-bit inputs)',
      n: 4, M: 15, Q: 15, product: 225, productBin: '11100001', adds: 4, shifts: 4,
      trace: [
        ['add',   0, '1111', '1111', 4],
        ['shift', 0, '0111', '1111', 3],
        ['add',   1, '0110', '1111', 3],
        ['shift', 0, '1011', '0111', 2],
        ['add',   1, '1010', '0111', 2],
        ['shift', 0, '1101', '0011', 1],
        ['add',   1, '1100', '0011', 1],
        ['shift', 0, '1110', '0001', 0]
      ]
    },
    {
      name: 'TC3  n=8, M=200, Q=173  ->  34600 (8-bit, five 1-bits in Q)',
      n: 8, M: 200, Q: 173, product: 34600, productBin: '1000011100101000', adds: 5, shifts: 8,
      trace: [
        ['add',   0, '11001000', '10101101', 8],
        ['shift', 0, '01100100', '01010110', 7],
        ['skip',  0, '01100100', '01010110', 7],
        ['shift', 0, '00110010', '00101011', 6],
        ['add',   0, '11111010', '00101011', 6],
        ['shift', 0, '01111101', '00010101', 5],
        ['add',   1, '01000101', '00010101', 5],
        ['shift', 0, '10100010', '10001010', 4],
        ['skip',  0, '10100010', '10001010', 4],
        ['shift', 0, '01010001', '01000101', 3],
        ['add',   1, '00011001', '01000101', 3],
        ['shift', 0, '10001100', '10100010', 2],
        ['skip',  0, '10001100', '10100010', 2],
        ['shift', 0, '01000110', '01010001', 1],
        ['add',   1, '00001110', '01010001', 1],
        ['shift', 0, '10000111', '00101000', 0]
      ]
    },
    {
      name: 'TC4  n=5, M=21, Q=0  ->  0 (zero multiplier: no additions)',
      n: 5, M: 21, Q: 0, product: 0, productBin: '0000000000', adds: 0, shifts: 5, trace: null
    },
    {
      name: 'TC5  n=6, M=1, Q=63  ->  63 (all multiplier bits set: 6 additions)',
      n: 6, M: 1, Q: 63, product: 63, productBin: '000000111111', adds: 6, shifts: 6, trace: null
    }
  ];

  function runAllTests(log) {
    var results = { passed: 0, failed: 0 };
    function check(label, cond, detail) {
      if (cond) { results.passed++; log('PASS  ' + label); }
      else { results.failed++; log('FAIL  ' + label + (detail ? '  -> ' + detail : '')); }
    }

    HAND_CASES.forEach(function (tc) {
      log('');
      log(tc.name);
      var r = E.run(tc.n, tc.M, tc.Q);
      var last = r.states[r.states.length - 1];
      check('product value', r.product === tc.product, 'got ' + r.product);
      check('product bits A.Q = ' + tc.productBin,
        E.toBin(last.A, tc.n) + E.toBin(last.Q, tc.n) === tc.productBin,
        'got ' + E.toBin(last.A, tc.n) + E.toBin(last.Q, tc.n));
      check('additions = ' + tc.adds + ' (popcount of Q)', r.adds === tc.adds && r.adds === E.popcount(tc.Q), 'got ' + r.adds);
      check('shifts = ' + tc.shifts + ' (= n)', r.shifts === tc.shifts, 'got ' + r.shifts);
      check('final SC = 0', last.SC === 0);
      if (tc.trace) {
        var states = r.states.slice(1); // skip init
        check('trace has ' + tc.trace.length + ' micro-steps', states.length === tc.trace.length, 'got ' + states.length);
        tc.trace.forEach(function (row, i) {
          var s = states[i];
          if (!s) return;
          var got = [s.action, s.C, E.toBin(s.A, tc.n), E.toBin(s.Q, tc.n), s.SC];
          check('row ' + (i + 1) + ' ' + row.join(' '), got.join() === row.join(), 'got ' + got.join(' '));
        });
      }
    });

    log('');
    log('Exhaustive check: every (M, Q) pair for n = 4..8 against M x Q');
    var total = 0, bad = 0;
    for (var n = E.MIN_N; n <= E.MAX_N; n++) {
      var lim = Math.pow(2, n);
      for (var M = 0; M < lim; M++) {
        for (var Q = 0; Q < lim; Q++) {
          var r2 = E.run(n, M, Q);
          total++;
          if (!r2.correct || r2.adds !== E.popcount(Q) || r2.shifts !== n) bad++;
        }
      }
    }
    check(total + ' input pairs, ' + bad + ' mismatches', bad === 0);

    log('');
    log('Input validation');
    check('rejects n=3', E.validate(3, 1, 1) !== null);
    check('rejects n=9', E.validate(9, 1, 1) !== null);
    check('rejects M=16 for n=4', E.validate(4, 16, 1) !== null);
    check('rejects negative Q', E.validate(4, 1, -1) !== null);
    check('rejects non-integer M', E.validate(4, 1.5, 1) !== null);
    check('accepts max values for n=8', E.validate(8, 255, 255) === null);

    log('');
    log('Summary: ' + results.passed + ' passed, ' + results.failed + ' failed');
    return results;
  }

  if (typeof module === 'object' && module.exports && require.main === module) {
    var res = runAllTests(console.log);
    process.exit(res.failed ? 1 : 0);
  }
  return runAllTests;
});
