const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PUBLIC_PAGES } = require('../scripts/seo-snapshot.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// Páginas que ya pasaron al estilo papel. Cada tarea del plan suma las suyas.
const SERVICE_AND_LEGAL = [
  'analisis-mensual', 'automatizaciones', 'contenido-ia', 'eliminacion-de-datos', 'ga4', 'google-business',
  'google-shopping', 'identidad-visual', 'inpi', 'mercado-libre', 'meta-ads', 'privacidad', 'seo-geo',
  'terminos', 'tiendanube', 'whatsapp-business',
].map((name) => `${name}.html`);
const GUIDES_BLOG_RESOURCES = [
  'automatizaciones-sin-codigo.html', 'blog.html', 'como-usar-claude-en-tu-pyme.html', 'conectar-tus-canales.html',
  'diagnostico-10-puntos.html', 'diagnostico-digital.html', 'metricas-que-importan.html', 'seo-local-pymes.html',
  'whatsapp-business-setup.html', 'soluciones.html', 'recursos.html',
  'blog/aumentar-ventas-tiendanube.html', 'blog/fichas-de-producto-tiendanube.html', 'blog/ga4-ecommerce-pymes.html',
  'blog/proteger-tu-marca-argentina.html', 'blog/tiendanube-guia-completa.html', 'blog/tiendanube-vs-mercado-libre.html',
  'recursos/auditoria-tienda-claude.html', 'recursos/guia-catalogo-mercado-libre.html', 'recursos/prompts-claude-whatsapp.html',
];
const DIAGNOSTICO_WEB_AUDITORIA = ['diagnostico.html', 'web-profesional.html', 'auditoria-web.html'];
const PAPER_PAGES = [...SERVICE_AND_LEGAL, ...GUIDES_BLOG_RESOURCES, ...DIAGNOSTICO_WEB_AUDITORIA];

const headOf = (html) => html.slice(0, html.indexOf('</head>'));

for (const page of PAPER_PAGES) {
  test(`${page}: body con pp-paper-page y pp-editorial.css como última hoja del head`, () => {
    const html = read(page);
    assert.match(html, /<body\b[^>]*class="[^"]*\bpp-paper-page\b/, 'el <body> lleva la clase pp-paper-page');
    const head = headOf(html);
    const links = [...head.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi)].map(([tag]) => tag);
    assert.match(links[links.length - 1], /href="\/pp-editorial\.css"/, 'pp-editorial.css es la última hoja enlazada');
    const lastStyleEnd = head.lastIndexOf('</style>');
    assert.ok(head.indexOf('/pp-editorial.css') > lastStyleEnd, 'pp-editorial.css va después de todo <style> del head');
  });

  test(`${page}: no pide la tipografía Barlow y sí Bricolage y Manrope`, () => {
    const fonts = read(page).match(/data-fuentes="([^"]*)"/);
    assert.ok(fonts, 'tiene data-fuentes');
    assert.doesNotMatch(fonts[1], /Barlow/);
    assert.match(fonts[1], /Bricolage\+Grotesque/);
    assert.match(fonts[1], /Manrope/);
  });
}

test('las guías, el blog y los recursos no dejan colores oscuros escritos a mano en su <style>', () => {
  const darkNeutral = /oklch\(\s*(?:[0-9]|1[0-9])(?:\.\d+)?%\s+0\s+0(?:\s*\/[^)]*)?\)/;
  for (const page of GUIDES_BLOG_RESOURCES) {
    const own = [...read(page).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(([, css]) => css).filter((css) => css.length > 1000).join('\n');
    const withoutRoot = own.replace(/:root\s*\{[^}]*\}/g, '');
    assert.doesNotMatch(withoutRoot, darkNeutral, `${page}: gris oscuro escrito a mano fuera de :root`);
    assert.doesNotMatch(withoutRoot, /oklch\(\s*100%\s+0\s+0\s*\/[^)]*\)/, `${page}: blanco translúcido (invisible sobre papel)`);
  }
});

test('service-premium.css ya no redefine una página oscura', () => {
  const css = read('service-premium.css');
  assert.doesNotMatch(css, /--paper-0:\s*#11110f/i);
  assert.doesNotMatch(css, /premium-atmosphere/);
  assert.doesNotMatch(css, /\.svc-hero::after\{[^}]*radial-gradient/);
});

test('ninguna página pública menciona Barlow', () => {
  for (const page of PUBLIC_PAGES) assert.doesNotMatch(read(page), /Barlow/, page);
});
