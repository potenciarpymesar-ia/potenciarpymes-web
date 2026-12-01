/* Eventos del Píxel de Meta. Google (GA4) se mide por Tag Manager con el dataLayer.
   Regla: nunca se envía nombre, teléfono, mail ni texto escrito por la persona. */
(function () {
  'use strict';

  var EVENTS = {
    test_iniciado: ['trackCustom', 'TestIniciado'],
    test_completado: ['track', 'Lead', { content_name: 'test_4_preguntas' }],
    chequeo_web_pedido: ['track', 'Lead', { content_name: 'chequeo_web' }],
    contacto_portada: ['track', 'Lead', { content_name: 'contacto_portada' }],
    contacto_web_profesional: ['track', 'Lead', { content_name: 'contacto_web_profesional' }],
    clic_whatsapp: ['track', 'Contact']
  };

  // Solo admite el nombre de la acción: los parámetros son fijos.
  window.ppPixel = function (action) {
    if (!Object.prototype.hasOwnProperty.call(EVENTS, action) || typeof window.fbq !== 'function') return;
    window.fbq.apply(window, EVENTS[action]);
  };

  // Fase de captura: cuenta el clic aunque otra parte de la página lo intercepte.
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (link && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(link.href)) window.ppPixel('clic_whatsapp');
  }, true);
})();
