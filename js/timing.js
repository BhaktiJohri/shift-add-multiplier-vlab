/* timing.js: draws the clock and control signals for a whole run and shades the part already executed.
 *   Timing.render(container, n, M, Q, microSteps)   microSteps = 0 .. 2n
 * One clock cycle = add-or-skip (first half) then shift (second half). */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function render(box, n, M, Q, done) {
    var lx = 78, cw = Math.max(64, Math.floor(640 / n)), W = lx + n * cw + 20, H = 236;
    var rows = [
      { id: 'clk', label: 'CLK', y: 52, f: function (k) { return [1, 0]; } },
      { id: 'q0', label: 'Q₀', y: 94, f: function (k) { var b = (Q >> k) & 1; return [b, b]; } },
      { id: 'add', label: 'ADD', y: 136, f: function (k) { return [(Q >> k) & 1, 0]; } },
      { id: 'shf', label: 'SHIFT', y: 178, f: function (k) { return [0, 1]; } }
    ];
    var cursor = lx + (done / 2) * cw;
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="' + NS + '" role="img" aria-label="Timing diagram of the clock and control signals">';
    h += '<defs><clipPath id="tclip"><rect x="0" y="0" width="' + cursor + '" height="' + H + '"/></clipPath></defs>';
    h += '<rect x="' + lx + '" y="22" width="' + (cursor - lx) + '" height="' + (H - 44) + '" fill="#eef7fc"/>';
    for (var k = 0; k < n; k++) {
      var x0 = lx + k * cw;
      h += '<line x1="' + x0 + '" y1="22" x2="' + x0 + '" y2="' + (H - 22) + '" stroke="#e3e6ea"/>';
      h += '<line x1="' + (x0 + cw / 2) + '" y1="30" x2="' + (x0 + cw / 2) + '" y2="' + (H - 30) + '" stroke="#eef0f3" stroke-dasharray="3 4"/>';
      h += '<text class="tl" x="' + (x0 + 6) + '" y="16">cycle ' + (k + 1) + '</text>';
      h += '<text class="tl tsc" x="' + (x0 + 6) + '" y="' + (H - 6) + '">SC = ' + (n - k) + '</text>';
    }
    h += '<line x1="' + (lx + n * cw) + '" y1="22" x2="' + (lx + n * cw) + '" y2="' + (H - 22) + '" stroke="#e3e6ea"/>';
    h += '<text class="tl tsc" x="' + (lx + n * cw - 52) + '" y="16">SC = 0</text>';
    rows.forEach(function (r) {
      h += '<text class="tr" x="6" y="' + (r.y + 5) + '">' + r.label + '</text>';
      var hi = r.y - 12, lo = r.y + 12, d = '', prevLvl = null;
      for (var k2 = 0; k2 < n; k2++) {
        var lv = r.f(k2);
        for (var half = 0; half < 2; half++) {
          var x = lx + k2 * cw + half * cw / 2, y = lv[half] ? hi : lo;
          d += (prevLvl === null ? 'M' + x + ' ' + y : 'L' + x + ' ' + prevLvl + ' L' + x + ' ' + y) + ' L' + (x + cw / 2) + ' ' + y + ' ';
          prevLvl = y;
        }
      }
      h += '<path class="tw base" d="' + d + '"/>';
      h += '<path class="tw ' + r.id + '" d="' + d + '" clip-path="url(#tclip)"/>';
    });
    if (done > 0 && done < 2 * n) h += '<line x1="' + cursor + '" y1="22" x2="' + cursor + '" y2="' + (H - 22) + '" stroke="#ff6600" stroke-width="2.5"/>';
    h += '</svg>';
    box.innerHTML = h;
  }

  root.Timing = { render: render };
})(window);
