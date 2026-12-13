# Shift-and-Add Multiplier: Virtual Lab

An interactive, register-level simulator of the **sequential shift-and-add algorithm for unsigned binary multiplication**, with theory, procedure, a pretest and a posttest (five self-check questions each).

Registers modelled: **A** (accumulator), **Q** (multiplier), **M** (multiplicand), carry flip-flop **C** and a down counter **SC**, for word lengths **n = 4 to 8** bits. Every step shows the action taken (add M or skip, then shift right) and the contents of C, A, Q; the lab counts additions and shifts and finishes with the 2n-bit product, checked against ordinary multiplication.

**Live demo:** https://shift-add-multiplier-vlab.vercel.app/

## Run it locally

No build step and no dependencies: it is plain HTML, CSS and JavaScript.

**Option 1: open the file.** First extract the whole zip (right-click, Extract All). Then double-click `index.html` in the extracted folder. Do not open a page from inside the zip: Windows copies only that one file, so the styles and scripts are missing. (Everything works from `file://` once extracted.)

**Option 2: any static server**, for example:

```
python -m http.server 8000      # then open http://localhost:8000
```
or
```
npx serve .
```

## Run the tests

Automated checks against hand-calculated values (see `docs/test-verification.md`):

```
node tests/test-cases.js
```
Expected last line: `Summary: 67 passed, 0 failed`. The same tests run in the browser at `tests/tests.html`.

## Pages

| Page | Purpose |
|---|---|
| `index.html` | Aim, outcomes, how to use the lab |
| `theory.html` | Short theory, algorithm, worked example |
| `pretest.html` | 5-question pretest with explanations |
| `procedure.html` | How to use the simulator, suggested experiments |
| `objective.html` | Learning objectives |
| `demo.html` | Guided simulator: hardware diagram, Start/Step/Back, observations, trace table |
| `practice.html` | Learner picks ADD / SHIFT, then predicts the new C, A, Q; wrong answers are explained; hints; random tasks; final product is validated |
| `posttest.html` | 5-question posttest with explanations |
| `assignment.html` | Assignment questions with answers |
| `references.html`, `contributors.html`, `feedback.html` | Supporting pages |
| `performance-report.html` | Tool: Practice attempts (steps, mistakes, result), kept in the browser |
| `validator-report.html` | Tool: runs the simulator on every (M, Q) pair for n = 4..8 and compares with M × Q |

The layout follows the open-source Virtual Labs experiment template (section menu, Tools row, orange header rule). This is an independent project, not an official Virtual Labs experiment.

## Project layout

```
index.html theory.html objective.html procedure.html pretest.html
demo.html practice.html posttest.html assignment.html references.html
contributors.html feedback.html performance-report.html validator-report.html
css/style.css
js/engine.js     pure algorithm (no DOM): init, step, stepCycle, run, validate
js/datapath.js   SVG hardware diagram (registers, adder, control unit, animated wires)
js/sim-ui.js     simulator page: inputs, controls, narration, trace table, CSV export
js/quiz.js       pretest/posttest engine and question bank
js/nav.js        shared header/navigation
tests/           test-cases.js (Node + browser), tests.html
docs/            test-verification.md
vercel.json
```

## Deploy on Vercel

The site is static, so no build command is needed.

1. Push this folder to a GitHub repository.
2. On vercel.com choose **Add New → Project**, import the repository.
3. Framework Preset: **Other**. Leave Build Command and Output Directory empty. Click **Deploy**.

Every later push to the main branch redeploys automatically.

## How the simulator works

`js/engine.js` implements the algorithm as a state machine. Each state is an immutable object (`M, Q, A, C, SC, cycle, phase, adds, shifts…`); `step()` performs one micro-operation (add-or-skip, or shift) and returns the next state. The UI keeps every state in a history array, which is what makes **Back** and the cycle table possible.

```
A ← 0; C ← 0; SC ← n
repeat
    if Q0 = 1 then C,A ← A + M      (add)   else skip
    shift right C,A,Q               (C → A[n-1], A[0] → Q[n-1], 0 → C)
    SC ← SC − 1
until SC = 0
product = A,Q   (2n bits)
```

Additions = number of 1-bits in Q; shifts = n.

## Contributors

- Bhakti Johri ([BhaktiJohri](https://github.com/BhaktiJohri)): design and development
- Apaar Rao ([apaarrao](https://github.com/apaarrao)): testing
