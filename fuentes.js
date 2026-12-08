/* Las fuentes también abren conexiones a Google: solo se cargan en producción. */
(function () {
  'use strict';
  var host = window.location.hostname;
  // También en las vistas previas propias de Vercel, para revisarlas con las letras reales.
  // Las copias en otros servicios siguen sin pedir nada.
  var preview = /^potenciarpymes-[a-z0-9-]+-potenciar-pymes\.vercel\.app$/.test(host);
  if (host !== 'potenciarpymes.ar' && host !== 'www.potenciarpymes.ar' && !preview) return;
  var tag = document.currentScript;
  var urls = ((tag && tag.getAttribute('data-fuentes')) || '').split('|');
  ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'].forEach(function (host) {
    var link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = host;
    if (host === 'https://fonts.gstatic.com') link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });
  urls.filter(Boolean).forEach(function (url) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  });
})();
