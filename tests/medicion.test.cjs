'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const pages = ['', 'blog', 'recursos', 'herramientas'].flatMap((dir) => fs.readdirSync(path.join(root, dir))
  .filter((name) => name.endsWith('.html'))
  .map((name) => path.posix.join(dir, name)));

function run({ host = 'ejemplo.invalid', search = '', storage = new Map(), tools = 'gtm pixel ads clarity', fbq, blockedStorage = false } = {}) {
  let listener;
  const scripts = [];
  const notices = [];
  const window = {
    location: { hostname: host, search },
    sessionStorage: {
      getItem: (k) => { if (blockedStorage) throw new Error('bloqueado'); return storage.has(k) ? storage.get(k) : null; },
      setItem: (k, v) => { if (blockedStorage) throw new Error('bloqueado'); storage.set(k, v); },
      removeItem: (k) => { storage.delete(k); },
    },
    ...(fbq ? { fbq } : {}),
  };
  const document = {
    currentScript: { getAttribute: (name) => (name === 'data-medicion' ? tools : null) },
    addEventListener: (type, fn, capture) => { assert.equal(type, 'click'); assert.equal(capture, true); listener = fn; },
    createElement: (tag) => ({ tag, style: {}, setAttribute() {} }),
    head: { appendChild: (el) => scripts.push(el.src) },
    body: { appendChild: (el) => notices.push(el.textContent) },
  };
  vm.runInNewContext(read('medicion.js'), { window, document, URLSearchParams });
  const click = (href, attrs = {}) => listener({ target: { closest: () => (href ? { href, hasAttribute: (n) => n in attrs, getAttribute: (n) => attrs[n] ?? null } : null) } });
  return { window, scripts, notices, storage, click };
}

// Las acciones se prueban con un Píxel falso en un dominio sin medición.
function load() {
  const calls = [];
  const page = run({ fbq: (...args) => calls.push(args) });
  return { calls: () => JSON.parse(JSON.stringify(calls)), pixel: page.window.ppPixel, click: page.click };
}

test('cada acción manda un solo evento de Meta con parámetros fijos', () => {
  const m = load();
  m.pixel('test_iniciado');
  m.pixel('test_resultado', { nombre: 'no debe salir' });
  m.pixel('test_completado', { nombre: 'no debe salir' });
  m.pixel('chequeo_web_pedido');
  assert.deepEqual(m.calls(), [
    ['trackCustom', 'TestIniciado'],
    ['trackCustom', 'TestCompletado'],
    ['track', 'Lead', { content_name: 'test_4_preguntas' }],
    ['track', 'Lead', { content_name: 'chequeo_web' }],
  ]);
});

test('cada formulario de contacto cuenta con su propio nombre y solo si el envío sale bien', () => {
  const m = load();
  m.pixel('contacto_portada');
  m.pixel('contacto_web_profesional');
  assert.deepEqual(m.calls(), [
    ['track', 'Lead', { content_name: 'contacto_portada' }],
    ['track', 'Lead', { content_name: 'contacto_web_profesional' }],
  ]);
  for (const [file, action] of [['index.html', 'contacto_portada'], ['web-profesional.html', 'contacto_web_profesional']]) {
    const html = read(file);
    assert.equal(html.split(`ppPixel('${action}')`).length - 1, 1, file);
    assert.ok(html.includes(`submitContact(data).then(function(receipt){if(window.ppPixel)window.ppPixel('${action}');`), file);
  }
});

test('una acción desconocida no manda nada', () => {
  const m = load();
  m.pixel('cualquiera');
  m.pixel('toString');
  assert.deepEqual(m.calls(), []);
});

test('solo los enlaces de WhatsApp cuentan como contacto', () => {
  const m = load();
  m.click('https://wa.me/5491150161326?text=Hola');
  m.click('https://potenciarpymes.ar/diagnostico');
  m.click('https://potenciarpymes.ar/?ref=https://wa.me/1');
  m.click(null);
  assert.deepEqual(m.calls(), [['track', 'Contact']]);
});

test('el botón del Diagnóstico suma su propio evento y el de arrepentimiento no cuenta como contacto', () => {
  const m = load();
  m.click('https://wa.me/5491150161326?text=Hola', { 'data-event': 'solicitud_diagnostico_completo' });
  m.click('https://wa.me/5491150161326?text=Quiero%20arrepentirme', { 'data-no-contacto': '' });
  assert.deepEqual(m.calls(), [['track', 'Contact'], ['trackCustom', 'ConsultaDiagnostico']]);
});

test('en potenciarpymes.ar carga las herramientas declaradas por la página', () => {
  const full = run({ host: 'potenciarpymes.ar' });
  assert.deepEqual(full.scripts.map((src) => new URL(src).hostname), ['www.googletagmanager.com', 'connect.facebook.net', 'www.clarity.ms', 'www.googletagmanager.com']);
  assert.deepEqual(full.notices, []);
  assert.equal(full.window.fbq.queue.length, 2);
  const onlyManager = run({ host: 'potenciarpymes.ar', tools: 'gtm' });
  assert.equal(onlyManager.scripts.length, 1);
  assert.equal(onlyManager.window.fbq, undefined);
});

test('fuera de potenciarpymes.ar no carga nada, ni pidiéndolo en otros dominios', () => {
  for (const host of ['warm-khapse-af459b.netlify.app', 'deploy-preview-7--warm-khapse-af459b.netlify.app', 'potenciarpymes.ar.ejemplo.com',
    'otro-potenciar-pymes.vercel.app', 'potenciarpymes-x-otro-equipo.vercel.app', 'potenciarpymes-abc123-potenciar-pymes.vercel.app', 'localhost']) {
    const page = run({ host, search: host.includes('vercel.app') && host.startsWith('potenciarpymes-abc') || host === 'localhost' ? '' : '?medir=1' });
    assert.deepEqual(page.scripts, [], host);
    assert.equal(page.window.fbq, undefined, host);
    assert.equal(typeof page.window.ppPixel, 'function', host);
  }
});

test('la prueba se habilita con medir=1, dura en la pestaña y se apaga con medir=0', () => {
  const host = 'potenciarpymes-abc123-potenciar-pymes.vercel.app';
  const storage = new Map();
  const first = run({ host, search: '?medir=1', storage });
  assert.equal(first.scripts.length, 4);
  assert.deepEqual(first.notices, ['Medición de prueba activa']);
  assert.equal(run({ host, storage }).scripts.length, 4);
  assert.equal(run({ host, search: '?medir=0', storage }).scripts.length, 0);
  assert.equal(run({ host, storage }).scripts.length, 0);
  assert.equal(run({ host, search: '?medir=1', blockedStorage: true }).scripts.length, 4);
});

test('ninguna página carga medición por su cuenta', () => {
  let measured = 0;
  for (const page of pages) {
    const html = read(page);
    assert.doesNotMatch(html, /gtm\.js|gtag\/js\?id=|fbevents\.js|clarity\.ms\/tag|ns\.html\?id=|facebook\.com\/tr\?|fbq\('init'/, page);
    const tags = html.match(/<script src="\/medicion\.js" defer data-medicion="[a-z ]+"><\/script>/g) || [];
    assert.equal(tags.length, html.split('/medicion.js').length - 1, page);
    assert.ok(tags.length <= 1, page);
    measured += tags.length;
  }
  assert.equal(measured, 42);
});

test('el contacto del test y el chequeo cuentan recién cuando el envío salió bien', () => {
  const quiz = read('diagnostico.html');
  const receipt = quiz.indexOf('diagnosticStored = true;');
  assert.ok(receipt > 0);
  assert.ok(quiz.indexOf("ppPixel('test_completado')") > receipt);
  const show = quiz.indexOf('function showResult()');
  assert.ok(show > 0);
  assert.ok(quiz.indexOf("ppTrack('diagnostico_completado'") > show);
  assert.ok(quiz.indexOf("ppPixel('test_resultado')") > show);
  const audit = read('auditoria-web.html');
  const sent = audit.indexOf('submitContact({ token: token');
  assert.ok(sent > 0);
  assert.ok(audit.indexOf("ppPixel('chequeo_web_pedido')") > sent);
  assert.ok(audit.indexOf("ppPixel('chequeo_web_pedido')") < audit.indexOf("ppTrack('audit_error', { flow: 'chequeo_web', stage: 'contact' })"));
});
