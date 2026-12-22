/* Tablero del chequeo web: recorre las señales de la lista «Qué mira este chequeo».
   Sin JavaScript o con reduced-motion queda fijo en la primera. */
(function () {
  var items = document.querySelectorAll('[data-flap]');
  var board = document.getElementById('awBoard');
  var summary = document.getElementById('awSummary');
  var button = document.getElementById('awPause');
  if (!items.length || !board || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  var cells = [], active = 0, paused = false;
  board.textContent = '';
  for (var c = 0; c < 13; c++) cells.push(board.appendChild(document.createElement('span')));

  function show(index, animate) {
    var label = items[index].getAttribute('data-flap');
    summary.textContent = items[index].textContent;
    cells.forEach(function (cell, i) {
      var target = label.charAt(i) || '\u00a0';
      cell.className = 'aw-cell';
      if (!animate || cell.textContent === target) { cell.textContent = target; return; }
      for (var k = 0; k <= 3; k++) setTimeout(function (step) {
        cell.textContent = step === 3 ? target : ABC.charAt((i * 7 + step * 11) % ABC.length);
        if (cell.animate) cell.animate([{ transform: 'rotateX(-80deg)' }, { transform: 'none' }], 70);
      }, i * 35 + k * 75, k);
    });
  }

  show(0, false);
  setInterval(function () {
    if (paused || document.hidden) return;
    active = (active + 1) % items.length;
    show(active, true);
  }, 3600);

  button.hidden = false;
  button.addEventListener('click', function () {
    paused = !paused;
    document.body.classList.toggle('aw-paused', paused);
    button.textContent = paused ? 'Reanudar animación' : 'Pausar animación';
    button.setAttribute('aria-pressed', String(paused));
  });
})();
