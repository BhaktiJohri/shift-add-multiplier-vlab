/*
 * engine.js — register-level model of the sequential shift-and-add multiplier
 * for unsigned binary numbers.
 *
 * Registers
 *   M  : multiplicand (n bits, never changes)
 *   Q  : multiplier   (n bits, shifted right each cycle; ends as low half of product)
 *   A  : accumulator  (n bits, starts at 0; ends as high half of product)
 *   C  : carry flip-flop (1 bit, holds carry-out of A + M)
 *   SC : sequence (down) counter, starts at n
 *
 * One clock cycle = two micro-operations:
 *   1. if Q0 = 1 then C,A <- A + M   else no operation   ("add" / "skip")
 *   2. shift C,A,Q right by one bit; SC <- SC - 1         ("shift")
 * The algorithm stops when SC reaches 0. Product = A,Q (2n bits).
 *
 * The engine is pure (no DOM). States are plain immutable objects, so the UI
 * can keep a history array for "step back". Works in the browser
 * (window.ShiftAdd) and in Node (module.exports) for automated tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ShiftAdd = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MIN_N = 4;
  var MAX_N = 8;

  function toBin(value, width) {
    var s = (value >>> 0).toString(2);
    while (s.length < width) s = '0' + s;
    return s;
  }

  function popcount(v) {
    var c = 0;
    while (v) { c += v & 1; v >>>= 1; }
    return c;
  }

  /** Returns an error message, or null when the inputs are valid. */
  function validate(n, M, Q) {
    if (!Number.isInteger(n) || n < MIN_N || n > MAX_N) {
      return 'Word length n must be an integer from ' + MIN_N + ' to ' + MAX_N + '.';
    }
    var max = Math.pow(2, n) - 1;
    if (!Number.isInteger(M) || M < 0 || M > max) {
      return 'Multiplicand M must be an unsigned integer from 0 to ' + max + ' for n = ' + n + '.';
    }
    if (!Number.isInteger(Q) || Q < 0 || Q > max) {
      return 'Multiplier Q must be an unsigned integer from 0 to ' + max + ' for n = ' + n + '.';
    }
    return null;
  }

  /** Initial state: A = 0, C = 0, SC = n, M and Q loaded. */
  function init(n, M, Q) {
    var err = validate(n, M, Q);
    if (err) throw new RangeError(err);
    return Object.freeze({
      n: n, M: M, Q: Q, A: 0, C: 0, SC: n,
      cycle: 0,          // clock cycle currently in progress / last completed
      phase: 'add',      // next micro-operation: 'add' (decide) | 'shift' | 'done'
      q0: null,          // Q0 examined in the current cycle
      action: 'init',    // micro-operation that produced this state: init | add | skip | shift
      sum: null,         // full (n+1)-bit result of A + M when action === 'add'
      adds: 0,
      shifts: 0
    });
  }

  /** Performs exactly one micro-operation and returns the new state. */
  function step(s) {
    if (s.phase === 'done') return s;
    var n = s.n;
    var mask = Math.pow(2, n) - 1;
    var t = Object.assign({}, s);

    if (s.phase === 'add') {
      t.cycle = s.cycle + 1;
      t.q0 = s.Q & 1;
      if (t.q0 === 1) {
        var sum = s.A + s.M;           // up to n+1 bits
        t.sum = sum;
        t.C = sum > mask ? 1 : 0;      // carry-out goes to C
        t.A = sum & mask;
        t.adds = s.adds + 1;
        t.action = 'add';
      } else {
        t.sum = null;
        t.action = 'skip';
      }
      t.phase = 'shift';
    } else { // 'shift'
      var aLsb = s.A & 1;
      t.Q = (s.Q >>> 1) | (aLsb << (n - 1));   // A0 -> Q(n-1)
      t.A = (s.A >>> 1) | (s.C << (n - 1));    // C  -> A(n-1)
      t.C = 0;                                 // 0  -> C
      t.SC = s.SC - 1;
      t.shifts = s.shifts + 1;
      t.sum = null;
      t.action = 'shift';
      t.phase = t.SC === 0 ? 'done' : 'add';
    }
    return Object.freeze(t);
  }

  /** Completes the current clock cycle (add/skip followed by shift). */
  function stepCycle(s) {
    if (s.phase === 'done') return [s];
    var out = [];
    var cur = s;
    if (cur.phase === 'add') { cur = step(cur); out.push(cur); }
    if (cur.phase === 'shift') { cur = step(cur); out.push(cur); }
    return out;
  }

  /** The 2n-bit product held in A,Q. */
  function product(s) {
    return s.A * Math.pow(2, s.n) + s.Q;
  }

  /** Runs the whole algorithm, returning every state (init first). */
  function run(n, M, Q) {
    var states = [init(n, M, Q)];
    var guard = 0;
    while (states[states.length - 1].phase !== 'done') {
      states.push(step(states[states.length - 1]));
      if (++guard > 4 * MAX_N + 4) throw new Error('runaway simulation');
    }
    var last = states[states.length - 1];
    return {
      states: states,
      product: product(last),
      expected: M * Q,
      adds: last.adds,
      shifts: last.shifts,
      correct: product(last) === M * Q
    };
  }

  /** Human-readable description of the micro-operation that produced state s. */
  function describe(s, prev) {
    var n = s.n;
    switch (s.action) {
      case 'init':
        return 'Initialise: A ← 0, C ← 0, SC ← ' + n + '. M = ' + toBin(s.M, n) +
          ', Q = ' + toBin(s.Q, n) + '.';
      case 'add':
        return 'Cycle ' + s.cycle + ': Q₀ = 1, so add M to A: ' + toBin(prev.A, n) + ' + ' +
          toBin(s.M, n) + ' = ' + toBin(s.sum, n + 1) + ' → C = ' + s.C + ', A = ' + toBin(s.A, n) + '.';
      case 'skip':
        return 'Cycle ' + s.cycle + ': Q₀ = 0, so no addition (A and C unchanged).';
      case 'shift':
        return 'Cycle ' + s.cycle + ': shift C,A,Q right by one bit (C → A' + (n - 1) +
          ', A₀ → Q' + (n - 1) + ', 0 → C); SC ← ' + prev.SC + ' − 1 = ' + s.SC + '.' +
          (s.phase === 'done' ? ' SC = 0, so the multiplication is complete.' : '');
      default:
        return '';
    }
  }

  return {
    MIN_N: MIN_N,
    MAX_N: MAX_N,
    toBin: toBin,
    popcount: popcount,
    validate: validate,
    init: init,
    step: step,
    stepCycle: stepCycle,
    product: product,
    run: run,
    describe: describe
  };
});
