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
  ['id="frentes"', 'fronts-title', 'Cinco frentes, un sistema.'],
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
  for (const selector of ['id="problemas"', 'id="frentes"', 'id="casos"', 'id="diagnostico"', 'id="contacto"', 'class="ia-faq"']) {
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

// ── Los 5 frentes (#frentes) ───────────────────────────────────────────────
const fronts = [
  ['/tiendanube', 'tiendanube.html', '01', 'Tiendanube'],
  ['/mercado-libre', 'mercado-libre.html', '02', 'Mercado Libre'],
  ['/contenido-ia', 'contenido-ia.html', '03', 'Redes'],
  ['/seo-geo', 'seo-geo.html', '04', 'SEO y GEO'],
  ['/automatizaciones', 'automatizaciones.html', '05', 'Procesos'],
];
const frontsBlock = () => section('id="frentes"');
const frontCells = () => [...(frontsBlock() || '').matchAll(/<a class="pp-numgrid-item" href="([^"]+)">([\s\S]*?)<\/a>/g)];
const mediaBodies = (css, query) => [...css.matchAll(new RegExp(`@media\\s*${query.replace(/[()]/g, '\\$&')}\\s*\\{([\\s\\S]*?)\\n\\}`, 'g'))].map(([, body]) => body).join('\n');

test('frentes: sección propia entre #problemas y #casos, sin imágenes', () => {
  const block = frontsBlock();
  assert.ok(block, 'falta la sección #frentes');
  assert.match(block, /^<section class="fronts" id="frentes" aria-labelledby="fronts-title">/);
  const at = home.indexOf('id="frentes"');
  assert.ok(home.indexOf('id="problemas"') < at && at < home.indexOf('id="casos"'), '#frentes va entre #problemas y #casos');
  assert.doesNotMatch(block, /<img\b/i);
  assert.match(block, /<!-- TEXTO A APROBAR -->\s*<h2 id="fronts-title" class="pp-section-title">Cinco frentes, <em>un<\/em> sistema\.<\/h2>/);
});

test('frentes: cinco celdas enlazadas, numeradas 01–05, en el orden de las páginas', () => {
  const cells = frontCells();
  assert.equal(cells.length, 5, 'exactamente 5 a.pp-numgrid-item');
  assert.equal((frontsBlock().match(/class="pp-numgrid-item"/g) || []).length, 5);
  assert.match(frontsBlock(), /<ul class="pp-numgrid fronts-grid"/);
  cells.forEach(([, href, body], i) => {
    const [expected, , num, name] = fronts[i];
    assert.equal(href, expected);
    assert.match(body, new RegExp(`<span class="pp-numgrid-num"[^>]*>${num}</span>`), `${expected}: número ${num}`);
    assert.match(body, new RegExp(`<h3 class="fronts-name">${name}</h3>`), `${expected}: nombre ${name}`);
  });
});

test('frentes: la línea de cada celda sale de la meta descripción de su página, en una sola frase', () => {
  frontCells().forEach(([, href, body], i) => {
    const [, file] = fronts[i];
    const meta = read(file).match(/<meta name="description" content="([^"]+)"/)[1];
    const line = body.match(/<!-- TEXTO A APROBAR -->\s*<p>([^<]+)<\/p>/);
    assert.ok(line, `${href}: la línea lleva <!-- TEXTO A APROBAR --> antes`);
    assert.match(line[1], /^[^.]+\.$/, `${href}: una sola frase`);
    assert.ok(meta.toLowerCase().includes(line[1].toLowerCase()), `${href}: «${line[1]}» no sale de la meta descripción`);
  });
});

test('frentes: 5 columnas desde 961px, 2 en tablet, 1 en celular; lima al pasar o con foco', () => {
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.fronts \.fronts-grid\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(mediaBodies(css, '(min-width:641px) and (max-width:960px)'), /\.fronts-grid\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(mediaBodies(css, '(min-width:961px)'), /\.fronts-grid\{[^}]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  const hover = css.match(/#main>section\.fronts a\.pp-numgrid-item:hover,#main>section\.fronts a\.pp-numgrid-item:focus-visible\{([^}]*)\}/);
  assert.ok(hover, 'falta la regla de hover y foco');
  assert.match(hover[1], /background:var\(--pp-lime\)/);
  assert.match(hover[1], /color:var\(--pp-ink\)/);
  assert.match(css, /#main>section\.fronts a\.pp-numgrid-item:focus-visible\{[^}]*outline:3px solid var\(--pp-ink\)/);
  assert.match(mediaBodies(css, '(prefers-reduced-motion:reduce)'), /\.fronts[^{]*\{[^}]*transition:none/);
});

// ── Casos (#casos) y marcas ────────────────────────────────────────────────
const caseCards = () => [...(section('id="casos"') || '').matchAll(/<article class="proof-case">([\s\S]*?)<\/article>/g)].map(([, card]) => card);

test('casos: cada caso lleva un mosaico decorativo, sin imagen ni cifras, con su rubro y sus canales', () => {
  const cards = caseCards();
  assert.equal(cards.length, 4);
  const visuals = [...section('id="casos"').matchAll(/<div class="proof-visual"([^>]*)>([\s\S]*?)<\/div>/g)];
  assert.equal(visuals.length, 4, 'exactamente 4 .proof-visual');
  for (const [whole, attrs] of visuals) {
    assert.match(attrs, /^ aria-hidden="true"$/, 'el mosaico es decorativo');
    assert.doesNotMatch(whole, /<img\b/i);
    assert.doesNotMatch(whole, /\d{2,}|\$/, 'el mosaico no lleva cifras (el número sale de un contador CSS)');
  }
  cards.forEach((card, i) => {
    const visual = card.match(/<div class="proof-visual" aria-hidden="true">([\s\S]*?)<\/div>/);
    assert.ok(visual, `caso ${i + 1}: el mosaico va dentro de su artículo`);
    const rubro = card.match(/<span class="proof-number">\d+ \/ ([^·<]+)/)[1].trim().toLowerCase();
    const channels = card.match(/<div><strong>[^<]+<\/strong><span>([^<]+)<\/span><\/div>/)[1].split(' · ');
    const shown = text(visual[1].replace(/></g, '> <')).toLowerCase();
    assert.ok(shown.includes(rubro), `caso ${i + 1}: el mosaico muestra el rubro «${rubro}»`);
    for (const channel of channels) assert.ok(shown.includes(channel.toLowerCase()), `caso ${i + 1}: el mosaico muestra «${channel}»`);
  });
});

test('casos: fila de 3 columnas desde 961px, tarjeta debajo, mosaico 16/10 y borde lima al pasar o con foco', () => {
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.proof-cases \.proof-visual\{[^}]*aspect-ratio:16\/10/, 'el mosaico reserva el lugar de la imagen futura');
  assert.match(mediaBodies(css, '(min-width:961px)'), /\.proof-case\{[^}]*grid-template-columns:minmax\([^)]*\) minmax\([^)]*\) minmax\([^)]*\)[;}]/, '3 columnas desde 961px');
  assert.match(css, /#main>section\.proof-cases \.proof-visual\{[^}]*background:var\(--pp-ink\)/);
  assert.match(css, /#main>section\.proof-cases \.proof-visual\{[^}]*font-family:var\(--pps-display\)/);
  assert.match(css, /#main>section\.proof-cases \.proof-visual::before\{[^}]*content:counter\(/, 'el número del mosaico sale de un contador');
  assert.match(css, /#main>section\.proof-cases \.proof-case:focus-within::before\{[^}]*transform:none/, 'foco: borde lima');
  assert.match(mediaBodies(css, '(hover:hover)'), /\.proof-case:hover::before\{[^}]*transform:none/, 'mouse: borde lima, solo con hover real');
  assert.match(css, /#main>section\.proof-cases \.proof-case::before\{[^}]*background:var\(--pp-lime\)/);
  assert.match(mediaBodies(css, '(prefers-reduced-motion:reduce)'), /\.proof-case[^{]*\{[^}]*transition:none/);
});

test('marcas: van justo después de #casos y antes de #quien, en escala de grises sobre papel', () => {
  const casos = home.indexOf('id="casos"');
  const marcas = home.indexOf('<section class="client-signatures"');
  const quien = home.indexOf('id="quien"');
  assert.equal((home.match(/class="client-signatures"/g) || []).length, 1);
  assert.ok(casos < marcas && marcas < quien, 'client-signatures va entre #casos y #quien');
  assert.match(home.slice(casos, marcas), /<\/section>\s*$/, 'sin nada entre el cierre de #casos y las marcas');
  assert.match(home.slice(marcas, quien), /<\/section>\s*<section class="founder"/, 'sin nada entre las marcas y #quien');
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.client-signatures\{[^}]*background:var\(--pp-paper\)/);
  assert.match(css, /#main>section\.client-signatures[^{]*\.signature::after[^{]*\{[^}]*color:var\(--pp-ink\)/);
});
