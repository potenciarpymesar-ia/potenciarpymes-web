'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const size = (file) => fs.statSync(path.join(root, file)).size;
const pages = ['', 'blog', 'recursos', 'herramientas'].flatMap((dir) => fs.readdirSync(path.join(root, dir))
  .filter((name) => name.endsWith('.html'))
  .map((name) => path.posix.join(dir, name)));

// Velocidad en celular: pesos que se bajan en cada visita, y menú sin saltos.

test('el logo del menú es la versión liviana: ninguna página baja logo.png para mostrarlo chico', () => {
  assert.ok(size('assets/logo-nav.webp') < 15 * 1024, 'logo-nav.webp pesa más de 15 KB');
  for (const file of pages) {
    assert.doesNotMatch(read(file), /<img\b[^>]*\bsrc="\/?logo\.png"/, file);
  }
  assert.match(read('index.html'), /<a class="nav-brand"[^>]*><img src="\/assets\/logo-nav\.webp"/);
});

test('la letra de los títulos se pide con el tamaño óptico fijo (79 KB en vez de 128)', () => {
  let requests = 0;
  for (const file of pages) {
    for (const [, axes] of read(file).matchAll(/family=Bricolage\+Grotesque:([^&"|]+)/g)) {
      requests += 1;
      assert.equal(axes, 'opsz,wdth,wght@48,82..100,400..800', file);
    }
  }
  assert.ok(requests >= 38, `solo ${requests} páginas piden la letra`);
});

test('las credenciales de Tiendanube pesan menos de 12 KB', () => {
  for (const file of ['assets/tiendanube/tiendanube-partners-horizontal.png', 'assets/tiendanube/tiendanube-partners-agencia-certificada.png']) {
    assert.ok(size(file) < 12 * 1024, `${file} pesa ${Math.round(size(file) / 1024)} KB`);
  }
});

// Bloques @media de una hoja, con su condición, para saber dónde vive cada regla.
function mediaChain(css, index) {
  const chain = [];
  const stack = [];
  for (let i = 0; i < index; i += 1) {
    if (css[i] === '{') {
      const start = Math.max(css.lastIndexOf('}', i), css.lastIndexOf('{', i - 1), css.lastIndexOf(';', i)) + 1;
      stack.push(css.slice(start, i).trim());
    } else if (css[i] === '}') stack.pop();
  }
  for (const head of stack) if (head.includes('@media')) chain.push(head.slice(head.indexOf('@media')));
  return chain.join(' ');
}

test('el menú desplegado de respaldo es solo para quien no tiene JavaScript (si no, la página salta al cargar)', () => {
  const rules = [
    ['pp-editorial.css', /#nav:not\(:has\(\.pp-nav-ready\)\)\{position:static\}/g],
    ['pp-editorial.css', /\.nav-inner:not\(\.pp-nav-ready\)[^{},]*\{/g],
    ['index.html', /#nav\[data-home-mobile-nav\]:not\(:has\(\.pp-nav-ready\)\)[^{},]*\{/g],
    ['index.html', /\.nav-inner:not\(\.pp-nav-ready\)[^{},]*\{/g],
    ['home-hero.css', /:not\(:has\(\.pp-nav-ready\)\)[^{},]*\{/g],
  ];
  for (const [file, pattern] of rules) {
    const css = read(file);
    const found = [...css.matchAll(pattern)];
    assert.ok(found.length, `${file}: no encontré la regla ${pattern}`);
    for (const match of found) {
      assert.match(mediaChain(css, match.index), /\(scripting:\s*none\)/, `${file}: ${match[0]}`);
    }
  }
});

test('con JavaScript, el menú del celular arranca cerrado antes de que corra el código', () => {
  const css = read('design-system.css');
  const rule = /\.nav-inner:not\(\.pp-nav-ready\) \.nav-links\{display:none!important\}/.exec(css);
  assert.ok(rule, 'falta la regla que oculta el menú mientras carga');
  const chain = mediaChain(css, rule.index);
  assert.match(chain, /\(scripting:\s*enabled\)/);
  assert.match(chain, /\(max-width:\s*900px\)/);
  // Solo es seguro si toda página con ese menú también carga el código que lo abre.
  for (const file of pages) {
    const html = read(file);
    if (html.includes('design-system.css') && html.includes('class="nav-inner"')) {
      assert.match(html, /src="\/design-system\.js"/, file);
    }
  }
});
