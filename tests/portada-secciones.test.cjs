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
  ['class="ia-faq"', 'ia-faq-title', 'Preguntas frecuentes'],
  ['id="contacto"', 'contact-title', 'Hablemos de lo que tu negocio puede ser.'],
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

test('home-sections.css: todo bajo #main>, papel como base y texto lima solo sobre tinta', () => {
  const css = read('home-sections.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [...css.matchAll(/([^{}@;]+)\{[^{}]*\}/g)].map(([, selector]) => selector.trim()).filter(Boolean);
  assert.ok(selectors.length > 10);
  for (const list of selectors) {
    if (/^(from|to|\d+%)$/.test(list)) continue;
    for (const selector of list.split(/,(?![^()]*\))/)) assert.match(selector.trim(), /^#main>/, `regla fuera de #main>: ${selector.trim()}`);
  }
  assert.match(css, /#main>section:not\(\.hero[^)]*\)\{[^}]*background:var\(--pp-paper\)/);
  assert.doesNotMatch(css, /(?<![-\w])color\s*:\s*(?:var\(--(?:pp-)?lime\)|#d7ff3f)/i, 'texto lima solo mediante la excepción local --pps-on-ink');
  assertOnInk(css);
});

// La excepción solo se define en superficies tinta y se consume dentro de ellas.
function assertOnInk(css) {
  const surfaces = ['#main>section.proof-cases .proof-visual', '#main>section.pp-stance', '#main>section.client-signatures', '#main>section.professional-launch'];
  for (const [, selectors, body] of css.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    if (!/--pps-on-ink\b/.test(body)) continue;
    for (const selector of selectors.trim().split(/,(?![^()]*\))/)) {
      assert.ok(surfaces.some(scope => selector === scope || selector.startsWith(scope + ' ') || selector.startsWith(scope + ':')), `lima fuera de tinta: ${selector}`);
    }
    if (/--pps-on-ink\s*:/.test(body)) {
      assert.ok(surfaces.includes(selectors.trim()), 'la variable se define solo en la superficie');
      assert.match(body, /background:var\(--pp-ink\)/, 'la superficie debe declarar fondo tinta');
    }
  }
}

test('la excepción de lima rechaza su uso o definición en una superficie de papel', () => {
  for (const body of ['color:var(--pps-on-ink)', '--pps-on-ink:var(--pp-lime);background:var(--pp-paper)']) {
    assert.throws(() => assertOnInk(`#main>section.diagnostic{${body}}`), /lima fuera de tinta/);
  }
  assert.throws(() => assertOnInk('#main>section.professional-launch{--pps-on-ink:var(--pp-lime);background:var(--pp-paper)}'), /fondo tinta/);
});

test('pulido: logos oficiales sin filtros y casos sin estados de foco inexistentes', () => {
  const css = read('home-sections.css');
  const badge = css.match(/#main>section\.ecommerce-trust \.ecommerce-partner-mark img\{([^}]*)\}/)[1];
  assert.doesNotMatch(badge, /filter:|mix-blend-mode:/);
  assert.doesNotMatch(css, /\.proof-case:focus-within/);
  assert.doesNotMatch(section('id="casos"'), /<a\b|<button\b|tabindex=/, 'los casos actuales son artículos de lectura');
  assert.doesNotMatch(css, /div\.readout-row:last-of-type\{[^}]*border-top-color/);
});

test('la grilla compartida limita el hover al mouse y mantiene foco de teclado independiente', () => {
  const system = read('design-system.css');
  assert.match(mediaBodies(system, '(hover:hover)'), /a\.pp-numgrid-item:hover\{[^}]*background:var\(--pp-paper-alt\)/);
  assert.match(system, /(?:^|\n)a\.pp-numgrid-item:focus-visible\{[^}]*background:var\(--pp-paper-alt\)/);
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
  // Desde 961px los frentes son una lista de servicios en filas grandes (estilo agencia).
  assert.match(mediaBodies(css, '(min-width:961px)'), /\.fronts-grid\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(mediaBodies(css, '(min-width:961px)'), /a\.pp-numgrid-item\{[^}]*grid-template-areas:"num name line"/);
  const hover = mediaBodies(css, '(hover:hover)');
  assert.match(hover, /section\.fronts a\.pp-numgrid-item:hover\{[^}]*background:var\(--pp-lime\)[^}]*color:var\(--pp-ink\)/);
  assert.match(css, /section\.fronts a\.pp-numgrid-item:focus-visible\{[^}]*background:var\(--pp-lime\)/);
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

test('casos: fila de 3 columnas desde 961px, tarjeta debajo, mosaico 16/10 y borde lima al pasar', () => {
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.proof-cases \.proof-visual\{[^}]*aspect-ratio:16\/10/, 'el mosaico reserva el lugar de la imagen futura');
  assert.match(mediaBodies(css, '(min-width:961px)'), /\.proof-case\{[^}]*grid-template-columns:minmax\([^)]*\) minmax\([^)]*\) minmax\([^)]*\)[;}]/, '3 columnas desde 961px');
  assert.match(css, /#main>section\.proof-cases \.proof-visual\{[^}]*background:var\(--pp-ink\)/);
  assert.match(css, /#main>section\.proof-cases \.proof-visual\{[^}]*font-family:var\(--pps-display\)/);
  assert.match(css, /#main>section\.proof-cases \.proof-visual::before\{[^}]*content:counter\(/, 'el número del mosaico sale de un contador');
  assert.match(mediaBodies(css, '(hover:hover)'), /\.proof-case:hover::before\{[^}]*transform:none/, 'mouse: borde lima, solo con hover real');
  assert.match(css, /#main>section\.proof-cases \.proof-case::before\{[^}]*background:var\(--pp-lime\)/);
  assert.match(mediaBodies(css, '(prefers-reduced-motion:reduce)'), /\.proof-case[^{]*\{[^}]*transition:none/);
});

test('marcas: van justo después de #casos y antes de #quien, blancas con label y separadores lima sobre tinta', () => {
  const casos = home.indexOf('id="casos"');
  const marcas = home.indexOf('<section class="client-signatures"');
  const quien = home.indexOf('id="quien"');
  assert.equal((home.match(/class="client-signatures"/g) || []).length, 1);
  assert.ok(casos < marcas && marcas < quien, 'client-signatures va entre #casos y #quien');
  assert.match(home.slice(casos, marcas), /<\/section>\s*$/, 'sin nada entre el cierre de #casos y las marcas');
  assert.match(home.slice(marcas, quien), /<\/section>\s*<section class="founder"/, 'sin nada entre las marcas y #quien');
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.client-signatures\{[^}]*background:var\(--pp-ink\)/);
  assert.match(css, /#main>section\.client-signatures \.client-signatures-inner\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css, /#main>section\.client-signatures \.signature::after\{[^}]*color:var\(--pp-paper\)/);
  assert.match(css, /#main>section\.client-signatures \.signature::before\{[^}]*color:var\(--pps-on-ink\)/);
  assert.match(css, /#main>section\.client-signatures \.client-signatures-inner>p\{[^}]*color:var\(--pps-on-ink\)/);
});

// ── Lo que no hago, por dónde empezar, profesionales, FAQ, contacto y pie ──
const stancePhrases = ['No prometo ventas', 'No invento números', 'No te ato a contratos largos', 'No vendo herramientas que no necesitás'];
const contactBlock = () => home.match(/<section class="contact" id="contacto"[\s\S]*?<\/footer><\/div><\/section>/)?.[0];
// Cuerpo de las reglas cuyo selector incluye `needle`, fuera y dentro de @media.
const rulesFor = (css, needle) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@;]+)\{([^{}]*)\}/g)].filter(([, selector]) => selector.includes(needle)).map(([, , body]) => body).join('\n');

test('postura: franja «Lo que no hago» entre #quien y #diagnostico, a aprobar, con las 4 frases del spec', () => {
  const at = home.indexOf('<section class="pp-stance"');
  assert.ok(at > -1, 'falta la franja .pp-stance');
  assert.equal((home.match(/class="pp-stance"/g) || []).length, 1);
  assert.ok(home.indexOf('id="quien"') < at && at < home.indexOf('id="diagnostico"'), 'la franja va entre #quien y #diagnostico');
  const block = home.slice(at).match(/^<section class="pp-stance" aria-label="Lo que no hago">([\s\S]*?)<\/section>/);
  assert.ok(block, 'la franja es <section class="pp-stance" aria-label="Lo que no hago">');
  assert.match(home.slice(0, at), /<\/section>\s*<!-- TEXTO A APROBAR -->\s*$/, 'TEXTO A APROBAR justo antes, y nada más entre #quien y la franja');
  assert.match(home.slice(at), /^<section class="pp-stance"[\s\S]*?<\/section>\s*<section class="diagnostic" id="diagnostico"/, 'la franja va justo antes de #diagnostico');
  const items = [...block[1].matchAll(/<li>([^<]+)<\/li>/g)].map(([, item]) => item);
  assert.match(block[1], /^\s*<ul class="pp-stance-list">/);
  assert.deepEqual(items, stancePhrases);
  assert.doesNotMatch(block[1], /✦|reveal|data-|<h2/, 'sin separadores en el texto, sin animación y sin título nuevo');
});

test('postura: estática, lima solo sobre tinta y el separador nunca queda colgado al cortar línea', () => {
  const system = read('design-system.css');
  assert.doesNotMatch(system, /\.pp-stance-list li\s*\+\s*li::before/, 'el separador entre ítems queda colgado al cortar línea');
  assert.match(system, /\.pp-stance-list li::before\{[^}]*content:"\\2726"/, 'cada frase lleva su propio «✦»');
  const css = read('home-sections.css');
  const stance = rulesFor(css, 'section.pp-stance');
  assert.ok(stance, 'falta el bloque de la franja en home-sections.css');
  assert.match(stance, /color:var\(--pps-on-ink\)/);
  assert.match(css, /#main>section\.pp-stance\{[^}]*--pps-on-ink:var\(--pp-lime\)[^}]*background:var\(--pp-ink\)/);
  assert.doesNotMatch(stance, /animation|transition/);
  assert.match(mediaBodies(css, '(max-width:640px)'), /section\.pp-stance \.pp-stance-list\{[^}]*flex-direction:column/, 'en celular, una frase por línea');
});

test('por dónde empezar: tres tarjetas con sus enlaces y clases de medición; el test gratis es la principal', () => {
  const block = section('id="diagnostico"');
  const cards = [...block.matchAll(/<article class="diagnostic-level (initial|complete)">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 3);
  assert.match(cards[0][2], /<a class="button track-initial" href="\/diagnostico">/);
  assert.match(cards[1][2], /<a class="button track-web-check" href="\/auditoria-web">/);
  assert.match(cards[2][2], /<a class="button button-outline track-complete" href="\/diagnostico-digital">/);
  assert.match(home, /<\/section>\s*<section class="statement">/, 'el bloque «Qué recibís» sigue justo después de #diagnostico');
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.diagnostic \.diagnostic-level\{[^}]*border:1px solid var\(--pp-ink\)[^}]*background:var\(--pp-paper\)[^}]*box-shadow:6px 6px 0 var\(--pp-ink\)/, 'tarjetas en papel con sombra dura');
  assert.match(css, /#main>section\.diagnostic \.diagnostic-level:first-child\{[^}]*background:var\(--pp-paper\)[^}]*color:var\(--pp-ink\)/, 'el test gratis también va en papel');
  assert.match(css, /#main>section\.diagnostic \.diagnostic-level:first-child \.button\{[^}]*background:var\(--pp-lime\)[^}]*color:var\(--pp-ink\)[^}]*box-shadow:4px 4px 0 var\(--pp-ink\)/, 'solo el botón principal va en lima con sombra dura');
  assert.match(css, /#main>section\.diagnostic \.level-kicker\{[^}]*border:1px solid var\(--pp-ink\)/, 'chip con borde');
  assert.match(mediaBodies(css, '(min-width:961px)'), /\.diagnostic-levels\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(mediaBodies(css, '(min-width:961px)'), /section\.statement \.wrap\{[^}]*width:100%;display:grid/, 'el bloque «Qué recibís» ocupa todo el ancho debajo de las tarjetas');
  assert.match(css, /#main>section\.statement::after\{[^}]*display:none/, 'sin la marca de agua vieja');
});

test('profesionales: fondo tinta, título papel, antetítulo lima y botón lima', () => {
  const block = home.match(/<section class="professional-launch"[\s\S]*?<\/section>/)[0];
  assert.match(block, /<p class="eyebrow pp-eyebrow">Para profesionales y servicios<\/p>/);
  assert.match(block, /<h2 id="professional-title" class="pp-section-title">Tu experiencia merece una presencia <span>profesional\.<\/span><\/h2>/);
  assert.match(block, /<a class="button" href="\/web-profesional">/);
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.professional-launch\{[^}]*background:var\(--pp-ink\)[^}]*color:var\(--pp-paper\)/);
  assert.match(css, /#main>section\.professional-launch \.pp-eyebrow\{[^}]*color:var\(--pps-on-ink\)/);
  assert.match(css, /#main>section\.professional-launch \.button\{[^}]*background:var\(--pp-lime\)[^}]*color:var\(--pp-ink\)/);
  assert.match(css, /#main>section\.professional-launch \.pp-section-title span\{[^}]*font-family:Georgia/);
});

test('preguntas frecuentes: mismo marcado siempre visible, con estilo editorial', () => {
  const block = section('class="ia-faq"');
  assert.equal((block.match(/<div class="ia-faq-item"><h3>[^<]+<\/h3><p>[^<]+<\/p><\/div>/g) || []).length, 2);
  assert.doesNotMatch(block, /<details|<button|hidden|aria-expanded/);
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.ia-faq \.ia-faq-item h3\{[^}]*font-family:var\(--pps-display\)/);
  assert.doesNotMatch(rulesFor(css, 'ia-faq'), /display:none|visibility:hidden|max-height:0/);
});

test('contacto: el formulario conserva ids, name, límites, honeypot y su envío', () => {
  const block = contactBlock();
  assert.ok(block, 'falta #contacto con su pie');
  assert.match(block, /<form name="contacto"><p hidden><label>No completar: <input name="bot-field" data-clarity-mask="true"><\/label><\/p>/);
  assert.match(block, /<input id="nombre" maxlength="100" name="nombre" required autocomplete="name" data-clarity-mask="true">/);
  assert.match(block, /<input id="whatsapp" maxlength="30" type="tel" name="whatsapp" required autocomplete="tel" data-clarity-mask="true">/);
  assert.match(block, /<select id="rubro" name="rubro" required data-clarity-mask="true">/);
  for (const id of ['nombre', 'whatsapp', 'rubro']) assert.match(block, new RegExp(`<label for="${id}">[^<]+</label>`), `etiqueta visible para ${id}`);
  assert.match(block, /<button class="form-submit" type="submit" disabled>/);
  assert.match(block, /<p class="form-status" role="status" aria-live="polite"><\/p>/);
  assert.match(block, /<a class="form-whatsapp-fallback" href="https:\/\/wa\.me\/[^"]+" target="_blank" rel="noopener" hidden>/);
  assert.ok(home.includes("submitContact(data).then(function(receipt){if(window.ppPixel)window.ppPixel('contacto_portada');"));
});

test('contacto: WhatsApp es la acción principal y todos sus enlaces conservan track-whatsapp', () => {
  const block = contactBlock();
  const links = block.match(/<div class="contact-links">([\s\S]*?)<\/div>/)[1];
  assert.match(links, /^<a class="button track-whatsapp" href="https:\/\/wa\.me\/5491150161326\?text=[^"]+" target="_blank" rel="noopener">Hablar por WhatsApp/, 'WhatsApp va primero');
  assert.match(links, /<a class="button button-outline track-diagnosis" href="\/diagnostico">Test gratis<\/a>/);
  // Los tres enlaces que ya medían con track-whatsapp (menú, «Cómo trabajo conmigo» y contacto) la conservan.
  const tracked = [...home.matchAll(/<a class="([^"]*\btrack-whatsapp\b[^"]*)" href="https:\/\/wa\.me\/5491150161326\?text=[^"]+"/g)].map(([, classes]) => classes);
  assert.deepEqual(tracked, ['track-whatsapp', 'button track-whatsapp', 'button track-whatsapp']);
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.contact \.contact-links \.track-whatsapp\{[^}]*background:var\(--pp-lime\)[^}]*color:var\(--pp-ink\)/);
});

test('contacto y pie: papel, formulario con sombra, campos papel-alt, foco tinta y mensajes AA', () => {
  const css = read('home-sections.css');
  assert.match(css, /#main>section\.contact\{[^}]*background(?:-color)?:var\(--pp-paper\)/);
  assert.match(css, /#main>section\.contact \.contact-form\{[^}]*border:1px solid var\(--pp-ink\)[^}]*background:var\(--pp-paper\)[^}]*box-shadow:6px 6px 0 var\(--pp-ink\)/);
  assert.match(css, /#main>section\.contact \.field :is\(input,select\)\{[^}]*border:1px solid var\(--pp-ink\)[^}]*background:var\(--pp-paper-alt\)/);
  assert.match(css, /#main>section\.contact \.field :is\(input,select\):focus-visible\{[^}]*outline:3px solid var\(--pp-ink\)/);
  assert.match(css, /#main>section\.contact :is\(a,button\):focus-visible\{[^}]*outline:3px solid var\(--pp-ink\)/);
  assert.match(css, /#main>section\.contact \.form-status\[data-state="error"\]\{[^}]*color:#9B2525/);
  assert.match(css, /#main>section\.contact \.form-status\[data-state="success"\]\{[^}]*color:#286035/);
  assert.match(css, /#main>section\.contact \.form-submit\{[^}]*width:100%[^}]*background:var\(--pp-lime\)[^}]*color:var\(--pp-ink\)/);
  assert.match(css, /#main>section\.contact \.form-whatsapp-fallback:not\(\[hidden\]\)\{/, 'el respaldo de WhatsApp sigue oculto hasta que el script lo muestra');
  assert.match(css, /#main>section\.contact \.footer\{[^}]*border-top:1px solid var\(--pps-line\)/);
});

test('base Gemini: papel cuadriculado de 84px y títulos normales, sin el respaldo condensado del hero', () => {
  const css = read('home-sections.css');
  assert.match(css, /#main>section:not\(\.hero[^)]*\)\{[^}]*background-image:linear-gradient\([^}]*linear-gradient\(90deg[^}]*background-size:84px 84px/);
  assert.doesNotMatch(css, /Hero Display Fallback|font-variation-settings:'wdth' 82/);
  assert.match(css, /#main>section \.pp-section-title\{[^}]*font-size:clamp\(2rem,4vw,3\.25rem\)[^}]*font-variation-settings:'wdth' 100[^}]*line-height:1\.05/);
  assert.match(css, /#main>section \.pp-section-title :is\(em,mark\)\{[^}]*font-family:Georgia[^}]*background:none/);
  assert.match(css, /#main>section\.proof-cases \.proof-brand\{[^}]*font-size:clamp\(1\.75rem,2\.3vw,2rem\)/);
  assert.match(css, /#main>section \.pp-eyebrow\{[^}]*color:#595A54/);
  assert.match(css, /#main>section\.founder \.founder-points>div\{[^}]*border-bottom:1px solid var\(--pps-line\)/);
});

test('acciones de estas secciones: efectos de mouse solo con hover real y sin movimiento si se pide reducirlo', () => {
  const css = read('home-sections.css');
  const hover = mediaBodies(css, '(hover:hover)');
  for (const scope of ['section.diagnostic', 'section.professional-launch', 'section.contact']) {
    assert.match(hover, new RegExp(`${scope.replace('.', '\\.')}[^{]*:hover[^{]*\\{[^}]*transform:translate\\(-2px,-2px\\)`), `${scope}: el efecto vive en @media(hover:hover)`);
  }
  const reduced = mediaBodies(css, '(prefers-reduced-motion:reduce)');
  for (const scope of ['section.diagnostic', 'section.professional-launch', 'section.contact']) {
    assert.match(reduced, new RegExp(`${scope.replace('.', '\\.')}[^{]*\\{[^}]*transition:none`), `${scope}: sin transiciones`);
  }
});
