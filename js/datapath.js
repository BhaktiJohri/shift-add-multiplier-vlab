/*
 * datapath.js — draws the multiplier hardware as an SVG diagram and animates it
 * from engine states.
 *
 *   var dp = Datapath.create(containerEl, n, { onToggle: function (reg, bit) {} });
 *   dp.update(state, prevState);     // redraw registers + light up wires
 *   dp.setEditable(true|false);      // M and Q bits clickable while not started
 *
 * Colour identity (also used in the trace table): M violet, A blue, Q teal,
 * C rose, SC slate.
 */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function bin(v, w) { var s = (v >>> 0).toString(2); while (s.length < w) s = '0' + s; return s; }

  function create(container, n, opts) {
    opts = opts || {};
    var cw = Math.min(46, Math.floor(272 / n)), ch = 40, gap = 12;
    var cX = 70, aX = cX + cw + gap, qX = aX + n * cw + gap, nw = n * cw, qEnd = qX + nw;
    var rowY = 290, mY = 44, addY = 132, addH = 70;
    var W = 940, H = 440;

    var h = [];
    var add = function (s) { h.push(s); };

    add('<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="' + NS + '" role="img" aria-label="Datapath of the shift-and-add multiplier">');
    add('<defs>' + ['g:#cbd5e1', 'o:#f97316', 'b:#2563eb'].map(function (c) {
      var p = c.split(':');
      return '<marker id="arr-' + p[0] + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + p[1] + '"/></marker>';
    }).join('') + '</defs>');

    // ---- wires (drawn first so cells sit on top) ----
    var wM = aX + nw * 0.2, wS = aX + nw * 0.42, wA = aX + nw * 0.78, wCar = aX + nw * 0.24;
    var q0x = qX + (n - 0.5) * cw;
    add('<g class="wires">');
    add('<path id="w-m"   class="wire" d="M' + wM + ' ' + (mY + ch) + ' V' + (addY - 2) + '"/>');
    add('<path id="w-a"   class="wire" d="M' + wA + ' ' + rowY + ' V' + (addY + addH + 2) + '"/>');
    add('<path id="w-sum" class="wire" d="M' + wS + ' ' + (addY + addH) + ' V' + (rowY - 2) + '"/>');
    add('<path id="w-car" class="wire" d="M' + wCar + ' ' + (addY + addH) + ' V246 H' + (cX + cw / 2) + ' V' + (rowY - 2) + '"/>');
    add('<path id="w-q0"  class="wire" d="M' + q0x + ' ' + rowY + ' V186 H718"/>');
    add('<path id="w-add" class="wire" d="M718 150 H' + (aX + nw * 0.955) + '"/>');
    add('<path id="w-dec" class="wire" d="M790 214 V260"/>');
    add('<path id="w-shf" class="wire" d="M905 214 V402 H' + (qEnd + 3) + '"/>');
    add('</g>');
    add('<text class="wl" x="' + (wM + 8) + '" y="' + (mY + ch + 34) + '">M</text>');
    add('<text class="wl" x="' + (wS + 8) + '" y="' + (rowY - 36) + '">sum</text>');
    add('<text class="wl" x="' + (wA + 8) + '" y="' + (rowY - 36) + '">A</text>');
    add('<text class="wl" x="' + (cX + cw / 2 + 8) + '" y="262">carry</text>');
    add('<text class="wl" x="' + (q0x + 8) + '" y="250">Q₀</text>');
    add('<text class="wl" x="' + (aX + nw + 60) + '" y="144">add</text>');
    add('<text class="wl" x="796" y="242">dec</text>');

    // ---- M register ----
    add('<g class="reg reg-m"><text class="rname" x="' + aX + '" y="' + (mY - 12) + '">M · multiplicand</text>');
    for (var i = 0; i < n; i++) {
      add('<g class="cell" data-reg="M" data-bit="' + (n - 1 - i) + '"><rect x="' + (aX + i * cw) + '" y="' + mY + '" width="' + (cw - 3) + '" height="' + ch + '" rx="6"/><text x="' + (aX + i * cw + (cw - 3) / 2) + '" y="' + (mY + ch / 2 + 6) + '">0</text></g>');
    }
    add('<text class="rval" id="v-m" x="' + (aX + nw + 6) + '" y="' + (mY + ch / 2 + 5) + '"></text></g>');

    // ---- adder ----
    var px = aX, pw = nw;
    add('<g class="adder" id="adder"><polygon points="' +
      [px, addY, px + pw * 0.38, addY, px + pw * 0.5, addY + 14, px + pw * 0.62, addY, px + pw, addY, px + pw * 0.82, addY + addH, px + pw * 0.18, addY + addH].join(' ') +
      '"/><text x="' + (px + pw / 2) + '" y="' + (addY + 46) + '" text-anchor="middle">n-bit adder</text></g>');

    // ---- C, A, Q row ----
    add('<g class="reg reg-c"><g class="cell" data-reg="C" data-bit="0"><rect x="' + cX + '" y="' + rowY + '" width="' + (cw - 3) + '" height="' + ch + '" rx="6"/><text x="' + (cX + (cw - 3) / 2) + '" y="' + (rowY + ch / 2 + 6) + '">0</text></g>');
    add('<text class="rname" x="' + cX + '" y="' + (rowY + ch + 22) + '">C</text><text class="rsub" x="' + cX + '" y="' + (rowY + ch + 38) + '">carry</text></g>');

    add('<g class="reg reg-a">');
    for (i = 0; i < n; i++) {
      add('<g class="cell" data-reg="A" data-bit="' + (n - 1 - i) + '"><rect x="' + (aX + i * cw) + '" y="' + rowY + '" width="' + (cw - 3) + '" height="' + ch + '" rx="6"/><text x="' + (aX + i * cw + (cw - 3) / 2) + '" y="' + (rowY + ch / 2 + 6) + '">0</text></g>');
    }
    add('<text class="rname" x="' + aX + '" y="' + (rowY + ch + 22) + '">A · accumulator</text><text class="rval" id="v-a" x="' + aX + '" y="' + (rowY + ch + 38) + '"></text></g>');

    add('<g class="reg reg-q">');
    for (i = 0; i < n; i++) {
      add('<g class="cell" data-reg="Q" data-bit="' + (n - 1 - i) + '"><rect x="' + (qX + i * cw) + '" y="' + rowY + '" width="' + (cw - 3) + '" height="' + ch + '" rx="6"/><text x="' + (qX + i * cw + (cw - 3) / 2) + '" y="' + (rowY + ch / 2 + 6) + '">0</text></g>');
    }
    add('<text class="rname" x="' + qX + '" y="' + (rowY + ch + 22) + '">Q · multiplier</text><text class="rval" id="v-q" x="' + qX + '" y="' + (rowY + ch + 38) + '"></text>');
    add('<text class="q0tag" x="' + (qX + (n - 1) * cw + (cw - 3) / 2) + '" y="' + (rowY - 8) + '" text-anchor="middle" id="q0tag"></text></g>');

    // shift bracket
    add('<path id="bracket" class="bracket" d="M' + cX + ' 392 V402 H' + qEnd + ' V392"/>');
    add('<text class="bracket-t" id="bracket-t" x="' + ((cX + qEnd) / 2) + '" y="426" text-anchor="middle">shift right  →</text>');

    // ---- control unit ----
    add('<g class="ctl"><rect x="720" y="96" width="200" height="118" rx="14"/>' +
      '<text class="ctl-h" x="738" y="122">CONTROL UNIT</text>' +
      '<text class="ctl-q" x="738" y="158">Q₀ = <tspan id="c-q0">–</tspan></text>' +
      '<rect id="c-pill" class="pill" x="738" y="172" width="164" height="28" rx="14"/>' +
      '<text id="c-next" class="ctl-n" x="820" y="191" text-anchor="middle">Next: –</text></g>');

    // ---- SC ----
    add('<g class="reg reg-sc"><rect class="scbox" x="720" y="262" width="170" height="86" rx="14"/>' +
      '<text class="rname" x="736" y="284">SC · counter</text>');
    for (i = 0; i < 4; i++) {
      add('<g class="cell" data-reg="SC" data-bit="' + (3 - i) + '"><rect x="' + (736 + i * 36) + '" y="294" width="33" height="34" rx="6"/><text x="' + (736 + i * 36 + 16.5) + '" y="316">0</text></g>');
    }
    add('<text class="rval" id="v-sc" x="736" y="342"></text></g>');

    add('</svg>');
    container.innerHTML = h.join('');
    var svg = container.firstChild;

    // ---- references ----
    function cells(reg) {
      return [].slice.call(svg.querySelectorAll('.cell[data-reg="' + reg + '"]'));
    }
    var C = { M: cells('M'), A: cells('A'), Q: cells('Q'), C: cells('C'), SC: cells('SC') };
    var wires = {};
    ['m', 'a', 'sum', 'car', 'q0', 'add', 'dec', 'shf'].forEach(function (k) { wires[k] = svg.querySelector('#w-' + k); });
    var bracket = svg.querySelector('#bracket'), bracketT = svg.querySelector('#bracket-t'), adder = svg.querySelector('#adder');
    var pill = svg.querySelector('#c-pill'), nextTxt = svg.querySelector('#c-next');
    var ids = {};
    ['v-m', 'v-a', 'v-q', 'v-sc', 'c-q0', 'q0tag'].forEach(function (k) { ids[k] = svg.querySelector('#' + k); });

    var editable = false;
    svg.addEventListener('click', function (e) {
      var g = e.target.closest && e.target.closest('.cell');
      if (!g || !editable) return;
      var reg = g.getAttribute('data-reg');
      if ((reg === 'M' || reg === 'Q') && opts.onToggle) opts.onToggle(reg, Number(g.getAttribute('data-bit')));
    });

    function paint(list, value, width, prevValue, changed) {
      var str = bin(value, width);
      list.forEach(function (g, i) {
        var bit = str[i];
        var t = g.querySelector('text');
        if (t.textContent !== bit) t.textContent = bit;
        g.classList.toggle('b1', bit === '1');
        g.classList.toggle('b0', bit === '0');
        var was = prevValue === undefined ? bit : bin(prevValue, width)[i];
        g.classList.remove('pop');
        if (changed && was !== bit) { void g.getBBox(); g.classList.add('pop'); }
      });
    }

    function setWire(el, cls) {
      el.classList.remove('on', 'next');
      if (cls) el.classList.add(cls);
    }

    function update(s, prev) {
      var fresh = !prev;
      var sliding = !fresh && s.action === 'shift';
      paint(C.M, s.M, n, prev && prev.M, !fresh);
      paint(C.A, s.A, n, prev && prev.A, !fresh && !sliding);
      paint(C.Q, s.Q, n, prev && prev.Q, !fresh && !sliding);
      paint(C.C, s.C, 1, prev && prev.C, !fresh && !sliding);
      paint(C.SC, s.SC, 4, prev && prev.SC, !fresh);
      [].concat(C.C, C.A, C.Q).forEach(function (g) {          // a shift slides every bit one place right
        g.classList.remove('slide');
        if (sliding) { void g.getBBox(); g.classList.add('slide'); }
      });
      ids['v-m'].textContent = '= ' + s.M;
      ids['v-a'].textContent = '= ' + s.A;
      ids['v-q'].textContent = '= ' + s.Q;
      ids['v-sc'].textContent = 'cycles left: ' + s.SC;

      var deciding = s.phase === 'add';
      C.Q[n - 1].classList.toggle('hot', deciding);
      ids['q0tag'].textContent = deciding ? 'Q₀' : '';
      ids['c-q0'].textContent = s.phase === 'done' ? '–' : String(s.Q & 1);

      // wires: "on" = just happened, "next" = what will happen next
      var on = {}, next = {};
      if (s.action === 'add') { on.m = on.a = on.sum = on.add = true; if (s.C) on.car = true; }
      if (s.action === 'skip') on.q0 = true;
      if (s.action === 'shift') { on.shf = on.dec = true; }
      if (!opts.practice) {                       // practice mode hides the "what comes next" hints
        if (s.phase === 'add') next.q0 = true;
        if (s.phase === 'shift') next.shf = next.dec = true;
      }
      Object.keys(wires).forEach(function (k) { setWire(wires[k], on[k] ? 'on' : (next[k] ? 'next' : null)); });
      bracket.classList.toggle('on', s.action === 'shift');
      bracket.classList.toggle('next', !opts.practice && s.phase === 'shift');
      bracketT.classList.toggle('on', s.action === 'shift' || (!opts.practice && s.phase === 'shift'));
      adder.classList.toggle('on', s.action === 'add');

      var label, mode;
      if (s.phase === 'done') { label = 'DONE · product in A,Q'; mode = 'done'; }
      else if (s.phase === 'add') { mode = (s.Q & 1) ? 'add' : 'skip'; label = 'Next: ' + (mode === 'add' ? 'ADD M to A' : 'SKIP (no add)'); }
      else { mode = 'shift'; label = 'Next: SHIFT right'; }
      if (opts.practice && s.phase !== 'done') { label = 'Your move'; mode = 'idle'; ids['c-q0'].textContent = '?'; }
      nextTxt.textContent = label;
      pill.setAttribute('class', 'pill ' + mode);
    }

    return {
      svg: svg,
      update: update,
      setEditable: function (v) {
        editable = !!v;
        [].concat(C.M, C.Q).forEach(function (g) { g.classList.toggle('edit', editable); });
      }
    };
  }

  root.Datapath = { create: create };
})(window);
