const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'service-premium.js'), 'utf8');
const pages = [
  'analisis-mensual.html',
  'identidad-visual.html',
  'inpi.html',
  'automatizaciones.html',
  'mercado-libre.html',
  'meta-ads.html',
  'ga4.html',
  'tiendanube.html',
  'whatsapp-business.html',
  'google-business.html',
  'google-shopping.html',
  'contenido-ia.html',
  'seo-geo.html',
];
const legalLinks = [
  ['/privacidad', 'Privacidad'],
  ['/terminos', 'Términos'],
  ['/eliminacion-de-datos', 'Eliminación de datos'],
];

const anchors = (html) => [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
  .map(([, href, label]) => ({ href, label: label.replace(/<[^>]+>/g, '').trim() }));

test('service-premium.js ya no reescribe el menú ni el pie: vienen en el HTML', () => {
  assert.doesNotMatch(script, /footer-links|footer-copy|service-nav-links/);
});

for (const page of pages) {
  test(`${page}: el pie del HTML conserva los enlaces legales, la identidad y el menú de la portada`, () => {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /<script\b[^>]*src="\/service-premium\.js"/);
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i);
    assert.ok(footer, 'la página debe tener un pie');
    const links = anchors(footer[1]);
    for (const [href, label] of legalLinks) {
      const matches = links.filter((link) => link.href === href);
      assert.equal(matches.length, 1, `${page}: el pie debe conservar ${href} una sola vez`);
      assert.equal(matches[0].label, label);
    }
    assert.match(footer[1], /FRENQUEL JONATHAN · CUIT 20-27768640-7/);
    const header = html.match(/<header class="nav"[\s\S]*?<\/header>/i);
    assert.ok(header, 'la página debe tener el menú de la portada');
    for (const href of ['/#oferta', '/auditoria-web', '/diagnostico-digital', '/recursos', '/#contacto']) {
      assert.equal(anchors(header[0]).filter((link) => link.href === href).length >= 1, true, `${page}: falta ${href} en el menú`);
    }
  });
}
