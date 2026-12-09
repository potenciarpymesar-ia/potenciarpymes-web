const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PUBLIC_PAGES } = require('../scripts/seo-snapshot.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const SERVICE_PAGES = [
  'analisis-mensual', 'automatizaciones', 'contenido-ia', 'eliminacion-de-datos', 'ga4', 'google-business',
  'google-shopping', 'identidad-visual', 'inpi', 'mercado-libre', 'meta-ads', 'privacidad', 'seo-geo',
  'terminos', 'tiendanube', 'whatsapp-business',
].map((name) => `${name}.html`);

const styleBlocks = (html) => [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(([, css]) => css);

test('las 16 páginas de servicio y legales cargan /service-base.css en lugar del bloque repetido', () => {
  for (const page of SERVICE_PAGES) {
    const html = read(page);
    assert.equal((html.match(/<link\b[^>]*href="\/service-base\.css"/g) || []).length, 1, `${page}: un solo link a /service-base.css`);
    assert.ok(styleBlocks(html).every((css) => css.length < 20000), `${page}: ya no lleva el bloque de ~30 KB`);
    const base = html.indexOf('href="/service-base.css"');
    const premium = html.indexOf('href="/service-premium.css"');
    if (premium > -1) assert.ok(base < premium, `${page}: service-base.css va antes que service-premium.css`);
  }
});

test('service-base.css existe y trae el reset y las variables compartidas', () => {
  const css = read('service-base.css');
  assert.ok(css.length > 25000, 'service-base.css trae el bloque completo');
  assert.match(css, /--paper-0:/);
  assert.match(css, /\.svc-section/);
});

test('ningún bloque <style> grande se repite idéntico entre páginas', () => {
  const seen = new Map();
  for (const page of PUBLIC_PAGES) {
    for (const css of styleBlocks(read(page)).filter((block) => block.length > 10000)) {
      assert.ok(!seen.has(css), `${page} repite el bloque de ${seen.get(css)}`);
      seen.set(css, page);
    }
  }
});
