const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const proofOf = (html) => (html.match(/<section\b[^>]*class="[^"]*\bpp-proof\b[^"]*"[\s\S]*?<\/section>/) || [''])[0];
const idx = (html, needle) => html.indexOf(needle);

// Fase B: las cuatro páginas que más venden con el patrón de la portada (prueba real, lista numerada, credenciales).
// Textos aprobados por Jonathan el 9/12/2026: ya no quedan marcas TEXTO A APROBAR. Mercado Libre conserva una nota PENDIENTE sobre Hardtech.
const PAGES = ['tiendanube.html', 'diagnostico.html', 'mercado-libre.html', 'web-profesional.html'];
const FORBIDDEN_CLAIMS = /(\d+\s?%|u\$s|\bUSD\b|\$\s?\d|garantiz|duplic|triplic|aument(amos|é|ó)|\bROI\b|resultados? (garantizados|asegurados))/i;

for (const page of PAGES) {
  test(`${page}: tiene una sección de prueba real marcada para aprobar y sin promesas ni cifras inventadas`, () => {
    const html = read(page);
    const proof = proofOf(html);
    assert.ok(proof, 'falta la sección .pp-proof');
    assert.doesNotMatch(html, /<!-- TEXTO A APROBAR/, 'quedó una marca TEXTO A APROBAR sin resolver');
    assert.doesNotMatch(text(proof), FORBIDDEN_CLAIMS);
    assert.match(proof, /<h2\b[^>]*class="[^"]*pp-section-title/);
  });
}

test('tiendanube.html: la lista "Qué reviso" es una grilla numerada con los mismos 7 textos, y hay casos y credencial', () => {
  const html = read('tiendanube.html');
  const section = html.slice(idx(html, 'Qué reviso en tu tienda'), idx(html, 'Errores comunes que frenan ventas'));
  assert.match(section, /<ul class="pp-numgrid/);
  const items = [...section.matchAll(/<li class="pp-numgrid-item">[\s\S]*?<\/li>/g)].map(([li]) => text(li));
  assert.deepEqual(items.map((t) => t.replace(/^\d{2}\s*/, '')), [
    'Estructura y categorías', 'Fotos y descripciones de productos', 'Precios y medios de pago', 'Envíos y logística',
    'SEO interno de la tienda', 'Experiencia mobile', 'Checkout y conversión',
  ]);
  const proof = proofOf(html);
  assert.equal((proof.match(/class="pp-case"/g) || []).length, 2);
  assert.match(text(proof), /Hardtech Store/);
  assert.match(text(proof), /Nutrepharma/);
  assert.match(proof, /<div class="pp-credential">[\s\S]*tiendanube-partners-horizontal\.png[\s\S]*Tiendanube Partners/);
  assert.ok(idx(html, 'pp-proof') < idx(html, 'Preguntas frecuentes'), 'la prueba va antes de las preguntas frecuentes');
});

test('diagnostico.html: el proceso va en .pp-numgrid, hay credenciales y el formulario conserva sus campos', () => {
  const html = read('diagnostico.html');
  const proof = proofOf(html);
  assert.match(proof, /<ol class="pp-numgrid/);
  assert.equal((proof.match(/class="pp-numgrid-item"/g) || []).length, 4);
  assert.equal((proof.match(/class="pp-credential"/g) || []).length, 2);
  assert.ok(idx(html, 'pp-proof') < idx(html, '<section class="ia-faq"'));
  const form = html.slice(idx(html, '<form id="diagnosticContactForm"'), idx(html, '</form>'));
  assert.deepEqual([...form.matchAll(/<(?:input|textarea|select)\b[^>]*\bid="([^"]+)"/g)].map(([, id]) => id), ['inp-nombre', 'inp-wa']);
  assert.match(form, /maxlength="100"/);
  assert.match(form, /maxlength="30"/);
});

test('mercado-libre.html: dato público de Hardtech con fecha, sin verbos de logro cerca y sin atribuirlo a Potenciar Pymes', () => {
  const html = read('mercado-libre.html');
  const proof = proofOf(html);
  const body = text(proof);
  assert.match(body, /Tienda oficial de Mercado Libre · MercadoLíder Platinum · \+10 mil ventas · \+9\.600 seguidores · \+100 productos \(perfil público, consultado el 9\/12\/2026\)/);
  const at = body.indexOf('+10 mil ventas');
  const around = body.slice(Math.max(0, at - 250), at + 350);
  assert.doesNotMatch(around, /\b(logramos|conseguimos|llevamos|logré|conseguí|llevé|lograron|alcanzamos)\b/i);
  assert.match(body, /no son resultados de Potenciar Pymes/i);
  assert.match(proof, /mercado-libre-symbol\.png/);
  assert.match(html, /<!-- PENDIENTE[^>]*Hardtech[^>]*-->/);
  assert.ok(idx(html, 'pp-proof') < idx(html, 'Preguntas frecuentes'));
});

test('web-profesional.html: caso de Nutrepharma Bolivia y Marcas Muro, y el portfolio existente sigue', () => {
  const html = read('web-profesional.html');
  const proof = proofOf(html);
  assert.equal((proof.match(/class="pp-case"/g) || []).length, 2);
  assert.match(text(proof), /Nutrepharma Bolivia/);
  assert.match(text(proof), /web de captación con formulario, diseño, SEO, GEO, desarrollo y hosting/);
  assert.match(proof, /marcasmuro\.jpg/);
  assert.match(text(proof), /no es (un )?e-?commerce|no es una tienda/i);
  assert.match(html, /<section class="portfolio"/);
  assert.match(html, /data-name="Marcas Muro"/);
  assert.ok(idx(html, 'pp-proof') < idx(html, '<section class="portfolio"'));
});
