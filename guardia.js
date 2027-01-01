const PREFIJO = 'el-gaucho-', CAJA = PREFIJO + '8498dd28686c';
const ARCHIVOS = [["app.webmanifest","sha256-7vSVknXTSvZx9xjw6aNFe9Hcw7mLMHd/juiLW4J2/X0="],["arte/fuente.png","sha256-hh2n38/jJVuAh2PIB6RHiAF2JeOfzzoZGaHfWwvNDJc="],["arte/fuente.xml","sha256-42eYbKcjrVETGKVTgHXAiFW4JEqj0sffT/1JtBxub4I="],["arte/icono-192.png","sha256-q/i4kNjKyuOlHF1kY3jbKQO2VyNeIKpqXis9xkaoUAo="],["arte/icono-32.png","sha256-Q2QW/RcbHtNY962swFOaGPE3FqRWspJell4XO6P0hs8="],["arte/icono-512.png","sha256-zTzOPSTxO4byDEFjEVnMnyDNfWYb3G0/KxxObWvVGyE="],["arte/objetos.json","sha256-ohHp0oUsJzXJUMS2ElRm8Zk3Bvec04hszuCOlERKSLo="],["arte/objetos.png","sha256-biSaB+IUiVf4l6ktOku685/9q0CZOI/kzfsZT+Dzhww="],["assets/dibujante-CifpVRzk.js","sha256-+T20vO+7v/Fs8x631IY4oX+DOhhsC3I0BZBJzarvbnE="],["assets/encargos-B7J8RD4H.js","sha256-D26u5SqieeFcy8xoY9cY0whMxkWmyrTH2UNA9ycxeTU="],["assets/index-BCUOq6Hg.js","sha256-9mGRaMYzKm27VwA4YCyJ3kfnAT+7GUR5qsHJFOFroCA="],["assets/index-CxeMLQ8i.css","sha256-VxeRj1kHHwUQwMPbW3/aMJFrKdXbqA0IrPl/00BdxtQ="],["index.html","sha256-aN8hQkV5EkRMNa83PvHAzK5UZNHHaMzixRsZldo4GYY="]];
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
