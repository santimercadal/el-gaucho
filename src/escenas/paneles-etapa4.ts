/** Los paneles del caballo, de la gente de los sitios y de los cruces del camino. Sin Phaser. */
import { conHabla } from './habla.ts';
import { botonesBandos } from './paneles-bandos.ts';
import { botonesCampana } from './paneles-campana.ts';
import { botonesCabildo } from './paneles-cabildo.ts';
import { botonesCiudad } from './paneles-ciudad.ts';
import { elCaballo, kilosCaballo, nombreCaballo } from '../sim/caballos.ts';
import { nombreOficio, saludoDe, temasDe, tratosDe, vistaCruce } from '../sim/charla-pais.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import { dist } from '../sim/lugares.ts';
import { CABALLO, PAISANOS, PRECIOS } from '../sim/numeros.ts';
import { pesoDe } from '../sim/bolsa.ts';
import { credito } from '../sim/deudas.ts';
import { PELAJES, type Articulo, type Caballo, type Mundo } from '../sim/tipos.ts';
import { enMano, NOMBRE_ARTICULO, conCalidad, conCantidad, icono, kilos, mayuscula, mensaje, pesoBulto, reales } from './paneles-comun.ts';
import { botonFiado, cuantoFia, mostrador } from './paneles-etapa6.ts';
import { botonEnsena } from './elegir-etapa7.ts';
import { hayVacuna, opcionesFaena } from './paneles-etapa5.ts';
import { invitar } from './paneles-gente.ts';
import type { Estado, Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;

/** El aviso de que algo ya no está: un solo botón y afuera. */
const seFue = (titulo: string, texto: string): Panel => ({ titulo, parrafos: [{ texto }], lista: [], pie: [{ id: 'cerrar', rotulo: 'Está bien' }], cerrar: true });

// ---------- El caballo ----------

/** El tuyo, o nada: con los ajenos y los baguales no hay panel. */
export const miCaballo = (m: Mundo, id: number): Caballo | undefined => {
  const c = elCaballo(m, id);
  return c?.dueno === 'mio' ? c : undefined;
};
export const tituloCaballo = (c: Caballo): string => mayuscula(nombreCaballo(c));

export const mansedumbreEnPalabras = (c: Caballo): 'bagual' | 'redomón' | 'manso' =>
  (c.mansedumbre < CABALLO.domado ? 'bagual' : c.mansedumbre < 100 ? 'redomón' : 'manso');
export const aireEnPalabras = (aire: number): string => (aire < CABALLO.minimoAire ? 'sin aliento' : aire < 60 ? 'agitado' : 'entero');
export const fondoEnPalabras = (fondo: number): string =>
  (fondo <= 0 ? 'rendido' : fondo <= CABALLO.cansado ? 'cansado' : fondo < 60 ? 'algo cansado' : 'descansado');
export const ligerezaEnPalabras = (l: number): string => (l < 0.96 ? 'lerdo' : l < 1.04 ? 'parejo' : 'ligero');

export function caballo(m: Mundo, e: De<'caballo'>): Panel {
  const c = miCaballo(m, e.caballo);
  if (!c) return seFue('El caballo', 'Ese caballo ya no está.');
  const titulo = tituloCaballo(c);
  if (e.soltando) return {
    titulo,
    parrafos: [{ texto: `¿Soltar a ${nombreCaballo(c)}? Se va y no vuelve.`, tono: 'alerta' }, ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'soltar-si', rotulo: 'Sí, soltarlo', destacado: true }], cerrar: true,
  };
  const lejos = dist(c.pos, m.jugador.pos) > CABALLO.montar * 2;
  return e.vista === 'carga' ? carga(m, e, c, lejos) : ficha(m, e, c, lejos);
}

function ficha(m: Mundo, e: De<'caballo'>, c: Caballo, lejos: boolean): Panel {
  const arriba = c.estado === 'montado';
  const peso = pesoDe(c.carga);
  const hayRecado = m.jugador.bolsa.some((b) => b.articulo === 'recado');
  const parrafos: Parrafo[] = [
    { texto: `${mayuscula(PELAJES[c.pelaje]!)}, ${mansedumbreEnPalabras(c)} y ${ligerezaEnPalabras(c.ligereza)}.` },
    { texto: `Aire: ${aireEnPalabras(c.aire)}. Fondo: ${fondoEnPalabras(c.fondo)}.`, tono: c.fondo <= CABALLO.cansado ? 'alerta' : 'tenue' },
    { texto: c.recado ? `Con recado${c.alforjas ? ' y alforjas' : ''}. Carga: ${kilos(peso)} de ${kilosCaballo(c)} kg.` : 'En pelo: sin recado no lleva carga.', tono: 'tenue' },
  ];
  if (c.robado) parrafos.push({ texto: 'Es robado: la partida lo puede reconocer.', tono: 'alerta' });
  // Lo que no se puede, explicado. De a una cosa, para que entre en pantallas chicas.
  const porque = lejos ? 'Está lejos: arrimate.' : arriba ? 'Para soltarlo o dejarlo, bajate.'
    : !c.recado && !hayRecado ? 'No tenés recado: se consigue en la pulpería.' : c.carga.length ? 'Con carga no se desensilla ni se suelta.'
      : c.recado ? 'Para soltarlo, primero desensillá.' : '';
  if (porque) parrafos.push({ texto: porque, tono: 'tenue' });
  const puede = (si: boolean): boolean => !lejos && si;
  const pie: Opcion[] = [
    c.estado === 'sigue' ? { id: 'quedarse', rotulo: 'Que se quede', activo: puede(!arriba) } : { id: 'seguir', rotulo: 'Que te siga', activo: puede(!arriba) },
    c.recado ? { id: 'desensillar', rotulo: 'Desensillar', activo: puede(!c.carga.length) } : { id: 'ensillar', rotulo: 'Ensillar', activo: puede(hayRecado) },
    { id: 'carga', rotulo: 'Carga', activo: puede(c.recado) },
    ...(c.alforjas ? [{ id: 'sinAlforjas', rotulo: 'Sacar alforjas', activo: puede(true) }]
      : m.jugador.bolsa.some((b) => b.articulo === 'alforjas') ? [{ id: 'alforjas', rotulo: 'Poner alforjas', activo: puede(c.recado) }] : []),
    { id: 'nombre', rotulo: 'Poner nombre', activo: puede(true) },
    { id: 'soltar', rotulo: 'Soltar', activo: puede(!arriba && !c.recado && !c.carga.length) },
  ];
  return { titulo: tituloCaballo(c), parrafos: [...parrafos, ...mensaje(e.mensaje)], lista: [], pie, cerrar: true };
}

function carga(m: Mundo, e: De<'caballo'>, c: Caballo, lejos: boolean): Panel {
  const cargar = e.lado === 'cargar';
  const peso = pesoDe(c.carga);
  // El recado va puesto, no cargado.
  const lista: Opcion[] = (cargar ? m.jugador.bolsa : c.carga).map((b, i) => ({ b, i })).filter(({ b }) => !cargar || b.articulo !== 'recado')
    .map(({ b, i }) => ({
      id: `${cargar ? 'c' : 'd'}:${i}`, icono: icono(b, m.minuto), rotulo: conCantidad(b),
      detalle: conCalidad(b.articulo) ? `${Math.round(b.calidad * 100)}% · ${pesoBulto(b)}` : pesoBulto(b),
      activo: !lejos && (!cargar || c.recado),
    }));
  const aviso = lejos ? 'Está lejos: arrimate.' : cargar && !c.recado ? 'Sin recado no lleva carga.'
    : lista.length ? '' : cargar ? 'No llevás nada para cargar.' : 'El caballo no lleva nada.';
  return {
    titulo: tituloCaballo(c),
    parrafos: [
      { texto: `${cargar ? 'Cargar' : 'Bajar'}. Lleva ${kilos(peso)} de ${kilosCaballo(c)} kg.`, tono: peso > kilosCaballo(c) ? 'alerta' : 'tenue' },
      ...(aviso ? [{ texto: aviso }] : []),
      ...mensaje(e.mensaje),
    ],
    lista,
    pie: [{ id: 'lado', rotulo: cargar ? 'Bajar cosas' : 'Cargar cosas' }, { id: 'volver', rotulo: 'Volver' }],
    cerrar: true,
  };
}

export function bautizarCaballo(m: Mundo, e: De<'bautizarCaballo'>): Panel {
  const c = miCaballo(m, e.caballo);
  if (!c) return seFue('El caballo', 'Ese caballo ya no está.');
  return {
    titulo: `Tu ${PELAJES[c.pelaje]!}`,
    parrafos: [{ texto: '¿Cómo se va a llamar? Escribilo y apretá Enter.' }, ...mensaje(e.mensaje)],
    campo: e.nombre, lista: [],
    pie: [{ id: 'nombrar', rotulo: 'Así se llama', destacado: true, activo: !!limpiarNombre(e.nombre) }, { id: 'despues', rotulo: 'Después' }],
    cerrar: true,
  };
}

// ---------- La gente de los sitios ----------

export const forastero = (m: Mundo, quien: string) => m.gente.find((g) => g.quien === quien);
/** Qué se puede hacer con esa persona hoy. */
export function hayTratos(t: ReturnType<typeof tratosDe>): { vender: boolean; comprar: boolean; caballos: boolean } {
  return { vender: t.compra.length > 0, comprar: t.venta.length > 0, caballos: t.cambio !== null || t.caballo !== null || t.compraCaballos.length > 0 };
}
/** El que la gente te va a cambiar: el más cansado de los tuyos que esté ahí (igual que en sim/gente.ts). */
const elQueSeCambia = (m: Mundo, g: { pos: { x: number; y: number } }): Caballo | undefined =>
  m.caballos.filter((c) => c.dueno === 'mio' && c.estado !== 'montado' && dist(c.pos, g.pos) <= PAISANOS.caballo).sort((a, b) => a.fondo - b.fondo)[0];

export function gente(m: Mundo, e: De<'gente'>): Panel {
  const p = conLaGente(m, e);
  return e.paginas || e.vista === 'charla' ? conHabla(m, { tipo: 'sitio', id: e.quien }, p) : p;
}
function conLaGente(m: Mundo, e: De<'gente'>): Panel {
  const g = forastero(m, e.quien);
  if (!g) return seFue('Gente', 'Ya no está acá.');
  const titulo = `${g.nombre}, ${nombreOficio(g.oficio).toLowerCase()}`;
  if (e.paginas) {
    const hay = e.pagina < e.paginas.length - 1;
    return {
      titulo,
      parrafos: [{ texto: e.paginas[e.pagina] ?? '' }, ...(e.paginas.length > 1 ? [{ texto: `${e.pagina + 1} de ${e.paginas.length}`, tono: 'tenue' as const }] : [])],
      lista: [], pie: [{ id: 'seguir', rotulo: hay ? 'Seguir' : 'Está bien' }], cerrar: true,
    };
  }
  const t = tratosDe(m, e.quien);
  if (e.vista === 'charla') {
    const hay = hayTratos(t);
    const pie: Opcion[] = [];
    if (hay.vender) pie.push({ id: 'ver-vender', rotulo: 'Vender' });
    if (hay.comprar) pie.push({ id: 'ver-comprar', rotulo: 'Comprar' });
    if (hay.caballos) pie.push({ id: 'ver-caballos', rotulo: 'Caballos' });
    if (hayVacuna(m, e.quien)) pie.push({ id: 'vacuna', rotulo: 'Vacunarme', destacado: true });
    if (g.oficio === 'pulpero') pie.push(...mostrador(m, e.quien));
    pie.push(...botonesCiudad(m, g), ...botonesCabildo(m, g), ...botonesBandos(m, g), ...botonesCampana(m, e.quien), ...invitar(m, e.quien), ...botonEnsena(m, e.quien), { id: 'chau', rotulo: 'Chau' });
    return {
      titulo,
      parrafos: [{ texto: e.mensaje || saludoDe(m, e.quien) }],
      lista: [...opcionesFaena(m, e.quien), ...temasDe(m, e.quien).map((q) => ({ id: `t:${q.id}`, rotulo: q.pregunta, tenue: m.sabidos.includes(`${e.quien}/${q.id}`) }))],
      pie, cerrar: true,
    };
  }
  const volver: Opcion = { id: 'volver', rotulo: 'Volver' };
  const fiado = e.vista === 'comprar' && g.oficio === 'pulpero' && !!e.fiado;
  const tenes: Parrafo = fiado ? cuantoFia(m, e.quien) : { texto: enMano(m), tono: 'tenue' };
  let lista: Opcion[] = [];
  let vacio = '';
  const avisos: Parrafo[] = [];
  if (e.vista === 'vender') {
    lista = t.compra.flatMap((q) => {
      const b = m.jugador.bolsa[q.bulto];
      // Se vende de a uno: el precio es por pieza.
      return b ? [{ id: `v:${q.bulto}`, icono: icono(b, m.minuto), rotulo: conCantidad(b), detalle: `${reales(q.precio)}${b.cantidad > 1 ? ' c/u' : ''}${conCalidad(b.articulo) ? ` · ${Math.round(b.calidad * 100)}%` : ''}` }] : [];
    });
    vacio = 'No llevás nada que le interese.';
  } else if (e.vista === 'comprar') {
    // A la libreta solo va lo que tiene precio de lista, y a ese precio.
    const deLista: Partial<Record<Articulo, number>> = PRECIOS.venta;
    const alcanza = fiado ? credito(m, e.quien) : m.jugador.plata;
    lista = t.venta.flatMap((q) => {
      const precio = fiado ? deLista[q.articulo] : q.precio;
      return precio === undefined ? [] : [{ id: `c:${q.articulo}`, icono: `item-${q.articulo}`, rotulo: NOMBRE_ARTICULO[q.articulo], detalle: reales(precio), tenue: precio > alcanza }];
    });
    vacio = 'No tiene nada para venderte.';
  } else {
    const venta = e.vendiendo === undefined ? undefined : t.compraCaballos.find((q) => q.caballo === e.vendiendo);
    const vendido = venta && miCaballo(m, venta.caballo);
    if (venta && vendido) return {
      titulo,
      parrafos: [{ texto: `¿Vender ${nombreCaballo(vendido)} por ${reales(venta.precio)}?`, tono: 'alerta' }, ...mensaje(e.mensaje)],
      lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'vender-si', rotulo: 'Sí, vender', destacado: true }], cerrar: true,
    };
    const cambia = elQueSeCambia(m, g);
    if (t.cambio !== null) {
      // En los toldos (0 reales) se paga con una damajuana. Por un caballo robado piden el doble.
      const precio = t.cambio * (cambia?.robado ? 2 : 1);
      lista.push({
        id: 'cambiar', rotulo: cambia ? `Cambiar ${nombreCaballo(cambia)}` : 'Cambiar de caballo', detalle: precio ? reales(precio) : 'una damajuana',
        tenue: !cambia || (precio ? precio > m.jugador.plata : !m.jugador.bolsa.some((b) => b.articulo === 'damajuana')),
      });
    }
    if (t.caballo) lista.push({ id: 'comprar-caballo', rotulo: `Comprar un ${PELAJES[t.caballo.pelaje] ?? 'caballo'}`, detalle: reales(t.caballo.precio), tenue: t.caballo.precio > m.jugador.plata });
    let atado = false;
    for (const q of t.compraCaballos) {
      const c = miCaballo(m, q.caballo);
      if (!c) continue;
      const puesto = c.recado || c.carga.length > 0;
      atado ||= puesto;
      lista.push({ id: `vc:${q.caballo}`, rotulo: `Vender ${nombreCaballo(c)}`, detalle: reales(q.precio), activo: !puesto });
    }
    if (atado) avisos.push({ texto: 'Para venderlo, sacale la carga y el recado.', tono: 'tenue' });
    vacio = 'Hoy no hay trato por caballos.';
  }
  return {
    titulo,
    parrafos: [tenes, ...(lista.length ? avisos : [{ texto: vacio }]), ...mensaje(e.mensaje)],
    lista, pie: [...(e.vista === 'comprar' && g.oficio === 'pulpero' ? botonFiado(m, e.quien, fiado) : []), volver], cerrar: true,
  };
}

// ---------- Los cruces del camino ----------

/** Lo que se ve del que viene o está parado con vos, o null si ya no hay a quién atender. */
export const elCruce = (m: Mundo): ReturnType<typeof vistaCruce> => (m.cruce?.estado === 'viene' || m.cruce?.estado === 'espera' ? vistaCruce(m) : null);
/** En el título entran unas cuarenta letras: si es más largo, el cargo baja al texto. */
const LARGO_TITULO = 40;

export function cruce(m: Mundo, e: De<'cruce'>): Panel {
  const p = enElCamino(m, e);
  return m.cruce ? conHabla(m, { tipo: 'cruce', id: `${m.cruce.clase}:${m.cruce.nombre}` }, p) : p;
}
function enElCamino(m: Mundo, e: De<'cruce'>): Panel {
  const v = elCruce(m);
  if (!v) return seFue('En el camino', e.mensaje || 'Ya siguió su camino.');
  const coma = v.titulo.length > LARGO_TITULO ? v.titulo.indexOf(', ') : -1;
  // La simulación a veces avisa por cartel lo mismo que ya cuenta el texto: no se repite.
  const dicho = v.parrafos.reduce((s, texto) => s.replace(texto, ''), e.mensaje).trim();
  return {
    titulo: coma < 0 ? v.titulo : v.titulo.slice(0, coma),
    parrafos: [
      ...(coma < 0 ? [] : [{ texto: mayuscula(v.titulo.slice(coma + 2)), tono: 'tenue' as const }]),
      ...v.parrafos.map((texto): Parrafo => ({ texto })), ...mensaje(dicho),
    ],
    lista: v.opciones.map((o) => ({ id: `q:${o.que}${o.articulo ? `:${o.articulo}` : ''}`, rotulo: o.rotulo, ...(o.articulo ? { icono: `item-${o.articulo}` } : {}) })),
    pie: [], cerrar: true,
  };
}
