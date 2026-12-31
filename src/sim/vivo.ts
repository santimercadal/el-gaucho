/**
 * El mundo que cambia: lo fijo del mapa menos los árboles talados, más lo que se levantó.
 * Cada Mundo tiene su choque y su rejilla de caminos; al talar o levantar algo hay que llamar a cambioEn.
 */
import { libreVaca as fijoVaca, olvidarCeldas, rejillaPropia, type Choque } from './camino.ts';
import { PAREDES, despejado, libre, type Caja, type Punto } from './mapa.ts';
import type { ClaseObra, Mundo, Obra } from './tipos.ts';
import { cajasDeCiudad } from './ciudad-cajas.ts';
import { cajasDeCampana } from './campana-cajas.ts';
import { pasables } from './alambre-cajas.ts';
import { nadable } from './terreno.ts';
import { objeto, versionZonas } from './zonas.ts';

const caja = (x0: number, x1: number, y0: number, y1: number): Caja => ({ x0, x1, y0, y1 });
const poste = (x: number, y: number): Caja => caja(x - 3, x + 3, y - 4, y);
/** Lo que frena de cada obra terminada, desde su punto de apoyo. */
export const CHOQUES: Record<ClaseObra, readonly Caja[]> = {
  enramada: [poste(-35, 0), poste(35, 0), poste(-35, -34), poste(35, -34)],
  rancho: PAREDES,
  fogon: [caja(-8, 8, -6, 0)], pozo: [caja(-12, 12, -10, 0)], noque: [caja(-13, 13, -10, 0)],
  // Tranquera de 44 al sur, para que pase una vaca.
  corral: [caja(-56, -22, -6, 0), caja(22, 56, -6, 0), caja(-56, 56, -70, -64), caja(-56, -50, -70, 0), caja(50, 56, -70, 0)],
  estaqueadero: [], parral: [poste(-28, 0), poste(28, 0)], percha: [],
  catre: [caja(-13, 13, -7, 0)], arcon: [caja(-9, 9, -6, 0)], estante: [caja(-11, 11, -5, 0)], mesa: [caja(-11, 11, -7, 0)],
};
/** Lo que ocupa al elegir dónde va, y lo que resguarda si tiene techo. */
export const PLANTA: Record<ClaseObra, Caja> = {
  enramada: caja(-38, 38, -40, 2), rancho: caja(-60, 60, -66, 14), fogon: caja(-10, 10, -10, 4), pozo: caja(-15, 15, -14, 4), noque: caja(-16, 16, -14, 4),
  corral: caja(-60, 60, -74, 16), estaqueadero: caja(-20, 20, -26, 2), parral: caja(-32, 32, -24, 4), percha: caja(-7, 7, -5, 0),
  catre: caja(-13, 13, -8, 0), arcon: caja(-9, 9, -8, 0), estante: caja(-11, 11, -6, 0), mesa: caja(-11, 11, -9, 0),
};
export const enCaja = (c: Caja, de: Punto, p: Punto): boolean => p.x >= de.x + c.x0 && p.x <= de.x + c.x1 && p.y >= de.y + c.y0 && p.y <= de.y + c.y1;

export const hecha = (o: Obra): boolean => o.avance >= 1;
export const ranchosDe = (m: Mundo): Obra[] => m.obras.filter((o) => o.clase === 'rancho' && hecha(o));
/** El rancho donde se vive; si ese ya no está, el primero que quede en pie. */
export function elHogar(m: Mundo): Obra | undefined {
  let primero: Obra | undefined;
  for (const o of m.obras) {
    if (o.clase !== 'rancho' || !hecha(o)) continue;
    if (o.id === m.hogar) return o;
    primero ??= o;
  }
  return primero;
}

type Vivo = { pie: Choque; vaca: Choque; /** Sin mirar el agua. */ alto: Choque; /** Con el agua que cruza un caballo. */ nado: Choque; faltan: Set<number>; cajas: Caja[]; version: number };
const vivos = new WeakMap<Mundo, Vivo>();

function rearmar(m: Mundo, v: Vivo): void {
  v.faltan.clear();
  for (const a of m.arboles) if (a.estado === 'tocon') v.faltan.add(a.objeto);
  for (const id of pasables(m)) v.faltan.add(id);
  v.cajas.length = 0;
  for (const o of m.obras) if (hecha(o)) for (const c of CHOQUES[o.clase]) v.cajas.push(caja(o.pos.x + c.x0, o.pos.x + c.x1, o.pos.y + c.y0, o.pos.y + c.y1));
  v.cajas.push(...cajasDeCiudad(m), ...cajasDeCampana(m));
}

function vivo(m: Mundo): Vivo {
  let v = vivos.get(m);
  // Al tirar las zonas se pierde lo olvidado alrededor de cada obra: se rehace entero.
  if (!v || v.version !== versionZonas()) {
    const faltan = new Set<number>();
    const cajas: Caja[] = [];
    const sinCajas: Choque = (x, y) => {
      // Sin closure: se pregunta miles de veces por cuadro.
      for (let i = 0; i < cajas.length; i++) {
        const c = cajas[i]!;
        if (x + 5 > c.x0 && x - 5 < c.x1 && y > c.y0 && y - 5 < c.y1) return false;
      }
      return true;
    };
    const pie: Choque = (x, y) => libre(x, y, faltan) && sinCajas(x, y);
    const alto: Choque = (x, y) => despejado(x, y, faltan) && sinCajas(x, y);
    const nado: Choque = (x, y) => alto(x, y) && nadable(x, y);
    v = { faltan, cajas, version: versionZonas(), alto, nado, pie, vaca: (x, y) => pie(x - 9, y) && pie(x, y) && pie(x + 9, y) };
    rearmar(m, v);
    vivos.set(m, v);
    rejillaPropia(v.pie, libre);
    rejillaPropia(v.vaca, fijoVaca);
    for (const id of faltan) { const q = objeto(id); if (q) olvidar(v, q, q.tipo === 'portera' || q.tipo === 'porteraV' ? 80 : 24); }
    for (const o of m.obras) if (hecha(o)) olvidar(v, o.pos, 90);
  }
  return v;
}
function olvidar(v: Vivo, donde: Punto, radio: number): void {
  olvidarCeldas(v.pie, donde, radio);
  olvidarCeldas(v.vaca, donde, radio);
  olvidarCeldas(v.nado, donde, radio);
}

/** ¿Se puede pisar, con el mundo como está ahora? */
export const choque = (m: Mundo): Choque => vivo(m).pie;
/** Lo parado y lo levantado, sin contar el agua: para quien puede nadar. */
export const choqueAlto = (m: Mundo): Choque => vivo(m).alto;
export const choqueNado = (m: Mundo): Choque => vivo(m).nado;
export const choqueVaca = (m: Mundo): Choque => vivo(m).vaca;
/** Avisa que cambió algo ahí (se taló, se levantó, se desarmó) para rehacer choques y caminos alrededor. */
export function cambioEn(m: Mundo, donde: Punto, radio = 90): void {
  const v = vivo(m);
  rearmar(m, v);
  olvidar(v, donde, radio);
}
/** El lugar libre más cercano a p (o p mismo). */
export function lugarLibre(p: Punto, esLibre: Choque): Punto {
  if (esLibre(p.x, p.y)) return { x: p.x, y: p.y };
  for (let r = 4; r <= 160; r += 4)
    for (let i = 0; i < 16; i++) {
      const x = p.x + Math.cos((i * Math.PI) / 8) * r;
      const y = p.y + Math.sin((i * Math.PI) / 8) * r;
      if (esLibre(x, y)) return { x, y };
    }
  return { x: p.x, y: p.y };
}
/** Saca a quien haya quedado adentro de algo recién levantado o caído: al lugar libre más cercano. */
export function sacarDeEncima(m: Mundo): void {
  const v = vivo(m);
  const correr = (p: Punto, esLibre: Choque): void => { Object.assign(p, lugarLibre(p, esLibre)); };
  correr(m.jugador.pos, v.pie);
  for (const q of [...m.peones, ...m.viboras, ...m.vecinos, m.perro]) correr(q.pos, v.pie);
  for (const q of [...m.vacas, ...m.caballos.filter((c) => c.estado !== 'montado')]) correr(q.pos, v.vaca);
  const arriba = m.caballos.find((c) => c.estado === 'montado');
  if (arriba) arriba.pos = { ...m.jugador.pos };
}
/** Después de reemplazar listas enteras (al cargar o heredar). */
export function cambioTodo(m: Mundo): void { vivos.delete(m); }
