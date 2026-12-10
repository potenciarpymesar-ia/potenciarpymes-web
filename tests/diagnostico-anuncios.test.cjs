const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Lo que la página que se anuncia tiene que decir (aprobado por Jonathan el 9/12/2026).
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const dd = read('diagnostico-digital.html');

test('Diagnóstico: muestra precio con vigencia, plazo, reunión, forma de pago y límites', () => {
  const body = text(dd);
  for (const phrase of ['$350.000 IVA incluido', 'hasta el 2/3/2027', '$450.000 IVA incluido', '10 días hábiles', 'Reunión de 30 minutos', 'Mercado Pago', 'La implementación va aparte', 'No prometo ventas']) {
    assert.ok(body.includes(phrase), 'falta: ' + phrase);
  }
});

test('Diagnóstico: los botones de compra van a WhatsApp, con evento propio, y no se publica el link de pago', () => {
  const buttons = [...dd.matchAll(/<a class="button (?:dd-cta|dd-sticky)"[^>]*>/g)].map(([tag]) => tag);
  assert.equal(buttons.length, 3);
  for (const tag of buttons) {
    assert.match(tag, /data-event="solicitud_diagnostico_completo"/);
    assert.match(tag, /href="https:\/\/wa\.me\/5491150161326\?text=/);
  }
  for (const file of fs.readdirSync(root).filter((f) => /\.(html|txt|js)$/.test(f))) assert.doesNotMatch(read(file), /mpago\.la/, file);
});

test('Diagnóstico: el precio de los datos estructurados coincide con el visible y vence el 2/3/2027', () => {
  const blocks = [...dd.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, b]) => JSON.parse(b));
  const service = blocks.flatMap((b) => b['@graph'] || [b]).find((n) => n['@type'] === 'Service');
  assert.equal(service.offers.price, '350000');
  assert.equal(service.offers.priceValidUntil, '2027-03-02');
});

test('ninguna página sigue diciendo que el valor del Diagnóstico se acuerda antes de empezar', () => {
  for (const file of ['index.html', 'diagnostico.html', 'auditoria-web.html', 'diagnostico-digital.html', 'llms.txt']) {
    assert.doesNotMatch(read(file), /(alcance|valor)[^.<"]{0,40}(acordad|se acuerda)|acordamos (el )?(alcance|valor)/i, file);
  }
});

test('Términos publica las condiciones sin las notas internas y Privacidad nombra a Mercado Pago y la IA', () => {
  const terms = text(read('terminos.html'));
  assert.match(read('terminos.html'), /id="condiciones-diagnostico"/);
  for (const phrase of ['Si cambiás de idea (devolución)', 'en hasta 10 días hábiles', 'las capturas internas con datos sensibles se borran a los 30 días']) assert.ok(terms.includes(phrase), 'falta: ' + phrase);
  assert.doesNotMatch(terms, /Notas para Jonathan|Versión corta|ARR-\[|borrador/i);
  const privacy = text(read('privacidad.html'));
  assert.ok(privacy.includes('Mercado Pago: procesa el pago'));
  assert.ok(privacy.includes('No les cargamos contraseñas ni datos personales de tus clientes.'));
});

test('arrepentimiento: está enlazado en todos los pies y se puede pedir sin registrarse', () => {
  const pages = ['', 'blog', 'recursos', 'herramientas'].flatMap((dir) =>
    fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.html') && f !== 'design-system.html').map((f) => path.join(dir, f)));
  for (const page of pages) {
    const footer = read(page).match(/<footer\b[\s\S]*?<\/footer>/)[0];
    assert.equal(footer.split('href="/arrepentimiento">Botón de arrepentimiento</a>').length, 2, page);
  }
  const html = read('arrepentimiento.html');
  assert.doesNotMatch(html, /<(form|input|textarea)\b/);
  assert.match(html, /href="mailto:info@potenciarpymes\.ar\?/);
  assert.match(html, /href="https:\/\/wa\.me\/5491150161326\?text=/);
  assert.ok(text(html).includes('Dentro de las 24 horas te respondo con un código'));
});
