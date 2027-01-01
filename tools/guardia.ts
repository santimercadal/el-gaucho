/** Escribe guardia.js: el service worker que guarda el juego entero en el aparato y lo sirve sin internet. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const NOMBRE = 'guardia.js';
/** La dirección se comparte con las demás páginas de la cuenta: solo se toca lo que empieza así. */
const PREFIJO = 'el-gaucho-';

/** `archivos`: cada uno con su huella. Si al bajar uno no coincide, esa versión no se instala y sigue la que estaba. */
export function textoGuardia(archivos: [string, string][]): string {
  const version = createHash('sha256').update(JSON.stringify(archivos)).digest('hex').slice(0, 12);
  return `const PREFIJO = '${PREFIJO}', CAJA = PREFIJO + '${version}';
const ARCHIVOS = ${JSON.stringify(archivos)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(ARCHIVOS.map(([u, integrity]) => new Request(u, { cache: 'reload', integrity })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'entrar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const que = e.request.mode === 'navigate' ? 'index.html' : e.request;
  e.respondWith(caches.open(CAJA).then((c) => c.match(que, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
`;
}

export function escribirGuardia(carpeta: string): void {
  const archivos = readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== NOMBRE && !f.name.startsWith('.'))
    .map((f) => join(f.parentPath, f.name))
    .map((ruta): [string, string] => [ruta.slice(carpeta.length + 1).replaceAll('\\', '/'), `sha256-${createHash('sha256').update(readFileSync(ruta)).digest('base64')}`])
    .sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(join(carpeta, NOMBRE), textoGuardia(archivos));
}
