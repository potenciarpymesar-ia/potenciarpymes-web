'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const lead = require('../api/diagnostic-lead.js');
const reveal = require('../api/audit-teaser/reveal.js');

let ip = 0;
async function call(handler, body) {
  const out = {};
  const res = { status(code) { out.status = code; return this; }, json(data) { out.body = data; return this; } };
  ip += 1;
  await handler({ method: 'POST', body, headers: { 'x-forwarded-for': `10.9.0.${ip}` }, socket: {} }, res);
  return out;
}
const base = { nombre: 'Prueba', whatsapp: '11 0000 0000' };

test('el formulario rechaza textos largos, tipos incorrectos y campos de más', async () => {
  for (const [field, max] of Object.entries({ nombre: 100, rubro: 400, nivel: 300, canales: 300, brechas: 300, problema_declarado: 500 })) {
    const out = await call(lead, { ...base, [field]: 'a'.repeat(max + 1) });
    assert.deepEqual([out.status, out.body.error], [400, 'field_too_long'], field);
  }
  assert.equal((await call(lead, { ...base, whatsapp: `11 0000 0000${' '.repeat(30)}` })).body.error, 'field_too_long');
  assert.equal((await call(lead, { ...base, rubro: ['a'] })).body.error, 'invalid_fields');
  assert.equal((await call(lead, { ...base, rol: 'admin' })).body.error, 'invalid_fields');
});

test('el chequeo web rechaza textos largos y campos de más', async () => {
  const previous = process.env.AUDIT_TOKEN_SECRET;
  process.env.AUDIT_TOKEN_SECRET = 'solo-para-pruebas';
  try {
    for (const [field, max] of Object.entries({ nombre: 100, tipoNegocio: 150, problema: 500 })) {
      const out = await call(reveal, { token: 'a.b', ...base, [field]: 'a'.repeat(max + 1) });
      assert.deepEqual([out.status, out.body.error], [400, 'field_too_long'], field);
    }
    assert.equal((await call(reveal, { token: 'a.b', ...base, score: 10 })).body.error, 'invalid_fields');
  } finally {
    if (previous === undefined) delete process.env.AUDIT_TOKEN_SECRET;
    else process.env.AUDIT_TOKEN_SECRET = previous;
  }
});

test('cada campo de los formularios declara su largo máximo', () => {
  for (const [file, ids] of Object.entries({
    'index.html': { nombre: 100, whatsapp: 30 },
    'web-profesional.html': { nombre: 100, whatsapp: 30, profesion: 100, web: 200 },
    'diagnostico.html': { 'inp-nombre': 100, 'inp-wa': 30 },
    'auditoria-web.html': { auditUrl: 300, auditNombre: 100, auditWhatsapp: 30, auditTipoNegocio: 150, auditProblema: 500 },
  })) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    for (const [id, max] of Object.entries(ids)) assert.ok(html.includes(` id="${id}" maxlength="${max}"`), `${file} #${id}`);
  }
});
