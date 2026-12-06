import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Public verification key, also served verbatim at /<key>.txt.
export const key = 'b17bffb3176bde1a52dfaccf5c1fdb04';
const origin = 'https://potenciarpymes.ar';

export function buildPayload(sitemap) {
  const urlList = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)]
    .map(([, url]) => url.replace(/&amp;/g, '&'));
  if (!urlList.length || urlList.length > 10000) throw new Error('Sitemap vacío o demasiado grande para IndexNow.');
  for (const value of urlList) {
    const url = new URL(value);
    if (url.origin !== origin || url.username || url.password) throw new Error('El sitemap contiene un dominio ajeno.');
  }
  return { host: 'potenciarpymes.ar', key, keyLocation: `${origin}/${key}.txt`, urlList };
}

export async function submitIndexNow({ fetchImpl = globalThis.fetch } = {}) {
  const publicKey = await readFile(new URL(`../${key}.txt`, import.meta.url), 'utf8');
  if (publicKey.trim() !== key) throw new Error('El archivo público no coincide con la clave de IndexNow.');
  const sitemap = await readFile(new URL('../sitemap.xml', import.meta.url), 'utf8');
  const payload = buildPayload(sitemap);
  const response = await fetchImpl('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`IndexNow respondió HTTP ${response.status}.`);
  return { status: response.status, submitted: payload.urlList.length };
}

// Importing this module for local tests never sends a request.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  submitIndexNow().then(result => {
    console.log(`IndexNow: ${result.submitted} URL enviadas (HTTP ${result.status}).`);
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
