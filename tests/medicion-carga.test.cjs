'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');

// Las herramientas de medición no tienen que frenar la carga, ni perder eventos por esperar.

function medicion(readyState) {
  const scripts = [];
  const timers = [];
  let onLoad;
  const window = {
    location: { hostname: 'potenciarpymes.ar', search: '' },
    addEventListener: (type, fn) => { assert.equal(type, 'load'); onLoad = fn; },
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
  };
  const document = {
    readyState,
    currentScript: { getAttribute: () => 'gtm pixel ads clarity' },
    addEventListener() {},
    createElement: () => ({}),
    head: { appendChild: (script) => scripts.push(script.src) },
  };
  vm.runInNewContext(read('medicion.js'), { window, document, URLSearchParams });
  return { window, scripts, timers, load: () => onLoad() };
}

test('la medición baja recién cuando la página terminó de cargar, y los eventos quedan en cola', () => {
  const page = medicion('interactive');
  assert.deepEqual(page.scripts, []);
  assert.equal(page.window.fbq.queue.length, 2, 'PageView tiene que quedar en cola desde el principio');
  assert.equal(page.window.dataLayer.length > 0, true);
  page.load();
  assert.equal(page.scripts.length, 4);
  page.timers.forEach((timer) => timer.fn());
  assert.equal(page.scripts.length, 4, 'no se cargan dos veces');
});

test('si la página tarda en cargar, la medición no espera más de 3 segundos', () => {
  const page = medicion('interactive');
  assert.equal(page.timers.length, 1);
  assert.ok(page.timers[0].ms <= 3000);
  page.timers[0].fn();
  assert.equal(page.scripts.length, 4);
  page.load();
  assert.equal(page.scripts.length, 4, 'no se cargan dos veces');
});

test('si la página ya cargó, la medición arranca enseguida', () => {
  assert.equal(medicion('complete').scripts.length, 4);
});
