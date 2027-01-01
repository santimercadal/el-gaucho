/** Los paneles del rancho y del oficio: construir, montones, obras, perro, visita, pelea, marca y regalos. Sin Phaser. */
import { frasePelea, fraseVisita, nombreDe } from '../sim/charla.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import { peso } from '../sim/mundo.ts';
import { CUERO, DESGASTE, PASOS, RECETAS, loQuePide } from '../sim/numeros.ts';
import { DESGASTA, daLaZona, falta } from '../sim/obras.ts';
import { tiene, tieneCuchillo, tieneFilo } from '../sim/bolsa.ts';
import { alcanzaPara, ingredientes, pideDe, pideFilo } from '../sim/manos.ts';
import { DE_DONDE, QUE_ES } from './para-que.ts';
import { MINUTOS_DIA } from '../sim/tiempo.ts';
import { elHogar } from '../sim/vivo.ts';
import { CLASES_OBRA, MANERAS_RANCHO, type Articulo, type ClaseObra, type Manera, type Mundo, type Obra, type Receta } from '../sim/tipos.ts';
import { PARED_DE, NOMBRE_OBRA, laObra } from './mundo-vista.ts';
import { rotuloMate } from './paneles-mate.ts';
import { enMano, NOMBRE_ARTICULO, conCalidad, conCantidad, esCueroFresco, icono, kilos, mayuscula, mensaje, pesoBulto, reales } from './paneles-comun.ts';
import type { Estado, Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;

export const PARA: Record<ClaseObra, string> = {
  enramada: 'Techo sin paredes: reparo del sol y la lluvia.',
  rancho: 'Tu casa: techo y lugar para los muebles.',
  fogon: 'Fuego propio para asar y secarte.',
  pozo: 'Agua a mano, lejos del arroyo.',
  corral: 'Tus vacas que queden adentro no se van.',
  estaqueadero: 'Para secar un cuero al sol.',
  noque: 'Para curtir cueros secos y sacar suela.',
  parral: 'Se planta y da uva a los tres años.',
  catre: 'Va en el rancho: descansás mucho mejor.',
  arcon: 'Va en el rancho: guarda tus cosas.',
  estante: 'Va en el rancho: más lugar para guardar.',
  mesa: 'Va en el rancho: comer al lado alimenta más.',
  percha: 'Va en el rancho: la ropa seca el doble.',
};

/** Qué tiene de bueno y de malo cada manera de hacer el rancho. */
const COMO: Record<Manera, string> = {
  quincha: 'Se hace en cualquier lado, con madera y barro.',
  terron: 'Panes de pasto cortados ahí mismo: poca madera, más trabajo, y se gasta antes.',
  piedra: 'Solo en la sierra. Es la que menos madera pide y la que más dura, pero lleva mucho trabajo.',
};
const llevas = (m: Mundo, a: Articulo): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === a ? b.cantidad : 0), 0);

export function construir(m: Mundo, e: De<'construir'>): Panel {
  const cuesta = (clase: ClaseObra, manera?: Manera): [Articulo, number][] => Object.entries(loQuePide({ clase, manera }).cuesta) as [Articulo, number][];
  const agua = loQuePide({ clase: e.elegida, manera: e.manera }).agua;
  const materiales = cuesta(e.elegida, e.manera).map(([a, n]) => `${NOMBRE_ARTICULO[a]} ${llevas(m, a)}/${n}`);
  if (agua) materiales.push(`Agua ${m.jugador.chifle}/${agua} tragos`);
  return {
    titulo: 'Construir',
    parrafos: [
      { texto: e.elegida === 'rancho' ? `Rancho de ${PARED_DE[e.manera ?? 'quincha']}. ${COMO[e.manera ?? 'quincha']}` : `${mayuscula(NOMBRE_OBRA[e.elegida][1])}. ${PARA[e.elegida]}` },
      { texto: `Tenés/pide: ${materiales.join(' · ')}`, tono: 'tenue' },
    ],
    lista: CLASES_OBRA.flatMap((c) => (c === 'rancho' ? MANERAS_RANCHO : [undefined]).map((manera) => {
      const da = !manera || daLaZona(manera, m.jugador.pos), alcanza = cuesta(c, manera).every(([a, n]) => llevas(m, a) >= n);
      return { id: manera && manera !== 'quincha' ? `r:${manera}` : `o:${c}`, rotulo: manera ? `Rancho de ${PARED_DE[manera]}` : mayuscula(NOMBRE_OBRA[c][1]),
        detalle: !da ? 'acá no hay de eso' : alcanza ? 'tenés todo' : 'te falta', tenue: !da || !alcanza };
    })),
    pie: [{ id: 'colocar', rotulo: 'Elegir el lugar', destacado: true }, { id: 'ver-bolsa', rotulo: 'Ver la bolsa' }],
    cerrar: true, elegida: e.manera && e.manera !== 'quincha' ? `r:${e.manera}` : `o:${e.elegida}`,
  };
}

const TITULO_MONTON = { suelo: 'En el suelo', pila: 'Pila de cueros', escondite: 'Escondite', arcon: 'Tu arcón', estante: 'El estante' } as const;

export function monton(m: Mundo, e: De<'monton'>): Panel {
  const q = m.montones.find((o) => o.id === e.monton);
  const sacar = e.lado === 'sacar';
  const bolsa = sacar ? (q?.bolsa ?? []) : m.jugador.bolsa;
  const plata = sacar ? (q?.plata ?? 0) : m.jugador.plata;
  const pre = sacar ? 's' : 'd';
  const lista: Opcion[] = bolsa.map((b, i) => ({
    id: `${pre}:${i}`, icono: icono(b, m.minuto), rotulo: conCantidad(b),
    detalle: conCalidad(b.articulo) ? `${Math.round(b.calidad * 100)}% · ${pesoBulto(b)}` : pesoBulto(b),
  }));
  if (plata) lista.push({ id: `${pre}:plata`, icono: 'item-plata', rotulo: 'Plata', detalle: reales(plata) });
  const pie: Opcion[] = [];
  if (sacar && lista.length) pie.push({ id: 'todo', rotulo: 'Sacar todo' });
  // En lo ajeno no se deja nada.
  if (!q?.casa) pie.push({ id: 'lado', rotulo: sacar ? 'Dejar cosas' : 'Sacar cosas' });
  if (q?.clase === 'pila') pie.push({ id: 'airear', rotulo: 'Airear' });
  const carga = peso(m);
  const vacio = sacar ? 'No hay nada.' : 'No llevás nada para dejar.';
  return {
    titulo: q?.casa ? 'Arcón ajeno' : TITULO_MONTON[q?.clase ?? 'suelo'],
    parrafos: [
      { texto: `${sacar ? 'Sacar' : 'Dejar'}. Cargás ${kilos(carga)}${carga > PASOS.pesoLibre ? ' (te frena)' : ''}.`, tono: carga > PASOS.pesoLibre ? 'alerta' : 'tenue' },
      ...(lista.length ? [] : [{ texto: vacio }]),
      ...mensaje(e.mensaje),
    ],
    lista, pie, cerrar: true,
  };
}

const listaFalta = (o: Obra): string =>
  Object.entries(falta(o)).filter(([, n]) => n! > 0).map(([a, n]) => `${NOMBRE_ARTICULO[a as Articulo]} ${n}`).join(' · ');

export function obra(m: Mundo, e: De<'obra'>): Panel {
  const o = m.obras.find((q) => q.id === e.obra);
  if (!o) return { titulo: 'La obra', parrafos: [{ texto: 'Ya no está.' }], lista: [], pie: [{ id: 'cerrar', rotulo: 'Está bien' }], cerrar: true };
  const titulo = mayuscula(NOMBRE_OBRA[o.clase][1]);
  if (e.vista === 'desarmar') return {
    titulo,
    parrafos: [{ texto: `¿Desarmar ${laObra(o.clase)}? Recuperás la mitad de los materiales.`, tono: 'alerta' }, ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'desarmar-si', rotulo: 'Sí, desarmar', destacado: true }], cerrar: true,
  };
  const parrafos: Parrafo[] = [];
  const lista: Opcion[] = [];
  const pie: Opcion[] = [];
  const cueros = (sirve: (a: Articulo) => boolean): void => {
    m.jugador.bolsa.forEach((b, i) => {
      if (sirve(b.articulo)) lista.push({ id: `cu:${i}`, icono: icono(b, m.minuto), rotulo: `Poner ${conCantidad(b).toLowerCase()}`, detalle: `${Math.round(b.calidad * 100)}%` });
    });
  };
  if (o.avance < 1) {
    const faltan = listaFalta(o);
    const agua = loQuePide(o).agua;
    parrafos.push(faltan ? { texto: `Falta: ${faltan}.` }
      : { texto: `Están los materiales. Mantené la acción al lado para levantar ${laObra(o.clase)} (${Math.round(o.avance * 100)}%).` });
    if (agua) parrafos.push({ texto: `El barro pide ${agua} tragos en el chifle. Tenés ${m.jugador.chifle}.`, tono: m.jugador.chifle < agua && o.avance === 0 ? 'alerta' : 'tenue' });
    if (faltan) pie.push({ id: 'poner', rotulo: 'Poner materiales', destacado: true });
    else pie.push({ id: 'llamar', rotulo: 'Llamar gente' });
  } else {
    const gotea = o.estado < DESGASTE.gotea && (o.clase === 'rancho' || o.clase === 'enramada');
    if (DESGASTA.includes(o.clase)) parrafos.push({ texto: `Estado: ${Math.round(o.estado)}%${gotea ? '. El techo gotea' : ''}.`, tono: gotea ? 'alerta' : 'tenue' });
    switch (o.clase) {
      case 'rancho':
        if (o === elHogar(m)) {
          parrafos.push({ texto: `Vivís acá. Es de ${PARED_DE[o.manera ?? 'quincha']}.` }, { texto: 'El baile es desde las 19, con el fogón prendido cerca, vino y carne asada.' });
          pie.push({ id: 'baile', rotulo: 'Hacer un baile' }, { id: 'fabricar', rotulo: 'Fabricar' });
        } else {
          parrafos.push({ texto: `Es tuyo y es de ${PARED_DE[o.manera ?? 'quincha']}, pero vivís en otro. Si te mudás viene tu gente; lo guardado allá queda allá.` });
          pie.push({ id: 'mudarse', rotulo: 'Vivir acá', destacado: true }, { id: 'fabricar', rotulo: 'Fabricar' });
        }
        break;
      case 'fogon': {
        const horas = Math.max(0, Math.ceil((o.hasta - m.minuto) / 60));
        parrafos.push({ texto: horas ? `Prendido: tiene leña para ${horas} ${horas === 1 ? 'hora' : 'horas'}.` : 'Apagado.' });
        if (rotuloMate(m)) pie.push({ id: 'matear', rotulo: rotuloMate(m), destacado: true });
        pie.push({ id: 'lena', rotulo: 'Echar leña' });
        break;
      }
      case 'estaqueadero':
        if (!o.cueros.length) {
          cueros(esCueroFresco);
          parrafos.push({ texto: lista.length ? 'Las estacas están libres.' : 'Las estacas están libres. No llevás cuero fresco.' });
        } else {
          parrafos.push({ texto: o.sol >= CUERO.sol ? 'El cuero está seco.' : `El cuero se seca: ${Math.floor((o.sol / CUERO.sol) * 100)}% del sol que necesita.` });
          pie.push({ id: 'sacar-cueros', rotulo: 'Sacar el cuero' });
        }
        break;
      case 'noque': {
        const n = o.cueros.length;
        const lleva = m.minuto - o.desde;
        const dias = Math.max(0, Math.floor(lleva / MINUTOS_DIA));
        const texto = !n ? 'Entran cuatro cueros secos, cada uno con una corteza y un trago de agua.'
          : lleva < CUERO.curte ? `Curtiendo ${n} de ${CUERO.noque}, hace ${dias} ${dias === 1 ? 'día' : 'días'}. A los tres está la suela; a los nueve se pasa.`
          : lleva < CUERO.pasa ? 'La suela está lista. Sacala antes de los nueve días, que se pasa.'
          : 'Se pasó: la suela vale la mitad.';
        parrafos.push({ texto, ...(n && lleva >= CUERO.pasa ? { tono: 'alerta' as const } : {}) });
        cueros((a) => a === 'cueroSeco' || a === 'cueroSecoMarcado');
        if (o.cueros.length) pie.push({ id: 'sacar-cueros', rotulo: lleva >= CUERO.curte ? 'Sacar la suela' : 'Sacar los cueros' });
        break;
      }
      case 'corral':
        parrafos.push({ texto: m.marca ? 'Para marcar: una vaca enlazada acá adentro y un fogón prendido cerca.' : 'Dibujá tu marca para poder marcar vacas acá.' });
        pie.push({ id: 'marca', rotulo: 'Tu marca' });
        break;
      case 'arcon':
      case 'estante':
        pie.push({ id: 'abrir', rotulo: 'Ver lo guardado', destacado: true });
        break;
      default:
        parrafos.push({ texto: PARA[o.clase] });
    }
  }
  pie.push({ id: 'desarmar', rotulo: 'Desarmar' });
  return { titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true };
}

export function perro(m: Mundo, e: De<'perro'>): Panel {
  const p = m.perro;
  const dias = Math.max(0, Math.floor((m.minuto - p.comio) / MINUTOS_DIA));
  return {
    titulo: p.nombre || 'Tu perro',
    parrafos: [
      { texto: p.estado === 'queda' ? 'Está esperando acá.' : 'Anda con vos.' },
      { texto: dias < 1 ? 'Comió hace poco.' : `Hace ${dias} ${dias === 1 ? 'día' : 'días'} que no come. Come carne tuya.`, tono: dias >= 3 ? 'alerta' : 'tenue' },
      ...mensaje(e.mensaje),
    ],
    lista: [],
    pie: [p.estado === 'queda' ? { id: 'seguir', rotulo: 'Que te siga' } : { id: 'quedarse', rotulo: 'Que se quede' }, { id: 'nombre', rotulo: 'Cambiar el nombre' }],
    cerrar: true,
  };
}

export function bautizar(_m: Mundo, e: De<'bautizar'>): Panel {
  return {
    titulo: 'Tu perro',
    parrafos: [{ texto: '¿Cómo se va a llamar? Escribilo y apretá Enter.' }, ...mensaje(e.mensaje)],
    campo: e.nombre, lista: [],
    pie: [{ id: 'nombrar', rotulo: 'Así se llama', destacado: true, activo: !!limpiarNombre(e.nombre) }, { id: 'despues', rotulo: 'Después' }],
    cerrar: true,
  };
}

export function visita(m: Mundo, e: De<'visita'>): Panel {
  return {
    titulo: 'El hombre del papel',
    parrafos: [{ texto: fraseVisita(m) }, { texto: `Pide ${reales(m.visita?.pide ?? 0)}. ${enMano(m)}`, tono: 'tenue' }, ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'pagar', rotulo: 'Pagarle' }, { id: 'hablar', rotulo: 'Hablarle' }, { id: 'negarse', rotulo: 'Decirle que no' }], cerrar: true,
  };
}

export function pelea(m: Mundo, e: De<'pelea'>): Panel {
  return {
    titulo: 'Se armó la pelea',
    parrafos: [...frasePelea(m).map((texto): Parrafo => ({ texto })), ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'separar', rotulo: 'Separarlos' }, { id: 'dejar', rotulo: 'Dejarlos' }], cerrar: true,
  };
}

export const LADO_MARCA = 11;
export function marca(_m: Mundo, e: De<'marca'>): Panel {
  return {
    titulo: 'Tu marca',
    parrafos: [{ texto: 'Pintá con el mouse, o con las flechas y E.', tono: 'tenue' }, ...mensaje(e.mensaje)],
    grilla: e.dibujo, lista: [],
    pie: [{ id: 'borrar', rotulo: 'Borrar' }, { id: 'guardar', rotulo: 'Guardar', destacado: true, activo: e.dibujo.some((f) => f !== 0) }],
    cerrar: true, elegida: 'g:5:5',
  };
}

export const NOMBRE_RECETA: Record<Receta, string> = {
  cuerda: 'Cuerda de paja', tientos: 'Cuerda de cuero', hachaPiedra: 'Hacha de piedra', lanza: 'Lanza', boleadoras: 'Boleadoras', velas: 'Velas',
  arco: 'Arco', flecha: 'Flechas', honda: 'Honda', caronero: 'Facón caronero', maleta: 'Maleta',
  lazo: 'Lazo', botas: 'Botas', charque: 'Charque', panuelo: 'Pañuelo', poncho: 'Poncho',
};
const ICONO_RECETA: Record<Receta, string> = {
  cuerda: 'item-cuerda', tientos: 'item-cuerda', hachaPiedra: 'item-hachaPiedra', lanza: 'item-lanza', boleadoras: 'item-boleadoras', velas: 'item-vela',
  arco: 'item-arco', flecha: 'item-flecha', honda: 'item-honda', caronero: 'item-caronero', maleta: 'item-maleta',
  lazo: 'item-lazo', botas: 'item-botas', charque: 'item-charque', panuelo: 'item-panuelo', poncho: 'item-poncho',
};
const TODAS = Object.keys(RECETAS) as Receta[];
/** La primera receta que lleva ese artículo. */
export const recetaCon = (a: Articulo): Receta | undefined => TODAS.find((r) => pideDe(r).some((p) => p.de.includes(a)));
/** La que se está mirando; sin elegir, la primera que se puede hacer. */
export const recetaElegida = (m: Mundo, e: De<'fabricar'>): Receta => e.elegida ?? TODAS.find((r) => alcanzaPara(m, r)) ?? 'hachaPiedra';
/** Las recetas en casilleros; en la ficha, cada ingrediente con lo que se lleva, y qué hacer si falta. */
export function fabricar(m: Mundo, e: De<'fabricar'>): Panel {
  const que = recetaElegida(m, e);
  const nombre = (de: readonly Articulo[]): string => de.map((a, i) => (i ? NOMBRE_ARTICULO[a].toLowerCase() : NOMBRE_ARTICULO[a])).join(' o ');
  const lleva = ingredientes(m, que);
  const pide = lleva.map((p) => ({ icono: `item-${p.de.find((a) => llevas(m, a)) ?? p.de[0]!}`, texto: `${nombre(p.de)}: ${Math.min(p.hay, 99)} de ${p.cuantos}`, falta: p.hay < p.cuantos }));
  const sinFilo = pideFilo(que) && !tieneFilo(m);
  if (pideFilo(que)) pide.push({ icono: tiene(m, 'facon') ? 'item-facon' : tiene(m, 'caronero') ? 'item-caronero' : 'item-piedra', texto: 'Facón o piedra, para cortar', falta: sinFilo });
  const falta = lleva.find((p) => p.hay < p.cuantos);
  const consejo = falta ? DE_DONDE[falta.de[0]!] : sinFilo ? DE_DONDE.piedra : undefined;
  return {
    titulo: 'Fabricar',
    parrafos: e.bien ? [{ texto: e.mensaje }] : mensaje(e.mensaje),
    lista: TODAS.map((r) => ({ id: `f:${r}`, icono: ICONO_RECETA[r], rotulo: NOMBRE_RECETA[r], detalle: alcanzaPara(m, r) ? 'se puede' : 'te falta', tenue: !alcanzaPara(m, r) })),
    pie: [{ id: 'hacer', rotulo: 'Hacer', activo: alcanzaPara(m, que), destacado: alcanzaPara(m, que), enFicha: true }, { id: 'ver-bolsa', rotulo: 'Bolsa (B)' }, { id: 'construir', rotulo: 'Construir (C)' }],
    cerrar: true, elegida: `f:${que}`, casillas: TODAS.length,
    ficha: { icono: ICONO_RECETA[que], titulo: NOMBRE_RECETA[que], textos: [{ texto: QUE_ES[que] }, ...(consejo ? [{ texto: consejo, tono: 'tenue' as const }] : [])], pide },
  };
}

export function regalo(m: Mundo, e: De<'regalo'>): Panel {
  // El facón no se regala por error: es lo que te deja carnear.
  const lista: Opcion[] = m.jugador.bolsa.map((b, i) => ({ id: `g:${i}`, icono: icono(b, m.minuto), rotulo: conCantidad(b) }))
    .filter((_, i) => m.jugador.bolsa[i]!.articulo !== 'facon');
  return {
    titulo: `Regalar a ${nombreDe(e.quien)}`,
    parrafos: [{ texto: lista.length ? 'Elegí qué le das.' : 'No tenés nada para regalar.' }, ...mensaje(e.mensaje)],
    lista, pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true,
  };
}

/** ¿Se le puede ofrecer algo que no tiene? Para apagar botones. */
export const tieneFacon = tieneCuchillo;
