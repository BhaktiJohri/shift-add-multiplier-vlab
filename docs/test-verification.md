# Test verification: hand-calculated values vs. simulator

**Tester:** Apaar Rao (GitHub: apaarrao)    **Developer:** Bhakti Johri (GitHub: BhaktiJohri)

All values in the "Hand calculation" tables were worked out on paper from the algorithm
(A ← 0, C ← 0, SC ← n; if Q₀ = 1 then C,A ← A + M; shift right C,A,Q; SC ← SC − 1) and typed into
`tests/test-cases.js` as expected values. The program then ran the same inputs and compared every
row. Result: **67 checks, 0 failures** (`node tests/test-cases.js`, or open `tests/tests.html`).

Notation: after each micro-operation the row shows C, A, Q, SC. "add" rows show the state after
the addition; "shift" rows show the state after the shift.

## Test case 1: n = 4, M = 1101 (13), Q = 1011 (11); expected 13 × 11 = 143

| Cycle | Q₀ | Operation | C | A | Q | SC |
|---|---|---|---|---|---|---|
| init | – | load | 0 | 0000 | 1011 | 4 |
| 1 | 1 | add: 0000 + 1101 = 0 1101 | 0 | 1101 | 1011 | 4 |
| 1 |   | shift | 0 | 0110 | 1101 | 3 |
| 2 | 1 | add: 0110 + 1101 = 1 0011 | 1 | 0011 | 1101 | 3 |
| 2 |   | shift | 0 | 1001 | 1110 | 2 |
| 3 | 0 | skip | 0 | 1001 | 1110 | 2 |
| 3 |   | shift | 0 | 0100 | 1111 | 1 |
| 4 | 1 | add: 0100 + 1101 = 1 0001 | 1 | 0001 | 1111 | 1 |
| 4 |   | shift | 0 | 1000 | 1111 | 0 |

A,Q = 1000 1111 = 128 + 8 + 4 + 2 + 1 = **143** ✓. Additions 3 (= ones in 1011), shifts 4 (= n).

## Test case 2: n = 4, M = 1111 (15), Q = 1111 (15); expected 225

| Cycle | Q₀ | Operation | C | A | Q | SC |
|---|---|---|---|---|---|---|
| init | – | load | 0 | 0000 | 1111 | 4 |
| 1 | 1 | add: 0000 + 1111 = 0 1111 | 0 | 1111 | 1111 | 4 |
| 1 |   | shift | 0 | 0111 | 1111 | 3 |
| 2 | 1 | add: 0111 + 1111 = 1 0110 | 1 | 0110 | 1111 | 3 |
| 2 |   | shift | 0 | 1011 | 0111 | 2 |
| 3 | 1 | add: 1011 + 1111 = 1 1010 | 1 | 1010 | 0111 | 2 |
| 3 |   | shift | 0 | 1101 | 0011 | 1 |
| 4 | 1 | add: 1101 + 1111 = 1 1100 | 1 | 1100 | 0011 | 1 |
| 4 |   | shift | 0 | 1110 | 0001 | 0 |

A,Q = 1110 0001 = 224 + 1 = **225** ✓. Additions 4, shifts 4. This case exercises the carry
flip-flop in every cycle after the first.

## Test case 3: n = 8, M = 11001000 (200), Q = 10101101 (173); expected 34 600

Cross-check by partial products: 173 = 128 + 32 + 8 + 4 + 1, so 200 × 173 = 25 600 + 6 400 + 1 600 + 800 + 200 = 34 600.

| Cycle | Q₀ | Operation | C | A | Q | SC |
|---|---|---|---|---|---|---|
| init | – | load | 0 | 00000000 | 10101101 | 8 |
| 1 | 1 | add: 0 + 200 = 200 | 0 | 11001000 | 10101101 | 8 |
| 1 |   | shift | 0 | 01100100 | 01010110 | 7 |
| 2 | 0 | skip | 0 | 01100100 | 01010110 | 7 |
| 2 |   | shift | 0 | 00110010 | 00101011 | 6 |
| 3 | 1 | add: 50 + 200 = 250 | 0 | 11111010 | 00101011 | 6 |
| 3 |   | shift | 0 | 01111101 | 00010101 | 5 |
| 4 | 1 | add: 125 + 200 = 325 = 256 + 69 | 1 | 01000101 | 00010101 | 5 |
| 4 |   | shift | 0 | 10100010 | 10001010 | 4 |
| 5 | 0 | skip | 0 | 10100010 | 10001010 | 4 |
| 5 |   | shift | 0 | 01010001 | 01000101 | 3 |
| 6 | 1 | add: 81 + 200 = 281 = 256 + 25 | 1 | 00011001 | 01000101 | 3 |
| 6 |   | shift | 0 | 10001100 | 10100010 | 2 |
| 7 | 0 | skip | 0 | 10001100 | 10100010 | 2 |
| 7 |   | shift | 0 | 01000110 | 01010001 | 1 |
| 8 | 1 | add: 70 + 200 = 270 = 256 + 14 | 1 | 00001110 | 01010001 | 1 |
| 8 |   | shift | 0 | 10000111 | 00101000 | 0 |

A,Q = 10000111 00101000 = 135 × 256 + 40 = 34 560 + 40 = **34 600** ✓. Additions 5, shifts 8.

## Test case 4: n = 5, M = 21, Q = 0; expected 0

Q₀ = 0 in every cycle, so all five cycles skip: 0 additions, 5 shifts, A,Q = 0000000000 ✓.

## Test case 5: n = 6, M = 1, Q = 63 (111111); expected 63

Q₀ = 1 in every cycle: 6 additions, 6 shifts. A,Q = 000000 111111 = 63 ✓.

## Exhaustive and boundary checks

| Check | Result |
|---|---|
| Every (M, Q) pair for n = 4…8 (87 296 pairs): product = M × Q, additions = popcount(Q), shifts = n | 0 mismatches |
| Rejects n = 3, n = 9, M = 16 at n = 4, negative Q, non-integer M | pass |
| Accepts M = Q = 255 at n = 8 | pass |

## Browser (end-to-end) checks

Driving the real Demo page (`demo.html`, not just the engine) with the same inputs. Practice (`practice.html`) was checked with 13 × 11: pressing SHIFT while Q₀ = 1 was rejected with an explanation and counted as a mistake; the correct ADD/SHIFT sequence ended with SC = 0, A,Q = 1000 1111, and the submitted answer 143 was accepted (1 mistake recorded). The Validation Tool page re-runs every (M, Q) pair for n = 4..8.

| Scenario | Observed |
|---|---|
| n = 4, 13 × 11, micro-steps | table rows identical to Test case 1; result 1000 1111 = 143, "✓ matches", 3 additions, 4 shifts |
| n = 8, binary entry 11001000 × 10101101 | product 10000111 00101000 = 34600, "✓ matches", 5 additions, 8 shifts |
| M = 16 at n = 4 | "Multiplicand M must be an unsigned integer from 0 to 15 for n = 4." and field highlighted |
| M = abc | "Enter whole decimal numbers in the highlighted field(s)." |
| Click bit 2 of Q = 1011 on the hardware diagram | Q field changes to 15 (1111) and the registers redraw |
| n = 8, M = 200, then switch n to 4 | values are fitted to 15, no error shown |
| Datapath / Flowchart tabs | the flowchart view replaces the diagram and back |
| Step back from the finished state | last shift removed, SC returns to 1, result panel hidden |

A defect found in this stage: the result panel originally compared the product with M × (final Q),
but Q holds the low half of the product at the end. It showed "✗ mismatch" for a correct product. It
now uses the original multiplier; verified in the scenarios above.

## Strict test pass on the redesigned lab (Demo, Practice, tools)

Scripted in the browser against `demo.html`, `practice.html` and `validator-report.html`.

| Check | Result |
|---|---|
| Demo: 160 runs (n = 4..8, 32 pairs each: 0×0, 0×max, max×0, max×max, 1×1, max×1, 1×max + 25 random), half by micro-step, half by Full cycle | Product, A,Q bits, last table row, 1+2n table rows, additions (= 1-bits of Q), shifts (= n), diagram registers and result text all correct. 0 failures |
| Demo: Back, Reset, binary format, bit flip, automatic run at 4x, Random | Correct. Bit flip blocked once running |
| Demo: input errors (non-binary, empty, negative, 3.5, 16 at n = 4) | Each gives a specific message |
| Practice: four tasks, a deliberate wrong move in each | Wrong moves rejected, counted (1 each); correct sequences ended with the right A,Q; empty / non-numeric answer refused; wrong answer reported incorrect; attempts logged |
| Validation Tool, Run | 87 296 pairs, 0 mismatches (n = 4..8) |
| Quiz (posttest) | 5/5 when all correct |
| Phone width 375 px | No horizontal overflow after fix |

Defects found and fixed during this pass: (1) Validation Tool reported every pair as failed (it read the wrong field of the `run()` result); (2) Practice wrong-answer message printed the true value as both result and expectation; (3) header overflowed a 375 px screen by 7 px.

## Second strict pass: timing diagram, adder view, slide animation, predict mode

| Check | Result |
|---|---|
| Demo, 160 runs again (n = 4..8) with the new panels | 0 failures; row-by-row sum equals M × Q; timing diagram has 4 signal rows and no cursor at the end; adder view present whenever Q ≠ 0 |
| Row-by-row check ((C,A)·2^k + product bits in Q = M × lowest k bits of Q) | Held in all 1 800 sampled steps |
| Adder view: bit-by-bit sum + carry-out vs A + M | 311 additions checked (n = 4..8), 0 mismatches |
| Shift animation class | Applied to the C, A and Q cells after a SHIFT, not after an ADD |
| Practice with Predict on: tasks 13×11 (wrong op, wrong prediction, hint), 9×6, 25×19 with Predict off, a random task | Operation buttons locked while a prediction is pending; bad format and wrong values rejected; hint shown; all runs ended with the correct A,Q and accepted product; attempts logged with mistakes and hints |
| Phone width 375 px, Demo and Practice | No horizontal overflow |
| Console errors | None |
