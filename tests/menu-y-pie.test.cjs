const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PAPER_PAGES } = require('../scripts/paper-pages.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// Extrae el elemento completo (con anidados del mismo tipo) que empieza en la primera aparición de `open`.
function balanced(html, open, tag) {
  const start = html.indexOf(open);
  if (start === -1) return '';
  const re = new RegExp(`<(/?)${tag}\\b`, 'gi');
  re.lastIndex = start;
  let depth = 0;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, html.indexOf('>', m.index) + 1);
  }
  return '';
}
const normalize = (markup) => markup.replace(/\s+/g, ' ').replace(/> </g, '><').replace(/ aria-current="[^"]*"/g, '').trim();
// En la portada las anclas apuntan a sí misma; en otra página son /#x.
const asInternal = (markup) => markup.replace(/href="#/g, 'href="/#');

const home = read('index.html');
const homeHeader = normalize(asInternal(balanced(home, '<header class="nav"', 'header')));
const homeFooter = normalize(balanced(home, '<footer class="footer"', 'footer'));

test('la portada tiene el molde de menú y pie', () => {
  assert.ok(homeHeader.includes('data-home-mobile-nav'), 'menú de la portada');
  assert.ok(homeFooter.includes('discovery-links'), 'pie de la portada');
});

for (const page of PAPER_PAGES) {
  const html = read(page);

  test(`${page}: menú igual al de la portada`, () => {
    assert.equal(normalize(balanced(html, '<header class="nav"', 'header')), homeHeader);
  });

  test(`${page}: pie igual al de la portada`, () => {
    assert.equal(normalize(balanced(html, '<footer class="footer"', 'footer')), homeFooter);
  });

  test(`${page}: carga el script del menú celular y ningún enlace del menú apunta a un id inexistente`, () => {
    assert.match(html, /<script\b[^>]*src="\/design-system\.js"/);
    const menuAndFooter = balanced(html, '<header class="nav"', 'header') + balanced(html, '<footer class="footer"', 'footer');
    for (const [, id] of menuAndFooter.matchAll(/href="#([^"]+)"/g)) {
      assert.match(html, new RegExp(`id="${id}"`), `${page}: #${id} no existe en la página`);
    }
  });
}
