/* Única carga de la medición: Tag Manager (GA4), Píxel de Meta, Google Ads y Clarity.
   Solo funciona en potenciarpymes.ar. Para probar en una vista previa de Vercel o en
   local, agregar ?medir=1 a la dirección (vale en esa pestaña; se apaga con ?medir=0).
   Regla: nunca se envía nombre, teléfono, mail ni texto escrito por la persona. */
(function () {
  'use strict';

  var EVENTS = {
    test_iniciado: ['trackCustom', 'TestIniciado'],
    test_resultado: ['trackCustom', 'TestCompletado'],
    test_completado: ['track', 'Lead', { content_name: 'test_4_preguntas' }],
    chequeo_web_pedido: ['track', 'Lead', { content_name: 'chequeo_web' }],
    contacto_portada: ['track', 'Lead', { content_name: 'contacto_portada' }],
    contacto_web_profesional: ['track', 'Lead', { content_name: 'contacto_web_profesional' }],
    clic_whatsapp: ['track', 'Contact'],
    consulta_diagnostico: ['trackCustom', 'ConsultaDiagnostico']
  };

  // Solo admite el nombre de la acción: los parámetros son fijos.
  window.ppPixel = function (action) {
    if (!Object.prototype.hasOwnProperty.call(EVENTS, action) || typeof window.fbq !== 'function') return;
    window.fbq.apply(window, EVENTS[action]);
  };

  // Fase de captura: cuenta el clic aunque otra parte de la página lo intercepte.
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('data-no-contacto') || !/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(link.href)) return;
    window.ppPixel('clic_whatsapp');
    if (link.getAttribute('data-event') === 'solicitud_diagnostico_completo') window.ppPixel('consulta_diagnostico');
  }, true);

  var host = window.location.hostname;
  var production = host === 'potenciarpymes.ar' || host === 'www.potenciarpymes.ar';
  // Únicos lugares donde se puede habilitar una prueba. Las copias de otros servicios quedan afuera.
  var testHost = host === 'localhost' || host === '127.0.0.1' ||
    /^potenciarpymes-[a-z0-9-]+-potenciar-pymes\.vercel\.app$/.test(host);

  function testRequested() {
    var asked = new URLSearchParams(window.location.search).get('medir');
    try {
      if (asked === '1') window.sessionStorage.setItem('ppMedir', '1');
      if (asked === '0') window.sessionStorage.removeItem('ppMedir');
      return window.sessionStorage.getItem('ppMedir') === '1';
    } catch (error) {
      return asked === '1';
    }
  }

  var testing = testHost && testRequested();
  if (!production && !testing) return;

  // Cada página declara qué herramientas usa en data-medicion.
  var tag = document.currentScript;
  var tools = ((tag && tag.getAttribute('data-medicion')) || '').split(' ');
  var uses = function (name) { return tools.indexOf(name) !== -1; };
  var pending = [];
  var load = function (src) { pending.push(src); };

  window.dataLayer = window.dataLayer || [];

  if (uses('gtm')) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    load('https://www.googletagmanager.com/gtm.js?id=GTM-WW77R29R');
  }

  if (uses('pixel') && !window.fbq) {
    var fbq = window.fbq = function () {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    load('https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', '1351362610300825');
    window.fbq('track', 'PageView');
  }

  if (uses('clarity')) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    load('https://www.clarity.ms/tag/xo2tyfoak8');
  }

  if (uses('ads')) {
    if (typeof window.gtag !== 'function') window.gtag = function () { window.dataLayer.push(arguments); };
    load('https://www.googletagmanager.com/gtag/js?id=AW-18330840593');
    window.gtag('js', new Date());
    window.gtag('config', 'AW-18330840593');
  }

  // Los archivos de las herramientas bajan cuando la página ya terminó de cargar, para no
  // frenarla en celular, y como mucho 3 segundos después. Los eventos quedan en cola.
  var started = false;
  function start() {
    if (started) return;
    started = true;
    pending.forEach(function (src) {
      var script = document.createElement('script');
      script.async = true;
      script.src = src;
      document.head.appendChild(script);
    });
  }
  if (document.readyState === 'loading' || document.readyState === 'interactive') {
    window.addEventListener('load', start);
    window.setTimeout(start, 3000);
  } else {
    start();
  }

  if (testing) {
    var notice = document.createElement('div');
    notice.textContent = 'Medición de prueba activa';
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;padding:6px 10px;background:#d7ff3f;color:#11110f;font:700 12px/1.2 sans-serif;pointer-events:none';
    document.body.appendChild(notice);
  }
})();
