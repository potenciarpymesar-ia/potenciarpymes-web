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

function load() {
  const calls = [];
  let listener;
  const context = {
    window: { fbq: (...args) => calls.push(args) },
    document: { addEventListener: (type, fn, capture) => { assert.equal(type, 'click'); assert.equal(capture, true); listener = fn; } },
  };
  vm.runInNewContext(read('medicion.js'), context);
  const click = (href) => listener({ target: { closest: () => (href ? { href } : null) } });
  return { calls: () => JSON.parse(JSON.stringify(calls)), pixel: context.window.ppPixel, click };
}

test('cada acción manda un solo evento de Meta con parámetros fijos', () => {
  const m = load();
  m.pixel('test_iniciado');
  m.pixel('test_completado', { nombre: 'no debe salir' });
  m.pixel('chequeo_web_pedido');
  assert.deepEqual(m.calls(), [
    ['trackCustom', 'TestIniciado'],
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

test('todas las páginas con Píxel cargan medicion.js una sola vez', () => {
  for (const page of pages) {
    const html = read(page);
    const expected = html.includes("fbq('init'") ? 1 : 0;
    assert.equal(html.split('src="/medicion.js"').length - 1, expected, page);
  }
});

test('el test y el chequeo cuentan recién cuando el envío salió bien', () => {
  const quiz = read('diagnostico.html');
  const receipt = quiz.indexOf('diagnosticStored = true;');
  assert.ok(receipt > 0);
  assert.ok(quiz.indexOf("ppPixel('test_completado')") > receipt);
  assert.ok(quiz.indexOf("ppTrack('diagnostico_completado'") > receipt);
  const audit = read('auditoria-web.html');
  const sent = audit.indexOf('submitContact({ token: token');
  assert.ok(sent > 0);
  assert.ok(audit.indexOf("ppPixel('chequeo_web_pedido')") > sent);
  assert.ok(audit.indexOf("ppPixel('chequeo_web_pedido')") < audit.indexOf("ppTrack('audit_error', { flow: 'chequeo_web', stage: 'contact' })"));
});
