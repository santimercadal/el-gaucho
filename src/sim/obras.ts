/** Lo que se levanta en el campo: dónde entra, ponerle materiales, trabajarlo, el desgaste y lo que hace cada obra. */
import { cartel } from './avisos.ts';
import { dar, gastar, tiene } from './bolsa.ts';
import { bolsa as leerBolsa, coordenada, entero, lista, num, propio, uno } from './guardado.ts';
import { llueve } from './clima.ts';
import { sacarHoja } from './cueros.ts';
import { puede } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { bajoTecho, cercaDeFogon, dist, techoPropio } from './lugares.ts';
import { techoCiudad } from './ciudad-techo.ts';
import { CASAS, INICIO, OBJETOS, TIPOS, adentroDe, libre, orillaAgua, orillaCamino, type Caja, type Punto, type Tipo } from './mapa.ts';
import { sitiosCerca } from './sitios.ts';
import { cercanos } from './zonas.ts';
import { dejarEn, hacerLugar, montonDe, soltarContenido } from './montones.ts';
import { CAMA, CUERO, DESGASTE, DORMIR, FUEGO, MANERAS, MONTON, OBRAS, RADIO, SUELO_RANCHO, TOPES, VENDIMIA, loQuePide } from './numeros.ts';
import { enElRancho, entreVarios } from './seguidores.ts';
import { tierraAhi } from './terreno.ts';
import { avanceDe, sumarTrabajo } from './tala.ts';
import { VELAS } from './numeros-caza.ts';
import { fabricarEnCasa } from './salud.ts';
import { MINUTOS_DIA, fecha, fechaDe } from './tiempo.ts';
import { CLASES_OBRA, MANERAS_RANCHO, type AccionPosible, type Articulo, type Bulto, type ClaseObra, type Manera, type Monton, type Mundo, type Obra, type Receta } from './tipos.ts';
import { PLANTA, cambioEn, choque, choqueVaca, elHogar, hecha, lugarLibre, ranchosDe, sacarDeEncima } from './vivo.ts';

/** Espacio libre que se pide alrededor de lo de afuera: con un paso por todos lados, una obra no encierra a nadie. */
const MARGEN = 10;
/** A esta distancia de la pulpería, la estancia y las casas ajenas no se levanta nada. */
const LEJOS_DE_OTROS = 160;
const DE_OTROS: readonly Punto[] = [...CASAS, ...OBJETOS.filter((o) => o.tipo === 'pulperia' || (o.tipo === 'rancho' && o.x > 1000))];
/** Las que se gastan con el tiempo: las que quedan a la intemperie y no se cargan de nada. */
export const DESGASTA: readonly ClaseObra[] = ['enramada', 'rancho', 'pozo', 'corral', 'parral'];
const REPARAR_DESDE = 80;
const COSECHA = { segundos: 10, madura: 36 * MINUTOS_DIA, espera: 2 * MINUTOS_DIA, damajuanas: 2 };

// Los yuyos no estorban: lo que ya estaba levantado no se cae por una mata que nació después.
const TODOS = (Object.keys(TIPOS) as Tipo[]).filter((t) => t !== 'marcela' && t !== 'guaco');

const costo = (o: Pick<Obra, 'clase' | 'manera'>): [Articulo, number][] => Object.entries(loQuePide(o).cuesta) as [Articulo, number][];
/** Lo que todavía no se puso. Vacío: ya se puede trabajar. */
export function falta(o: Obra): Partial<Record<Articulo, number>> {
  const r: Partial<Record<Articulo, number>> = {};
  for (const [a, n] of costo(o)) if ((o.puesto[a] ?? 0) < n) r[a] = n - (o.puesto[a] ?? 0);
  return r;
}
const completa = (o: Obra): boolean => Object.keys(falta(o)).length === 0;

const caja = (c: Caja, p: Punto, margen = 0): Caja => ({ x0: p.x + c.x0 - margen, x1: p.x + c.x1 + margen, y0: p.y + c.y0 - margen, y1: p.y + c.y1 + margen });
const seCruzan = (a: Caja, b: Caja): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const dentro = (c: Caja, p: Punto): boolean => p.x >= c.x0 && p.x <= c.x1 && p.y >= c.y0 && p.y <= c.y1;
/** Distancia de un punto a una caja; 0 adentro. */
const aCaja = (c: Caja, p: Punto): number => Math.hypot(Math.max(c.x0 - p.x, 0, p.x - c.x1), Math.max(c.y0 - p.y, 0, p.y - c.y1));
/** ¿Esa obra tapa el lugar de p, contando el paso que se le deja alrededor? */
export const pisaObra = (o: Obra, p: Punto, extra = 0): boolean => dentro(caja(PLANTA[o.clase], o.pos, (OBRAS[o.clase].adentro ? 0 : MARGEN) + extra), p);

/** ¿Da la zona para hacerlo de eso? Quincha se hace en cualquier lado. */
export function daLaZona(manera: Manera, p: Punto): boolean {
  const t = tierraAhi(p.x, p.y);
  if (manera === 'piedra') return t.sierra > SUELO_RANCHO.sierra;
  return manera === 'quincha' || (t.sierra <= SUELO_RANCHO.sierra && t.banado <= SUELO_RANCHO.banado);
}
const NO_DA: Record<Manera, string> = { quincha: '', terron: 'Acá el pasto no da terrones firmes.', piedra: 'Acá no hay piedra para levantar pared: hay que ir a la sierra.' };
const fuegoBajoEnramada = (a: ClaseObra, b: ClaseObra): boolean => (a === 'fogon' && b === 'enramada') || (a === 'enramada' && b === 'fogon');

/** Desde cualquier rincón del piso se tiene que poder salir por la puerta. */
function seSale(rancho: Obra, muebles: Caja[]): boolean {
  // Posiciones de los pies (10×5) dentro del piso, medidas desde el punto del rancho.
  const X0 = -45, X1 = 45, Y0 = -45, Y1 = -6, an = X1 - X0 + 1, al = Y1 - Y0 + 1;
  const ocupa = (x: number, y: number): boolean => muebles.some((c) => x + 5 > c.x0 - rancho.pos.x && x - 5 < c.x1 - rancho.pos.x && y > c.y0 - rancho.pos.y && y - 5 < c.y1 - rancho.pos.y);
  const celdas = new Uint8Array(an * al);
  let libres = 0;
  for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) if (!ocupa(x + X0, y + Y0)) { celdas[y * an + x] = 1; libres++; }
  const puerta = (al - 1) * an - X0;
  if (!celdas[puerta]) return false;
  const cola = [puerta];
  celdas[puerta] = 2;
  for (let i = 0; i < cola.length; i++) {
    const c = cola[i]!;
    for (const n of [c - 1, c + 1, c - an, c + an]) {
      if (n < 0 || n >= celdas.length || celdas[n] !== 1 || (Math.abs(n - c) === 1 && Math.floor(n / an) !== Math.floor(c / an))) continue;
      celdas[n] = 2;
      cola.push(n);
    }
  }
  return cola.length === libres;
}

/** Por qué no entra en esa posición, mirando solo el terreno y las otras obras. null: entra. */
function estorbo(m: Mundo, clase: ClaseObra, pos: Punto, obras: readonly Obra[]): string | null {
  const planta = caja(PLANTA[clase], pos);
  if (clase === 'rancho' && obras.filter((o) => o.clase === 'rancho').length >= TOPES.ranchos) return `Con ${TOPES.ranchos} ranchos ya no das abasto.`;
  if (OBRAS[clase].adentro) {
    const rancho = obras.find((o) => o.clase === 'rancho' && hecha(o) && dentro({ x0: o.pos.x - 50, x1: o.pos.x + 50, y0: o.pos.y - 50, y1: o.pos.y - 6 }, pos));
    if (!rancho || planta.x0 < rancho.pos.x - 50 || planta.x1 > rancho.pos.x + 50 || planta.y0 < rancho.pos.y - 50 || planta.y1 > rancho.pos.y - 6) return 'Eso va adentro del rancho, entero.';
    if (seCruzan(planta, { x0: rancho.pos.x - 12, x1: rancho.pos.x + 12, y0: rancho.pos.y - 30, y1: rancho.pos.y })) return 'Ahí tapa la puerta.';
    if (obras.some((o) => OBRAS[o.clase].adentro && seCruzan(planta, caja(PLANTA[o.clase], o.pos)))) return 'Ahí ya hay otra cosa.';
    return null;
  }
  const c = caja(PLANTA[clase], pos, MARGEN);
  if (DE_OTROS.some((q) => aCaja(planta, q) <= LEJOS_DE_OTROS)) return 'Muy cerca de casa ajena.';
  // Vale también para el pueblo que todavía no se fundó: si no, un día le aparece encima.
  if (sitiosCerca(pos.x, pos.y).some((q) => Math.hypot(q.pos.x - pos.x, q.pos.y - pos.y) < q.radio + 60)) return 'Esa tierra ya tiene papeles.';
  if (obras.some((o) => !OBRAS[o.clase].adentro && !fuegoBajoEnramada(clase, o.clase) && seCruzan(c, caja(PLANTA[o.clase], o.pos)))) return 'Muy encima de otra cosa tuya.';
  // El fuego bajo la enramada no va encima de un horcón.
  if (obras.some((o) => fuegoBajoEnramada(clase, o.clase) && seCruzan(planta, caja(PLANTA[o.clase], o.pos)) && !dentro(caja({ x0: -22, x1: 22, y0: -26, y1: -6 }, clase === 'fogon' ? o.pos : pos), clase === 'fogon' ? pos : o.pos))) return 'El fuego va entre los horcones.';
  if (dentro(c, INICIO)) return 'Ahí no: es paso de todos.';
  const faltan = new Set(m.arboles.filter((a) => a.estado === 'tocon').map((a) => a.objeto));
  // Los pies miden 10×5: con muestras cada 8 y cada 4 no se escapa nada.
  for (let y = c.y0; ; y = Math.min(c.y1, y + 4)) {
    for (let x = c.x0; ; x = Math.min(c.x1, x + 8)) {
      if (orillaAgua(x, y) < 20) return 'Muy cerca del agua.';
      if (orillaCamino(x, y) < 0) return 'Tiene que ser sobre el pasto.';
      if (!libre(x, y, faltan)) return 'Hay algo en el medio.';
      if (x === c.x1) break;
    }
    if (y === c.y1) break;
  }
  const medio = { x: (planta.x0 + planta.x1) / 2, y: (planta.y0 + planta.y1) / 2 };
  if (cercanos(medio, Math.max(planta.x1 - planta.x0, planta.y1 - planta.y0) / 2, TODOS).some((q) => dentro(planta, q) && !faltan.has(q.id))) return 'Hay algo en el medio.';
  return null;
}

const ajustar = (clase: ClaseObra, p: Punto): Punto => ({ x: clase === 'rancho' ? Math.round((p.x - 8) / 16) * 16 + 8 : Math.round(p.x), y: Math.round(p.y) });

/** ¿Entra ahí? Devuelve la posición ya ajustada y, si no se puede, el porqué en palabras. */
export function puedePlantar(m: Mundo, clase: ClaseObra, donde: Punto, manera?: Manera): { pos: Punto; motivo: string | null } {
  if (!CLASES_OBRA.includes(clase) || !Number.isFinite(donde?.x) || !Number.isFinite(donde?.y)) return { pos: { x: 0, y: 0 }, motivo: 'Ahí no se puede.' };
  const pos = ajustar(clase, donde);
  let motivo = m.obras.length >= TOPES.obras ? 'Ya no das abasto con tanta cosa.' : estorbo(m, clase, pos, m.obras);
  if (!motivo && clase === 'rancho' && manera && !daLaZona(manera, pos)) motivo = NO_DA[manera];
  if (!motivo && m.tumbas.some((t) => pisaObra({ clase, pos } as Obra, t.pos))) motivo = 'Ahí hay un muerto.';
  if (!motivo && OBRAS[clase].adentro) {
    const rancho = m.obras.find((o) => o.clase === 'rancho' && adentroDe(o.pos, pos))!;
    const muebles = m.obras.filter((o) => OBRAS[o.clase].adentro).map((o) => caja(PLANTA[o.clase], o.pos));
    if (!seSale(rancho, [...muebles, caja(PLANTA[clase], pos)])) motivo = 'Así no se va a poder pasar.';
  }
  return { pos, motivo };
}

const obraNueva = (id: number, clase: ClaseObra, pos: Punto, manera?: Manera): Obra => ({ id, clase, pos, ...(clase === 'rancho' && manera && manera !== 'quincha' ? { manera } : null), puesto: {}, avance: 0, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });

export function plantar(m: Mundo, clase: ClaseObra, donde: Punto, manera?: Manera): boolean {
  if (manera !== undefined && !MANERAS_RANCHO.includes(manera)) return false;
  const { pos, motivo } = puedePlantar(m, clase, donde, manera);
  if (motivo) { cartel(m, motivo); return false; }
  m.obras.push(obraNueva(m.serie++, clase, pos, manera));
  return true;
}

/** ¿Se llega con la mano? A lo de afuera sin terminar, desde cualquier costado. */
const alAlcance = (m: Mundo, o: Obra): boolean => aCaja(caja(PLANTA[o.clase], o.pos), m.jugador.pos) <= MONTON.radio;
export const obraDe = (m: Mundo, id: number): Obra | undefined => m.obras.find((o) => o.id === id);
const alLado = (m: Mundo, id: number): Obra | undefined => { const o = obraDe(m, id); return o && alAlcance(m, o) ? o : undefined; };

/** Entrega de la bolsa todo lo que a la obra le falte. */
export function poner(m: Mundo, id: number): boolean {
  const o = alLado(m, id);
  if (!o || hecha(o)) return false;
  let puso = 0;
  for (const [a, cuanto] of Object.entries(falta(o)) as [Articulo, number][]) {
    let resta = cuanto;
    for (let i = m.jugador.bolsa.length - 1; i >= 0 && resta; i--) {
      const b = m.jugador.bolsa[i]!;
      if (b.articulo !== a) continue;
      const van = Math.min(resta, b.cantidad);
      resta -= van;
      puso += van;
      b.cantidad -= van;
      if (!b.cantidad) m.jugador.bolsa.splice(i, 1);
    }
    if (resta < cuanto) o.puesto[a] = (o.puesto[a] ?? 0) + cuanto - resta;
  }
  if (!puso) cartel(m, 'No tenés nada de lo que falta.');
  return puso > 0;
}

/** La deja hecha. La usan el trabajo y la minga. */
export function terminar(m: Mundo, o: Obra): void {
  if (hecha(o)) return;
  o.puesto = { ...loQuePide(o).cuesta };
  o.avance = 1;
  o.estado = 100;
  if (o.clase === 'fogon') o.hasta = m.minuto + FUEGO.carga;
  if (o.clase === 'parral') o.desde = m.minuto;
  if (o.clase === 'arcon' || o.clase === 'estante') {
    hacerLugar(m);
    m.montones.push({ id: m.serie++, clase: o.clase, pos: { ...o.pos }, bolsa: [], plata: 0, obra: o.id, casa: null, desde: m.minuto });
  }
  m.vida.obras++;
  cambioEn(m, o.pos, 110);
  // Una vaca no pasa por la puerta: la que quedó adentro sale antes.
  if (o.clase === 'rancho') for (const v of m.vacas) if (pisaObra(o, v.pos)) v.pos = lugarLibre({ x: v.pos.x, y: o.pos.y + 30 }, choqueVaca(m));
  sacarDeEncima(m);
  const esLibre = choque(m);
  for (const q of m.montones) if (q.obra === null && q.casa === null && q.clase !== 'escondite') q.pos = lugarLibre(q.pos, esLibre);
  const otro = o.clase === 'rancho' && ranchosDe(m).length > 1;
  if (o.clase === 'rancho' && !otro) m.hogar = o.id;
  cartel(m, otro ? 'Quedó el rancho. Si querés vivir acá, mudate desde la puerta.' : `Quedó ${NOMBRES[o.clase]}.`);
}

/** La gente de la casa se acomoda de nuevo donde se vive ahora. */
function acomodarGente(m: Mundo): void {
  for (const p of m.personas) if (p.casa === 'rancho') p.pos = null;
  for (const h of m.hijos) if (h.estado === 'casa') h.pos = null;
  for (const c of m.companeros) if (enElRancho(c)) c.pos = null;
}
/** Pasar a vivir en otro de los ranchos propios. Va la gente; lo guardado queda donde está. */
export function mudarse(m: Mundo, id: number): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const o = alLado(m, id), antes = elHogar(m);
  if (!o || o.clase !== 'rancho' || !hecha(o) || o === antes) return false;
  if (m.baile) return no('Con el baile armado no se muda nadie.');
  if (m.visita) return no('Primero arreglá con el que está en la puerta.');
  if (m.tropa.requisa) return no('Con la partida en camino no es momento de mudarse.');
  m.hogar = o.id;
  const van = m.personas.some((p) => p.casa === 'rancho') || m.hijos.some((h) => h.estado === 'casa') || m.companeros.some(enElRancho);
  acomodarGente(m);
  cartel(m, van ? 'Desde hoy vivís acá. Tu gente ya se acomodó.' : 'Desde hoy vivís acá.');
  return true;
}

const NOMBRES: Record<ClaseObra, string> = {
  enramada: 'la enramada', rancho: 'el rancho', fogon: 'el fogón', pozo: 'el pozo', corral: 'el corral', estaqueadero: 'el estaqueadero', noque: 'el noque',
  parral: 'el parral', catre: 'el catre', arcon: 'el arcón', estante: 'el estante', mesa: 'la mesa', percha: 'la percha',
};

/** Devuelve la mitad de los materiales y lo que tenía encima, al suelo. */
export function desarmar(m: Mundo, id: number): boolean {
  const o = alLado(m, id);
  if (!o) return false;
  if (o.clase === 'rancho' && m.obras.some((q) => OBRAS[q.clase].adentro && adentroDe(o.pos, q.pos))) { cartel(m, 'Primero sacá lo que hay adentro.'); return false; }
  const devuelve: Bulto[] = [];
  for (const [a, n] of Object.entries(o.puesto) as [Articulo, number][]) if (Math.floor(n / 2)) devuelve.push({ articulo: a, cantidad: Math.floor(n / 2), nacio: Math.floor(m.minuto), calidad: 1 });
  devuelve.push(...o.cueros.map((b) => sacarHoja(b)));
  const vivia = o === elHogar(m);
  m.obras.splice(m.obras.indexOf(o), 1);
  if (vivia) { m.hogar = elHogar(m)?.id ?? 0; acomodarGente(m); }
  cambioEn(m, o.pos, 110);
  soltarContenido(m, o);
  if (devuelve.length) dejarEn(m, lugarLibre(o.pos, choque(m)), devuelve, 0);
  return true;
}

export function echarLena(m: Mundo, id: number): boolean {
  const o = alLado(m, id);
  if (!o || o.clase !== 'fogon' || !hecha(o)) return false;
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'lena');
  if (i < 0) { cartel(m, 'No tenés leña.'); return false; }
  const queda = Math.max(0, o.hasta - m.minuto);
  if (queda > FUEGO.tope - 1) { cartel(m, 'No entra más leña.'); return false; }
  o.hasta = m.minuto + Math.min(FUEGO.tope, queda + FUEGO.carga);
  gastar(m, i);
  return true;
}

/** Armas de campo: la lanza es una vara con media tijera de esquilar; las boleadoras, tres piedras retobadas. */
function fabricarArma(m: Mundo, que: 'lanza' | 'boleadoras'): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const pide: Articulo = que === 'lanza' ? 'vara' : 'cueroSeco';
  if (!tiene(m, 'facon')) return no('Sin facón no se puede.');
  // El retobo sale igual de un cuero chico, que rinde menos en la pulpería.
  const chico = que === 'boleadoras' ? m.jugador.bolsa.findIndex((b) => b.articulo === 'cueroChico') : -1;
  const i = chico >= 0 ? chico : m.jugador.bolsa.findIndex((b) => b.articulo === pide);
  if (i < 0) return no(que === 'lanza' ? 'Hace falta una vara.' : 'Hace falta un cuero chico o uno seco.');
  const antes = m.jugador.bolsa.map((b) => ({ ...b }));
  gastar(m, i);
  if (!dar(m, que, 1)) { m.jugador.bolsa = antes; return no('No entra más en la bolsa.'); }
  cartel(m, que === 'lanza' ? 'Le ataste media tijera de esquilar a la vara. Ya es una lanza.' : 'Retobaste tres piedras. Ya son boleadoras.');
  return true;
}
/** Grasa derretida en el fogón, y la mecha adentro. */
function hacerVelas(m: Mundo): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const { bolsa } = m.jugador;
  if (!cercaDeFogon(m, m.jugador.pos)) return no('La grasa se derrite al fuego: hace falta un fogón al lado.');
  if (bolsa.reduce((s, b) => s + (b.articulo === 'grasa' ? b.cantidad : 0), 0) < VELAS.grasa) return no(`Hacen falta ${VELAS.grasa} de grasa.`);
  const antes = bolsa.map((b) => ({ ...b }));
  for (let n = 0; n < VELAS.grasa; n++) gastar(m, bolsa.findIndex((b) => b.articulo === 'grasa'));
  if (!dar(m, 'vela', VELAS.salen)) { m.jugador.bolsa = antes; return no('No entra más en la bolsa.'); }
  cartel(m, `Derretiste la grasa y sacaste ${VELAS.salen} velas.`);
  return true;
}
export function fabricar(m: Mundo, que: Receta): boolean {
  if (que === 'velas') return hacerVelas(m);
  if (que === 'lanza' || que === 'boleadoras') return fabricarArma(m, que);
  if (que === 'charque' || que === 'panuelo' || que === 'poncho') return fabricarEnCasa(m, que);
  if (que !== 'lazo' && que !== 'botas') return false;
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'suela');
  if (i < 0) { cartel(m, 'Hace falta una suela.'); return false; }
  const suela = m.jugador.bolsa[i]!;
  const calidad = suela.calidad;
  gastar(m, i);
  if (que === 'botas') m.jugador.ropa.botas = { donde: 'puesta', agua: 0, lugar: null };
  else if (!dar(m, 'lazo', 1, calidad)) { dar(m, 'suela', 1, calidad); cartel(m, 'No entra más en la bolsa.'); return false; }
  cartel(m, que === 'botas' ? 'Te hiciste unas botas nuevas.' : 'Trenzaste un lazo.');
  return true;
}

/** Cuánto rinde el sueño donde se está: catre, dos cueros secos guardados, o nada. */
export function cama(m: Mundo): number {
  const rancho = m.obras.find((o) => o.clase === 'rancho' && hecha(o) && adentroDe(o.pos, m.jugador.pos));
  // En el cuarto y en la casa de Montevideo hay cama.
  if (!rancho) return techoCiudad(m) ? CAMA.catre : 1;
  if (m.obras.some((o) => o.clase === 'catre' && hecha(o) && adentroDe(rancho.pos, o.pos))) return CAMA.catre;
  let cueros = 0;
  for (const q of m.montones) {
    if (q.clase === 'escondite' || !adentroDe(rancho.pos, q.pos)) continue;
    for (const b of q.bolsa) if (b.articulo === 'cueroSeco' || b.articulo === 'cueroSecoMarcado') cueros += b.cantidad;
  }
  return cueros >= 2 ? CAMA.cueros : 1;
}
export const juntoAMesa = (m: Mundo): boolean => m.obras.some((o) => o.clase === 'mesa' && hecha(o) && dist(o.pos, m.jugador.pos) <= 30);

const madura = (m: Mundo, o: Obra): boolean => {
  const f = fecha(m);
  return o.clase === 'parral' && !o.hasta && m.minuto - o.desde >= COSECHA.madura && f.mes >= VENDIMIA.desdeMes && f.mes <= VENDIMIA.hastaMes && o.cosecha !== f.anio;
};
const arreglo = (o: Obra): Articulo => ('paja' in OBRAS[o.clase].cuesta ? 'paja' : 'vara');

/** Dónde se atiende cada obra terminada, desde su punto de apoyo, y hasta qué distancia. */
const TRATO_CON: Record<ClaseObra, number> = {
  enramada: 18, rancho: 18, fogon: 20, pozo: 22, corral: 26, estaqueadero: 24, noque: 22, parral: 32, catre: 18, arcon: 18, estante: 18, mesa: 18, percha: 16,
};

function deUnaObra(m: Mundo, o: Obra): AccionPosible | null {
  if (!hecha(o)) {
    const agua = loQuePide(o).agua;
    if (!completa(o) || (o.avance === 0 && agua > 0 && m.jugador.chifle < agua)) return { tipo: 'verObra', obra: o.id };
    return { tipo: 'trabajar', tarea: 'levantar', id: o.id, avance: o.avance };
  }
  if (madura(m, o)) return { tipo: 'trabajar', tarea: 'cosechar', id: o.id, avance: avanceDe(m, 'cosechar', o.id, COSECHA.segundos) };
  if (DESGASTA.includes(o.clase) && o.estado < REPARAR_DESDE && tiene(m, arreglo(o)))
    return { tipo: 'trabajar', tarea: 'reparar', id: o.id, avance: avanceDe(m, 'reparar', o.id, DESGASTE.segundos) };
  const j = m.jugador;
  if (o.clase === 'arcon' || o.clase === 'estante') {
    const q = montonDe(m, o);
    return q ? { tipo: 'verMonton', monton: q.id } : null;
  }
  // Lo que no tiene nada que hacer no le saca el lugar a tomar agua, dormir ni enlazar.
  if (o.clase === 'pozo' && (j.cuerpo.agua < 95 || (tiene(m, 'chifle') && j.chifle < 4))) return null;
  if (o.clase === 'corral' && tiene(m, 'lazo') && m.vacas.some((v) => v.estado === 'suelta' && dist(v.pos, j.pos) <= RADIO.enlazar)) return null;
  const pasiva = o.clase === 'rancho' || o.clase === 'enramada' || o.clase === 'catre' || o.clase === 'mesa' || o.clase === 'percha';
  if (pasiva && (j.cuerpo.sueno < DORMIR.ofrecer || fecha(m).luz < 0.5) && (bajoTecho(m, j.pos) || cercaDeFogon(m, j.pos))) return null;
  return { tipo: 'verObra', obra: o.id };
}

/** Lo que ofrece la obra o el montón más cercano. Corre en cada cuadro: solo se anota lo que está a mano. */
export function accionObra(m: Mundo): AccionPosible | null {
  const p = m.jugador.pos;
  let cosas: { d: number; q: Obra | Monton }[] | null = null;
  for (const o of m.obras) {
    // Una obra empezada se atiende desde adentro o pegado a su planta; una hecha, desde su frente.
    let d: number;
    if (hecha(o)) d = dist(o.pos, p);
    else {
      const c = PLANTA[o.clase];
      d = Math.hypot(Math.max(o.pos.x + c.x0 - p.x, 0, p.x - o.pos.x - c.x1), Math.max(o.pos.y + c.y0 - p.y, 0, p.y - o.pos.y - c.y1));
    }
    if (d <= (hecha(o) ? TRATO_CON[o.clase] : 16)) (cosas ??= []).push({ d, q: o });
  }
  let sueno: boolean | undefined;
  for (const q of m.montones) {
    if (q.clase === 'escondite' || q.obra !== null) continue;
    const d = dist(q.pos, p);
    if (d > MONTON.radio) continue;
    // Con sueño en lo tuyo, lo del piso solo estorba si se está encima.
    sueno ??= (m.jugador.cuerpo.sueno < DORMIR.ofrecer || fecha(m).luz < 0.5) && techoPropio(m, p) !== null;
    if (d <= (sueno ? 8 : MONTON.radio)) (cosas ??= []).push({ d, q });
  }
  if (!cosas) return null;
  cosas.sort((a, b) => a.d - b.d);
  for (const { q } of cosas) {
    const a: AccionPosible | null = 'avance' in q ? deUnaObra(m, q) : { tipo: 'verMonton', monton: q.id };
    if (a) return a;
  }
  return null;
}

/** Levantar, reparar y cosechar. Devuelve true al terminar. */
export function trabajarObra(m: Mundo, tarea: 'levantar' | 'reparar' | 'cosechar', id: number, dt: number): boolean {
  const o = obraDe(m, id);
  if (!o) return true;
  if (tarea === 'levantar') {
    if (hecha(o) || !completa(o)) return true;
    const cuesta = loQuePide(o);
    if (o.avance === 0) {
      if (cuesta.agua > m.jugador.chifle) return true;
      m.jugador.chifle -= cuesta.agua;
    }
    const avance = o.avance + (dt * entreVarios(m)) / (cuesta.segundos * (puede(m, 'buenasManos') ? DESTREZA.buenasManos : 1));
    if (avance < 1 - 1e-9) { o.avance = avance; return false; }
    terminar(m, o);
    return true;
  }
  if (tarea === 'cosechar') {
    if (!madura(m, o)) return true;
    if (!sumarTrabajo(m, 'cosechar', id, dt, COSECHA.segundos)) return false;
    o.cosecha = fecha(m).anio;
    o.hasta = m.minuto + COSECHA.espera;
    cartel(m, 'Cortaste la uva. En dos días está el vino.');
    return true;
  }
  const material = m.jugador.bolsa.findIndex((b) => b.articulo === arreglo(o));
  if (material < 0) return true;
  if (!sumarTrabajo(m, 'reparar', id, dt, DESGASTE.segundos)) return false;
  gastar(m, material);
  o.estado = Math.min(100, o.estado + DESGASTE.arreglo);
  cartel(m, 'Quedó arreglado.');
  return true;
}

/** La piedra aguanta el doble que el barro; el terrón, menos. */
const aguante = (o: Obra): number => (o.clase === 'rancho' ? MANERAS[o.manera ?? 'quincha'].gasta : 1);
/** Desgaste, fuegos, vino del parral y las vacas que quedan en el corral. */
export function correrObras(m: Mundo, antes: number): void {
  const minutos = m.minuto - antes;
  for (const o of m.obras) {
    if (!hecha(o)) continue;
    if (DESGASTA.includes(o.clase)) {
      let gasto = (DESGASTE.porDia * minutos) / MINUTOS_DIA;
      if (m.clima === 'tormenta' && 'paja' in OBRAS[o.clase].cuesta) gasto += (DESGASTE.tormenta * minutos) / 60;
      o.estado = Math.max(DESGASTE.minimo, o.estado - gasto * aguante(o));
    }
    // Con lluvia y sin techo, el fuego se come la leña el doble de rápido.
    if (o.clase === 'fogon' && o.hasta > m.minuto && llueve(m.clima) && !bajoTecho(m, o.pos)) o.hasta -= minutos;
    if (o.clase === 'parral' && o.hasta && m.minuto >= o.hasta) {
      o.hasta = 0;
      const vino: Bulto = { articulo: 'damajuana', cantidad: COSECHA.damajuanas, nacio: Math.floor(m.minuto), calidad: 1 };
      dejarEn(m, lugarLibre({ x: o.pos.x, y: o.pos.y + 10 }, choque(m)), [vino], 0);
      cartel(m, 'Tu vino está listo, al lado del parral.');
    }
    if (o.clase === 'corral') {
      const adentro: Caja = { x0: o.pos.x - 50, x1: o.pos.x + 50, y0: o.pos.y - 64, y1: o.pos.y - 6 };
      for (const v of m.vacas) {
        if (!v.mia || v.estado !== 'suelta' || !dentro(adentro, v.pos) || (v.casa && dentro(adentro, v.casa))) continue;
        // La querencia, lejos de la tranquera.
        v.casa = lugarLibre({ x: Math.max(o.pos.x - 24, Math.min(o.pos.x + 24, v.pos.x)), y: Math.max(o.pos.y - 46, Math.min(o.pos.y - 28, v.pos.y)) }, choqueVaca(m));
      }
    }
  }
}

/** Dos años sin dueño: se gastan, se apagan y lo que no estaba curtido se pudrió. */
export function heredarObras(m: Mundo, dias: number): void {
  for (const o of m.obras) {
    if (hecha(o) && DESGASTA.includes(o.clase)) o.estado = Math.max(DESGASTE.minimo, o.estado - DESGASTE.porDia * dias * aguante(o));
    if (o.clase === 'fogon') o.hasta = 0;
    if (o.clase === 'estaqueadero' || (o.clase === 'noque' && m.minuto - o.desde < CUERO.curte)) { o.cueros = []; o.sol = 0; }
    if (o.clase === 'noque' && !o.cueros.length) o.desde = 0;
  }
}

const HOJAS: Partial<Record<ClaseObra, { tope: number; admite: readonly Articulo[] }>> = {
  estaqueadero: { tope: 1, admite: ['cuero', 'cueroMarcado', 'cueroSeco', 'cueroSecoMarcado'] },
  noque: { tope: CUERO.noque, admite: ['cueroSeco', 'cueroSecoMarcado'] },
};

/** Lee las obras guardadas: cada una tiene que poder estar donde dice. */
export function validarObras(dato: unknown, m: Mundo): void {
  m.obras = [];
  for (const d of lista(propio(dato, 'obras'), TOPES.obras)) {
    const clase = uno(propio(d, 'clase'), CLASES_OBRA, 'rancho');
    if (propio(d, 'clase') !== clase) continue;
    const id = entero(propio(d, 'id'), 1, 1e9, 0);
    const leido = coordenada(propio(d, 'pos'));
    const pos = leido && ajustar(clase, leido);
    if (!id || !pos || m.obras.some((o) => o.id === id) || estorbo(m, clase, pos, m.obras)) continue;
    const manera = uno(propio(d, 'manera'), MANERAS_RANCHO, 'quincha');
    const o = obraNueva(id, clase, pos, daLaZona(manera, pos) ? manera : 'quincha');
    for (const [a, n] of costo(o)) {
      const puesto = entero(propio(propio(d, 'puesto'), a), 1, n, 0);
      if (puesto) o.puesto[a] = puesto;
    }
    o.avance = completa(o) ? num(propio(d, 'avance'), 0, 1, 0) : 0;
    o.estado = num(propio(d, 'estado'), DESGASTE.minimo, 100, 100);
    const hoja = HOJAS[clase];
    if (hoja && hecha(o)) o.cueros = leerBolsa(propio(d, 'cueros'), m.minuto).filter((b) => hoja.admite.includes(b.articulo)).slice(0, hoja.tope).map((b) => ({ ...b, cantidad: 1 }));
    o.sol = num(propio(d, 'sol'), 0, CUERO.sol, 0);
    o.desde = num(propio(d, 'desde'), 0, m.minuto, 0);
    o.hasta = num(propio(d, 'hasta'), 0, m.minuto + COSECHA.espera, 0);
    o.cosecha = entero(propio(d, 'cosecha'), 0, fechaDe(m.minuto).anio, 0);
    m.obras.push(o);
  }
}
