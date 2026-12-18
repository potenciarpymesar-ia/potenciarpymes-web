/* Animación liviana de las páginas de producto.
   Usa el GSAP de /vendor. Sin GSAP o con prefers-reduced-motion: todo queda quieto y visible.
   El texto siempre está en el HTML; esto solo agrega movimiento. */
(function () {
  var gsap = window.gsap;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!gsap || reduced.matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('pr-motion');

  var paused = false;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pr-motion-toggle';
  btn.textContent = 'Pausar animación';
  btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', function () {
    paused = !paused;
    paused ? gsap.globalTimeline.pause() : gsap.globalTimeline.resume();
    btn.textContent = paused ? 'Reanudar animación' : 'Pausar animación';
    btn.setAttribute('aria-pressed', String(paused));
  });
  document.body.appendChild(btn);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) gsap.globalTimeline.pause();
    else if (!paused) gsap.globalTimeline.resume();
  });

  function onView(el, fn) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } });
    }, { threshold: 0.15 });
    io.observe(el);
  }

  // Cada sección aparece al entrar en pantalla.
  document.querySelectorAll('.pp-proof, .ia-faq, .dd-final').forEach(function (el) {
    gsap.set(el, { opacity: 0, y: 12 });
    onView(el, function (t) { gsap.to(t, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }); });
  });

  // Tablas incluye / no incluye: fila por fila.
  document.querySelectorAll('.pr-table tbody').forEach(function (tb) {
    var rows = tb.querySelectorAll('tr');
    gsap.set(rows, { opacity: 0 });
    onView(tb, function () { gsap.to(rows, { opacity: 1, duration: 0.3, stagger: 0.1 }); });
  });

  // Planes: suben en escalera.
  document.querySelectorAll('.pr-plans').forEach(function (list) {
    var cards = list.querySelectorAll('.pr-plan');
    gsap.set(cards, { opacity: 0, y: 24 });
    onView(list, function () { gsap.to(cards, { opacity: 1, y: 0, duration: 0.5, stagger: 0.12, ease: 'power3.out', clearProps: 'transform' }); });
  });

  // Lista bloqueada.
  document.querySelectorAll('.pr-locked').forEach(function (list) {
    var items = list.querySelectorAll('li');
    gsap.set(items, { opacity: 0, x: -10 });
    onView(list, function () { gsap.to(items, { opacity: 1, x: 0, duration: 0.3, stagger: 0.08 }); });
  });

  // Ejemplo del agente: el borrador se escribe y aparece Aprobar.
  document.querySelectorAll('[data-type]').forEach(function (el) {
    var full = el.textContent;
    var approve = el.parentNode.querySelector('.pr-approve');
    el.textContent = '';
    if (approve) gsap.set(approve, { opacity: 0 });
    onView(el, function () {
      var state = { n: 0 };
      gsap.to(state, {
        n: full.length, duration: 1.5, ease: 'none',
        onUpdate: function () { el.textContent = full.slice(0, Math.round(state.n)); },
        onComplete: function () { el.textContent = full; if (approve) gsap.to(approve, { opacity: 1, duration: 0.3 }); }
      });
    });
  });
})();
