const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const css = read('pp-editorial.css');
const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Reglas planas y las de dentro de @media: [selector, cuerpo, dentroDeMedia]
const rules = (source, inMedia = false) => {
  const found = [];
  const re = /([^{}]+)\{([^{}]*)\}|@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)\}/g;
  for (const match of source.matchAll(re)) {
    if (match[3] !== undefined) found.push(...rules(match[3], true));
    else if (match[1] && !match[1].trim().startsWith('@')) found.push([match[1].trim(), match[2], inMedia]);
  }
  return found;
};
const all = rules(noComments);
const bodyOf = (selector) => all.filter(([s]) => s === selector).map(([, b]) => b).join(';');

test('pp-editorial.css: todo selector empieza con .pp- o body.pp-paper-page', () => {
  assert.ok(all.length > 10, 'se leyeron las reglas');
  for (const [selector] of all) {
    for (const part of selector.split(',').map((s) => s.trim())) {
      assert.match(part, /^(\.pp-|body\.pp-paper-page|:where\(body\.pp-paper-page\))/, `selector fuera de convención: ${part}`);
    }
  }
});

test('.pp-paper-page reasigna las variables viejas a los tokens de marca', () => {
  const body = bodyOf('body.pp-paper-page');
  const expected = {
    '--paper-0': 'var(--pp-paper)', '--paper-1': '#FFFFFF', '--paper-2': 'var(--pp-paper-alt)',
    '--text-1': 'var(--pp-ink)', '--text-2': 'rgba(17,17,15,.72)', '--text-3': 'rgba(17,17,15,.68)',
    '--accent': 'var(--pp-ink)', '--accent-dim': 'var(--pp-ink)', '--accent-glow': 'transparent',
    '--ff-display': 'var(--pp-font-display)', '--ff-body': 'var(--pp-font-body)', '--radius': '0',
    '--pp-fill-accent': 'var(--pp-lime)',
  };
  for (const [name, value] of Object.entries(expected)) {
    assert.ok(body.includes(`${name}:${value}`), `falta ${name}:${value}`);
  }
  assert.match(body, /background-color:var\(--pp-paper\)/);
  assert.match(body, /rgba\(17,17,15,\.065\) 1px/, 'cuadrícula fina como la portada');
});

test('el logo blanco del menú se pinta en tinta sobre papel y sin mezcla de pantalla', () => {
  const body = bodyOf('body.pp-paper-page .nav-logo img,body.pp-paper-page .nav-brand img');
  assert.match(body, /filter:brightness\(0\)/);
  assert.match(body, /mix-blend-mode:normal/);
});

test('.pp-box tiene borde de 1px y sombra dura de 6px', () => {
  const body = bodyOf('.pp-box');
  assert.match(body, /border:1px solid/);
  assert.match(body, /box-shadow:6px 6px 0/);
});

test('el botón lima y el bloque tinta usan los colores de marca', () => {
  assert.match(bodyOf('.pp-btn-lime'), /background:var\(--pp-lime\)/);
  assert.match(bodyOf('.pp-btn-lime'), /box-shadow:4px 4px 0/);
  assert.match(bodyOf('.pp-ink-block'), /background:var\(--pp-ink\)/);
  assert.match(bodyOf('.pp-ink-block .pp-eyebrow'), /var\(--pp-lime\)/);
});

test('hover solo dentro de @media (hover:hover)', () => {
  const hovers = all.filter(([selector]) => selector.includes(':hover'));
  assert.ok(hovers.length > 0, 'hay un hover');
  for (const [selector, , inMedia] of hovers) assert.ok(inMedia, `${selector} debe ir dentro de @media (hover:hover)`);
  assert.match(css, /@media\s*\(hover:hover\)/);
});

test('movimiento reducido anula transición y animación del botón lima', () => {
  const block = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/);
  assert.ok(block, 'falta el bloque de movimiento reducido');
  assert.match(block[0], /\.pp-btn-lime,body\.pp-paper-page \.nav-cta\{transition:none;animation:none\}/);
});

test('los colores hexadecimales salen solo de la paleta de marca', () => {
  const allowed = new Set(['#F0EEE8', '#E5E2D9', '#11110F', '#D7FF3F', '#B9DC35', '#FFFFFF', '#F7F7F7']);
  const hex = noComments.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  for (const value of hex) assert.ok(allowed.has(value.toUpperCase()), `color fuera de la paleta: ${value}`);
});

test('la portada no usa pp-paper-page', () => {
  assert.doesNotMatch(read('index.html'), /<body[^>]*pp-paper-page/);
});
