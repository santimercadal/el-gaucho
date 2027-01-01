/** Ganarse el mango: las changas, la barraca de cueros y los fardos sin papeles. */
import { azar as deCelda } from '../arte/lienzo.ts';
import { cartel, reales } from './avisos.ts';
import { montado } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { regateo } from './destrezas.ts';
import { elTeatro, tratoCiudad } from './ciudad-despues.ts';
import { jaumeEnojado } from './ciudad-joao.ts';
import { BARRACA, CHANGA, CONTRABANDO, RADIO_CIUDAD } from './numeros-ciudad.ts';
import { BUSCADO, CABALLO, PRECIOS, TOPES } from './numeros.ts';
import { prender } from './cabildo.ts';
import { llueve } from './clima.ts';
import { MINUTOS_DIA, fecha } from './tiempo.ts';
import { FARDOS, type ClaseChanga, type Fardo } from './tipos-ciudad.ts';
import type { Bulto, Mundo } from './tipos.ts';
import { FAROLES, LUGARES_CIUDAD } from './traza.ts';

const no = (m: Mundo, texto: string): boolean => { cartel(m, texto); return false; };
const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
const hoy = (m: Mundo): number => Math.floor(m.minuto / MINUTOS_DIA);

// ---------- Changas ----------
/** La pila del muelle, el pozo de la plaza y la puerta de la barraca. */
export const PILA = { x: LUGARES_CIUDAD.puerto.x, y: LUGARES_CIUDAD.puerto.y - 14 } as const;
export const POZO_PLAZA = { x: 8684, y: 37226 } as const;
export const DEPOSITO = { x: LUGARES_CIUDAD.barraca.x - 30, y: LUGARES_CIUDAD.barraca.y } as const;
/** Las casas que piden agua. */
export const PIDEN: readonly { quien: string; x: number; y: number }[] = [
  { get quien() { return `lo de ${tratoCiudad('patrona')}`; }, ...LUGARES_CIUDAD.cuarto },
  { get quien() { return `la tienda de ${tratoCiudad('tendera')}`; }, ...LUGARES_CIUDAD.tienda },
  { quien: 'la escribanía', ...LUGARES_CIUDAD.escribania },
  { get quien() { return elTeatro(); }, ...LUGARES_CIUDAD.comedias },
  { quien: 'el Cabildo', ...LUGARES_CIUDAD.cabildo },
  { quien: 'la Matriz', ...LUGARES_CIUDAD.matriz },
];
export const casaQuePide = (m: Mundo): (typeof PIDEN)[number] => {
  const c = m.ciudad.changa!;
  return PIDEN[(Math.floor(c.desde / MINUTOS_DIA) + c.hecho * 5) % PIDEN.length]!;
};

const RUMBOS = ['al este', 'al sudeste', 'al sur', 'al sudoeste', 'al oeste', 'al noroeste', 'al norte', 'al nordeste'];
const rumbo = (de: { x: number; y: number }, a: { x: number; y: number }): string => RUMBOS[(Math.round(Math.atan2(a.y - de.y, a.x - de.x) / (Math.PI / 4)) + 8) % 8]!;

/** Por qué no se puede tomar esa changa ahora, o null. */
export function porQueNoChanga(m: Mundo, clase: ClaseChanga): string | null {
  if (m.ciudad.changa) return turna(m, clase, ['«Primero terminá lo que tenés entre manos.»', '«Dos changas juntas no. Terminá la otra.»']);
  if (m.ciudad.joao.huye) return 'Ahora no.';
  if (m.ciudad.hechas[clase] === hoy(m)) return turna(m, clase, ['«Por hoy ya está. Volvé otro día.»', '«Hoy ya cumpliste. Dejá algo para los demás.»']);
  if (montado(m)) return turna(m, clase, ['«A caballo no. Bajate.»', '«¿El trabajo lo va a hacer el caballo? Abajo.»']);
  const { hora, luz } = fecha(m);
  if (clase === 'faroles') return hora >= 12 && luz < 0.5 ? null : turna(m, clase, ['«Los faroles se prenden al anochecer.»', '«Con sol no los prendo, que no somos tan ricos.»']);
  return hora >= 6 && hora < 19 ? null : turna(m, clase, ['«A esta hora no hay trabajo. Volvé de mañana.»', '«Está todo cerrado. De mañana, tempranito.»']);
}

export function tomarChanga(m: Mundo, clase: ClaseChanga): boolean {
  const porQue = porQueNoChanga(m, clase);
  if (porQue) return no(m, porQue);
  m.ciudad.changa = { clase, hecho: 0, total: clase === 'faroles' ? FAROLES.length : CHANGA[clase].total, desde: m.minuto, lleva: false };
  cartel(m, clase === 'bultos' ? '«Del muelle a la barraca, de a uno. Y sin mojarlos.»' : clase === 'agua' ? 'Llená los baldes en el pozo de la plaza.' : `«El primero queda ${rumbo(m.jugador.pos, FAROLES[0]!)}.»`);
  return true;
}

/** Lo que paga lo hecho. */
function cobrar(m: Mundo, entera: boolean): void {
  const c = m.ciudad.changa!;
  const n = CHANGA[c.clase];
  const paga = entera ? n.paga : Math.floor((n.paga * c.hecho) / c.total);
  m.ciudad.changa = null;
  if (entera || c.hecho) m.ciudad.hechas[c.clase] = hoy(m);
  if (entera && c.clase === 'agua') m.ciudad.aguas = Math.min(9999, m.ciudad.aguas + 1);
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + paga);
  cartel(m, entera ? `Changa terminada: cobraste ${reales(paga)}.` : paga ? `Dejaste la changa a medias: te dan ${reales(paga)}.` : 'Dejaste la changa. No hay paga.');
}
export function dejarChanga(m: Mundo): boolean {
  if (!m.ciudad.changa) return false;
  cobrar(m, false);
  return true;
}

export function correrChanga(m: Mundo): void {
  const c = m.ciudad.changa;
  if (c && m.minuto - c.desde > CHANGA[c.clase].plazo) cobrar(m, false);
}

/** Lo que hay para hacer donde se está. null: nada. */
export function pasoChanga(m: Mundo): { rotulo: string } | null {
  const c = m.ciudad.changa;
  if (!c) return null;
  const [p, radio, rotulo] = c.clase === 'faroles' ? [FAROLES[c.hecho]!, RADIO_CIUDAD.farol, 'Prender el farol']
    : c.clase === 'bultos' ? [c.lleva ? DEPOSITO : PILA, RADIO_CIUDAD.puesto, c.lleva ? 'Dejar el bulto' : 'Cargar un bulto']
      : [c.lleva ? casaQuePide(m) : POZO_PLAZA, RADIO_CIUDAD.puesto + 6, c.lleva ? 'Dejar el agua' : 'Llenar los baldes'];
  const d = dist(m.jugador.pos, p);
  return d <= radio ? { rotulo } : null;
}

export function hacerPaso(m: Mundo): void {
  const c = m.ciudad.changa;
  if (!c || !pasoChanga(m)) return;
  const cuerpo = m.jugador.cuerpo;
  const cansar = (): void => {
    const n = CHANGA[c.clase].cansa;
    cuerpo.comida = Math.max(1, cuerpo.comida - n);
    cuerpo.agua = Math.max(1, cuerpo.agua - n);
  };
  if (c.clase === 'faroles') {
    // Con lluvia el primer intento se apaga.
    if (llueve(m.clima) && !c.lleva) { c.lleva = true; cartel(m, 'La lluvia te apagó la mecha. Otra vez.'); return; }
    c.lleva = false;
    c.hecho++;
    cansar();
    if (c.hecho >= c.total) cobrar(m, true);
    else if (c.hecho % 3 === 0 || dist(m.jugador.pos, FAROLES[c.hecho]!) > 200) cartel(m, `${c.hecho} de ${c.total}. El que sigue, ${rumbo(m.jugador.pos, FAROLES[c.hecho]!)}.`);
    return;
  }
  if (!c.lleva) {
    c.lleva = true;
    if (c.clase === 'agua') cartel(m, `Para ${casaQuePide(m).quien}, ${rumbo(m.jugador.pos, casaQuePide(m))}.`);
    else cartel(m, 'A la barraca, con el bulto al hombro.');
    return;
  }
  c.lleva = false;
  c.hecho++;
  cansar();
  if (c.hecho >= c.total) cobrar(m, true);
  else cartel(m, `${c.hecho} de ${c.total}.`);
}

// ---------- La barraca ----------
const CUEROS = ['cuero', 'cueroMarcado', 'cueroSeco', 'cueroSecoMarcado', 'suela'] as const;
const esCueroDeBarraca = (b: Bulto): boolean => (CUEROS as readonly string[]).includes(b.articulo);
const marcado = (b: Bulto): boolean => b.articulo === 'cueroMarcado' || b.articulo === 'cueroSecoMarcado';

/** Tus cargueros que estén a mano: la pila viene a lomo. */
const cargas = (m: Mundo): Bulto[][] => [m.jugador.bolsa, ...m.caballos.filter((c) => c.dueno === 'mio' && dist(c.pos, LUGARES_CIUDAD.barraca) <= CABALLO.montar * 6).map((c) => c.carga)];

/** La pila que hay para vender y lo que da don Jaume por toda junta. */
export function pila(m: Mundo): { cueros: number; marcados: number; paga: number } {
  let cueros = 0;
  let marcados = 0;
  let paga = 0;
  const k = regateo(m).cobra * BARRACA.mas;
  for (const bolsa of cargas(m)) for (const b of bolsa) {
    if (!esCueroDeBarraca(b)) continue;
    cueros += b.cantidad;
    if (marcado(b)) marcados += b.cantidad;
    paga += PRECIOS.compra[b.articulo as (typeof CUEROS)[number]] * b.calidad * b.cantidad * k * (marcado(b) ? BARRACA.marcado : 1);
  }
  return { cueros, marcados, paga: cueros ? Math.max(1, Math.round(paga)) : 0 };
}

/** ¿Hay un soldado mirando en la barraca? Cambia cada tres horas. */
export const soldadoMira = (m: Mundo): boolean => deCelda(Math.floor(m.minuto / 180), 3, 977) < BARRACA.soldado;

export function venderPila(m: Mundo): boolean {
  if (jaumeEnojado(m)) return no(m, turna(m, 'barraquero', ['«Con usted no hago negocios. Sabe bien por qué.»', '«La puerta es esa. Por ahí también salen los cueros.»']));
  const p = pila(m);
  if (!p.cueros) return no(m, turna(m, 'barraquero', ['«¿Y los cueros? Yo compro cueros, no charlas.»', '«Viene con las manos vacías y me hace abrir el libro. Traiga cueros.»']));
  for (const bolsa of cargas(m)) for (let i = bolsa.length - 1; i >= 0; i--) if (esCueroDeBarraca(bolsa[i]!)) bolsa.splice(i, 1);
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + p.paga);
  cartel(m, `«Por la pila, ${reales(p.paga)}.»`);
  if (p.marcados) {
    const mira = soldadoMira(m);
    m.buscado = Math.min(100, m.buscado + BUSCADO.venta + p.marcados * BARRACA.buscado + (mira ? BARRACA.avisa : 0));
    cartel(m, mira ? '«Estas marcas no son suyas.» Le hizo una seña al soldado.' : turna(m, 'barraquero', ['«Hay marcas ajenas. Las pago menos y las anoto.»', '«Estos cueros tienen dos dueños. Pago por uno, y barato.»']));
    if (mira) prender(m, 'cuero');
  }
  return true;
}

// ---------- Contrabando ----------
export const NOMBRE_FARDO: Record<Fardo, string> = { yerba: 'Yerba', tabaco: 'Tabaco', genero: 'Géneros' };
export const fardos = (m: Mundo): number => FARDOS.reduce((s, k) => s + (m.ciudad.fardos[k] ?? 0), 0);

export function comprarFardo(m: Mundo, cual: Fardo): boolean {
  if (!FARDOS.includes(cual)) return false;
  if (fardos(m) >= CONTRABANDO.tope) return no(m, turna(m, 'marinero', ['«Más no. Ya parecés una carreta.»', '«Otro fardo y te hundís en la calle. Así está bien.»']));
  const precio = CONTRABANDO.compra[cual];
  if (m.jugador.plata < precio) return no(m, 'No te alcanza la plata.');
  m.jugador.plata -= precio;
  m.ciudad.fardos[cual] = (m.ciudad.fardos[cual] ?? 0) + 1;
  cartel(m, turna(m, 'marinero', ['«Yo no vi nada, y mañana zarpo. Que no te vean en el portón.»', '«El papel se lo llevó el viento, decí. En el portón no te lo van a creer.»']));
  return true;
}

/** Afuera, a quien tenga plata. Se vende todo junto. */
export const valenFardos = (m: Mundo): number => FARDOS.reduce((s, k) => s + (m.ciudad.fardos[k] ?? 0) * CONTRABANDO.venta[k], 0);
export function colocarFardos(m: Mundo): boolean {
  const vale = valenFardos(m);
  if (!vale) return no(m, 'No llevás nada para colocar.');
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + vale);
  m.ciudad.fardos = {};
  cartel(m, turna(m, 'contrabando', [`«Sin sello y a buen precio.» Cobraste ${reales(vale)}.`, `«Buena tela. No me diga de dónde.» Cobraste ${reales(vale)}.`]));
  return true;
}
