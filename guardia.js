const PREFIJO = 'el-gaucho-', CAJA = PREFIJO + '85a462c09673';
const ARCHIVOS = [["app.webmanifest","sha256-7vSVknXTSvZx9xjw6aNFe9Hcw7mLMHd/juiLW4J2/X0="],["arte/fuente-grande.png","sha256-Jju6PmlsvE+yS+s6TcabNYxJtUCBKnNdUICtxylZ6WA="],["arte/fuente-grande.xml","sha256-vcH6yKHZLkACwZBwXZ+Kqlk7nO6d8ZGVc1qb193jlaU="],["arte/fuente.png","sha256-hh2n38/jJVuAh2PIB6RHiAF2JeOfzzoZGaHfWwvNDJc="],["arte/fuente.xml","sha256-42eYbKcjrVETGKVTgHXAiFW4JEqj0sffT/1JtBxub4I="],["arte/icono-192.png","sha256-q/i4kNjKyuOlHF1kY3jbKQO2VyNeIKpqXis9xkaoUAo="],["arte/icono-32.png","sha256-Q2QW/RcbHtNY962swFOaGPE3FqRWspJell4XO6P0hs8="],["arte/icono-512.png","sha256-zTzOPSTxO4byDEFjEVnMnyDNfWYb3G0/KxxObWvVGyE="],["arte/objetos.json","sha256-QrzgBfl9o8Dg+CJ+DzhssdkgKLqC/Szyb4ufH0W/0/g="],["arte/objetos.png","sha256-IjWDuI7Z8y13s31d4y7rVmea0Ddz+tApf5JHdh3HKbs="],["assets/dibujante-DiTxouqk.js","sha256-7lP0o6S9OcmaPq2zR3Paf2Z7utP4kr1wWevl+xLUTKo="],["assets/encargos-Bs2zVDBO.js","sha256-A78roV9xGde9t41vlb6jR70qRMZ2FLejG83cZ0ZnE8g="],["assets/index-CxeMLQ8i.css","sha256-VxeRj1kHHwUQwMPbW3/aMJFrKdXbqA0IrPl/00BdxtQ="],["assets/index-DEwvmKH5.js","sha256-5m2uYAxIkf6H33R1Da0GsLta+JID+CcOndTEMd/Q4kk="],["index.html","sha256-ga8H8GrBR0xCACGZQ21/3ROzrzp4xUbEHa5/nldJy0U="]];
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
