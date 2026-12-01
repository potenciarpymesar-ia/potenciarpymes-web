'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = ['', 'blog', 'recursos', 'herramientas'].flatMap((dir) => fs.readdirSync(path.join(root, dir))
  .filter((name) => name.endsWith('.html'))
  .map((name) => path.posix.join(dir, name)));

// Las herramientas de medición leen la dirección de cada enlace en el que se hace clic.
test('ningún enlace armado por el sitio incluye lo que la persona escribió', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const line of html.split(/\r?\n/)) {
      if (!/\.href\s*=|var message\s*=/.test(line)) continue;
      assert.doesNotMatch(line, /\+\s*(nombre|whatsapp|tipoNegocio|problema)\b|\.value\b/, `${page}: ${line.trim()}`);
    }
  }
});
