const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const TOKENS = { paper: '#F0EEE8', 'paper-alt': '#E5E2D9', ink: '#11110F', lime: '#D7FF3F' };

test('design-tokens.css define los tokens editoriales de papel y tinta', () => {
  const css = read('design-tokens.css');
  for (const [name, value] of Object.entries(TOKENS)) {
    assert.match(css, new RegExp(`--pp-${name}:\\s*${value};`), `falta --pp-${name}: ${value}`);
  }
});

test('design-tokens.json declara los mismos valores', () => {
  const json = JSON.parse(read('design-tokens.json'));
  assert.deepEqual(json.editorial, TOKENS);
});

test('design-system.css trae las piezas editoriales compartidas', () => {
  const css = read('design-system.css');
  for (const selector of ['.pp-section-title', '.pp-section-title em', '.pp-section-title mark', '.pp-numgrid', '.pp-numgrid-item', '.pp-numgrid-num', '.pp-stance', '.pp-stance-list', '.pp-eyebrow']) {
    assert.ok(css.includes(selector), `falta el selector ${selector}`);
  }
});

test('.pp-section-title usa la fuente de respaldo para no cambiar de líneas al cargar Bricolage', () => {
  const css = read('design-system.css');
  assert.match(css, /@font-face\s*\{\s*font-family:\s*'Hero Display Fallback'/);
  const rule = css.match(/\.pp-section-title\s*\{[^}]*\}/);
  assert.ok(rule, 'falta la regla .pp-section-title');
  assert.match(rule[0], /font-family:[^;}]*'Hero Display Fallback'/);
  assert.ok(!/@font-face\s*\{[^}]*Hero Display Fallback/.test(read('home-hero.css')), 'el @font-face debe vivir solo en design-system.css');
});

test('la franja y la grilla respetan los colores y bordes del sistema', () => {
  const css = read('design-system.css');
  assert.match(css.match(/\.pp-stance\s*\{[^}]*\}/)[0], /background:var\(--pp-ink\)/);
  assert.match(css.match(/\.pp-numgrid-item\s*\{[^}]*\}/)[0], /border[^;}]*1px[^;}]*rgba\(17,17,15,\.16\)/);
  assert.match(css.match(/\.pp-section-title mark\s*\{[^}]*\}/)[0], /var\(--pp-lime\)/);
  assert.match(css.match(/\.pp-section-title em\s*\{[^}]*\}/)[0], /Georgia/);
});

test('reduced-motion anula las transiciones de .pp-numgrid-item', () => {
  const css = read('design-system.css');
  const blocks = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/g) || [];
  assert.ok(blocks.some(block => block.includes('.pp-numgrid-item') && /transition:\s*none/.test(block)), 'falta anular transiciones de .pp-numgrid-item');
});
