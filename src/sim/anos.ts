/** Pieza «anos» del epílogo: dejar correr los años hasta 1872, quien quedó a la puerta y el libro «Lo que quedó». Contrato en docs/etapa-10.md. */
import { aspectoDe, bool, coordenada, entero, lista, nombreDe, num, propio } from './guardado.ts';
import { apellidoDe, candidatos, cruz, enLaPuerta, pagina, puedeSaltar, sepultura, type Candidato } from './anos-salto.ts';
import { AGOTADO, LE_CONTARON, MARCOS } from './charla-anos.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { cartel } from './avisos.ts';
import { rancho } from './casas.ts';
import { aspectoDeHoy, generoDe } from './familia.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { LIBRO, OTRA_GENTE, SALTO, VIEJO } from './numeros-anos.ts';
import { ANIO } from './numeros-familia.ts';
import { TOPES } from './numeros.ts';
import { despedir } from './pareja.ts';
import { terreno } from './terreno.ts';
import { minutoDelMes } from './campanas.ts';
import { MINUTOS_DIA, fecha, fechaDe, mes } from './tiempo.ts';
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { Anos, Cuento, PaginaVida, Viejo } from './tipos-anos.ts';
import type { Genero, Mundo, Orden, Pedido } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';
import { cercanos } from './zonas.ts';

export { apellidoDe, candidatos, enLaPuerta, puedeSaltar, type Candidato };

export const anosNuevo = (): { anos: Anos } => ({ anos: { version: 1, salto: null, apellido: '', fama: 0, lugar: null, viejo: null, vidas: [] } });

// ---------- A la puerta ----------
/** Quien está sentado a la puerta, o el que no amaneció y espera su lugar. */
export function elViejo(m: Mundo): Viejo | null {
  const v = m.anos.viejo;
  return v && (v.fin !== null || m.personas.some((p) => p.id === v.id && p.casa === 'rancho')) ? v : null;
}
const casaDe = (m: Mundo): Punto | null => rancho(m)?.pos ?? m.anos.lugar;
const asientos = new WeakMap<Mundo, { x: number; y: number; obras: number; pos: Punto }>();
/** Lo que tapa a alguien sentado si queda delante. */
const COPAS = ['ombu', 'tala', 'coronilla', 'espinillo', 'ceibo', 'sauce', 'palmera', 'mata', 'pajonal'] as const;
const SENTARSE = [[-34, 12], [34, 12], [-52, 10], [52, 10], [-22, 22], [22, 22], [-40, 28], [40, 28]] as const;
/** Al costado de la puerta: no tapa la entrada, y se lo tiene que ver. Entre lugares iguales, el primero. */
function asiento(m: Mundo): Punto | null {
  const c = casaDe(m);
  if (!c) return null;
  const a = asientos.get(m);
  if (a && a.x === c.x && a.y === c.y && a.obras === m.obras.length) return a.pos;
  const libre = choque(m);
  const copas = cercanos(c, 160, COPAS).filter((o) => !m.arboles.some((t) => t.objeto === o.id && t.estado === 'tocon'));
  const tapan = (q: Punto): number => copas.filter((o) => o.y > q.y && o.y - q.y < 84 && Math.abs(o.x - q.x) < 36).length;
  const p = SENTARSE.map(([x, y]) => ({ x: c.x + x, y: c.y + y })).filter((q) => libre(q.x, q.y)).sort((a, b) => tapan(a) - tapan(b))[0] ?? lugarLibre({ x: c.x - 34, y: c.y + 12 }, libre);
  const pos = { x: Math.round(p.x), y: Math.round(p.y) };
  asientos.set(m, { x: c.x, y: c.y, obras: m.obras.length, pos });
  return pos;
}
function afuera(m: Mundo, v: Viejo): boolean {
  const { hora } = fecha(m);
  return v.fin !== null || (hora >= VIEJO.sale && hora < VIEJO.entra);
}
/** Dónde se lo ve ahora, o null. */
export function dondeEsta(m: Mundo): Punto | null {
  const v = elViejo(m);
  return v && afuera(m, v) ? asiento(m) : null;
}

/** Lo que ofrece el botón, a pie: solo a quien está sentado. Lo del rancho va al final de todo, en accionAlRancho. */
export function accionAnos(m: Mundo): AccionCampana | null {
  const v = m.anos.viejo;
  if (!v || m.jugador.durmiendo) return null;
  const pos = dondeEsta(m);
  if (!pos || dist(pos, m.jugador.pos) > VIEJO.cerca) return null;
  return v.fin === null ? { tipo: 'verCampana', de: 'anos', vista: 'viejo', rotulo: `Hablar con ${v.nombre}` } : { tipo: 'verCampana', de: 'anos', vista: 'entierro', rotulo: `Enterrar a ${v.nombre}` };
}
export const hayLibro = (m: Mundo): boolean => m.anos.vidas.length > 0;
/** La última opción del botón, cuando ahí no hay nada más para hacer. */
export function accionAlRancho(m: Mundo): AccionCampana | null {
  if (puedeSaltar(m)) return { tipo: 'verCampana', de: 'anos', vista: 'salto', rotulo: 'Dejar correr los años' };
  return hayLibro(m) && enLaPuerta(m) ? { tipo: 'verCampana', de: 'anos', vista: 'libro', rotulo: 'Abrir «Lo que quedó»' } : null;
}
/** Función declarada, no flecha: campana.ts la pone en su tabla mientras los módulos todavía se están cargando. */
export function gestarAnos(_m: Mundo, _orden: Orden, _nueva: boolean, _dt: number): boolean { return false; }
export function moverAnos(_m: Mundo, _dt: number): void { /* sentado no se anda */ }

// ---------- Lo que cuenta ----------
/** Lo próximo que va a contar. Puro: el pedido hace lo mismo y corre la cuenta. */
export function loQueCuenta(m: Mundo): string {
  const v = m.anos.viejo;
  const q = v?.cuentos[v.van];
  if (!v || !q) return AGOTADO;
  const t = (que: number): number => deCelda(v.id * 17 + v.van, que, 974);
  const anio = fechaDe(q.minuto).anio;
  const marco = MARCOS[Math.floor(t(1) * MARCOS.length)]!;
  const escapa = t(2) < 0.35 && !marco.includes('{b}') ? anio + (t(3) < 0.5 ? 1 : -1) : anio;
  const dicho = marco.replace('{a}', String(escapa)).replace('{b}', String(anio + (t(4) < 0.5 ? 1 : -1))).replace('{t}', () => q.texto);
  if (v.propio) return `«${dicho}»`;
  const abuelo = m.anos.vidas.at(-1);
  return `${LE_CONTARON(abuelo?.nombre ?? 'quien vivió acá', abuelo?.genero ?? null)} «${dicho}»`;
}

// ---------- La última mañana ----------
export type Donde = 'rancho' | 'arbol' | 'agua';
const ARBOLES = ['ombu', 'tala', 'coronilla', 'espinillo', 'ceibo', 'sauce', 'palmera'] as const;
/** El lugar que se elige, o null si por ahí no hay. */
export function lugarPara(m: Mundo, donde: Donde): Punto | null {
  const casa = casaDe(m);
  if (!casa) return null;
  if (donde === 'rancho') return sepultura(m, casa);
  const libre = choque(m);
  const sinCruz = (p: Punto): boolean => !m.tumbas.some((t) => dist(t.pos, p) < 18);
  if (donde === 'arbol') {
    const a = cercanos(casa, VIEJO.arbol, ARBOLES).filter((o) => dist(o, casa) > 60 && !m.arboles.some((t) => t.objeto === o.id && t.estado === 'tocon')).sort((p, q) => dist(p, casa) - dist(q, casa))[0];
    const p = a && lugarLibre({ x: a.x + 14, y: a.y + 14 }, libre);
    return p && sinCruz(p) ? p : null;
  }
  for (let r = 90; r <= VIEJO.agua; r += 20)
    for (let i = 0; i < 24; i++) {
      const c = Math.cos((i * Math.PI) / 12);
      const s = Math.sin((i * Math.PI) / 12);
      if (terreno(casa.x + c * r, casa.y + s * r) !== 'agua') continue;
      const p = { x: Math.round(casa.x + c * (r - 26)), y: Math.round(casa.y + s * (r - 26)) };
      if (libre(p.x, p.y) && terreno(p.x, p.y) === 'pasto' && sinCruz(p)) return p;
    }
  return null;
}
function noAmanece(m: Mundo, v: Viejo): void {
  const p = m.personas.find((q) => q.id === v.id);
  v.fin = Math.floor(m.minuto);
  if (p) despedir(m, p, 'Por los años');
  const suya = m.anos.vidas.find((q) => q.id === v.id);
  if (suya) suya.murio = v.fin;
  cartel(m, `${v.nombre} no amaneció. El mate quedó cebado.`);
}
function enterrar(m: Mundo, donde: Donde): boolean {
  const v = m.anos.viejo;
  const pos = v && v.fin !== null ? lugarPara(m, donde) ?? (donde === 'rancho' && m.anos.lugar ? { ...m.anos.lugar } : null) : null;
  if (!v || v.fin === null || !pos) return false;
  cruz(m, v, v.fin, pos);
  const suyo = m.arbol.find((q) => q.id === v.id);
  if (suyo) suyo.tumba = { ...pos };
  const hoja = m.anos.vidas.find((q) => q.id === v.id);
  if (hoja) hoja.donde = { ...pos };
  m.anos.viejo = null;
  return true;
}
const OTROS = minutoDelMes(mes(OTRA_GENTE, 1));
/** Quien llega a 1850 sin saltar ve cambiar a la gente del pago: los que andaban con vos ya están viejos, y lo que debían y les debías se fue con ellos. */
function cambiarGente(m: Mundo): void {
  if (m.minuto < OTROS) return;
  if (m.companeros.some((c) => c.desde < OTROS)) {
    if (m.companeros.some((c) => c.desde < OTROS && c.hace !== 'seFue' && c.hace !== 'falta')) cartel(m, 'Los que andaban con vos se volvieron a su pago. Ya no estaban para estos trotes.');
    m.companeros = m.companeros.filter((c) => c.desde >= OTROS);
  }
  m.deben = m.deben.filter((d) => d.desde >= OTROS);
  m.deudas = m.deudas.filter((d) => d.con === 'pulpero' || d.desde >= OTROS);
  if (m.cobrador && !m.deudas.some((d) => d.con === m.cobrador!.con)) m.cobrador = null;
  for (const [id, c] of Object.entries(m.parroquia)) if (c && c.dia * MINUTOS_DIA < OTROS) delete m.parroquia[id];
}
/** Con el reloj, también durmiendo. */
export function correrAnos(m: Mundo, _antes: number): void {
  cambiarGente(m);
  const v = elViejo(m);
  if (!v || m.muerte) return;
  if (v.fin === null) { if (m.minuto >= v.hasta) noAmanece(m, v); }
  // No se puede dejar así: si nadie elige, se hace como siempre.
  else if (m.minuto - v.fin > VIEJO.espera * MINUTOS_DIA && enterrar(m, 'rancho')) cartel(m, `A ${v.nombre} le hicieron lugar al costado del rancho.`);
}

export function pedidoAnos(m: Mundo, p: PedidoCampana): boolean {
  const v = m.anos.viejo;
  if (p.que === 'contar') {
    if (!v || v.fin !== null || !accionAnos(m)) return false;
    v.van = v.van >= v.cuentos.length ? 0 : v.van + 1;
    return true;
  }
  if (p.que === 'enterrar') {
    if (p.dato !== 'rancho' && p.dato !== 'arbol' && p.dato !== 'agua') return false;
    const nombre = v?.nombre;
    if (!accionAnos(m) || !enterrar(m, p.dato)) return false;
    cartel(m, `Ahí queda ${nombre}. Clavaste la cruz derecha.`);
    return true;
  }
  // El salto en sí toca el mundo entero: lo hace mundo.ts apenas esto dice que sí.
  return p.que === 'saltar' && puedeSaltar(m) && candidatos(m).some((c) => c.clave === p.dato);
}
export function trasAnos(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo === 'campana' && p.de === 'anos' && p.que === 'enterrar') pasar(m, 60);
}

/** Quien murió ya está en el árbol y en su tumba; m.yo todavía es quien murió. En el salto no hay muerto, y no se anota nada acá. */
export function heredarAnos(m: Mundo, sigue: boolean): void {
  const a = m.anos;
  const q = m.arbol.find((r) => r.id === m.yo.id);
  if (q && !a.vidas.some((v) => v.id === q.id)) {
    a.vidas.push(pagina(m, { id: q.id, nombre: q.nombre, genero: generoDe(q), aspecto: { ...q.aspecto }, nacio: Math.floor(q.nacio), murio: Math.floor(q.murio), vida: q.vida }, q.padres, m.tumbas.at(-1)?.pos ?? null));
    while (a.vidas.length > LIBRO.vidas) a.vidas.shift();
  }
  if (a.viejo?.fin != null) enterrar(m, 'rancho');
  // A quien llega de otro lado nadie le guardó el apellido ni el banco de la puerta.
  if (!sigue) Object.assign(a, { apellido: '', fama: 0, viejo: null });
}

// ---------- Guardado ----------
const frase = (v: unknown, tope: number): string => (typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, '').slice(0, tope) : '');
const genero = (v: unknown): Genero | null => (v === 'ella' || v === 'el' ? v : null);
function hojaDe(d: unknown, m: Mundo): PaginaVida | null {
  const id = entero(propio(d, 'id'), 1, 1e6, 0);
  const nacio = num(propio(d, 'nacio'), -200 * ANIO, m.minuto, NaN);
  if (!id || Number.isNaN(nacio)) return null;
  const murio = propio(d, 'murio');
  // Sin fecha solo está quien sigue sentado a la puerta.
  return { id, nombre: nombreDe(propio(d, 'nombre')), genero: genero(propio(d, 'genero')), aspecto: aspectoDe(propio(d, 'aspecto')), nacio, murio: murio === null ? null : num(murio, nacio, m.minuto, m.minuto), de: frase(propio(d, 'de'), LIBRO.texto), vida: frase(propio(d, 'vida'), LIBRO.texto),
    hechos: lista(propio(d, 'hechos'), LIBRO.hechos).map((h) => frase(h, LIBRO.texto)).filter(Boolean), donde: coordenada(propio(d, 'donde')) };
}
function viejoDe(d: unknown, m: Mundo): Viejo | null {
  const id = entero(propio(d, 'id'), 1, 1e6, 0);
  const fin = propio(d, 'fin') === null ? null : num(propio(d, 'fin'), 0, m.minuto, NaN);
  if (!id || Number.isNaN(fin) || (fin === null && !m.personas.some((p) => p.id === id)) || (fin !== null && m.personas.some((p) => p.id === id))) return null;
  const cuentos = lista(propio(d, 'cuentos'), VIEJO.cuentos + 4).flatMap((q): Cuento[] => { const texto = frase(propio(q, 'texto'), LIBRO.texto + 20); return texto ? [{ minuto: num(propio(q, 'minuto'), 0, m.minuto, 0), texto }] : []; });
  return { id, nombre: nombreDe(propio(d, 'nombre')), aspecto: aspectoDe(propio(d, 'aspecto')), genero: genero(propio(d, 'genero')), propio: bool(propio(d, 'propio')), fin, cuentos, van: entero(propio(d, 'van'), 0, cuentos.length, 0),
    hasta: num(propio(d, 'hasta'), 0, 1e9, m.minuto + MINUTOS_DIA) };
}
/** Las vidas de antes de que existiera el libro: de las que se jugaron queda la tumba con la misma fecha. */
function rescatar(m: Mundo): PaginaVida[] {
  return m.arbol.filter((q) => q.id !== m.yo.id && !/^(Vivió (con|poco)|Terminó sus días)/.test(q.vida) && m.tumbas.some((t) => t.nombre === q.nombre && Math.abs(t.minuto - q.murio) < 2)).sort((a, b) => a.murio - b.murio)
    .map((q) => pagina(m, { id: q.id, nombre: q.nombre, genero: generoDe(q), aspecto: { ...q.aspecto }, nacio: Math.floor(q.nacio), murio: Math.floor(q.murio), vida: q.vida }, q.padres, q.tumba));
}
export function validarAnos(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'anos');
  Object.assign(m, anosNuevo());
  const a = m.anos;
  const salto = num(propio(d, 'salto'), 0, m.minuto, NaN);
  // Nadie saltó antes de 1829, ni está de este lado sin haber llegado a 1872.
  if (!Number.isNaN(salto) && fechaDe(salto).anio >= SALTO.desde && fecha(m).anio >= SALTO.anio) a.salto = Math.floor(salto);
  // Las cruces de más son de la familia que quedó en el medio: sin salto, el tope es el de siempre.
  if (a.salto === null) m.tumbas = m.tumbas.slice(0, TOPES.tumbas);
  a.apellido = frase(propio(d, 'apellido'), 14);
  a.fama = num(propio(d, 'fama'), -100, 100, 0);
  a.lugar = coordenada(propio(d, 'lugar'));
  if (a.salto !== null) a.viejo = viejoDe(propio(d, 'viejo'), m);
  const vistos = new Set([m.yo.id]);
  for (const q of lista(propio(d, 'vidas'), LIBRO.vidas)) {
    const v = hojaDe(q, m);
    if (!v || vistos.has(v.id)) continue;
    vistos.add(v.id);
    if (v.murio === null && a.viejo?.id !== v.id) v.murio = Math.floor(m.arbol.find((r) => r.id === v.id)?.murio ?? m.minuto);
    a.vidas.push(v);
  }
  if (propio(d, 'vidas') === undefined) for (const v of rescatar(m)) a.vidas.push(v);
}

// ---------- Lo que se ve ----------
/** Lo que hay que dibujar cerca de quien juega. */
export function figurantesAnos(m: Mundo): readonly Figurante[] {
  const v = elViejo(m);
  const pos = v && v.fin === null ? dondeEsta(m) : null;
  if (!v || !pos || dist(pos, m.jugador.pos) > 900) return [];
  const nacio = m.personas.find((p) => p.id === v.id)!.nacio;
  const dx = m.jugador.pos.x - pos.x;
  return [{ id: 'anos-viejo', aspecto: aspectoDeHoy(v.aspecto, nacio, m.minuto), pos, mirada: { vista: Math.abs(dx) > 30 ? 'costado' : 'frente', espejo: Math.abs(dx) > 30 && dx < 0, paso: 0 }, caballo: -1, marcha: 'quieto', arma: 'nada', postura: 'agachado' }];
}
export function utileriaAnos(m: Mundo): readonly Utileria[] {
  const v = elViejo(m);
  const pos = v && dondeEsta(m);
  if (!v || !pos || dist(pos, m.jugador.pos) > 900) return [];
  const mate: Utileria = { id: 'anos-mate', cuadro: 'mate-puerta', pos: { x: pos.x - 15, y: pos.y + 1 }, espejo: false };
  return v.fin === null ? [mate] : [mate, { id: 'anos-finado', cuadro: 'tapado', pos, espejo: false }];
}

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
/** Se dejaron correr los años hasta 1872. */
export const saltaron = (m: Mundo): boolean => m.anos.salto !== null;
/** La familia tiene papel de la tierra del rancho: la suerte de 1815 o el título. */
export function papelDeTierra(m: Mundo): boolean {
  const { tierra } = m.gesta;
  const { titulo } = m.cabildo.papeles;
  return (tierra.estado === 'dada' && !tierra.anulada) || (!!titulo && !titulo.falso);
}
