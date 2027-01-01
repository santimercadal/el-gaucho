/** Lo que se le exige a cualquier panel: que entre en pantalla y que todos sus botones contesten. */
import assert from 'node:assert/strict';
import { responder, type Respuesta } from '../src/escenas/elegir.ts';
import { armar, type Estado, type Panel } from '../src/escenas/paneles.ts';
import { seTocan, sinTecla } from '../src/escenas/logica.ts';
import { enfocables, medirPanel } from '../src/escenas/ventana-medidas.ts';
import { calcularPantalla } from '../src/plataforma/pantalla.ts';
import type { Mundo } from '../src/sim/tipos.ts';

const medir = (s: string): number => s.length * 6 - 1;
const PANTALLAS = [[1280, 720, 1, false], [1280, 800, 1, false], [1366, 768, 1, false], [375, 812, 3, true], [360, 640, 3, true], [812, 375, 3, true], [375, 812, 1, true], [812, 375, 1, true]] as const;

/** Con el dedo no se nombra ni una tecla ni el mouse. */
export function sinTeclas(panel: Panel): void {
  for (const t of [...panel.pie.map((o) => o.rotulo), ...panel.parrafos.map((q) => q.texto)]) {
    assert.doesNotMatch(sinTecla(t), /\([A-Z]\)|\bEnter\b|mouse|flechas y|\b(con|tecla) (la )?[A-Z]\b/, panel.titulo);
  }
}

/** Ningún botón encimado ni fuera de la ventana, el texto adentro y toda la lista alcanzable. */
export function entra(panel: Panel): void {
  sinTeclas(panel);
  for (const [an, al, dpr, tactil] of PANTALLAS) {
    const p = calcularPantalla(an, al, dpr);
    const fila = tactil ? Math.max(20, Math.ceil(40 / (p.zoom / dpr))) : 20;
    let paginas = 1;
    const vistas = new Set<string>();
    for (let hoja = 0; hoja < paginas; hoja++) {
      const q = medirPanel(panel, p.an, p.al, fila, medir, hoja);
      paginas = q.paginas;
      const donde = `${panel.titulo} en ${an}×${al}@${dpr}, hoja ${hoja}`;
      const cosas = [...q.lista, ...(q.paginador ? [q.paginador.antes, q.paginador.despues] : []), ...q.pie, ...(q.cerrar ? [q.cerrar] : [])];
      for (const c of cosas) {
        vistas.add(c.id);
        assert.ok(c.x >= 0 && c.y >= q.caja.y && c.x + c.an <= p.an && c.y + c.al <= q.caja.y + q.caja.al, `${donde}: ${c.id} se sale`);
      }
      for (let i = 0; i < cosas.length; i++) for (let j = i + 1; j < cosas.length; j++) assert.ok(!seTocan(cosas[i]!, cosas[j]!), `${donde}: ${cosas[i]!.id} pisa ${cosas[j]!.id}`);
      for (const r of q.renglones) {
        assert.ok(r.y + 10 <= q.caja.y + q.caja.al, `${donde}: texto afuera`);
        for (const c of cosas) assert.ok(!seTocan({ x: r.x, y: r.y, an: medir(r.texto), al: 9 }, c), `${donde}: "${r.texto}" pisa ${c.id}`);
      }
      if (q.campo) for (const c of cosas) assert.ok(!seTocan(q.campo, c), `${donde}: el renglón para escribir pisa ${c.id}`);
      assert.ok(q.caja.y >= 0 && q.caja.y + q.caja.al <= p.al, donde);
      assert.ok(enfocables(q).length > 0, donde);
    }
    for (const o of panel.lista) assert.ok(vistas.has(o.id), `${panel.titulo}: falta ${o.id}`);
  }
}

/** Todo botón prendido contesta, y si la simulación niega sin motivo, algo se ve. */
export function contesta(m: Mundo, e: Estado): void {
  const p = armar(m, e);
  const ids = [...p.lista, ...p.pie].filter((o) => o.activo !== false).map((o) => o.id).concat('cerrar');
  for (const id of ids) {
    const r = responder(m, e, id);
    assert.ok(r, `${p.titulo}: ${id} no hace nada`);
    if (r.a !== 'pedir') continue;
    const despues: Respuesta = r.luego(false, '');
    if (despues.a === 'panel' && 'mensaje' in despues.estado) assert.ok(despues.estado.mensaje || despues.estado.tipo === 'charla', `${p.titulo}: ${id} falla en silencio`);
  }
}
