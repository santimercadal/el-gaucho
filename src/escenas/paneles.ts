/** Qué dice y qué ofrece cada panel, a partir del Mundo. Sin Phaser. */
import { otroQueHabla } from './habla-otros.ts';
import { conHabla, type Habla } from './habla.ts';
import type { EstadoBando } from '../sim/tipos-bandos.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { EstadoCabildo } from '../sim/tipos-cabildo.ts';
import type { EstadoCiudad } from '../sim/tipos-ciudad.ts';
import { deCabildo } from './paneles-cabildo.ts';
import { deCiudad } from './paneles-ciudad.ts';
import { PRENDAS } from '../arte/personaje.ts';
import { fraseMuerte, nombreDe, saludo, temas } from '../sim/charla.ts';
import { PASOS, PRECIOS, ROPA, TOPES } from '../sim/numeros.ts';
import { deBandos } from './paneles-bandos.ts';
import { deCampana } from './paneles-campana.ts';
import { sucesores } from '../sim/familia.ts';
import { deTuGente } from './paneles-gente.ts';
import { botonEnsena } from './elegir-etapa7.ts';
import { saberes } from './paneles-etapa7.ts';
import { heredar, pasada, peso, precios } from '../sim/mundo.ts';
import { lugaresBolsa } from '../sim/bolsa.ts';
import { MESES, MINUTOS_DIA, fecha, fechaDe } from '../sim/tiempo.ts';
import { armaEnMano } from '../sim/armas-mano.ts';
import { ARMAS, PRENDAS_CUERPO, type Articulo, type Bulto, type ClaseObra, type Manera, type Mesa, type Mundo, type PrendaCuerpo, type QuienVecino, type Receta, type Sucesor } from '../sim/tipos.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { credito, debeEnTotal } from '../sim/deudas.ts';
import { noPagaElJuego } from '../sim/mesa.ts';
import { llevaBombacha } from '../sim/epoca.ts';
import { temporada } from '../sim/vendimia.ts';
import { laObra, obraCercana } from './mundo-vista.ts';
import { contarMonedas } from '../sim/avisos.ts';
import { PARA_QUE } from './para-que.ts';
import { enMano, NOMBRE_ARTICULO, conCalidad, conCantidad, esComida, esCuero, icono, kilos, mensaje, pesoBulto, reales } from './paneles-comun.ts';
import { bautizarCaballo, caballo, cruce, gente } from './paneles-etapa4.ts';
import { almanaque, faena, familia, haySalud, hijo, opcionesFaena, persona, salud, sigue } from './paneles-etapa5.ts';
import { mate, type EstadoMate } from './paneles-mate.ts';
import { botonFiado, cobrador, cuantoFia, libreta, mesa, mostrador, pinas, tragos } from './paneles-etapa6.ts';
import { bautizar, construir, fabricar, marca, monton, obra, pelea, perro, recetaCon, regalo, tieneFacon, visita } from './paneles-etapa3.ts';

export { NOMBRE_ARTICULO, esComida, esCuero };

export type Opcion = { id: string; rotulo: string; detalle?: string; /** De 0 a 1: se dibuja al costado del detalle. */ barra?: number; /** En lugar del detalle: cuántos escalones van. */ escalones?: { van: number; de: number }; icono?: string; tenue?: boolean; activo?: boolean; destacado?: boolean;
  /** Lo que va en la esquina del casillero. */ esquina?: string; /** Del pie, pero de la cosa elegida: va en su ficha. */ enFicha?: boolean;
  /** Del pie, y sola en su fila. */ solo?: boolean };
export type Parrafo = { texto: string; tono?: 'tenue' | 'alerta' | 'titulo' };
/** De quién es el retrato, si no es de quien juega. chico: todavía no es grande. */
export type Cara = { aspecto: Aspecto; chico?: 'guri' | 'grande' };
/** grilla: las filas de la marca, para pintar. campo: lo que va escrito en el renglón para escribir. */
export type Panel = {
  /** Si es una charla: quién habla. Se dibuja en el cuadro de abajo. */ charla?: Habla; titulo: string; parrafos: Parrafo[]; lista: Opcion[]; pie: Opcion[]; cerrar: boolean; retrato?: boolean; cara?: Cara; elegida?: string; grilla?: number[]; campo?: string;
  /** Con ficha, la lista se muestra en casilleros. casillas: cuántos se dibujan, con los vacíos. carga: parte y marca, de 0 a 1. */
  /** No se ensancha aunque la pantalla sea baja. */ angosto?: boolean;
  /** Se apoya abajo, dejando ver lo de arriba. */ abajo?: boolean;
  ficha?: Ficha; casillas?: number; carga?: { parte: number; marca: number; texto: string } };
/** Lo que se cuenta de la cosa elegida. pide: los ingredientes, uno por renglón. */
export type Ficha = { icono?: string; titulo: string; textos: Parrafo[]; pide?: { icono: string; texto: string; falta: boolean }[] };

export type Estado =
  | { tipo: 'bolsa'; elegido: number; tirando: boolean; mensaje: string }
  | { tipo: 'ropa'; elegida: PrendaCuerpo; mensaje: string }
  | { tipo: 'charla'; quien: QuienVecino; paginas: string[] | null; pagina: number; mensaje: string }
  /** fiado: lo que se compre va a la libreta. */
  | { tipo: 'trato'; modo: 'comprar' | 'vender'; elegido: number; mensaje: string; fiado?: boolean }
  | EstadoMate
  | { tipo: 'muerte' }
  | { tipo: 'anios'; paso: number }
  | { tipo: 'saqueo'; tumba: number; mensaje: string }
  | { tipo: 'construir'; elegida: ClaseObra; manera?: Manera }
  | { tipo: 'monton'; monton: number; lado: 'sacar' | 'dejar'; mensaje: string }
  | { tipo: 'obra'; obra: number; vista: 'obra' | 'desarmar'; mensaje: string }
  | { tipo: 'perro'; mensaje: string }
  | { tipo: 'bautizar'; nombre: string; mensaje: string }
  | { tipo: 'visita'; mensaje: string }
  | { tipo: 'pelea'; mensaje: string }
  | { tipo: 'marca'; dibujo: number[]; mensaje: string }
  | { tipo: 'fabricar'; elegida?: Receta; /** El mensaje es de algo que salió. */ bien?: boolean; mensaje: string }
  | { tipo: 'regalo'; quien: QuienVecino; mensaje: string }
  /** soltando: está preguntando si lo suelta de verdad. */
  | { tipo: 'caballo'; caballo: number; vista: 'caballo' | 'carga'; lado: 'cargar' | 'descargar'; mensaje: string; soltando?: boolean }
  | { tipo: 'bautizarCaballo'; caballo: number; nombre: string; mensaje: string }
  /** vendiendo: el caballo tuyo que está por venderse, a confirmar. */
  | { tipo: 'gente'; quien: string; vista: 'charla' | 'vender' | 'comprar' | 'caballos'; paginas: string[] | null; pagina: number; mensaje: string; vendiendo?: number; fiado?: boolean }
  | { tipo: 'cruce'; mensaje: string }
  | { tipo: 'salud'; mensaje: string }
  /** confirma: está preguntando si se deja pasar la estación. */
  | { tipo: 'almanaque'; mensaje: string; confirma?: boolean }
  /** quien: de quién se está mirando la vida. */
  | { tipo: 'familia'; mensaje: string; quien?: number }
  | { tipo: 'faena'; mensaje: string }
  /** eligiendo: la opción que espera que se elija algo de la bolsa. */
  | { tipo: 'persona'; persona: number; paginas: string[] | null; pagina: number; mensaje: string; eligiendo?: string }
  /** nombrando: la opción que espera un nombre. */
  | { tipo: 'hijo'; hijo: number; paginas: string[] | null; pagina: number; mensaje: string; nombrando?: string; nombre: string }
  /** Después de morir: con quién se sigue. */
  | { tipo: 'sigue'; mensaje: string; quien?: Sucesor }
  /** La mesa de la pulpería. con: los marcados, en orden. confirma: está preguntando si les pega. */
  | { tipo: 'mesa'; lugar: string; paso: 'juego' | 'con' | 'apuesta' | 'reglas' | 'quien'; juego: Mesa['juego'] | null; con: string[]; hasta: 30 | 40; quien?: string; pagina: number; mensaje: string; confirma?: boolean; /** Lo que se va poniendo arriba de la mesa. */ pone?: string[] }
  | { tipo: 'tragos'; con: string; fiado: boolean; mensaje: string }
  /** con: la deuda que se está mirando. pagando: eligiendo con qué cosa. */
  | { tipo: 'libreta'; con?: string; pagando?: boolean; mensaje: string; /** ¿Seguro que no pagás? */ confirma?: boolean;
    /** Recién levantado de una partida: la mesa a la que se vuelve, o '' si se va. */ trasMesa?: string }
  | { tipo: 'cobrador'; vista: 'habla' | 'cosas'; mensaje: string }
  | { tipo: 'pinas'; mensaje: string }
  /** Los que te siguen. quien: el que se está mirando. */
  /** rama: la que se está mirando. */
  | { tipo: 'saberes'; rama?: string; mensaje: string }
  | { tipo: 'tuGente'; vista: 'gente' | 'mandar' | 'caballos' | 'repartir' | 'despedir'; quien?: string; mensaje: string }
  | EstadoCiudad | EstadoCabildo | EstadoBando | EstadoCampana;

export function nombrePrenda(m: Mundo, p: PrendaCuerpo): string {
  const a = m.aspecto;
  if (p === 'sombrero') return ['Sombrero', 'Sombrero', 'Vincha', 'Gorro de manga', 'Pañuelo de cabeza'][a.sombrero] ?? 'Sombrero';
  if (p === 'torso') return a.prenda === 3 ? 'Camisa' : (PRENDAS[a.prenda] ?? 'Camisa');
  if (p === 'panuelo') return 'Pañuelo de cuello';
  if (p === 'chiripa') return a.prenda === 3 ? 'Pollera' : llevaBombacha(a) ? 'Bombacha' : 'Chiripá';
  return 'Botas';
}
/** La terminación que concuerda con la prenda: "chaleco seco", "vincha seca", "botas secas". */
const genero = (nombre: string): 'o' | 'a' | 'as' => {
  const primera = nombre.split(' ')[0]!;
  return primera.endsWith('as') ? 'as' : primera.endsWith('a') ? 'a' : 'o';
};
export function estadoAgua(agua: number, nombre: string): string {
  const g = genero(nombre);
  return (agua < ROPA.seco ? 'sec' : agua < ROPA.empapado ? 'húmed' : 'empapad') + g;
}
const DONDE = { puesta: 'puest', guardada: 'guardad', colgada: 'colgad' } as const;

/** Lo que se lleva, en casilleros. La plata es uno más: elegido -1. */
function bolsa(m: Mundo, e: Estado & { tipo: 'bolsa' }): Panel {
  const j = m.jugador;
  const b = j.bolsa[e.elegido];
  const enPlata = e.elegido < 0 && j.plata > 0;
  const carga = peso(m);
  const frena = carga > PASOS.pesoLibre;
  const lista: Opcion[] = j.bolsa.map((q, i) => {
    const mala = pasada(q, m.minuto);
    const detalle = q.articulo === 'chifle' ? `${j.chifle} tragos` : q.cantidad > 1 ? `×${q.cantidad}` : conCalidad(q.articulo) ? `${Math.round(q.calidad * 100)}%` : undefined;
    return {
      id: `b:${i}`, icono: icono(q, m.minuto), rotulo: NOMBRE_ARTICULO[q.articulo] + (mala ? ' (pasada)' : ''), detalle, destacado: mala,
      esquina: q.articulo === 'chifle' ? String(j.chifle) : q.cantidad > 1 ? String(q.cantidad) : undefined,
      ...(conCalidad(q.articulo) ? { barra: q.calidad } : null),
    };
  });
  if (j.plata) lista.push({ id: 'b:-1', icono: 'item-plata', rotulo: 'Plata', detalle: reales(j.plata), esquina: j.plata > 999 ? '999' : String(j.plata) });

  const pie: Opcion[] = [];
  const hacer = (o: Opcion): void => { pie.push({ ...o, enFicha: true }); };
  if (b) {
    if (esComida(b.articulo)) hacer({ id: 'comer', rotulo: 'Comer' });
    if (b.articulo === 'chifle') hacer({ id: 'trago', rotulo: 'Tomar un trago', activo: j.chifle > 0 });
    if (b.articulo === 'yuyos') hacer({ id: 'yuyos', rotulo: 'Usar yuyos' });
    if (b.articulo === 'damajuana') hacer({ id: 'vino', rotulo: 'Tomar vino' });
    if (b.articulo === 'yerba' || b.articulo === 'mate' || b.articulo === 'caldera') hacer({ id: 'matear', rotulo: 'Hacer mate' });
    if ((ARMAS as readonly Articulo[]).includes(b.articulo)) hacer(armaEnMano(m) === b.articulo ? { id: 'guardar-arma', rotulo: 'Guardar (R)' } : { id: 'empunar', rotulo: 'A la mano (R)' });
    if (b.articulo === 'maleta' && !j.maleta) hacer({ id: 'ponerse-maleta', rotulo: 'Ponérsela' });
    if (recetaCon(b.articulo)) hacer({ id: 'hacer-con', rotulo: 'Hacer algo' });
  }
  if (b || enPlata) hacer({ id: 'esconder', rotulo: 'Esconder', activo: tieneFacon(m) });
  if (b) hacer({ id: 'tirar', rotulo: e.tirando ? '¿Seguro? Tirar' : b.cantidad > 1 ? 'Tirar todo' : 'Tirar', destacado: e.tirando });

  if (j.males.sangrado !== undefined) pie.push({ id: 'vendarse', rotulo: 'Vendarse', destacado: true });
  if (haySalud(m)) pie.push({ id: 'salud', rotulo: 'Cómo estás', destacado: true });
  if (m.deudas.length) pie.push({ id: 'deudas', rotulo: `Debés ${reales(debeEnTotal(m))}`, destacado: noPagaElJuego(m) });
  const cerca = obraCercana(m);
  if (cerca) pie.push({ id: 'ver-obra', rotulo: `Ver ${laObra(cerca.clase)}` });
  if (j.maleta) pie.push({ id: 'sacar-maleta', rotulo: 'Sacarte la maleta' });
  pie.push({ id: 'fabricar', rotulo: 'Fabricar (T)' }, { id: 'construir', rotulo: 'Construir (C)' }, { id: 'ver-ropa', rotulo: 'Ropa' }, { id: 'cavar', rotulo: 'Cavar acá' },
    { id: 'saberes', rotulo: 'Lo que sabés (H)' }, { id: 'almanaque', rotulo: 'Almanaque (L)' }, { id: 'menu', rotulo: 'Menú' });

  const ficha: Ficha = enPlata ? { icono: 'item-plata', titulo: reales(j.plata), textos: [{ texto: `En el tirador: ${contarMonedas(j.plata)}.` }] }
    : b ? {
      icono: icono(b, m.minuto), titulo: conCantidad(b),
      textos: [
        pasada(b, m.minuto) ? { texto: 'Está pasada: comerla puede enfermar.', tono: 'alerta' } : { texto: PARA_QUE[b.articulo] },
        { texto: `${pesoBulto(b)}${b.articulo === 'chifle' ? ` · ${j.chifle} tragos` : conCalidad(b.articulo) ? ` · ${b.articulo === 'hachaPiedra' ? 'le queda' : 'calidad'} ${Math.round(b.calidad * 100)}%` : ''}`, tono: 'tenue' },
      ],
    } : { titulo: j.bolsa.length ? 'Elegí algo' : 'No llevás nada', textos: [{ texto: 'Lo que juntes aparece acá.', tono: 'tenue' }] };
  return {
    titulo: 'Bolsa',
    parrafos: mensaje(e.mensaje),
    lista, pie, cerrar: true, elegida: b ? `b:${e.elegido}` : enPlata ? 'b:-1' : undefined,
    ficha, casillas: lugaresBolsa(m) + 1,
    carga: { parte: Math.min(1, carga / (PASOS.pesoLibre * 1.5)), marca: 1 / 1.5, texto: `Carga: ${kilos(carga)}${frena ? ', y te frena' : ` de ${PASOS.pesoLibre}`}` },
  };
}

function ropa(m: Mundo, e: Estado & { tipo: 'ropa' }): Panel {
  const j = m.jugador;
  const lista: Opcion[] = PRENDAS_CUERPO.map((p) => {
    const q = j.ropa[p];
    return {
      id: `r:${p}`,
      rotulo: nombrePrenda(m, p),
      detalle: q.donde === 'perdida' ? 'no hay' : `${DONDE[q.donde]}${genero(nombrePrenda(m, p))}, ${estadoAgua(q.agua, nombrePrenda(m, p))}`,
      tenue: q.donde === 'perdida',
      destacado: q.donde !== 'perdida' && q.agua >= ROPA.empapado,
    };
  });
  const q = j.ropa[e.elegida];
  const pie: Opcion[] = [];
  if (q.donde === 'puesta') pie.push({ id: 'sacarse', rotulo: 'Sacarse' }, { id: 'colgar', rotulo: 'Colgar' });
  if (q.donde === 'guardada') pie.push({ id: 'ponerse', rotulo: 'Ponerse' }, { id: 'colgar', rotulo: 'Colgar' });
  if (q.donde === 'colgada') pie.push({ id: 'ponerse', rotulo: 'Ponerse' }, { id: 'sacarse', rotulo: 'Guardar' });
  if (j.males.sangrado !== undefined) pie.push({ id: 'vendarse', rotulo: 'Vendarse', destacado: true });
  pie.push({ id: 'ver-bolsa', rotulo: 'Ver la bolsa' });
  const nombre = nombrePrenda(m, e.elegida);
  const g = genero(nombre);
  const como = q.donde === 'perdida' ? `no ${g === 'o' ? 'lo' : g === 'a' ? 'la' : 'las'} tenés`
    : `${DONDE[q.donde]}${g}, ${estadoAgua(q.agua, nombre)} (${Math.round(q.agua)}% de agua)`;
  return {
    titulo: 'Ropa',
    parrafos: [{ texto: `${nombre}: ${como}.` }, ...mensaje(e.mensaje)],
    lista, pie, cerrar: true, retrato: true, elegida: `r:${e.elegida}`,
  };
}

function charla(m: Mundo, e: Estado & { tipo: 'charla' }): Panel {
  return conHabla(m, { tipo: 'vecino', id: e.quien }, charlado(m, e));
}
function charlado(m: Mundo, e: Estado & { tipo: 'charla' }): Panel {
  const nombre = nombreDe(e.quien);
  if (e.paginas) {
    const hay = e.pagina < e.paginas.length - 1;
    return {
      titulo: nombre,
      parrafos: [{ texto: e.paginas[e.pagina] ?? '' }, { texto: `${e.pagina + 1} de ${e.paginas.length}`, tono: 'tenue' }],
      lista: [], pie: [{ id: 'seguir', rotulo: hay ? 'Seguir' : 'Está bien' }], cerrar: true,
    };
  }
  const pie: Opcion[] = [];
  if (e.quien === 'pulpero') pie.push({ id: 'tratar', rotulo: 'Tratar', destacado: true });
  if (e.quien === 'curandera') pie.push({ id: 'curarse', rotulo: 'Curarme', destacado: Object.keys(m.jugador.males).length > 0 });
  if (e.quien === 'chacarera' && m.vendimia.paso === 'nada' && temporada(m) && m.vendimia.anio !== fecha(m).anio) pie.push({ id: 'sumarse', rotulo: 'Ir a la vendimia', destacado: true });
  if (e.quien === 'chacarera' && m.vendimia.paso === 'listo') pie.push({ id: 'cobrar', rotulo: 'Cobrar el vino', destacado: true });
  if (e.quien === 'pulpero') pie.push(...mostrador(m, 'pulpero'));
  pie.push(...botonEnsena(m, e.quien), { id: 'regalar', rotulo: 'Regalar' }, { id: 'chau', rotulo: 'Chau' });
  return {
    titulo: nombre,
    parrafos: e.mensaje ? [{ texto: e.mensaje }] : [{ texto: saludo(m, e.quien) }],
    lista: [...opcionesFaena(m, e.quien), ...temas(m, e.quien).map((t) => ({ id: `t:${t.id}`, rotulo: t.pregunta, tenue: m.sabidos.includes(t.id) }))],
    pie, cerrar: true,
  };
}

const EN_VENTA: Articulo[] = ['galleta', 'yuyos', 'lazo', 'facon', 'hacha', 'recado', 'boleadoras', 'caronero', 'trabuco', 'polvora', 'tenaza', 'yerba', 'mate', 'caldera', 'maleta', 'alforjas'];
/** Lo que el pulpero compra de lo que llevás. */
export const vendibles = (m: Mundo): { indice: number; bulto: Bulto }[] => {
  const compra = precios(m).compra;
  return m.jugador.bolsa.map((bulto, indice) => ({ indice, bulto })).filter((q) => compra[q.bulto.articulo] !== undefined);
};

function trato(m: Mundo, e: Estado & { tipo: 'trato' }): Panel {
  const p = precios(m);
  const comprar = e.modo === 'comprar';
  const fiado = comprar && !!e.fiado;
  // A la libreta se anota el precio de lista, que es lo que cobra la simulación.
  const venta: Partial<Record<Articulo, number>> = fiado ? PRECIOS.venta : p.venta;
  const alcanza = fiado ? credito(m, 'pulpero') : m.jugador.plata;
  const lista: Opcion[] = comprar
    ? EN_VENTA.filter((a) => p.venta[a] !== undefined && venta[a] !== undefined).map((a) => ({
      id: `c:${a}`, icono: `item-${a}`, rotulo: NOMBRE_ARTICULO[a], detalle: reales(venta[a]!), tenue: venta[a]! > alcanza,
    }))
    : vendibles(m).map(({ indice, bulto }) => ({
      // El precio final lo decide la pulpería según la calidad: acá se muestra lo que ella informa.
      id: `v:${indice}`, icono: `item-${bulto.articulo}`, rotulo: conCantidad(bulto),
      detalle: `hasta ${reales(p.compra[bulto.articulo]!)}${conCalidad(bulto.articulo) ? ` · ${Math.round(bulto.calidad * 100)}%` : ''}`,
    }));
  return {
    titulo: comprar ? 'Pulpería: comprar' : 'Pulpería: vender',
    parrafos: [
      fiado ? cuantoFia(m, 'pulpero') : { texto: enMano(m), tono: 'tenue' },
      ...(comprar ? [] : [{ texto: lista.length ? 'Paga por pieza según la calidad. Tocá una para venderla.'
        : 'Compra cueros, suela, vino, lana, queso, charque, alhajas, plumas, grasa y velas. No llevás nada de eso.' }]),
      ...mensaje(e.mensaje),
    ],
    lista,
    pie: [{ id: 'modo', rotulo: comprar ? 'Vender' : 'Comprar' }, ...(comprar ? botonFiado(m, 'pulpero', fiado) : []), { id: 'volver', rotulo: 'Volver' }],
    cerrar: true,
  };
}

/** Lo que tiene un muerto, para llevar cosa por cosa o enterrarlo como está. */
function saqueo(m: Mundo, e: Estado & { tipo: 'saqueo' }): Panel {
  const t = m.tumbas[e.tumba];
  const lista: Opcion[] = (t?.bolsa ?? []).map((q, i) => ({
    id: `l:${i}`,
    icono: icono(q, m.minuto),
    rotulo: conCantidad(q),
    detalle: pesoBulto(q),
  }));
  if (t?.plata) lista.push({ id: 'l:plata', icono: 'item-plata', rotulo: 'Plata', detalle: reales(t.plata) });
  const pie: Opcion[] = [];
  if (lista.length) pie.push({ id: 'todo', rotulo: 'Llevar todo' });
  if (t && !t.enterrada) pie.push({ id: 'enterrar', rotulo: lista.length ? 'Enterrar con sus cosas' : 'Enterrar' });
  pie.push({ id: 'dejar', rotulo: 'Dejar' });
  const carga = peso(m);
  return {
    titulo: t?.enterrada ? `La tumba de ${t.nombre}` : 'Un cuerpo',
    parrafos: [
      { texto: `Cargás ${kilos(carga)} de ${TOPES.peso} kg${carga > PASOS.pesoLibre ? ' (te frena)' : `; más de ${PASOS.pesoLibre} kg te frena`}.`, tono: carga > PASOS.pesoLibre ? 'alerta' : 'tenue' },
      ...(lista.length ? [] : [{ texto: 'Ya no queda nada.' }]),
      ...mensaje(e.mensaje),
    ],
    lista, pie, cerrar: true,
  };
}

/** Quién fue al velorio, según la fama. */
export function velorio(fama: number, familia = false): string {
  if (familia) return fama >= 30 ? 'Los tuyos lo velaron, y cayó medio pago: hubo guitarra y caña hasta el amanecer.' : 'Los tuyos lo velaron toda la noche, con una vela y el mate.';
  if (fama >= 30) return 'Al velorio cayó medio pago: hubo guitarra, caña y cuentos hasta el amanecer.';
  if (fama <= -30) return 'Casi nadie se arrimó al velorio. Alguien prendió una vela y se fue a dormir.';
  return 'En el velorio hubo pocos vecinos, una vela y el mate.';
}

export function hechos(m: Mundo, minuto: number): string {
  const v = m.vida;
  const meses = Math.max(0, Math.floor((minuto - v.nacio) / MINUTOS_DIA));
  const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;
  const partes = [
    v.vacas ? plural(v.vacas, 'vaca carneada', 'vacas carneadas') : '',
    v.ayudas ? plural(v.ayudas, 'carneada compartida', 'carneadas compartidas') : '',
    v.viboras ? plural(v.viboras, 'yarará muerta', 'yararás muertas') : '',
    v.obras ? plural(v.obras, 'obra levantada', 'obras levantadas') : '',
    v.arboles ? plural(v.arboles, 'árbol volteado', 'árboles volteados') : '',
    v.vendimias ? plural(v.vendimias, 'vendimia', 'vendimias') : '',
    v.robos ? plural(v.robos, 'robo', 'robos') : '',
    v.bailes ? plural(v.bailes, 'baile en su casa', 'bailes en su casa') : '',
  ].filter(Boolean);
  return `Anduvo ${meses < 1 ? 'menos de un mes' : plural(meses, 'mes', 'meses')} por el pago. ${partes.length ? `Dejó ${partes.join(', ')}.` : 'No llegó a hacer gran cosa.'}`;
}

const enLetras = (minuto: number): string => `${MESES[fechaDe(minuto).mes]} de ${fechaDe(minuto).anio}`;

/** Lo que va a pasar al heredar, preguntado a la simulación sobre una copia: el Mundo no se toca. */
export function despuesDeMorir(m: Mundo): { enterrada: boolean; antes: string; despues: string } {
  const copia = structuredClone(m);
  heredar(copia, m.nombre, m.aspecto);
  return { enterrada: copia.tumbas.at(-1)?.enterrada ?? true, antes: enLetras(m.muerte?.minuto ?? m.minuto), despues: enLetras(copia.minuto) };
}

function muerte(m: Mundo): Panel {
  const minuto = m.muerte?.minuto ?? m.minuto;
  const { enterrada } = despuesDeMorir(m);
  return {
    titulo: m.nombre,
    parrafos: [
      { texto: enLetras(minuto), tono: 'tenue' },
      { texto: m.muerte ? fraseMuerte(m.muerte.causa) : '', tono: 'titulo' },
      { texto: hechos(m, minuto) },
      { texto: enterrada ? `Había gente cerca: le cavaron una fosa y clavaron una cruz. ${velorio(m.fama, !!m.pareja || m.hijos.some((h) => h.estado !== 'seFue'))}` : 'Nadie andaba cerca. El cuerpo quedó solo en el campo, donde cayó.' },
      { texto: enterrada ? 'Lo que llevaba quedó en su tumba.' : 'Lo que llevaba quedó con el cuerpo.', tono: 'tenue' },
    ],
    lista: [], pie: [{ id: 'anios', rotulo: 'Seguir' }], cerrar: false,
  };
}

const hayFamilia = (m: Mundo): boolean => sucesores(m).length > 0;
/** El salto de tiempo, contado con calma: primero la fecha que quedó, después la nueva. */
function anios(m: Mundo, e: Estado & { tipo: 'anios' }): Panel {
  const d = despuesDeMorir(m);
  return {
    titulo: 'Pasa el tiempo',
    parrafos: [
      { texto: d.antes, tono: 'tenue' },
      ...(e.paso > 0 ? [{ texto: 'Dos inviernos, dos veranos.' }] : []),
      ...(e.paso > 1 ? [{ texto: d.despues, tono: 'titulo' as const }, { texto: hayFamilia(m) ? 'Alguien de los tuyos levanta la vista.' : 'En el pago aparece otra persona.' }] : []),
    ],
    lista: [], pie: [hayFamilia(m) ? { id: 'quien', rotulo: 'Ver quién sigue', activo: e.paso > 1 } : { id: 'heredar', rotulo: 'Ver quién llega', activo: e.paso > 1 }], cerrar: false,
  };
}

export function armar(m: Mundo, e: Estado): Panel {
  const panel = segun(m, e);
  const otro = panel.charla ? null : otroQueHabla(m, e, panel);
  return otro ? conHabla(m, { tipo: 'otro', id: otro.id }, panel, otro.ficha) : panel;
}

function segun(m: Mundo, e: Estado): Panel {
  switch (e.tipo) {
    case 'bolsa': return bolsa(m, e);
    case 'ropa': return ropa(m, e);
    case 'charla': return charla(m, e);
    case 'trato': return trato(m, e);
    case 'muerte': return muerte(m);
    case 'anios': return anios(m, e);
    case 'saqueo': return saqueo(m, e);
    case 'construir': return construir(m, e);
    case 'monton': return monton(m, e);
    case 'obra': return obra(m, e);
    case 'perro': return perro(m, e);
    case 'bautizar': return bautizar(m, e);
    case 'visita': return visita(m, e);
    case 'pelea': return pelea(m, e);
    case 'marca': return marca(m, e);
    case 'fabricar': return fabricar(m, e);
    case 'regalo': return regalo(m, e);
    case 'caballo': return caballo(m, e);
    case 'bautizarCaballo': return bautizarCaballo(m, e);
    case 'gente': return gente(m, e);
    case 'cruce': return cruce(m, e);
    case 'salud': return salud(m, e);
    case 'saberes': return saberes(m, e);
    case 'almanaque': return almanaque(m, e);
    case 'familia': return familia(m, e);
    case 'faena': return faena(m, e);
    case 'persona': return persona(m, e);
    case 'hijo': return hijo(m, e);
    case 'sigue': return sigue(m, e);
    case 'mesa': return mesa(m, e);
    case 'tragos': return tragos(m, e);
    case 'libreta': return libreta(m, e);
    case 'mate': return mate(m, e);
    case 'cobrador': return cobrador(m, e);
    case 'pinas': return pinas(m, e);
    case 'tuGente': return deTuGente(m, e);
    case 'guardia': case 'ciudad': return deCiudad(m, e);
    case 'cabildo': case 'preso': return deCabildo(m, e);
    case 'bando': return deBandos(m, e);
    case 'campana': return deCampana(m, e);
  }
}
