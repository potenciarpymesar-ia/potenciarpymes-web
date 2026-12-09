(function () {
  'use strict';

  var STEP = 3.6;          // segundos que queda cada frente en el tablero
  var CELLS = 13;          // fichas del tablero: alcanza para «MERCADO LIBRE»
  var NAMES = ['TIENDANUBE', 'MERCADO LIBRE', 'REDES', 'SEO Y GEO', 'PROCESOS'];
  var ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

  // Controla el hero: revelado del titular, letras que reaccionan al cursor y un único ciclo GSAP
  // que sincroniza tablero split-flap, nodos del esquema SVG y botones de los cinco frentes.
  // Estados: running | paused | still. El texto siempre está en el HTML.
  window.ppInitHomeHero = function (root, environment) {
    if (!root) return null;
    if (root.ppHero) root.ppHero.destroy();   // una sola instancia por hero: nunca listeners duplicados
    var env = environment || window;
    var gsap = env.gsap;
    var doc = env.document || document;
    var media = env.media || window.matchMedia('(prefers-reduced-motion: reduce)');
    var pointerMedia = env.pointerMedia || window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');
    var button = root.querySelector('[data-hero-motion]');
    var all = function (selector) { return Array.from(root.querySelectorAll(selector) || []); };
    var lines = all('.hero-reveal-line');
    var inners = all('.hero-reveal-line > span');
    var channels = all('.hero-channel');
    var channelButtons = all('.hero-channel-btn');
    var captions = all('.hero-channel p');
    var nodes = all('.scene-node');
    var wires = all('.scene-wire');
    var tabs = all('.splitflap-tab');
    var code = root.querySelector('#heroChannelCode');
    var mark = root.querySelector('.hero-hiliter');
    var marquee = root.querySelector('.hero-marquee-track');
    var summary = root.querySelector('#heroChannelSummary');
    var flapWord = root.querySelector('#heroSplitFlapText');
    var title = root.querySelector('#hero-title');
    var cells = [], glyphs = [], centers = [], titleBox = null;
    var animations = [], story = null, flap = null, userPaused = false, inView = true, observer, active = 0;
    var total = Math.max(channels.length, 1);

    // Titular: separa letras sin perder <em> ni <mark>; cada palabra queda entera para que no se corte.
    // Solo con mouse: en pantallas táctiles el efecto no existe y el titular queda tal cual vino en el HTML.
    if (title && doc.createTreeWalker && pointerMedia && pointerMedia.matches && !media.matches) {
      inners.forEach(function (inner) {
        var walker = doc.createTreeWalker(inner, 4), texts = [], node;
        while ((node = walker.nextNode())) texts.push(node);
        texts.forEach(function (text) {
          var fragment = doc.createDocumentFragment();
          text.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { fragment.appendChild(doc.createTextNode(' ')); return; }
            var word = doc.createElement('span'); word.className = 'hero-word';
            Array.from(part).forEach(function (character) {
              var glyph = doc.createElement('span'); glyph.className = 'hero-glyph'; glyph.textContent = character;
              word.appendChild(glyph); glyphs.push(glyph);
            });
            fragment.appendChild(word);
          });
          text.parentNode.replaceChild(fragment, text);
        });
      });
      lines.forEach(function (line) { line.setAttribute('aria-hidden', 'true'); });
    }
    function resetType() { glyphs.forEach(function (glyph) { glyph.style.transform = ''; }); }
    function measureType() {
      resetType(); titleBox = title.getBoundingClientRect();
      centers = glyphs.map(function (glyph) { var box = glyph.getBoundingClientRect(); return { x:box.left + box.width / 2, y:box.top + box.height / 2 }; });
    }
    function moveType(event) {
      if (root.dataset.motion !== 'running' || !pointerMedia || !pointerMedia.matches || event.pointerType === 'touch') return;
      if (!titleBox) measureType();
      glyphs.forEach(function (glyph, index) {
        var dx = centers[index].x - event.clientX, dy = centers[index].y - event.clientY;
        var distance = Math.sqrt(dx * dx + dy * dy), influence = Math.max(0, 1 - distance / 145);
        glyph.style.transform = 'translate3d(' + ((dx / Math.max(distance, 1)) * influence * 5).toFixed(2) + 'px,' + (-influence * 9).toFixed(2) + 'px,0) rotate(' + (dx / 145 * influence * 4).toFixed(2) + 'deg)';
      });
    }
    function leaveType() { resetType(); titleBox = null; }
    if (glyphs.length) {
      title.addEventListener('pointerenter', measureType);
      title.addEventListener('pointermove', moveType);
      title.addEventListener('pointerleave', leaveType);
      env.addEventListener('resize', leaveType);
      env.addEventListener('scroll', leaveType, { passive:true });
    }

    // Tablero: 13 fichas fijas, así el alto y el ancho no cambian con cada palabra.
    if (flapWord && doc.createElement) {
      flapWord.textContent = '';
      for (var c = 0; c < CELLS; c++) {
        var cell = doc.createElement('span'); cell.className = 'flap-cell is-blank'; cell.textContent = ' ';
        flapWord.appendChild(cell); cells.push(cell);
      }
    }
    function setCell(cell, character) {
      cell.textContent = character === ' ' ? ' ' : character;
      cell.classList.toggle('is-blank', character === ' ');
    }
    function stopFlap() {
      if (!flap) return;
      var running = flap; flap = null;   // deja las fichas en su letra final y libera el timeline
      running.progress(1); running.kill();
    }
    function flipBoard(label, animate) {
      if (!cells.length) return;
      stopFlap();
      var target = (label + new Array(CELLS + 1).join(' ')).slice(0, CELLS).split('');
      if (!animate || !gsap) { cells.forEach(function (cell, i) { setCell(cell, target[i]); }); return; }
      flap = gsap.timeline();
      cells.forEach(function (cell, i) {
        if (cell.textContent === target[i]) return;
        var steps = 2 + (i % 3), start = i * 0.035;
        for (var k = 0; k <= steps; k++) {
          var character = k === steps ? target[i] : ALPHABET.charAt((i * 7 + k * 11 + label.length) % ALPHABET.length);
          flap.call(setCell, [cell, character], start + k * 0.075)
            .fromTo(cell, { rotationX:-80 }, { rotationX:0, duration:0.075, ease:'power1.out', immediateRender:false }, start + k * 0.075);
        }
      });
      var own = flap;
      flap.call(function () { if (flap === own) flap = null; });
    }

    // Un solo punto que cambia el frente activo: tablero, resumen, nodos, cables y botones.
    function setActive(index, animate) {
      active = ((index % total) + total) % total;
      channels.forEach(function (channel, i) { if (channel.classList) channel.classList.toggle('is-active', i === active); });
      channelButtons.forEach(function (control, i) { control.setAttribute('aria-pressed', String(i === active)); });
      nodes.forEach(function (node) { node.classList.toggle('is-active', Number(node.getAttribute('data-channel-index')) === active); });
      wires.forEach(function (wire) { wire.classList.toggle('is-active', Number(wire.getAttribute('data-wire')) === active); });
      tabs.forEach(function (tab, i) { tab.classList.toggle('is-active', i === active); });
      if (code) code.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      if (summary && captions[active]) summary.textContent = captions[active].textContent;
      flipBoard(NAMES[active] || '', animate && root.dataset.motion === 'running');
    }

    // El resumen reserva el alto de su texto más largo: cambiar de frente nunca empuja el esquema.
    // Se mide todo en el mismo cuadro, sin pintar entre medio. El CSS ya trae una reserva parecida.
    var frame = 0;
    function lockSummary() {
      frame = 0;
      if (!summary || !captions.length || typeof summary.offsetHeight !== 'number') return;
      var current = summary.textContent, tallest = 0;
      summary.style.minHeight = '';
      captions.forEach(function (caption) { summary.textContent = caption.textContent; tallest = Math.max(tallest, summary.offsetHeight); });
      summary.textContent = current;
      summary.style.minHeight = tallest + 'px';
    }
    function onResize() { if (!frame && env.requestAnimationFrame) frame = env.requestAnimationFrame(lockSummary); }
    if (summary && captions.length && typeof summary.offsetHeight === 'number') {
      lockSummary();
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(lockSummary);
      env.addEventListener('resize', onResize);
    }

    // Elegir un frente: se muestra al instante y el ciclo sigue desde ese frente (sin otro temporizador).
    function choose(index) {
      setActive(index, true);
      if (story) story.seek(active * STEP + 0.01, true);
    }
    var onButton = function (event) { choose(Number(event.currentTarget.getAttribute('data-channel-index'))); };
    var onNode = function (event) { choose(Number(event.currentTarget.getAttribute('data-channel-index'))); };
    channelButtons.forEach(function (control) { control.addEventListener('click', onButton); });
    nodes.forEach(function (node) { node.addEventListener('click', onNode); });

    function sync() {
      var still = !gsap || media.matches;
      var running = !still && !userPaused && !doc.hidden && inView;
      root.dataset.motion = still ? 'still' : running ? 'running' : 'paused';
      animations.forEach(function (animation) { running ? animation.play() : animation.pause(); });
      if (!running) { resetType(); stopFlap(); }
      if (button) {
        button.hidden = still;
        button.setAttribute('aria-pressed', String(userPaused));
        button.textContent = userPaused ? 'Reanudar animación' : 'Pausar animación';
      }
    }

    function clear() {
      animations.forEach(function (animation) { animation.kill(); });
      animations = []; story = null;
      stopFlap();
      root.classList.remove('has-hero-motion');
      if (gsap) {
        gsap.set(lines.concat(inners, cells, marquee ? [marquee] : []), { clearProps:'transform,overflow' });
        if (mark) gsap.set(mark, { clearProps:'backgroundSize' });
      }
    }

    // La entrada esconde el título para revelarlo: solo vale si todavía no se vio.
    // En celular nunca, porque en equipos lentos se veía aparecer, desaparecer y volver.
    function skipEntrance() {
      if (env.matchMedia && env.matchMedia('(max-width: 780px)').matches) return true;
      var perf = env.performance;
      var paint = perf && perf.getEntriesByName && perf.getEntriesByName('first-contentful-paint')[0];
      return !!paint && perf.now() - paint.startTime > 300;
    }

    function build() {
      clear();
      if (gsap && !media.matches) {
        root.classList.add('has-hero-motion');
        var entrance = null;
        if (!skipEntrance() && inners.length) {
          // Revelado tipo cortina: cada línea sube desde su máscara. El texto nunca se desvanece
          // y, si el script falla, queda visible en su lugar.
          entrance = gsap.timeline({ paused:true, defaults:{ ease:'power3.out' } });
          entrance.set(lines, { overflow:'hidden' }, 0)
            .from(inners, { yPercent:105, duration:0.8, stagger:0.09, clearProps:'transform' }, 0)
            .set(lines, { clearProps:'overflow' }, '>');
          // El resaltado se pinta como un marcador, una sola vez (técnica «Hi-Liter» de Text Effects, MIT).
          if (mark) entrance.fromTo(mark, { backgroundSize:'0% 100%' }, { backgroundSize:'100% 100%', duration:0.6, ease:'power2.inOut', clearProps:'backgroundSize' }, 0.5);
        }
        // Los cinco frentes pasan de a uno, en bucle, mientras el hero está visible.
        story = gsap.timeline({ paused:true, repeat:-1 });
        channels.forEach(function (channel, i) { story.call(setActive, [i, true], i * STEP); });
        story.to({}, { duration: total * STEP });
        story.seek(active * STEP + 0.01, true);
        animations = entrance ? [entrance, story] : [story];
        // Cinta de servicios: dos copias iguales, se corre media pista y vuelve a empezar sin salto.
        if (marquee && gsap.to) animations.push(gsap.to(marquee, { xPercent:-50, duration:34, ease:'none', repeat:-1, paused:true }));
      } else {
        setActive(active, false);
      }
      sync();
    }

    function toggle() { userPaused = !userPaused; sync(); }
    if (button) button.addEventListener('click', toggle);
    doc.addEventListener('visibilitychange', sync);
    media.addEventListener('change', build);
    if (env.IntersectionObserver) {
      observer = new env.IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting; sync();
      }, { threshold:0.01 });
      observer.observe(root);
    }
    setActive(0, false);
    build();
    var api = {
      choose: choose,
      destroy: function () {
        if (root.ppHero === api) root.ppHero = null;
        clear();
        leaveType();
        if (glyphs.length) {
          title.removeEventListener('pointerenter', measureType);
          title.removeEventListener('pointermove', moveType);
          title.removeEventListener('pointerleave', leaveType);
          env.removeEventListener('resize', leaveType);
          env.removeEventListener('scroll', leaveType);
        }
        channelButtons.forEach(function (control) { control.removeEventListener('click', onButton); });
        nodes.forEach(function (node) { node.removeEventListener('click', onNode); });
        if (env.removeEventListener) env.removeEventListener('resize', onResize);
        if (frame && env.cancelAnimationFrame) env.cancelAnimationFrame(frame);
        if (observer) observer.disconnect();
        if (button) { button.removeEventListener('click', toggle); button.hidden = true; }
        doc.removeEventListener('visibilitychange', sync);
        media.removeEventListener('change', build);
        root.dataset.motion = 'still';
      }
    };
    root.ppHero = api;
    return api;
  };

  window.ppInitHomeHero(document.querySelector('[data-cinematic-hero]'));
})();
