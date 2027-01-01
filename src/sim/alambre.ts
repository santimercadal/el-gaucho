/**
 * Pieza «alambre» del epílogo: porteras, pasar entre los hilos, cortar, tu tierra y el trabajo de alambrar.
 * Contrato en docs/etapa-10.md. El trazado sale de la fecha (alambre-traza.ts); en m.alambre queda lo que cambiaste vos.
 */
import { correrCampo, gestionar, lugarDelMayordomo } from './alambre-campo.ts';
import { PRIMER_ALAMBRE, TIPOS_ALAMBRE, anioAlambre, esAlambre, esPortera } from './alambre-traza.ts';
import { capatazCerca, contratar, figurantesObra, gestarObra, rotuloObra, soltarObra, trabajando } from './alambre-obra.ts';
import { tapadosPorObras } from './alambre-cajas.ts';
import { avisar, cartel, reales } from './avisos.ts';
import { tiene } from './bolsa.ts';
import { montado } from './caballos.ts';
import type { Objeto } from './cosas.ts';
import { aprendeVos } from './destrezas.ts';
import { entero, lista, num, propio, uno, bool } from './guardado.ts';
import { dist } from './lugares.ts';
import { CORTE, HILOS, PORTERA } from './numeros-alambre.ts';
import type { Punto } from './pais.ts';
import { servicioPorDescuido } from './razas.ts';
import { azar, fecha } from './tiempo.ts';
import { ESTADOS_CAMPO, type Alambre, type Marcado } from './tipos-alambre.ts';
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { Mundo, Orden, Pedido } from './tipos.ts';
import { cambioEn, cambioTodo, choque, lugarLibre, sacarDeEncima } from './vivo.ts';
import { cercanos, objeto } from './zonas.ts';

export const alambreNuevo = (): { alambre: Alambre } => ({
  alambre: { abiertas: [], cortes: [], clavados: [], debe: 0, porteras: 0, cuadras: 0, dia: -1, hoy: 0,
    campo: { estado: 'libre', rancho: -1, desde: 0, mes: 0, corte: -1, cuenta: 0, discutio: false, rebaja: false }, hizo: [] },
});
const hayAlambre = (m: Mundo): boolean => fecha(m).anio >= PRIMER_ALAMBRE;
const marcado = (l: readonly Marcado[], id: number): boolean => l.some((q) => q.objeto === id);
export const estaAbierta = (m: Mundo, id: number): boolean => marcado(m.alambre.abiertas, id);
export const estaCortado = (m: Mundo, id: number): boolean => marcado(m.alambre.cortes, id);

// ---------- Qué hay a mano ----------
/** Lo que falta para llegar al tramo, medido desde los pies. */
function aTramo(q: Objeto, p: Punto): number {
  const [medio, largo] = q.tipo === 'portera' ? [32, 0] : q.tipo === 'alambre' ? [16, 0] : q.tipo === 'porteraV' ? [0, 64] : [0, 32];
  const dx = Math.max(0, Math.abs(p.x - q.x) - medio);
  const dy = p.y > q.y ? p.y - q.y : Math.max(0, q.y - largo - p.y);
  return Math.hypot(dx, dy);
}
function elMasCercano(p: Punto, radio: number, cual: (o: Objeto) => boolean): Objeto | null {
  let mejor: Objeto | null = null;
  let d = radio;
  for (const o of cercanos(p, radio + 64, TIPOS_ALAMBRE)) {
    if (!cual(o)) continue;
    const e = aTramo(o, p);
    if (e < d) { mejor = o; d = e; }
  }
  return mejor;
}
/** Las porteras y los tramos tapados por una obra tuya no están. */
const porteraAMano = (m: Mundo): Objeto | null => { const no = tapadosPorObras(m); return elMasCercano(m.jugador.pos, HILOS.portera / 2, (o) => esPortera(o) && !no.has(o.id)); };
/** El tramo sano que se tiene adelante. */
const hiloAMano = (m: Mundo): Objeto | null => { const no = tapadosPorObras(m); return elMasCercano(m.jugador.pos, 17, (o) => esAlambre(o) && !estaCortado(m, o.id) && !no.has(o.id)); };
const corteAMano = (m: Mundo): Objeto | null => {
  const id = m.alambre.campo.corte;
  const o = id >= 0 && estaCortado(m, id) ? objeto(id) : undefined;
  return o && aTramo(o, m.jugador.pos) < 24 ? o : null;
};

// ---------- El botón ----------
type Mano = { que: 'pasar' | 'cortar' | 'portera' | 'arreglar'; id: number; t: number };
const manos = new WeakMap<Mundo, Mano>();
const gesta = (rotulo: string, avance: number | null): AccionCampana => ({ tipo: 'gesta', de: 'alambre', rotulo, avance });
const ver = (vista: string, rotulo: string): AccionCampana => ({ tipo: 'verCampana', de: 'alambre', vista, rotulo });
const van = (m: Mundo, que: Mano['que'], id: number, dura: number): number | null => { const q = manos.get(m); return q?.que === que && q.id === id && q.t > 0 ? Math.min(1, q.t / dura) : null; };

/** Lo que va antes que el resto: la obra en la que estás y la gente con quien hablar. */
export function accionAlambre(m: Mundo): AccionCampana | null {
  if (!hayAlambre(m)) return null;
  const obra = trabajando(m) ? rotuloObra(m) : null;
  if (obra) return gesta(obra.rotulo, obra.avance);
  if (montado(m)) return null;
  if (capatazCerca(m)) return ver('cuadrilla', 'El capataz');
  const quien = lugarDelMayordomo(m);
  if (quien && dist(quien, m.jugador.pos) < 36) return ver('mayordomo', 'El mayordomo');
  return null;
}
/** Portera, hilos y arreglos: va casi al final, después de lo que esté más a mano. */
export function accionCerca(m: Mundo): AccionCampana | null {
  if (!hayAlambre(m)) return null;
  const arriba = montado(m);
  const p = porteraAMano(m);
  if (p) return gesta(estaAbierta(m, p.id) ? 'Cerrar la portera' : 'Abrir la portera', arriba ? van(m, 'portera', p.id, HILOS.montado) : null);
  if (arriba) return null;
  const roto = corteAMano(m);
  if (roto) return gesta('Arreglar el alambre', van(m, 'arreglar', roto.id, HILOS.arreglar));
  const o = hiloAMano(m);
  if (!o) return null;
  if (m.jugador.agachado && tiene(m, 'tenaza')) return gesta('Cortar el alambre', van(m, 'cortar', o.id, HILOS.cortar));
  return gesta('Pasar entre los hilos', van(m, 'pasar', o.id, HILOS.pasar));
}

/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export function gestarAlambre(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  if (trabajando(m) && rotuloObra(m)) return gestarObra(m, orden, nueva, dt);
  if (!orden.accion) { manos.delete(m); return false; }
  const arriba = !!montado(m);
  const p = porteraAMano(m);
  const seguir = (que: Mano['que'], id: number, dura: number, listo: () => void): boolean => {
    let q = manos.get(m);
    // Hace falta volver a apretar para otra cosa: así no se corta un hilo por seguir de largo.
    if (nueva) manos.set(m, (q = { que, id, t: 0 }));
    if (!q || q.que !== que || q.id !== id) return false;
    q.t += dt;
    if (q.t >= dura) { manos.delete(m); listo(); }
    return true;
  };
  if (p) {
    if (arriba) return seguir('portera', p.id, HILOS.montado, () => moverPortera(m, p));
    if (nueva) moverPortera(m, p);
    return false;
  }
  if (arriba) return false;
  const roto = corteAMano(m);
  if (roto) return seguir('arreglar', roto.id, HILOS.arreglar, () => arreglar(m, roto));
  const o = hiloAMano(m);
  if (!o) return false;
  if (m.jugador.agachado && tiene(m, 'tenaza')) return seguir('cortar', o.id, HILOS.cortar, () => cortarAlambre(m, m.jugador.pos));
  return seguir('pasar', o.id, HILOS.pasar, () => cruzar(m, o));
}

function moverPortera(m: Mundo, o: Objeto): void {
  const a = m.alambre;
  if (estaAbierta(m, o.id)) {
    a.abiertas = a.abiertas.filter((q) => q.objeto !== o.id);
    cambioEn(m, o, 100);
    // Quien quedó en el medio sale para el lado que tenga más cerca.
    sacarDeEncima(m);
    return;
  }
  a.abiertas.push({ objeto: o.id, desde: Math.floor(m.minuto) });
  if (a.abiertas.length > PORTERA.guarda) a.abiertas.shift();
  cambioEn(m, o, 100);
  if (!a.hizo.includes('portera')) { a.hizo.push('portera'); cartel(m, 'La portera se deja como se la encontró. Si se va el ganado, te lo cobran.'); }
}

/** Un pie, el lomo y el otro pie: se aparece del otro lado. */
function cruzar(m: Mundo, o: Objeto): void {
  const { pos } = m.jugador;
  const libre = choque(m);
  const de: Punto = o.tipo === 'alambre' ? { x: pos.x, y: pos.y > o.y - 4 ? o.y - 10 : o.y + 7 } : { x: pos.x > o.x ? o.x - 10 : o.x + 10, y: pos.y };
  const cae = lugarLibre(de, libre);
  const otroLado = o.tipo === 'alambre' ? (cae.y > o.y - 4) !== (pos.y > o.y - 4) : cae.x > o.x !== pos.x > o.x;
  if (!otroLado || dist(cae, de) > 14 || !libre(cae.x, cae.y)) { cartel(m, 'De ese lado no hay dónde pisar.'); return; }
  m.jugador.pos = cae;
}

function arreglar(m: Mundo, o: Objeto): void {
  const a = m.alambre;
  a.cortes = a.cortes.filter((q) => q.objeto !== o.id);
  a.campo.corte = -1;
  a.campo.cuenta = 0;
  cambioEn(m, o, 60);
  sacarDeEncima(m);
  aprendeVos(m, 'manos', 0.8);
  cartel(m, 'Quedó tirante otra vez. Hasta la próxima.');
}

// ---------- El reloj ----------
export function moverAlambre(m: Mundo, _dt: number): void {
  if (!hayAlambre(m)) return;
  soltarObra(m);
}
function hablarDePorteras(m: Mundo, o: Objeto | undefined): void {
  const a = m.alambre;
  a.porteras++;
  a.debe = Math.min(PORTERA.tope, a.debe + PORTERA.cobra);
  cartel(m, `Dejaste una portera abierta y se fue el ganado. Te anotaron ${reales(PORTERA.cobra)}.`);
  if (o) servicioPorDescuido(m, o);
}
/** Con el reloj, también durmiendo. */
export function correrAlambre(m: Mundo, _antes: number): void {
  if (!hayAlambre(m)) return;
  const a = m.alambre;
  const p = m.jugador.pos;
  const vuelve = (q: Marcado, aguanta: number, lejos: number): boolean => { const o = objeto(q.objeto); return !o || (m.minuto - q.desde > aguanta && dist(o, p) > lejos); };
  const olvidadas = a.abiertas.filter((q) => vuelve(q, PORTERA.olvida, PORTERA.lejos));
  if (olvidadas.length) {
    a.abiertas = a.abiertas.filter((q) => !olvidadas.includes(q));
    for (const q of olvidadas) { const o = objeto(q.objeto); if (o) { cambioEn(m, o, 100); hablarDePorteras(m, o); } }
  }
  const viejos = a.cortes.filter((q) => q.objeto !== a.campo.corte && vuelve(q, CORTE.arreglan, CORTE.lejos));
  if (viejos.length) {
    a.cortes = a.cortes.filter((q) => !viejos.includes(q));
    for (const q of viejos) { const o = objeto(q.objeto); if (o) cambioEn(m, o, 60); }
  }
  correrCampo(m);
}

export function pedidoAlambre(m: Mundo, p: PedidoCampana): boolean {
  if (!hayAlambre(m)) return false;
  if (p.que === 'contratar') return contratar(m);
  if (p.que === 'pagarPorteras') return pagarPorteras(m);
  return gestionar(m, p.que);
}
function pagarPorteras(m: Mundo): boolean {
  const a = m.alambre;
  if (!a.debe) return false;
  if (m.jugador.plata < a.debe) { cartel(m, 'No te alcanza la plata.'); return false; }
  m.jugador.plata -= a.debe;
  a.debe = 0;
  cartel(m, '«Quedamos a mano. Y la próxima, ciérrela.»');
  return true;
}
export function trasAlambre(_m: Mundo, _p: Pedido, _pasar: (m: Mundo, minutos: number) => void): void { /* nada lleva tiempo de panel */ }

/** Con la familia siguen el rancho y lo que se arregló por él; lo demás lo hizo quien ya no está. */
export function heredarAlambre(m: Mundo, sigue: boolean): void {
  const { campo } = m.alambre;
  Object.assign(m, alambreNuevo());
  if (sigue) m.alambre.campo = { ...campo, corte: -1, cuenta: 0, mes: 0, desde: Math.floor(m.minuto) };
}

export function validarAlambre(dato: unknown, m: Mundo): void {
  Object.assign(m, alambreNuevo());
  if (!hayAlambre(m)) return;
  const d = propio(dato, 'alambre');
  const a = m.alambre;
  const marcas = (v: unknown, tope: number, cual: (o: Objeto) => boolean): Marcado[] => {
    const r: Marcado[] = [];
    for (const q of lista(v, tope)) {
      const id = entero(propio(q, 'objeto'), 0, 1e9, -1);
      const o = id < 0 ? undefined : objeto(id);
      if (o && cual(o) && !marcado(r, id)) r.push({ objeto: id, desde: num(propio(q, 'desde'), 0, m.minuto, 0) });
    }
    return r;
  };
  a.abiertas = marcas(propio(d, 'abiertas'), PORTERA.guarda, esPortera);
  a.cortes = marcas(propio(d, 'cortes'), CORTE.tope, esAlambre);
  a.clavados = [...new Set(lista(propio(d, 'clavados'), 60).filter((id): id is number => typeof id === 'number' && objeto(id)?.tipo === 'alambreObra'))];
  a.debe = entero(propio(d, 'debe'), 0, PORTERA.tope, 0);
  a.porteras = entero(propio(d, 'porteras'), 0, 1e6, 0);
  a.cuadras = entero(propio(d, 'cuadras'), 0, 1e6, 0);
  a.dia = entero(propio(d, 'dia'), -1, 1e6, -1);
  a.hoy = entero(propio(d, 'hoy'), 0, 99, 0);
  const c = propio(d, 'campo');
  const rancho = entero(propio(c, 'rancho'), 0, 1e9, -1);
  if (m.obras.some((o) => o.id === rancho && o.clase === 'rancho')) {
    const corte = entero(propio(c, 'corte'), 0, 1e9, -1);
    a.campo = { estado: uno(propio(c, 'estado'), ESTADOS_CAMPO, 'libre'), rancho, desde: num(propio(c, 'desde'), 0, m.minuto, Math.floor(m.minuto)), corte: marcado(a.cortes, corte) ? corte : -1,
      mes: entero(propio(c, 'mes'), 0, 1e6, 0), cuenta: entero(propio(c, 'cuenta'), 0, 99, 0), discutio: bool(propio(c, 'discutio')), rebaja: bool(propio(c, 'rebaja')) };
  }
  a.hizo = [...new Set(lista(propio(d, 'hizo'), 20).filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length < 24))];
  // Los choques se armaron antes de saber qué portera estaba abierta.
  cambioTodo(m);
}

/** Lo que hay que dibujar cerca de quien juega. */
export function figurantesAlambre(m: Mundo): readonly Figurante[] {
  if (!hayAlambre(m)) return [];
  const quien = lugarDelMayordomo(m);
  const obra = figurantesObra(m);
  return quien ? [...obra, { id: 'alambre-mayordomo', aspecto: MAYORDOMO, pos: quien, mirada: { vista: 'frente', espejo: false, paso: 0 }, caballo: -1, marcha: 'quieto', arma: 'nada', postura: 'parado' }] : obra;
}
/** Camisa planchada, chaleco y ninguna gana de estar ahí. */
export const MAYORDOMO = { piel: 0, peinado: 0, pelo: 3, barba: 1, sombrero: 1, colorSombrero: 6, prenda: 2, diseno: 0, tela: 0, guarda: 6, panuelo: 6, chiripa: 5 } as const;
export const utileriaAlambre = (_m: Mundo): readonly Utileria[] => [];

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
/** El tramo sano más a mano de ahí, si hay. */
export const hiloCerca = (m: Mundo, cerca: Punto): Objeto | null => {
  if (!hayAlambre(m)) return null;
  const no = tapadosPorObras(m);
  return elMasCercano(cerca, CORTE.alcance, (q) => esAlambre(q) && !estaCortado(m, q.id) && !no.has(q.id));
};
/** Corta el tramo más cercano. false: no hay nada que cortar o falta la tenaza. acompanado: la tenaza la pone otro, y si se oye o no lo cuenta quien llama. */
export function cortarAlambre(m: Mundo, cerca: Punto, acompanado = false): boolean {
  const o = hiloCerca(m, cerca);
  if (!o) return false;
  if (!acompanado && !tiene(m, 'tenaza')) { cartel(m, 'Sin tenaza, a mano no sale.'); return false; }
  const a = m.alambre;
  a.cortes.push({ objeto: o.id, desde: Math.floor(m.minuto) });
  if (a.cortes.length > CORTE.tope) { const viejo = a.cortes.find((q) => q.objeto !== a.campo.corte)!; a.cortes.splice(a.cortes.indexOf(viejo), 1); }
  cambioEn(m, o, 60);
  avisar(m, { tipo: 'rompio', donde: { x: o.x, y: o.y } });
  aprendeVos(m, 'mañas', 0.8);
  if (acompanado) return true;
  const chance = (CORTE.oyenNoche + (CORTE.oyenDia - CORTE.oyenNoche) * fecha(m).luz) * (m.jugador.agachado ? CORTE.agachado : 1);
  if (azar(m) < chance) {
    m.buscado = Math.min(100, m.buscado + CORTE.buscado);
    m.fama = Math.max(-100, m.fama + CORTE.fama);
    avisar(m, { tipo: 'ladrido', donde: { x: o.x + 120, y: o.y - 90 } });
    cartel(m, 'El hilo saltó como un tiro. Alguien lo oyó.');
  } else cartel(m, 'Los cinco hilos, uno por uno. No ladró nadie.');
  return true;
}
/** ¿Ese campo ya está cerrado? */
export const cerrado = (m: Mundo, p: Punto): boolean => fecha(m).anio >= anioAlambre(p.x, p.y);
