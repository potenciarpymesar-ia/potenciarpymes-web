/* Las fuentes también abren conexiones a Google: solo se cargan en producción. */
(function () {
  'use strict';
  var host = window.location.hostname;
  if (host !== 'potenciarpymes.ar' && host !== 'www.potenciarpymes.ar') return;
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
