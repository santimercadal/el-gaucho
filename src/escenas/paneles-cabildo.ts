/** Los paneles del Cabildo y del calabozo. Sin Phaser. */
import type { Aspecto } from '../arte/personaje.ts';
import { papelDe } from '../sim/cabildo-papeles.ts';
import { EL_ARMA, armaALaVista } from '../sim/cabildo.ts';
import { amigoQueHabla, chanceDeFuga, esDeNoche, hayLeva, precioSalida, yaProbo } from '../sim/cabildo-preso.ts';
import {
  atiendeAlcalde, atiendeEscribano, conAudiencia, faltaPara, multaEnGuardia, pasquinesDe, patron, pidioHoy, precioCausa, presencia, puedeClavar, puedeDenunciar, sabeLetras,
} from '../sim/cabildo.ts';
import { MOTIVO, enCelda, rotuloPasquin } from '../sim/charla-cabildo.ts';
import { nombreOficio, persona, semillaDe, type Origen } from '../sim/charla-pais.ts';
import { Autoridad, autoridad, llamaCiudad, nombreCiudad, tratoCiudad } from '../sim/ciudad-despues.ts';
import { AUDIENCIA, LETRADO, PAPEL, PASQUIN } from '../sim/numeros-cabildo.ts';
import { MINUTOS_DIA } from '../sim/tiempo.ts';
import type { Forastero, Mundo } from '../sim/tipos.ts';
import { CLASES_PAPEL, type Celda, type ClasePapel, type EstadoCabildo } from '../sim/tipos-cabildo.ts';
import { enMano, NOMBRE_ARTICULO, mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends EstadoCabildo['tipo']> = Extract<EstadoCabildo, { tipo: T }>;
const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };

const BOTON: Partial<Record<Forastero['oficio'], Opcion>> = {
  alcalde: { id: 'cabildo-alcalde', rotulo: 'Audiencia' }, escribano: { id: 'cabildo-escribano', rotulo: 'Papeles' }, letrado: { id: 'cabildo-letrado', rotulo: 'Consultar' },
  oficial: { id: 'cabildo-guardia', rotulo: 'Por los papeles' }, soldado: { id: 'cabildo-guardia', rotulo: 'Por los papeles' },
};
/** Lo que se suma al pie de la charla con esa persona. Los id empiezan con 'cabildo-'. */
export const botonesCabildo = (_m: Mundo, g: Forastero): Opcion[] => (BOTON[g.oficio] ? [BOTON[g.oficio]!] : []);

const tenue = (texto: string): Parrafo => ({ texto, tono: 'tenue' });
const tenes = (m: Mundo): Parrafo => tenue(enMano(m));
const caro = (m: Mundo, n: number): boolean => m.jugador.plata < n;
const meses = (n: number): string => (n <= 1 ? 'Te queda un mes.' : `Te quedan ${n} meses.`);

const PAPEL_ROTULO: Record<ClasePapel, string> = { papeleta: 'Papeleta de conchabo', titulo: 'Título de tu tierra', carta: 'Carta de recomendación' };

function escribano(m: Mundo, e: De<'cabildo'>): Panel {
  const abierto = atiendeEscribano(m);
  const lista: Opcion[] = CLASES_PAPEL.flatMap((c) => [false, true].map((falso): Opcion => {
    const precio = falso ? PAPEL[c].falso : PAPEL[c].buena;
    const lo = papelDe(m, c);
    return {
      id: `papel:${c}${falso ? ':falsa' : ''}`, rotulo: falso ? `${PAPEL_ROTULO[c]}, falso` : PAPEL_ROTULO[c],
      detalle: lo === (falso ? 'falsa' : 'buena') ? 'ya está' : reales(precio), activo: abierto, tenue: faltaPara(m, c, falso) !== null || caro(m, precio),
    };
  }));
  if (sabeLetras(m)) lista.push({ id: 'pasquin', rotulo: 'Escribir un pasquín', detalle: reales(PASQUIN.papel), activo: abierto });
  const p = patron(m);
  return {
    titulo: 'La escribanía', cerrar: true, lista, pie: [VOLVER],
    parrafos: [
      { texto: abierto ? '«¿De ley, o de los que parecen?»' : 'Cerrado. Atiende de día.' },
      tenue(p ? `Firmaría como patrón ${p}.` : 'Para la papeleta de ley hace falta un patrón que te quiera.'),
      tenes(m), ...mensaje(e.mensaje),
    ],
  };
}

function alcalde(m: Mundo, e: De<'cabildo'>): Panel {
  const base = { titulo: `${llamaCiudad('alcalde')}, ${nombreOficio('alcalde')}`, cerrar: true };
  const debe: Parrafo[] = m.cabildo.multa ? [tenue(`Debés ${reales(m.cabildo.multa)} de multa.`)] : [];
  if (conAudiencia(m)) {
    const lista: Opcion[] = [];
    if (m.cabildo.multa) lista.push({ id: 'multa', rotulo: 'Pagar la multa', detalle: reales(m.cabildo.multa), tenue: caro(m, m.cabildo.multa) });
    if (m.buscado) lista.push({ id: 'causa', rotulo: 'Pedir que levanten la causa', detalle: reales(precioCausa(m)), tenue: caro(m, precioCausa(m)) });
    if (Object.keys(m.falta).length) lista.push({ id: 'denuncia:robo', rotulo: 'Denunciar un robo' });
    lista.push({ id: 'denuncia:contrabando', rotulo: 'Denunciar contrabando', detalle: `te dan ${reales(AUDIENCIA.denuncia.premio)}`, tenue: !puedeDenunciar(m) });
    return { ...base, lista, pie: [VOLVER], parrafos: [{ texto: '«Diga.»' }, tenes(m), ...mensaje(e.mensaje)] };
  }
  const abierto = atiendeAlcalde(m) && !pidioHoy(m);
  const arma = armaALaVista(m), facon = !!arma;
  const vas = presencia(m, facon) >= AUDIENCIA.pide ? 'Como vas, te reciben.' : facon && presencia(m, false) >= AUDIENCIA.pide ? `Con ${EL_ARMA[arma!]} encima no te van a recibir.` : 'Así como vas, no te reciben. Ayuda la ropa seca, una carta o el letrado.';
  return {
    ...base, lista: [],
    parrafos: [{ texto: !atiendeAlcalde(m) ? `${Autoridad()} da audiencia de mañana.` : pidioHoy(m) ? 'Hoy ya no te recibe.' : 'El portero te mira de arriba abajo.' }, ...(abierto ? [tenue(vas)] : []), ...debe, ...mensaje(e.mensaje)],
    pie: [
      ...(abierto ? [{ id: facon ? 'entrar:armado' : 'entrar:sin', rotulo: facon ? 'Entrar armado' : 'Pedir audiencia' }] : []),
      ...(abierto && facon ? [{ id: 'entrar:sin', rotulo: `Dejar ${EL_ARMA[arma!]} y entrar` }] : []), VOLVER,
    ],
  };
}

function letrado(m: Mundo, e: De<'cabildo'>): Panel {
  const c = m.cabildo;
  const lista: Opcion[] = [];
  const ya = c.presentado > m.minuto;
  lista.push({ id: 'presentar:plata', rotulo: `Que te presente a${autoridad().slice(1)}`, detalle: ya ? 'ya está' : reales(LETRADO.presentar), activo: !ya, tenue: caro(m, LETRADO.presentar) });
  if (c.favor === null) lista.push({ id: 'presentar:favor', rotulo: 'Que te presente, a cambio de un favor', activo: !ya });
  else {
    const [a, n] = LETRADO.favores[c.favor]!;
    lista.push({ id: 'favor', rotulo: 'Cumplir el favor', detalle: `${n} de ${NOMBRE_ARTICULO[a].toLowerCase()}` });
  }
  if (!sabeLetras(m)) lista.push({ id: 'letras', rotulo: 'Aprender letras', detalle: reales(LETRADO.leccion), tenue: caro(m, LETRADO.leccion) });
  lista.push({ id: 'pasquin', rotulo: 'Escribir un pasquín', detalle: sabeLetras(m) ? reales(PASQUIN.papel) : reales(LETRADO.escribir) });
  return {
    titulo: nombreCiudad('letrado'), cerrar: true, lista, pie: [VOLVER],
    parrafos: [{ texto: '«Cuénteme. Lo que no me cuente lo voy a saber igual, pero más caro.»' }, tenes(m), ...mensaje(e.mensaje)],
  };
}

function guardia(m: Mundo, e: De<'cabildo'>): Panel {
  const c = m.cabildo;
  const papel = papelDe(m, 'papeleta');
  const debe = multaEnGuardia(m);
  return {
    titulo: 'La guardia', cerrar: true, lista: [],
    parrafos: [
      { texto: m.buscado >= 60 ? '«A vos te andan buscando. No te hagas el distraído.»' : m.buscado >= 20 ? '«Algo tuyo se anda diciendo.»' : '«En el libro no figurás. Seguí así.»' },
      tenue(c.multa ? `Multa sin pagar: ${reales(c.multa)}. Acá se paga con recargo.` : 'No debés multas.'),
      tenue(papel ? 'Llevás papeleta.' : 'No llevás papeleta: en el campo eso es andar de vago.'),
      ...mensaje(e.mensaje),
    ],
    pie: [...(c.multa ? [{ id: 'multa-guardia', rotulo: `Pagar ${reales(debe)}`, tenue: caro(m, debe) }] : []), VOLVER],
  };
}

function pasquin(m: Mundo, e: De<'cabildo'>): Panel {
  const conLetrado = e.quien !== undefined && m.gente.some((g) => g.quien === e.quien && g.oficio === 'letrado');
  const solo = sabeLetras(m);
  const precio = solo || !conLetrado ? PASQUIN.papel : LETRADO.escribir;
  return {
    titulo: 'Un pasquín', cerrar: true, pie: [VOLVER],
    lista: pasquinesDe(m.minuto).map((p) => ({ id: `p:${p}:${solo || !conLetrado ? 'solo' : 'letrado'}`, rotulo: rotuloPasquin(p), detalle: reales(precio), destacado: m.cabildo.pasquin === p, tenue: caro(m, precio) })),
    parrafos: [{ texto: '¿Qué va a decir el papel?' }, tenue('Se clava de noche en la plaza. Si te ven, calabozo.'), ...mensaje(e.mensaje)],
  };
}

function plaza(m: Mundo, e: De<'cabildo'>): Panel {
  const hay = puedeClavar(m) && m.cabildo.pasquin;
  return {
    titulo: 'La plaza', cerrar: true, lista: [],
    parrafos: hay
      ? [{ texto: `Llevás un pasquín: ${rotuloPasquin(hay).toLowerCase()}.` }, tenue(m.jugador.agachado ? 'Agachado se te ve menos.' : 'Así parado te pueden ver. Agachado, menos.'), ...mensaje(e.mensaje)]
      : [{ texto: e.mensaje || 'No hay nada que hacer acá.' }],
    pie: hay ? [{ id: 'clavar', rotulo: 'Clavarlo' }, { id: 'dejar', rotulo: 'Ahora no' }] : [{ id: 'dejar', rotulo: 'Está bien' }],
  };
}

const ORIGEN: Record<Celda, Origen> = { gaucho: 'criollo', charrua: 'charrua', portugues: 'portugues', liberto: 'africano', bachiller: 'canario' };
export const aspectoDeCelda = (c: Celda): Aspecto => persona(semillaDe(`celda:${c}`), ORIGEN[c], false).aspecto;

function preso(m: Mundo, e: De<'preso'>): Panel {
  const p = m.cabildo.preso;
  if (!p) return { titulo: 'En la calle', parrafos: [{ texto: e.mensaje || 'Ya estás afuera.' }], lista: [], pie: [{ id: 'salir', rotulo: 'Salir' }], cerrar: true };
  const q = enCelda(p.celda);
  if (e.vista === 'charla') return {
    titulo: q.nombre, retrato: true, cara: { aspecto: aspectoDeCelda(p.celda) }, cerrar: false, lista: [],
    parrafos: [tenue(q.quien[0]!.toUpperCase() + q.quien.slice(1) + '.'), { texto: e.mensaje || (p.charlas ? q.charla[(p.charlas - 1) % q.charla.length]! : q.llega) }],
    pie: [{ id: 'conversar', rotulo: 'Conversar' }, ...(p.aprendio ? [] : [{ id: 'aprender', rotulo: 'Que te enseñe', tenue: !p.charlas }]), VOLVER],
  };
  if (e.vista === 'letrado') return {
    titulo: 'El letrado', cerrar: false,
    parrafos: [{ texto: p.letrado ? 'Ya presentó el escrito.' : `Mandás llamar a${tratoCiudad('letrado').slice(1)}. Tarda medio mes en contestar.` }, tenes(m), ...mensaje(e.mensaje)],
    lista: p.letrado ? [] : [
      { id: 'defensa:plata', rotulo: 'Pagarle', detalle: reales(LETRADO.defensa), tenue: caro(m, LETRADO.defensa) },
      { id: 'defensa:favor', rotulo: 'Deberle un favor', activo: m.cabildo.favor === null },
    ],
    pie: [VOLVER],
  };
  const a = amigoQueHabla(m);
  const noche = esDeNoche(m.minuto);
  const sale = precioSalida(m);
  return {
    titulo: 'Calabozo del Cabildo', cerrar: false,
    parrafos: [
      { texto: `${MOTIVO[p.por]} ${meses(Math.ceil((p.hasta - m.minuto) / MINUTOS_DIA))}` },
      tenue(`Con vos: ${q.nombre}, ${q.quien}. ${noche ? 'Es de noche.' : 'Es de día.'}`),
      ...mensaje(e.mensaje),
    ],
    lista: [
      { id: 'pagar', rotulo: 'Pagar la multa', detalle: reales(sale), tenue: caro(m, sale) },
      { id: 'cumplir', rotulo: 'Cumplir la condena' },
      { id: 'amigo', rotulo: 'Que hable un amigo', detalle: p.amigo ? 'ya habló' : a ? a.nombre : 'nadie', tenue: p.amigo || !a },
      { id: 'ver-letrado', rotulo: 'El letrado', detalle: p.letrado ? 'ya presentó' : undefined, tenue: p.letrado },
      { id: 'leva', rotulo: 'Ofrecerte a la leva', activo: hayLeva(m) },
      { id: 'fugarse', rotulo: 'Escapar', detalle: !noche ? 'de noche' : yaProbo(m) ? 'hoy no' : chanceDeFuga(m) >= 0.55 ? 'se puede' : 'bravo', tenue: !noche || yaProbo(m) },
    ],
    pie: [{ id: 'ver-charla', rotulo: 'Charlar' }, { id: 'esperar', rotulo: 'Esperar la noche' }, { id: 'menu', rotulo: 'Menú' }],
  };
}

export function deCabildo(m: Mundo, e: EstadoCabildo): Panel {
  if (e.tipo === 'preso') return preso(m, e);
  switch (e.vista) {
    case 'escribano': return escribano(m, e);
    case 'alcalde': return alcalde(m, e);
    case 'letrado': return letrado(m, e);
    case 'guardia': return guardia(m, e);
    case 'pasquin': return pasquin(m, e);
    default: return plaza(m, e);
  }
}
