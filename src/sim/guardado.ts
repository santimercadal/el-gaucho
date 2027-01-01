/** La partida en localStorage: el Mundo entero. Nada de lo leído se da por bueno. */
import { ASPECTO_INICIAL, LIMITES, type Aspecto, type Vista } from '../arte/personaje.ts';
import type { Choque } from './camino.ts';
import { CLIMAS } from './clima.ts';
import { INICIO, VACAS_INICIALES, type Punto } from './mapa.ts';
import { crearMundo } from './mundo.ts';
import { validarFaenas } from './faenas.ts';
import { validarFamilia } from './familia.ts';
import { validarOficio } from './oficio.ts';
import { validarPago } from './pago.ts';
import { validarPulperia } from './pulperia.ts';
import { PAIS } from './pais.ts';
import { DE_LEJOS } from './ganado.ts';
import { validarBandos } from './bandos.ts';
import { validarCampana } from './campana.ts';
import { validarMate } from './mate.ts';
import { validarCabildo } from './cabildo.ts';
import { validarCiudad } from './ciudad.ts';
import { validarSalud } from './salud.ts';
import { validarSeguidores } from './seguidores.ts';
import { terreno } from './terreno.ts';
import { validarArmas } from './armas.ts';
import { fecha, mesDe } from './tiempo.ts';
import { validarViaje } from './viaje.ts';
import { cambioTodo, choque, choqueVaca, lugarLibre } from './vivo.ts';
import { anioDelMapa } from './zonas.ts';
import { acomodar, lugaresBolsa } from './bolsa.ts';
import { CABALLO, COMIDA, MALETA, TOPES } from './numeros.ts';
import { razaGuardada } from './razas-zona.ts';
import { ARTICULOS, MALES_HONDOS, PRENDAS_CUERPO, type Bulto, type Causa, type EstadoPeon, type EstadoVaca, type Mal, type Mirada, type Mundo, type Vibora } from './tipos.ts';

export type Almacen = Pick<Storage, 'getItem' | 'setItem'>;

export const LARGO_NOMBRE = 14;
export const NOMBRE_INICIAL = 'Gaucho';
const CLAVE = 'el-gaucho:partida';
/** Una partida nuestra no pasa de esto; más es basura y no se procesa. */
export const TOPE = 300_000;
const SEMILLA = 1797;
const MINUTO_MAXIMO = 1e9;

/** Deja solo letras (con tildes, ñ y diéresis), espacios y apóstrofo, hasta 14 caracteres. */
export function limpiarNombre(s: string): string {
  return s
    .slice(0, 200)
    .normalize('NFC')
    .replace(/[’‘´`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜãõÃÕâêôçÇ' ]/g, '')
    .replace(/ {2,}/g, ' ')
    .trim()
    .slice(0, LARGO_NOMBRE)
    .trim();
}

export const propio = (o: unknown, clave: string): unknown =>
  typeof o === 'object' && o !== null && Object.hasOwn(o, clave) ? (o as Record<string, unknown>)[clave] : undefined;

export const num = (v: unknown, min: number, max: number, si: number): number => (typeof v === 'number' && v >= min && v <= max ? v : si);
export const entero = (v: unknown, min: number, max: number, si: number): number => (Number.isInteger(v) ? num(v, min, max, si) : si);
export const bool = (v: unknown, si = false): boolean => (typeof v === 'boolean' ? v : si);
export const uno = <T extends string>(v: unknown, lista: readonly T[], si: T): T => (lista.includes(v as T) ? (v as T) : si);
export const lista = (v: unknown, tope: number): unknown[] => (Array.isArray(v) ? v.slice(0, tope) : []);
export const nombreDe = (v: unknown): string => (typeof v === 'string' && limpiarNombre(v)) || NOMBRE_INICIAL;

/** Un punto dentro del mapa del país, o null. */
export function coordenada(v: unknown): Punto | null {
  const x = num(propio(v, 'x'), PAIS.x0, PAIS.x1, NaN);
  const y = num(propio(v, 'y'), PAIS.y0, PAIS.y1, NaN);
  return Number.isNaN(x) || Number.isNaN(y) ? null : { x, y };
}
/** Un punto del mundo donde se puede estar, o el que se da. */
export function punto(v: unknown, si: Punto, esLibre: Choque): Punto {
  const p = coordenada(v);
  return p && esLibre(p.x, p.y) ? p : { x: si.x, y: si.y };
}

export function mirada(v: unknown): Mirada {
  return {
    vista: uno<Vista>(propio(v, 'vista'), ['frente', 'espalda', 'costado'], 'frente'),
    espejo: bool(propio(v, 'espejo')),
    paso: entero(propio(v, 'paso'), 0, 2, 0) as Mirada['paso'],
  };
}

export function aspectoDe(v: unknown): Aspecto {
  const r = { ...ASPECTO_INICIAL };
  for (const campo of Object.keys(LIMITES) as (keyof Aspecto)[]) r[campo] = entero(propio(v, campo), 0, LIMITES[campo] - 1, r[campo]);
  return r;
}

/** lugares: los casilleros de donde está guardado. Un casillero repetido o que no existe pasa al primero libre. */
export function bolsa(v: unknown, ahora: number, lugares: number = TOPES.bultos): Bulto[] {
  const r: Bulto[] = [];
  const tomados = new Set<number>();
  for (const q of lista(v, lugares)) {
    const articulo = propio(q, 'articulo') as Bulto['articulo'];
    const cantidad = entero(propio(q, 'cantidad'), 1, TOPES.cantidad, 0);
    if (!ARTICULOS.includes(articulo) || !cantidad) continue;
    const lugar = entero(propio(q, 'lugar'), 0, lugares - 1, -1);
    const libre = lugar >= 0 && !tomados.has(lugar);
    if (libre) tomados.add(lugar);
    r.push({ articulo, cantidad, nacio: num(propio(q, 'nacio'), 0, ahora, Math.floor(ahora)), calidad: num(propio(q, 'calidad'), 0, 1, 1), ...(libre ? { lugar } : {}) });
  }
  return r;
}
/** Lo que puede haber en un cuerpo: la bolsa con la maleta y, aparte, la maleta. */
export const LUGARES_CUERPO = TOPES.bultos + MALETA.lugares + 1;

const CAUSAS: Causa[] = ['hambre', 'sed', 'frio', 'veneno', 'bala', 'sangrado', 'empacho', 'enfriado', 'arbol', 'caida', 'ahogado', ...MALES_HONDOS, 'parto', 'lanza', 'metralla', 'colmillo'];
const MAL: Mal[] = ['veneno', 'sangrado', 'empacho', 'enfriado', 'borracho', ...MALES_HONDOS];
const VACA: EstadoVaca[] = ['suelta', 'enlazada', 'asustada', 'muerta', 'osamenta'];
const PEON: EstadoPeon[] = ['ronda', 'sospecha', 'persigue', 'apunta', 'recarga', 'busca', 'vuelve'];
const VIBORA: Vibora['estado'][] = ['quieta', 'alerta', 'ataca', 'huye', 'muerta'];

function casillerosDeAntes(m: Mundo): void {
  acomodar(m.jugador.bolsa, TOPES.bultos);
  for (const c of m.caballos) acomodar(c.carga, CABALLO.bultos);
  for (const q of m.montones) acomodar(q.bolsa, TOPES.bultos);
  for (const t of m.tumbas) acomodar(t.bolsa, TOPES.bultos);
  acomodar(m.ciudad.arcon, TOPES.bultos);
}

/** Un Mundo sano a partir de cualquier cosa, o null si eso no es una partida. */
export function validarMundo(dato: unknown, semilla = SEMILLA): Mundo | null {
  try {
    const version = propio(dato, 'version');
    if (version !== 1 && version !== 2 && version !== 3 && version !== 4 && version !== 5 && version !== 6 && version !== 7 && version !== 8 && version !== 9) return null;
    const m = crearMundo(semilla, nombreDe(propio(dato, 'nombre')), aspectoDe(propio(dato, 'aspecto')));
    if (version === 1) return m;

    m.semilla = entero(propio(dato, 'semilla'), 0, 0xffffffff, m.semilla);
    m.minuto = num(propio(dato, 'minuto'), 0, MINUTO_MAXIMO, m.minuto);
    m.clima = uno(propio(dato, 'clima'), CLIMAS, m.clima);
    m.buscado = num(propio(dato, 'buscado'), 0, 100, 0);
    m.fama = num(propio(dato, 'fama'), -100, 100, 0);

    anioDelMapa(fecha(m).anio, mesDe(m.minuto));
    // Primero lo que cambia el terreno: las posiciones se validan contra el mundo como está.
    validarOficio(dato, m);
    cambioTodo(m);
    const libre = choque(m);
    const dj = propio(dato, 'jugador');
    const j = m.jugador;
    // Guardada a mitad de un arroyo, a caballo: se vuelve a la orilla.
    const enAgua = coordenada(propio(dj, 'pos'));
    j.pos = punto(enAgua && terreno(enAgua.x, enAgua.y) === 'agua' ? lugarLibre(enAgua, libre) : enAgua, j.pos, libre);
    j.mirada = mirada(propio(dj, 'mirada'));
    j.agachado = bool(propio(dj, 'agachado'));
    j.durmiendo = bool(propio(dj, 'durmiendo'));
    j.corre = bool(propio(dj, 'corre'));
    j.aire = num(propio(dj, 'aire'), 0, 100, 100);
    for (const k of Object.keys(j.cuerpo) as (keyof Mundo['jugador']['cuerpo'])[]) j.cuerpo[k] = num(propio(propio(dj, 'cuerpo'), k), 0, 100, 100);
    for (const k of MAL) {
      const v = num(propio(propio(dj, 'males'), k), 0, 1000, 0);
      if (v > 0) j.males[k] = v;
    }
    for (const p of PRENDAS_CUERPO) {
      const e = propio(propio(dj, 'ropa'), p);
      let donde = uno(propio(e, 'donde'), ['puesta', 'colgada', 'guardada', 'perdida'] as const, j.ropa[p].donde);
      const lugar = donde === 'colgada' ? coordenada(propio(e, 'lugar')) : null;
      if (donde === 'colgada' && !lugar) donde = 'guardada';
      j.ropa[p] = { donde, agua: num(propio(e, 'agua'), 0, 100, 0), lugar };
    }
    // Hasta la versión 8 no había maleta ni casilleros: queda sin ponerse y las cosas, seguidas como estaban.
    j.maleta = bool(propio(dj, 'maleta'));
    if (Array.isArray(propio(dj, 'bolsa'))) j.bolsa = bolsa(propio(dj, 'bolsa'), m.minuto, lugaresBolsa(m));
    j.plata = entero(propio(dj, 'plata'), 0, TOPES.plata, 0);
    j.chifle = entero(propio(dj, 'chifle'), 0, COMIDA.sorbos, 0);

    const porId = (datos: unknown, id: number): unknown => lista(datos, TOPES.vacas * 2).find((q) => propio(q, 'id') === id);
    for (const v of m.vacas) {
      const d = porId(propio(dato, 'vacas'), v.id);
      v.variante = entero(propio(d, 'variante'), 0, 2, v.variante);
      v.pos = punto(propio(d, 'pos'), VACAS_INICIALES[v.id]!, choqueVaca(m));
      v.mia = bool(propio(d, 'mia'));
      const casa = propio(d, 'casa');
      v.casa = v.mia && casa ? punto(casa, v.pos, choqueVaca(m)) : null;
      v.espejo = bool(propio(d, 'espejo'), v.espejo);
      v.paso = entero(propio(d, 'paso'), 0, 2, 0) as typeof v.paso;
      v.estado = uno(propio(d, 'estado'), VACA, 'suelta');
      v.faena = num(propio(d, 'faena'), 0, 1, 0);
      v.cortes = entero(propio(d, 'cortes'), 0, 99, 0);
      v.desde = num(propio(d, 'desde'), 0, m.minuto, 0);
      Object.assign(v, razaGuardada(d, m.minuto));
    }
    for (const d of lista(propio(dato, 'vacas'), TOPES.vacas * 2)) {
      const id = entero(propio(d, 'id'), DE_LEJOS, 1e9, 0);
      const estado = uno(propio(d, 'estado'), VACA, 'suelta');
      const pos = coordenada(propio(d, 'pos'));
      const mia = bool(propio(d, 'mia'));
      // De las de lejos se guardan las tuyas y la que se tiene entre manos.
      if (!id || !pos || (!mia && estado === 'suelta') || !choqueVaca(m)(pos.x, pos.y) || m.vacas.length >= TOPES.vacas || m.vacas.some((v) => v.id === id)) continue;
      m.vacas.push({ id, variante: entero(propio(d, 'variante'), 0, 2, 0), pos, espejo: bool(propio(d, 'espejo')), paso: 0, estado, conDueno: bool(propio(d, 'conDueno')),
        faena: num(propio(d, 'faena'), 0, 1, 0), cortes: entero(propio(d, 'cortes'), 0, 99, 0), desde: num(propio(d, 'desde'), 0, m.minuto, 0), mia, casa: punto(propio(d, 'casa'), pos, choqueVaca(m)), ...razaGuardada(d, m.minuto) });
      m.serie = Math.max(m.serie, id - DE_LEJOS + 1);
    }
    for (const p of m.peones) {
      const d = porId(propio(dato, 'peones'), p.id);
      p.pos = punto(propio(d, 'pos'), p.pos, libre);
      p.mirada = mirada(propio(d, 'mirada'));
      p.estado = uno(propio(d, 'estado'), PEON, 'ronda');
      p.apunta = num(propio(d, 'apunta'), 0, 1, 0);
    }
    if (Array.isArray(propio(dato, 'viboras'))) {
      m.viboras = [];
      for (const d of lista(propio(dato, 'viboras'), TOPES.viboras)) {
        const id = entero(propio(d, 'id'), 0, 1e6, -1);
        const pos = coordenada(propio(d, 'pos'));
        if (id >= 0 && pos && libre(pos.x, pos.y) && !m.viboras.some((v) => v.id === id))
          m.viboras.push({ id, ...(propio(d, 'clase') === 'coral' ? { clase: 'coral' as const } : {}), pos, espejo: bool(propio(d, 'espejo')), estado: uno(propio(d, 'estado'), VIBORA, 'quieta') });
      }
    }
    for (const v of m.vecinos) {
      const d = lista(propio(dato, 'vecinos'), 16).find((q) => propio(q, 'quien') === v.quien);
      v.mirada = mirada(propio(d, 'mirada'));
      v.presente = bool(propio(d, 'presente'), v.presente);
      // Se guarda dónde quedó: el pago los mueve de su puesto.
      v.pos = punto(propio(d, 'pos'), v.pos, () => true);
    }
    m.tumbas = lista(propio(dato, 'tumbas'), TOPES.cruces).filter((t) => typeof t === 'object' && t !== null).map((t) => ({
      pos: punto(propio(t, 'pos'), INICIO, libre), nombre: nombreDe(propio(t, 'nombre')),
      bolsa: bolsa(propio(t, 'bolsa'), m.minuto, LUGARES_CUERPO), plata: entero(propio(t, 'plata'), 0, TOPES.plata, 0), minuto: num(propio(t, 'minuto'), 0, m.minuto, 0),
      enterrada: bool(propio(t, 'enterrada'), true), tela: entero(propio(t, 'tela'), 0, LIMITES.tela - 1, 0),
      ...(propio(t, 'saqueoVisto') === true ? { saqueoVisto: true } : {}),
    }));
    m.sabidos = [...new Set(lista(propio(dato, 'sabidos'), TOPES.sabidos).filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length <= TOPES.largoTema))];

    const c = propio(dato, 'carneada');
    m.carneada = { activa: bool(propio(c, 'activa')), avance: num(propio(c, 'avance'), 0, 1, 0), ayudaste: bool(propio(c, 'ayudaste')) };
    const vida = propio(dato, 'vida');
    for (const k of ['cueros', 'vacas', 'ayudas', 'viboras', 'arboles', 'obras', 'vendimias', 'robos', 'bailes'] as const) m.vida[k] = entero(propio(vida, k), 0, 1e6, 0);
    m.vida.nacio = num(propio(vida, 'nacio'), 0, m.minuto, 0);
    const muerte = propio(dato, 'muerte');
    const causa = propio(muerte, 'causa') as Causa;
    m.muerte = CAUSAS.includes(causa) ? { causa, minuto: num(propio(muerte, 'minuto'), 0, m.minuto, m.minuto) } : null;
    validarPago(dato, m);
    validarViaje(dato, m);
    validarSalud(dato, m);
    validarFaenas(dato, m);
    validarFamilia(dato, m);
    // La gente antes que la mesa: quien va con vos se sienta donde te arrimás.
    validarSeguidores(dato, m);
    validarPulperia(dato, m);
    validarCiudad(dato, m);
    validarCabildo(dato, m);
    validarBandos(dato, m);
    validarCampana(dato, m);
    validarMate(dato, m);
    validarArmas(dato, m);
    // De la 8 a la 9: lo guardado no tenía casillero; cada cosa se queda en el orden en que estaba.
    if (version < 9) casillerosDeAntes(m);
    if (m.muerte) j.cuerpo.salud = 0;
    else if (j.cuerpo.salud === 0) j.cuerpo.salud = 1;
    return m;
  } catch {
    return null;
  }
}

/** La partida como texto, para guardarla o llevársela. null si no se puede. */
export function aTexto(m: Mundo): string | null {
  const sano = validarMundo({ version: 9, ...m });
  const texto = sano && JSON.stringify({ version: 9, ...sano });
  return texto && texto.length <= TOPE ? texto : null;
}

/**
 * null si eso no es una partida. Una de la versión 1 conserva nombre y aspecto y arranca de cero;
 * la semilla solo se usa en ese caso.
 */
export function deTexto(texto: string, semilla = SEMILLA): Mundo | null {
  try {
    return texto && texto.length <= TOPE ? validarMundo(JSON.parse(texto), semilla) : null;
  } catch {
    return null;
  }
}

/** null si no hay partida o no se entiende. */
export function cargar(almacen?: Almacen, semilla = SEMILLA): Mundo | null {
  try {
    return deTexto((almacen ?? localStorage).getItem(CLAVE) ?? '', semilla);
  } catch {
    return null;
  }
}

/** Devuelve false si el navegador no deja guardar; el juego sigue igual. */
export function guardar(m: Mundo, almacen?: Almacen): boolean {
  try {
    const texto = aTexto(m);
    if (!texto) return false;
    (almacen ?? localStorage).setItem(CLAVE, texto);
    return true;
  } catch {
    return false;
  }
}
