/** Jugadores automáticos para probar que se puede vivir sin robar. */
import { andarHacia, cupo, rutaVacia, type Ruta } from '../src/sim/camino.ts';
import { CARNEADA, PUESTOS, type Punto } from '../src/sim/mapa.ts';
import { accionPosible, fecha, pasada, pedir } from '../src/sim/mundo.ts';
import type { Mundo, Orden } from '../src/sim/tipos.ts';

const rutas = new WeakMap<Mundo, { ruta: Ruta; meta: string }>();

/** La orden para acercarse a un punto rodeando lo que haya. */
export function ir(m: Mundo, meta: Punto): Orden {
  const clave = `${Math.round(meta.x / 16)},${Math.round(meta.y / 16)}`;
  let r = rutas.get(m);
  if (!r || r.meta !== clave) rutas.set(m, (r = { ruta: rutaVacia(), meta: clave }));
  const antes = cupo.busquedas;
  cupo.busquedas = 1;
  const pos = { ...m.jugador.pos };
  const dir = andarHacia(pos, meta, 64, 0.05, r.ruta);
  cupo.busquedas = antes;
  return { dir, accion: false, agachado: false };
}

const FOGON = { x: 300, y: 322 };
const POZO = { x: 370, y: 560 };
const tics = new WeakMap<Mundo, number>();
const nada: Orden = { dir: { x: 0, y: 0 }, accion: false, agachado: false };

/** Come, toma, duerme de noche, ayuda en la carneada, se cura y no roba. */
export function prudente(m: Mundo): Orden {
  const tic = (tics.get(m) ?? 0) + 1;
  tics.set(m, tic);
  const j = m.jugador;
  const c = j.cuerpo;
  const cerca = (p: Punto, d = 6): boolean => Math.hypot(p.x - j.pos.x, p.y - j.pos.y) <= d;
  const apretar = (tipo: string): Orden => ({ ...nada, accion: accionPosible(m)?.tipo === tipo && tic % 2 === 0 });
  const hallar = (a: string): number => j.bolsa.findIndex((b) => b.articulo === a && !pasada(b, m.minuto));

  if (j.males.sangrado !== undefined) pedir(m, { tipo: 'vendarse' });
  const veneno = (j.males.veneno ?? 0) > 50;
  if (c.agua < 65 && j.chifle > 0) pedir(m, { tipo: 'tomarChifle' });
  if (c.comida < 55) {
    for (const a of ['carneAsada', 'galleta', 'carneCruda']) {
      const i = hallar(a);
      if (i >= 0 && (a !== 'carneCruda' || c.comida < 30)) { pedir(m, { tipo: 'comer', bulto: i }); break; }
    }
  }
  if (j.durmiendo) return nada;
  if (veneno) {
    if (cerca(PUESTOS.curandera, 30)) pedir(m, { tipo: 'curarse' });
    return ir(m, PUESTOS.curandera);
  }
  const hora = fecha(m).hora;
  const falta = m.carneada.activa && !m.carneada.ayudaste && hora >= 8 && hora < 12;
  if (c.agua < 45 || (j.chifle === 0 && c.agua < 70)) return cerca(POZO) ? apretar('tomarAgua') : ir(m, POZO);
  if (falta && c.sueno > 15) {
    if (!cerca(CARNEADA)) return ir(m, CARNEADA);
    return { ...nada, accion: accionPosible(m)?.tipo === 'ayudar' };
  }
  if (hallar('carneCruda') >= 0) return cerca(FOGON) ? apretar('asar') : ir(m, FOGON);
  const noche = fecha(m).luz < 0.3;
  if ((noche && c.sueno < 80) || c.sueno < 30 || c.calor < 40) {
    if (!cerca(FOGON)) return ir(m, FOGON);
    if (c.sueno < 90 || noche) return apretar('dormir');
  }
  if (c.agua < 75 && j.chifle < 2) return cerca(POZO) ? apretar('tomarAgua') : ir(m, POZO);
  return cerca(FOGON) ? nada : ir(m, FOGON);
}
