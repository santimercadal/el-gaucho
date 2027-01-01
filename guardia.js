const PREFIJO = 'el-gaucho-', CAJA = PREFIJO + '6f67bd8bd502';
const ARCHIVOS = [["app.webmanifest","sha256-7vSVknXTSvZx9xjw6aNFe9Hcw7mLMHd/juiLW4J2/X0="],["arte/fuente.png","sha256-hh2n38/jJVuAh2PIB6RHiAF2JeOfzzoZGaHfWwvNDJc="],["arte/fuente.xml","sha256-42eYbKcjrVETGKVTgHXAiFW4JEqj0sffT/1JtBxub4I="],["arte/icono-192.png","sha256-q/i4kNjKyuOlHF1kY3jbKQO2VyNeIKpqXis9xkaoUAo="],["arte/icono-32.png","sha256-Q2QW/RcbHtNY962swFOaGPE3FqRWspJell4XO6P0hs8="],["arte/icono-512.png","sha256-zTzOPSTxO4byDEFjEVnMnyDNfWYb3G0/KxxObWvVGyE="],["arte/objetos.json","sha256-YPtKOydZ7wWvbiPXzyviRyhWFNekW3n/QGhh7s1ml7k="],["arte/objetos.png","sha256-y3dRfZn+VrD00CVuf/dLJKtMFgDGMtM+lSfYuS3+cw8="],["assets/dibujante-CifpVRzk.js","sha256-+T20vO+7v/Fs8x631IY4oX+DOhhsC3I0BZBJzarvbnE="],["assets/encargos-BUOci_Q9.js","sha256-anfvzCZsTQmn+rCaP7wezVQwR1fX0ujFJ7LCMRPf3Ks="],["assets/index-CxeMLQ8i.css","sha256-VxeRj1kHHwUQwMPbW3/aMJFrKdXbqA0IrPl/00BdxtQ="],["assets/index-qVohSR5U.js","sha256-Syt/kmFeFismJLZgBSxiuSswykuYa6mzioJO3sLo+NA="],["index.html","sha256-XlTFWYmZJF4/PxwoE8uIFcKpFBo9YkjNlX8jtjD9Th4="]];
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
