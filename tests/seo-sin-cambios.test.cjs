const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PUBLIC_PAGES, SNAPSHOT_FILE, extractSeo } = require('../scripts/seo-snapshot.cjs');

const root = path.join(__dirname, '..');
const snapshot = fs.existsSync(SNAPSHOT_FILE) ? JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8')) : {};

test('la foto de SEO cubre exactamente las páginas públicas', () => {
  assert.deepEqual(Object.keys(snapshot).sort(), PUBLIC_PAGES.slice().sort());
});

for (const page of PUBLIC_PAGES) {
  test(`${page}: título, descripción, canónica, robots, datos estructurados y h1 no cambiaron`, () => {
    const actual = extractSeo(fs.readFileSync(path.join(root, page), 'utf8'));
    assert.deepEqual(actual, snapshot[page]);
  });
}
