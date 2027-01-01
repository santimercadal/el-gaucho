const PREFIJO = 'el-gaucho-', CAJA = PREFIJO + 'fd67cabe5710';
const ARCHIVOS = [["app.webmanifest","sha256-7vSVknXTSvZx9xjw6aNFe9Hcw7mLMHd/juiLW4J2/X0="],["arte/fuente.png","sha256-hh2n38/jJVuAh2PIB6RHiAF2JeOfzzoZGaHfWwvNDJc="],["arte/fuente.xml","sha256-42eYbKcjrVETGKVTgHXAiFW4JEqj0sffT/1JtBxub4I="],["arte/icono-192.png","sha256-q/i4kNjKyuOlHF1kY3jbKQO2VyNeIKpqXis9xkaoUAo="],["arte/icono-32.png","sha256-Q2QW/RcbHtNY962swFOaGPE3FqRWspJell4XO6P0hs8="],["arte/icono-512.png","sha256-zTzOPSTxO4byDEFjEVnMnyDNfWYb3G0/KxxObWvVGyE="],["arte/objetos.json","sha256-Rsycb/n1Zp4ivKGGRA29A/xfMFy1mGdRxTtIl7A/iwg="],["arte/objetos.png","sha256-Unh4v2TYTtbDKiNl6PGQSWvGZOExM4XNVzcFOhuUnuw="],["assets/dibujante-CifpVRzk.js","sha256-+T20vO+7v/Fs8x631IY4oX+DOhhsC3I0BZBJzarvbnE="],["assets/encargos-yoZ-tQtl.js","sha256-+Hhn4lk4FVFMNds0O79glQuT0VerueBdubUJZOoalbU="],["assets/index-CxeMLQ8i.css","sha256-VxeRj1kHHwUQwMPbW3/aMJFrKdXbqA0IrPl/00BdxtQ="],["assets/index-WWAyBJn3.js","sha256-m9XIq3xbniZ0td5JrGkO5gmOcI5sNlFNgehMXmulK4w="],["index.html","sha256-/qkWux5FsNj4NJDUWRiVtXOzWhZE/doFAvoEbe9geJ8="]];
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
