const PREFIJO = 'el-gaucho-', CAJA = PREFIJO + 'f8d20b6651d0';
const ARCHIVOS = [["app.webmanifest","sha256-7vSVknXTSvZx9xjw6aNFe9Hcw7mLMHd/juiLW4J2/X0="],["arte/fuente-grande.png","sha256-Jju6PmlsvE+yS+s6TcabNYxJtUCBKnNdUICtxylZ6WA="],["arte/fuente-grande.xml","sha256-vcH6yKHZLkACwZBwXZ+Kqlk7nO6d8ZGVc1qb193jlaU="],["arte/fuente.png","sha256-hh2n38/jJVuAh2PIB6RHiAF2JeOfzzoZGaHfWwvNDJc="],["arte/fuente.xml","sha256-42eYbKcjrVETGKVTgHXAiFW4JEqj0sffT/1JtBxub4I="],["arte/icono-192.png","sha256-q/i4kNjKyuOlHF1kY3jbKQO2VyNeIKpqXis9xkaoUAo="],["arte/icono-32.png","sha256-Q2QW/RcbHtNY962swFOaGPE3FqRWspJell4XO6P0hs8="],["arte/icono-512.png","sha256-zTzOPSTxO4byDEFjEVnMnyDNfWYb3G0/KxxObWvVGyE="],["arte/objetos.json","sha256-z0A56qAEj5CNN7q0fBr9wKYZv21D1bm2n+/mIcYg5+M="],["arte/objetos.png","sha256-clIuRWDkAq9/ztvzMfM4Gfn3n0ZHTac8MdXdWnj3HaU="],["assets/dibujante-DiTxouqk.js","sha256-7lP0o6S9OcmaPq2zR3Paf2Z7utP4kr1wWevl+xLUTKo="],["assets/encargos-DBMKKkYu.js","sha256-yomc69kReBl235KjFg1Q7I7MHskgK/1U4k6QwHQTceM="],["assets/index-BhyNwuNa.js","sha256-3Rq7WQvsqYv96KJVw//KI2Sn07ZqreKPN69Pu6GuKIE="],["assets/index-CxeMLQ8i.css","sha256-VxeRj1kHHwUQwMPbW3/aMJFrKdXbqA0IrPl/00BdxtQ="],["index.html","sha256-AAqGEnS2eJKc8AAYdytPA7Zda35ohY2jFLfZMIpTHPk="]];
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
