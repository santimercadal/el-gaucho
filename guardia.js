const PREFIJO = 'el-gaucho-', CAJA = PREFIJO + 'a51a3d256925';
const ARCHIVOS = [["app.webmanifest","sha256-7vSVknXTSvZx9xjw6aNFe9Hcw7mLMHd/juiLW4J2/X0="],["arte/fuente-grande.png","sha256-Jju6PmlsvE+yS+s6TcabNYxJtUCBKnNdUICtxylZ6WA="],["arte/fuente-grande.xml","sha256-vcH6yKHZLkACwZBwXZ+Kqlk7nO6d8ZGVc1qb193jlaU="],["arte/fuente.png","sha256-hh2n38/jJVuAh2PIB6RHiAF2JeOfzzoZGaHfWwvNDJc="],["arte/fuente.xml","sha256-42eYbKcjrVETGKVTgHXAiFW4JEqj0sffT/1JtBxub4I="],["arte/icono-192.png","sha256-q/i4kNjKyuOlHF1kY3jbKQO2VyNeIKpqXis9xkaoUAo="],["arte/icono-32.png","sha256-Q2QW/RcbHtNY962swFOaGPE3FqRWspJell4XO6P0hs8="],["arte/icono-512.png","sha256-zTzOPSTxO4byDEFjEVnMnyDNfWYb3G0/KxxObWvVGyE="],["arte/objetos.json","sha256-nFnUN+aBfxCr6jl1tHOlMGuiOJkO7lsiF+AnjfuEqho="],["arte/objetos.png","sha256-GNAIGRrpecETgaz0KfwzKSfjvZDpQ4ZssP3RkWi6vA8="],["assets/dibujante-CifpVRzk.js","sha256-+T20vO+7v/Fs8x631IY4oX+DOhhsC3I0BZBJzarvbnE="],["assets/encargos-C-eH8pgd.js","sha256-3Q3mM/q58z+3hdvFKfdUcNXSA7RDgINf1rjGdqojSvY="],["assets/index-B_3k_Aj5.js","sha256-HxXRYh9HjokZTdZyI37Z0VqZAtR3yj/cwgTFjAQGKVg="],["assets/index-CxeMLQ8i.css","sha256-VxeRj1kHHwUQwMPbW3/aMJFrKdXbqA0IrPl/00BdxtQ="],["index.html","sha256-x1gozi+ldaEpx5VBD+tBTAgJt7dVoxLfgHDo2a9jkJ0="]];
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
