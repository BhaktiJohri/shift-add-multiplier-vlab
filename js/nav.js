/* nav.js — builds the shared lab shell: header, hamburger menu, left section list, Tools row. */
(function () {
  var pages = [
    ['index.html', 'Aim'], ['theory.html', 'Theory'], ['objective.html', 'Objective'], ['procedure.html', 'Procedure'],
    ['pretest.html', 'Pretest'], ['demo.html', 'Demo'], ['practice.html', 'Practice'], ['posttest.html', 'Posttest'],
    ['assignment.html', 'Assignment'], ['references.html', 'References'], ['contributors.html', 'Contributors'], ['feedback.html', 'Feedback']
  ];
  var file = location.pathname.split('/').pop() || 'index.html';
  var wide = document.body.hasAttribute('data-wide');      // Demo / Practice open with the menu closed
  var mark = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M12 11v3"/></svg>';
  var ISSUES = 'https://github.com/BhaktiJohri/shift-add-multiplier-vlab/issues';

  var head = document.createElement('header');
  head.className = 'vl-header';
  head.innerHTML = '<div class="vl-bar">' +
    '<button class="vl-burger" id="burger" type="button" aria-label="Toggle section menu" aria-controls="sidenav">☰</button>' +
    '<a class="vl-brand" href="index.html"><span class="mark">' + mark + '</span><span>Virtual<br>Lab</span></a>' +
    '<div class="vl-title" role="heading" aria-level="1">Shift-and-Add Multiplier</div>' +
    '<div class="vl-actions"><a class="vl-pill" href="feedback.html">Rate Me</a><a class="vl-pill" href="' + ISSUES + '" target="_blank" rel="noopener">Report a Bug</a></div></div>';

  var side = document.createElement('nav');
  side.className = 'vl-side'; side.id = 'sidenav'; side.setAttribute('aria-label', 'Lab sections');
  side.innerHTML = pages.map(function (p) {
    return '<a href="' + p[0] + '"' + (p[0] === file ? ' aria-current="page"' : '') + '>' + p[1] + '</a>';
  }).join('');

  var main = document.getElementById('main');
  var layout = document.createElement('div');
  layout.className = 'vl-layout';
  main.parentNode.insertBefore(layout, main);
  layout.appendChild(side); layout.appendChild(main);
  document.body.insertBefore(head, layout);

  if (!wide) {
    var tools = document.createElement('div');
    tools.className = 'vl-tools';
    tools.innerHTML = '<span class="t">Tools ›</span><a class="vl-pill" href="performance-report.html">Performance Tool</a><a class="vl-pill" href="validator-report.html">Validation Tool</a>';
    main.insertBefore(tools, main.firstChild);
  }

  var small = window.matchMedia('(max-width: 1000px)');
  function setOpen(open) {
    document.body.classList.toggle('nav-closed', !open);
    document.getElementById('burger').setAttribute('aria-expanded', String(open));
  }
  setOpen(!wide && !small.matches);
  if (window.innerWidth < 700) { var d = document.querySelector('details.instr'); if (d) d.removeAttribute('open'); }
  document.getElementById('burger').addEventListener('click', function () { setOpen(document.body.classList.contains('nav-closed')); });
})();
