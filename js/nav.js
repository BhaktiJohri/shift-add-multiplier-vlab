/* Injects the shared site header/navigation so every page stays in sync. */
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
  var here = location.pathname.split('/').pop() || 'index.html';
  var links = pages.map(function (p) {
    var cur = (p[0] === here || (here === '' && p[0] === 'index.html')) ? ' aria-current="page"' : '';
    return '<a href="' + p[0] + '"' + cur + '>' + p[1] + '</a>';
  }).join('');
  var h = document.createElement('header');
  h.className = 'site';
  h.innerHTML = '<div class="wrap"><span class="title">Virtual Lab · Shift-and-Add Multiplier</span><nav aria-label="Lab sections">' + links + '</nav></div>';
  document.body.insertBefore(h, document.body.firstChild);
})();
