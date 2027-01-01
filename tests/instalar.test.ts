import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { textoGuardia } from '../tools/guardia.ts';

const raiz = new URL('../public/', import.meta.url);

test('el manifiesto pide íconos que existen y miden lo que dicen, todo relativo a la página', () => {
  const m = JSON.parse(readFileSync(new URL('app.webmanifest', raiz), 'utf8'));
  for (const d of [m.id, m.start_url, m.scope]) assert.equal(d, './');
  for (const t of ['192x192', '512x512']) assert.ok(m.icons.some((i: { sizes: string; purpose: string }) => i.sizes === t && i.purpose === 'any'), t);
  assert.ok(m.icons.some((i: { purpose: string }) => i.purpose === 'maskable'));
  for (const i of m.icons) {
    const ruta = new URL(i.src, raiz);
    assert.ok(existsSync(ruta), i.src);
    const png = readFileSync(ruta);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, i.sizes);
  }
});

/** El service worker, corriendo contra un navegador de mentira. */
function guardia(archivos: [string, string][], cajas: Map<string, Map<string, string>>) {
  const oye: Record<string, (e: unknown) => void> = {};
  let salto = 0;
  const contexto = {
    Request: class { url: string; integrity: string; constructor(url: string, o: { integrity: string }) { this.url = url; this.integrity = o.integrity; } },
    fetch: async () => 'red',
    caches: {
      open: async (k: string) => {
        if (!cajas.has(k)) cajas.set(k, new Map());
        const c = cajas.get(k)!;
        return {
          addAll: async (rs: { url: string; integrity: string }[]) => { for (const r of rs) c.set(r.url, r.integrity); },
          match: async (q: string | { url: string }) => c.get(typeof q === 'string' ? q : q.url.replace('https://x/el-gaucho/', '').replace(/\?.*/, '')),
        };
      },
      keys: async () => [...cajas.keys()],
      delete: async (k: string) => cajas.delete(k),
    },
    self: { registration: { scope: 'https://x/el-gaucho/' }, clients: { claim: async () => {} }, skipWaiting: () => { salto++; }, addEventListener: (t: string, f: (e: unknown) => void) => { oye[t] = f; } },
  };
  vm.runInNewContext(textoGuardia(archivos), contexto);
  const esperar = async (t: string): Promise<void> => { let p: unknown; oye[t]!({ waitUntil: (q: unknown) => { p = q; } }); await p; };
  const pedir = async (url: string, mode = 'cors', method = 'GET'): Promise<unknown> => { let p: unknown = 'no es suyo'; oye.fetch!({ request: { url, mode, method }, respondWith: (q: unknown) => { p = q; } }); return p; };
  return { esperar, pedir, decir: (data: unknown) => oye.message!({ data }), saltos: () => salto };
}

test('guarda el juego entero, lo sirve sin red y solo borra lo suyo', async () => {
  const cajas = new Map([['quesos-1', new Map()], ['el-gaucho-viejo', new Map()]]);
  const g = guardia([['index.html', 'h1'], ['assets/a.js', 'h2']], cajas);
  await g.esperar('install');
  assert.ok(cajas.has('el-gaucho-viejo'), 'hasta que entra, la versión de antes sigue');
  await g.esperar('activate');
  assert.ok(cajas.has('quesos-1'));
  assert.equal(cajas.size, 2);
  assert.ok(!cajas.has('el-gaucho-viejo'));
  assert.equal(await g.pedir('https://x/el-gaucho/', 'navigate'), 'h1');
  assert.equal(await g.pedir('https://x/el-gaucho/assets/a.js?v=2'), 'h2');
  assert.equal(await g.pedir('https://x/el-gaucho/otra.png'), 'red');
  assert.equal(await g.pedir('https://x/app-quesos/'), 'no es suyo');
  assert.equal(await g.pedir('https://x/el-gaucho/', 'cors', 'POST'), 'no es suyo');
  g.decir('otra cosa');
  assert.equal(g.saltos(), 0);
  g.decir('entrar');
  assert.equal(g.saltos(), 1);
});

test('si cambia un archivo, cambia la versión', () => {
  const caja = (h: string): string => /CAJA = PREFIJO \+ '(\w+)'/.exec(textoGuardia([['a', h]]))![1]!;
  assert.notEqual(caja('1'), caja('2'));
  assert.equal(caja('1'), caja('1'));
});
