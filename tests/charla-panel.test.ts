import { test } from 'node:test';
import assert from 'node:assert/strict';
import { medirCharla } from '../src/escenas/charla-medidas.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { seTocan } from '../src/escenas/logica.ts';
import { enfocables } from '../src/escenas/ventana-medidas.ts';
import { vozDe } from '../src/escenas/habla.ts';
import { GENTE } from '../src/arte/gente.ts';
import { dibujarBusto, GESTOS, BUSTO } from '../src/arte/iso/busto.ts';
import { nuevo } from './util.ts';

const medir = (s: string): number => s.length * 6;
const charla = (quien: 'pulpero' | 'curandera'): Estado => ({ tipo: 'charla', quien, paginas: null, pagina: 0, mensaje: '' });

test('conversar va de un lado y hacer algo del otro, y Chau es la salida', () => {
  const m = nuevo(), h = armar(m, charla('pulpero')).charla!;
  assert.equal(h.nombre, 'Mosquera');
  assert.equal(h.oficio, 'Pulpero');
  assert.ok(h.respuestas.length && h.respuestas.every((o) => o.id.startsWith('t:')));
  for (const id of ['tratar', 'regalar']) assert.ok(h.acciones.some((o) => o.id === id), id);
  assert.equal(h.salida!.id, 'chau');
});

test('en cada pantalla entra todo, sin pisarse, y de a cuatro preguntas', () => {
  const m = nuevo();
  const h = armar(m, charla('pulpero')).charla!;
  const muchas = { ...h, respuestas: Array.from({ length: 9 }, (_, i) => ({ id: `t:${i}`, rotulo: 'Una pregunta bastante larga para ver que entre en dos renglones', tenue: i < 2 })) };
  for (const [an, al, fila] of [[427, 240, 20], [384, 216, 20], [271, 601, 27], [480, 216, 24]] as const) for (let pagina = 0; pagina < 3; pagina++) {
    const q = medirCharla(muchas, { an, al, fila, medir, pagina, parte: 0, minimo: 0, pista: '', cerrar: true });
    const botones = enfocables(q.base);
    assert.ok(botones.filter((b) => b.id.startsWith('t:')).length <= 4, `${an}x${al}`);
    for (const b of [...botones, q.retrato]) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.an <= an && b.y + b.al <= al, `${an}x${al} se sale`);
    for (let i = 0; i < botones.length; i++) for (let j = i + 1; j < botones.length; j++) assert.ok(!seTocan(botones[i]!, botones[j]!), `${an}x${al} ${botones[i]!.id} pisa ${botones[j]!.id}`);
    for (const r of q.dicho) assert.ok(botones.every((b) => r.y + 10 <= b.y), `${an}x${al}: el texto pisa un botón`);
    // Queda mundo a la vista para los dos.
    assert.ok(q.base.caja.y >= 60, `${an}x${al}: la caja empieza en ${q.base.caja.y}`);
  }
  // Lo nuevo arriba: las dos ya preguntadas quedan al final.
  const vistas = [0, 1, 2].flatMap((pagina) => medirCharla(muchas, { an: 427, al: 240, fila: 20, medir, pagina, parte: 0, minimo: 0, pista: '', cerrar: true }).base.lista.map((b) => b.id).filter((id) => id !== 'pag+'));
  assert.deepEqual(vistas.slice(-2), ['t:0', 't:1']);
});

test('un texto largo se lee en partes: hasta la última solo se ofrece seguir', () => {
  const m = nuevo(), h = { ...armar(m, charla('curandera')).charla!, dicho: 'palabra '.repeat(80).trim() };
  const p = { an: 427, al: 240, fila: 20, medir, pagina: 0, minimo: 0, pista: '', cerrar: true };
  const primera = medirCharla(h, { ...p, parte: 0 });
  assert.ok(primera.partes > 1);
  assert.deepEqual(enfocables(primera.base).map((b) => b.id), ['mas-texto']);
  const ultima = medirCharla(h, { ...p, parte: primera.partes - 1 });
  assert.ok(ultima.base.lista.length > 0);
  const todo = Array.from({ length: primera.partes }, (_, parte) => medirCharla(h, { ...p, parte }).dicho.map((r) => r.texto).join(' ')).join(' ');
  assert.equal(todo, h.dicho, 'no se pierde ni una palabra');
});

test('cada gesto cambia la cara y es siempre el mismo dibujo', () => {
  for (const a of [GENTE.pulpero, GENTE.curandera]) {
    const caras = GESTOS.map((g) => dibujarBusto(a, g));
    assert.equal(new Set(caras.map((l) => l.px.join())).size, GESTOS.length);
    assert.deepEqual([caras[0]!.an, caras[0]!.al], [BUSTO.an, BUSTO.al]);
    assert.deepEqual(dibujarBusto(a, 'contento').px, caras[1]!.px);
  }
});

test('cada uno habla con su voz', () => {
  assert.equal(vozDe(GENTE.curandera, 'grande'), 'vozMujer');
  assert.equal(vozDe(GENTE.paisano, 'grande'), 'vozHonda');
  assert.equal(vozDe(GENTE.paisano, 'guri'), 'vozGuri');
});
