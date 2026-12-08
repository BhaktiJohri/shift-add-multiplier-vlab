/* nav.js — builds the shared lab shell (top bar, breadcrumb, left menu, pager). */
(function () {
  var pages = [
    ['index.html', 'Aim'],
    ['theory.html', 'Theory'],
    ['pretest.html', 'Pretest'],
    ['procedure.html', 'Procedure'],
    ['simulation.html', 'Simulation'],
    ['posttest.html', 'Posttest'],
    ['references.html', 'References']
  ];
  var file = location.pathname.split('/').pop() || 'index.html';
  var idx = 0;
  pages.forEach(function (p, i) { if (p[0] === file) idx = i; });

  var mark = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M12 11v3"/></svg>';

  var top = document.createElement('div');
  top.innerHTML =
    '<header class="top">' +
      '<a class="brand" href="index.html"><span class="mark">' + mark + '</span>' +
      '<span><span class="t" style="display:block">Shift-and-Add Multiplier</span><span class="s">Virtual Lab · Computer Organisation</span></span></a>' +
      '<div class="crumbs"><span>Computer Science &amp; Engineering</span><span>›</span><span>Computer Organisation</span><span>›</span><b>' + pages[idx][1] + '</b></div>' +
      '<span class="spacer"></span>' +
      '<a class="btn sm" href="https://github.com/BhaktiJohri/shift-add-multiplier-vlab/issues" target="_blank" rel="noopener">Report a bug</a>' +
    '</header><div class="stripe"></div>';

  var side = document.createElement('nav');
  side.className = 'sidenav';
  side.setAttribute('aria-label', 'Lab sections');
  side.innerHTML = '<div class="cap">Experiment</div>' + pages.map(function (p, i) {
    return '<a href="' + p[0] + '"' + (i === idx ? ' aria-current="page"' : '') + '><span class="n">' + (i + 1) + '</span>' + p[1] + '</a>';
  }).join('');

  var main = document.getElementById('main');
  var shell = document.createElement('div');
  shell.className = 'shell';
  document.body.insertBefore(top, document.body.firstChild);
  main.parentNode.insertBefore(shell, main);
  shell.appendChild(side);
  shell.appendChild(main);

  var prev = pages[idx - 1], next = pages[idx + 1];
  var pager = document.createElement('div');
  pager.className = 'pager';
  pager.innerHTML =
    (prev ? '<a class="btn" href="' + prev[0] + '">← ' + prev[1] + '</a>' : '<span></span>') +
    (next ? '<a class="btn primary" href="' + next[0] + '">' + next[1] + ' →</a>' : '<span></span>');
  main.appendChild(pager);
})();
