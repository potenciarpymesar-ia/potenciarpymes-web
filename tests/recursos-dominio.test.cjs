'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const files = ['', 'blog', 'recursos', 'herramientas'].flatMap((dir) => fs.readdirSync(path.join(root, dir))
  .filter((name) => /\.(html|css)$/.test(name))
  .map((name) => path.posix.join(dir, name)));
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const googleFonts = /https:\/\/fonts\.(?:googleapis|gstatic)\.com/;

test('ningún recurso de Google, Meta o Clarity se carga directamente desde HTML o CSS', () => {
  const provider = /(?:google(?:apis|tagmanager|analytics)?\.com|gstatic\.com|doubleclick\.net|facebook\.com|facebook\.net|fbcdn\.net|clarity\.ms)/;
  for (const file of files) {
    const source = read(file);
    if (file.endsWith('.css')) {
      for (const url of source.matchAll(/url\(\s*['"]?([^'"\s)]+)/g)) assert.doesNotMatch(url[1], provider, file);
    } else {
      for (const tag of source.matchAll(/<(?:script|link|img|iframe|source)\b[^>]*>/g)) {
        for (const attr of tag[0].matchAll(/\s(?:src|href|srcset)\s*=\s*["']([^"']+)/g)) {
          assert.doesNotMatch(attr[1], provider, `${file}: ${tag[0]}`);
        }
      }
    }
  }
});

test('las fuentes solo abren conexiones en producción y en las vistas previas propias', () => {
  const source = read('fuentes.js');
  const urls = ['https://fonts.googleapis.com/css2?family=Manrope&display=swap'];
  const withFonts = ['potenciarpymes.ar', 'www.potenciarpymes.ar', 'potenciarpymes-abc-potenciar-pymes.vercel.app'];
  for (const host of ['potenciarpymes.ar', 'www.potenciarpymes.ar', 'localhost', '127.0.0.1',
    'potenciarpymes-abc-potenciar-pymes.vercel.app', 'potenciarpymes.ar.ejemplo.com', 'ejemplo.invalid']) {
    const links = [];
    vm.runInNewContext(source, {
      window: { location: { hostname: host, search: '?medir=1' } },
      document: {
        currentScript: { getAttribute: () => urls.join('|') },
        createElement: () => ({}),
        head: { appendChild: (link) => links.push(link) },
      },
    });
    assert.deepEqual(links.filter((link) => link.rel === 'stylesheet').map((link) => link.href),
      withFonts.includes(host) ? urls : [], host);
    if (!withFonts.includes(host)) assert.equal(links.length, 0, host);
  }
});

test('cada página conserva las fuentes y las herramientas anteriores en producción', () => {
  const baseline = require('./fixtures/recursos-dominio.json');
  for (const [file, expected] of Object.entries(baseline)) {
    const html = read(file);
    const fontTag = html.match(/<script src="\/fuentes\.js" data-fuentes="([^"]+)"><\/script>/);
    const fonts = fontTag ? fontTag[1].replace(/&amp;/g, '&').split('|') : [];
    assert.deepEqual(fonts, expected.fonts, `${file}: fuentes`);
    for (const url of fonts) assert.match(url, googleFonts, file);
    const measurement = html.match(/data-medicion="([^"]+)"/);
    const tools = measurement ? measurement[1].split(' ').sort() : [];
    assert.deepEqual(tools, [...expected.tools].sort(), `${file}: herramientas`);
  }
  assert.deepEqual(files.filter((file) => file.endsWith('.html')).sort(), Object.keys(baseline).sort());
});

test('el cargador conserva orden, identificadores y la cola creada antes de los scripts diferidos', () => {
  const baseline = require('./fixtures/recursos-dominio.json');
  const urls = {
    gtm: 'https://www.googletagmanager.com/gtm.js?id=GTM-WW77R29R',
    pixel: 'https://connect.facebook.net/en_US/fbevents.js',
    clarity: 'https://www.clarity.ms/tag/xo2tyfoak8',
    ads: 'https://www.googletagmanager.com/gtag/js?id=AW-18330840593',
  };
  for (const [file, expected] of Object.entries(baseline)) {
    if (!expected.tools.length) continue;
    const html = read(file);
    const bootstrap = html.match(/<script>(window\.dataLayer=window\.dataLayer\|\|\[\];(?:function gtag\(\)\{dataLayer\.push\(arguments\)\})?)<\/script>/);
    assert.ok(bootstrap && html.indexOf(bootstrap[0]) < html.indexOf('src="/medicion.js"'), file);
    const scripts = [];
    const window = { location: { hostname: 'potenciarpymes.ar', search: '' } };
    const document = {
      currentScript: { getAttribute: () => html.match(/data-medicion="([^"]+)"/)[1] },
      addEventListener() {},
      createElement: () => ({}),
      head: { appendChild: (script) => scripts.push(script.src) },
    };
    const context = vm.createContext({ window, document, URLSearchParams });
    vm.runInContext(bootstrap[1], context);
    // En el navegador las propiedades de window también son variables globales.
    context.dataLayer = window.dataLayer;
    if (context.gtag) window.gtag = context.gtag;
    const gtag = window.gtag;
    const queue = window.dataLayer;
    queue.push({ event: 'antes_del_diferido' });
    vm.runInContext(read('medicion.js'), context);
    assert.equal(window.dataLayer, queue, file);
    assert.equal(queue[0].event, 'antes_del_diferido', file);
    assert.deepEqual(scripts, expected.tools.map((tool) => urls[tool]), file);
    if (expected.tools.includes('ads')) {
      assert.equal(typeof window.gtag, 'function', file);
      assert.equal(window.gtag, gtag, file);
    }
    if (expected.tools.includes('pixel')) {
      assert.deepEqual(JSON.parse(JSON.stringify(window.fbq.queue)), [
        { 0: 'init', 1: '1351362610300825' }, { 0: 'track', 1: 'PageView' },
      ], file);
    }
  }
});
