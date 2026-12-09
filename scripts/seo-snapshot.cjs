'use strict';
// Foto de lo que Google lee de cada página pública: título, descripción, canónica,
// robots, datos estructurados y h1. Sirve para que un cambio de estilos no toque el SEO.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const SNAPSHOT_FILE = path.join(root, 'tests', 'fixtures', 'seo-snapshot-2026-12-09.json');

function listHtml(dir) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((name) => name.endsWith('.html')).map((name) => (dir ? `${dir}/${name}` : name));
}

// Páginas públicas: todas las de la raíz, el blog y los recursos; design-system.html es una referencia interna.
const PUBLIC_PAGES = [...listHtml(''), ...listHtml('blog'), ...listHtml('recursos')]
  .filter((page) => page !== 'design-system.html')
  .sort();

const collapse = (text) => text.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const attr = (tag, name) => (tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i')) || [])[1] ?? null;

function extractSeo(html) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  const metaTags = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => tag);
  const metaContent = (name) => {
    const tag = metaTags.find((candidate) => (attr(candidate, 'name') || '').toLowerCase() === name);
    return tag ? attr(tag, 'content') : null;
  };
  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag).find((tag) => (attr(tag, 'rel') || '').toLowerCase() === 'canonical');
  const jsonld = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(([, body]) => JSON.stringify(JSON.parse(body)));
  const h1 = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
  return {
    title: title === undefined ? null : collapse(title),
    description: metaContent('description'),
    canonical: canonicalTag ? attr(canonicalTag, 'href') : null,
    robots: metaContent('robots'),
    jsonld,
    h1: h1 === undefined ? null : collapse(h1),
  };
}

function snapshotAll() {
  const result = {};
  for (const page of PUBLIC_PAGES) result[page] = extractSeo(fs.readFileSync(path.join(root, page), 'utf8'));
  return result;
}

module.exports = { PUBLIC_PAGES, SNAPSHOT_FILE, extractSeo, snapshotAll };

if (require.main === module && process.argv.includes('--write')) {
  fs.mkdirSync(path.dirname(SNAPSHOT_FILE), { recursive: true });
  fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(snapshotAll(), null, 2) + '\n', 'utf8');
  console.log(`Foto escrita: ${PUBLIC_PAGES.length} páginas`);
}
