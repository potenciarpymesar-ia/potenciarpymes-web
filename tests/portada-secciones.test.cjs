const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const home = read('index.html');
const text = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const section = selector => home.match(new RegExp(`<section\\b[^>]*${selector}[^>]*>[\\s\\S]*?<\\/section>`))?.[0];

// Secciones de la portada debajo del hero, en el orden del DOM, con el texto de su h2 (no cambia).
const headings = [
  ['id="problemas"', 'insight-title', 'Mucho movimiento. Poca claridad.'],
  ['id="casos"', 'proof-title', 'Problemas distintos. Sistemas con dirección.'],
  ['id="quien"', 'founder-title', 'Vos te dedicás a tu negocio. Yo me ocupo del resto.'],
  ['id="diagnostico"', 'diagnostic-title', 'Por dónde empezar.'],
  ['id="contacto"', 'contact-title', 'Hablemos de lo que tu negocio puede ser.'],
  ['class="ia-faq"', 'ia-faq-title', 'Preguntas frecuentes'],
];

test('la portada enlaza home-sections.css después de home-hero.css', () => {
  const hero = home.indexOf('<link rel="stylesheet" href="/home-hero.css">');
  const sections = home.indexOf('<link rel="stylesheet" href="/home-sections.css">');
  assert.ok(hero > -1, 'falta home-hero.css');
  assert.ok(sections > hero, 'home-sections.css tiene que cargar después de home-hero.css');
  assert.ok(fs.existsSync(path.join(root, 'home-sections.css')));
});

test('cada h2 de sección usa pp-section-title, conserva su texto y su id, y lleva a lo sumo un acento de una palabra', () => {
  for (const [selector, id, copy] of headings) {
    const block = section(selector);
    assert.ok(block, `falta la sección ${selector}`);
    const h2 = block.match(new RegExp(`<h2 id="${id}"([^>]*)>([\\s\\S]*?)<\\/h2>`));
    assert.ok(h2, `${selector}: el h2 conserva id="${id}" como primer atributo`);
    assert.match(h2[1], /class="[^"]*\bpp-section-title\b/, `${selector}: falta pp-section-title`);
    assert.equal(text(h2[2]), copy, `${selector}: el texto del h2 no cambia`);
    const accents = [...h2[2].matchAll(/<(em|mark)>([\s\S]*?)<\/\1>/g)];
    assert.ok(accents.length <= 1, `${selector}: un solo acento por título`);
    for (const [, , word] of accents) assert.doesNotMatch(text(word), /\s/, `${selector}: el acento envuelve una sola palabra`);
  }
  // «Vos te dedicás…» lo fija confianza.test.cjs: queda sin acento.
  assert.doesNotMatch(section('id="quien"').match(/<h2[\s\S]*?<\/h2>/)[0], /<(em|mark)>/);
  for (const selector of ['id="problemas"', 'id="casos"', 'id="diagnostico"', 'id="contacto"', 'class="ia-faq"']) {
    assert.match(section(selector).match(/<h2[\s\S]*?<\/h2>/)[0], /<(em|mark)>/, `${selector}: lleva una palabra destacada`);
  }
});

test('los antetítulos de esas secciones usan pp-eyebrow', () => {
  for (const [selector] of headings.filter(([s]) => s !== 'class="ia-faq"')) {
    assert.match(section(selector), /<p class="eyebrow pp-eyebrow">/, selector);
  }
  assert.match(section('class="ecommerce-trust'), /<p class="eyebrow pp-eyebrow">Ecommerce dentro de tu sistema digital<\/p>/);
});

test('un solo h1, antes que todos los h2, y los h2 de sección en el orden del DOM', () => {
  assert.equal((home.match(/<h1\b/g) || []).length, 1);
  const h1 = home.indexOf('<h1');
  const positions = headings.map(([, id]) => home.indexOf(`<h2 id="${id}"`));
  for (const position of positions) assert.ok(position > h1, 'ningún h2 antes del h1');
  for (let i = 1; i < positions.length; i++) assert.ok(positions[i - 1] < positions[i], `${headings[i - 1][1]} antes de ${headings[i][1]}`);
  const all = [...home.matchAll(/<h2\b[^>]*\bid="([^"]+)"/g)].map(([, id]) => id);
  const sectionIds = headings.map(([, id]) => id);
  assert.deepEqual(all.filter(id => sectionIds.includes(id)), sectionIds);
});

test('credenciales: franja sin título visible, con el h2 oculto solo a la vista', () => {
  const block = section('class="ecommerce-trust');
  assert.match(block, /<h2 id="ecommerce-trust-title" class="pp-visually-hidden">Consultoría ecommerce para Tiendanube y Mercado Libre\.<\/h2>/);
  const css = read('home-sections.css');
  assert.doesNotMatch(css, /ecommerce-trust[^{]*h2[^{]*\{[^}]*display\s*:\s*none/);
  assert.match(read('design-system.css'), /\.pp-visually-hidden\{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset\(50%\)/);
});

test('home-sections.css: todo bajo #main>, papel como base y lima nunca como color de texto', () => {
  const css = read('home-sections.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [...css.matchAll(/([^{}@;]+)\{[^{}]*\}/g)].map(([, selector]) => selector.trim()).filter(Boolean);
  assert.ok(selectors.length > 10);
  for (const list of selectors) {
    if (/^(from|to|\d+%)$/.test(list)) continue;
    for (const selector of list.split(/,(?![^()]*\))/)) assert.match(selector.trim(), /^#main>/, `regla fuera de #main>: ${selector.trim()}`);
  }
  assert.match(css, /#main>section:not\(\.hero[^)]*\)\{[^}]*background:var\(--pp-paper\)/);
  assert.doesNotMatch(css, /(?<![-\w])color\s*:\s*(?:var\(--(?:pp-)?lime\)|#d7ff3f)/i, 'lima solo para marcar, nunca como texto');
});

test('los 5 pasos son una línea de tiempo horizontal desde 961px y vertical debajo', () => {
  const css = read('home-sections.css');
  const wide = [...css.matchAll(/@media\s*\(min-width:\s*961px\)\s*\{([\s\S]*?)\n\}/g)].map(([, body]) => body).join('\n');
  assert.match(wide, /\.readout\{[^}]*grid-template-columns:repeat\(5,/);
  const steps = section('id="problemas"').match(/<div class="readout-row">/g) || [];
  assert.equal(steps.length, 5);
});

test('sin JavaScript, lo que entra al aparecer queda visible', () => {
  const noscript = home.match(/<noscript>\s*<style>([\s\S]*?)<\/style>\s*<\/noscript>/)?.[1];
  assert.ok(noscript, 'falta el respaldo sin JavaScript');
  assert.match(noscript, /\.reveal/);
  assert.match(noscript, /\.insight-line/);
  assert.match(noscript, /opacity:1/);
});
