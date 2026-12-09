const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const pages = ['', 'blog/', 'recursos/', 'herramientas/'].flatMap(dir =>
  fs.readdirSync(path.join(root, dir)).filter(file => file.endsWith('.html') && file !== 'design-system.html').map(file => dir + file));
const targets = ['index', 'tiendanube', 'mercado-libre', 'diagnostico', 'auditoria-web', 'diagnostico-digital', 'web-profesional', 'whatsapp-business', 'conectar-tus-canales', 'seo-geo', 'automatizaciones'];
const identity = 'Potenciar Pymes es una consultoría digital privada de Buenos Aires, fundada por Jonathan Frenquel. No es un programa del Estado ni tiene relación con Potencia PyMEX ni con Potenciar SGR.';
const allowedProfiles = [
  'https://instagram.com/potenciarpymes',
  'https://www.facebook.com/potenciarpymes',
  'https://www.tiktok.com/@potenciarpymes',
  'https://www.linkedin.com/company/potenciarpymes',
  'https://www.linkedin.com/in/jfrenquel/',
];
const text = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function nodes(value) {
  if (!value || typeof value !== 'object') return [];
  return Array.isArray(value) ? value.flatMap(nodes) : [value, ...Object.values(value).flatMap(nodes)];
}
function schemas(html) {
  return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].flatMap(([, source]) => nodes(JSON.parse(source)));
}
function visibleFAQ(html) {
  const accordion = [...html.matchAll(/<button class="faq-q"[^>]*>([\s\S]*?)<\/button>\s*<div class="faq-a"[^>]*>\s*<div class="faq-a-inner">([\s\S]*?)<\/div>/g)]
    .map(([, q, a]) => ({ question: text(q.replace(/<span\b[^>]*>[\s\S]*?<\/span>/g, '')), answer: text(a) }));
  const staticItems = [...html.matchAll(/<div class="(?:ia-faq-item|faq-item)"[^>]*>\s*<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)]
    .map(([, q, a]) => ({ question: text(q), answer: text(a) }));
  return [...accordion, ...staticItems];
}

test('todos los JSON-LD parsean sin entidades HTML ni perfiles inventados', () => {
  for (const file of pages) {
    const html = read(file);
    for (const [, source] of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      assert.doesNotMatch(source, /&(?:[a-z][a-z0-9]*|#\d+|#x[\da-f]+);/i, file);
      JSON.parse(source);
    }
    for (const node of schemas(html)) {
      if (node.sameAs) for (const profile of [].concat(node.sameAs)) assert.ok(allowedProfiles.includes(profile), `${file}: ${profile}`);
      if (node['@type'] === 'Person') {
        assert.equal(node.name, 'Jonathan Frenquel', file);
      }
    }
  }
});

test('portada y llms identifican la consultoría y conservan los datos legales', () => {
  assert.ok(text(read('index.html').split('<body')[1].split('</body>')[0]).includes(identity));
  assert.ok(read('llms.txt').includes(identity));
  const org = schemas(read('index.html')).find(node => node['@type'] === 'Organization');
  assert.equal(org.founder.givenName, 'Jonathan');
  assert.equal(org.founder.familyName, 'Frenquel');
  assert.ok(read('llms.txt').includes(org.description));
  for (const word of ['Buenos Aires', 'Mercado Libre Partner', 'Tiendanube Partner']) assert.ok(org.description.includes(word));
  assert.equal(org.taxID, '20-27768640-7');
  assert.equal(org.contactPoint.telephone, '+54 9 11 5016-1326');
  assert.match(read('index.html').match(/<section[^>]*id="quien"[\s\S]*?<\/section>/)[0], /Jonathan Frenquel/);
});

for (const slug of targets) test(`${slug}: FAQ completa y exactamente igual al HTML visible`, () => {
  const html = read(`${slug}.html`);
  const faq = schemas(html).filter(node => node['@type'] === 'FAQPage');
  assert.equal(faq.length, 1);
  const visible = visibleFAQ(html);
  assert.ok(visible.length > 0);
  assert.deepEqual(faq[0].mainEntity.map(item => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  assert.match(html, /Última actualización: diciembre de 2026/);
  const intro = html.match(/<p class="[^"]*ia-answer[^"]*">([\s\S]*?)<\/p>/)?.[1];
  assert.ok(intro, 'falta la respuesta inicial');
  const words = text(intro).split(/\s+/).length;
  assert.ok(words >= 40 && words <= 60, `${words} palabras`);
  assert.match(intro, /Potenciar Pymes/);
  if (['diagnostico', 'auditoria-web'].includes(slug)) {
    assert.match(intro, /gratis/);
    assert.match(intro, /para pymes argentinas/);
  }
});

test('cada FAQ del sitio conserva sus preguntas y respuestas visibles', () => {
  for (const file of pages) for (const faq of schemas(read(file)).filter(node => node['@type'] === 'FAQPage')) {
    assert.deepEqual(faq.mainEntity.map(item => ({ question: item.name, answer: item.acceptedAnswer.text })), visibleFAQ(read(file)), file);
  }
});

test('todas las páginas enlazan blog y guías desde un pie que no reescribe el JS', () => {
  const routes = ['blog', 'diagnostico-10-puntos', 'seo-local-pymes', 'metricas-que-importan', 'conectar-tus-canales', 'automatizaciones-sin-codigo', 'como-usar-claude-en-tu-pyme', 'whatsapp-business-setup'];
  for (const file of pages) {
    const footer = read(file).match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer, file);
    const nav = footer.match(/<nav class="discovery-links"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav, file);
    for (const route of routes) assert.ok(nav.includes(`href="/${route}"`), `${file}: ${route}`);
  }
});

const indexnowModule = () => import(pathToFileURL(path.join(root, 'scripts/indexnow.mjs')).href);
test('IndexNow usa la clave pública desplegable y todas las URL del sitemap sin llamar a la red', async () => {
  const { key, submitIndexNow } = await indexnowModule();
  assert.match(key, /^[a-f0-9]{32}$/);
  assert.equal(read(`${key}.txt`).trim(), key);
  const ignored = read('.vercelignore').split(/\r?\n/);
  assert.ok(ignored.includes('scripts/'));
  assert.ok(!ignored.some(pattern => pattern === '*.txt' || pattern === `${key}.txt`));
  let calls = 0;
  const result = await submitIndexNow({ fetchImpl: async (url, options) => {
    calls++;
    assert.equal(url, 'https://api.indexnow.org/indexnow');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json; charset=utf-8');
    const payload = JSON.parse(options.body);
    assert.equal(payload.key, key);
    assert.equal(payload.host, 'potenciarpymes.ar');
    assert.equal(payload.keyLocation, `https://potenciarpymes.ar/${key}.txt`);
    assert.deepEqual(payload.urlList, [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url));
    assert.equal(payload.urlList.length, 42);
    assert.ok(options.signal instanceof AbortSignal);
    return { ok: true, status: 202 };
  } });
  assert.equal(calls, 1);
  assert.equal(result.status, 202);
});

test('IndexNow rechaza sitemap vacío o ajeno y reporta HTTP/error de conexión', async () => {
  const { buildPayload, submitIndexNow } = await indexnowModule();
  assert.throws(() => buildPayload('<urlset/>'), /sitemap/i);
  assert.throws(() => buildPayload('<urlset><url><loc>https://otro.example/</loc></url></urlset>'), /host|dominio/i);
  assert.deepEqual(buildPayload('<urlset><url><loc>https://potenciarpymes.ar/seo-geo</loc></url></urlset>').urlList, ['https://potenciarpymes.ar/seo-geo']);
  await assert.rejects(submitIndexNow({ fetchImpl: async () => ({ ok: false, status: 429 }) }), /429/);
  await assert.rejects(submitIndexNow({ fetchImpl: async () => { throw new Error('sin conexión'); } }), /sin conexión/);
});

test('el aviso automático se limita a main y cambios de páginas o sitemap, sin bloquear el push', () => {
  const workflow = read('.github/workflows/indexnow.yml');
  assert.match(workflow, /push:\s*branches: \[main\]\s*paths:\s*- '\*\*\/\*\.html'\s*- 'sitemap\.xml'/);
  assert.doesNotMatch(workflow, /pull_request|schedule|workflow_dispatch/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /continue-on-error: true/);
  assert.match(workflow, /run: node scripts\/indexnow\.mjs/);
});

test('la respuesta, las FAQ nuevas y el pie tienen contención y salto de línea en móvil', () => {
  const css = read('assets/visibilidad-ia.css');
  for (const selector of ['.ia-answer, .ia-updated', '.ia-faq', '.ia-faq-item', 'footer .discovery-links', 'footer .discovery-links a']) {
    const body = css.slice(css.indexOf(selector + ' {')).match(/^[^{]+\{([^}]+)\}/)?.[1];
    assert.ok(body, selector);
    assert.match(body, /min-width: 0/);
    assert.match(body, /max-width: (?:100%|1100px)/);
  }
  assert.match(css, /flex-wrap: wrap/);
  assert.match(css, /overflow-wrap: anywhere/);
  for (const file of pages) assert.ok(read(file).includes('href="/assets/visibilidad-ia.css"'), file);
});
