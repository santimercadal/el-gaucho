/** Los paneles de la ciudad. Sin Phaser. */
import { multaEnGuardia, papeleta } from '../sim/cabildo.ts';
import { sitiada } from '../sim/bandos.ts';
import { arcon } from './paneles-ciudad-arcon.ts';
import { ASIENTO, DESTINO, TAMBORES_TEXTO, comentario, estadoJoao, historiaJoao, josefa, obra, quienCuida } from '../sim/charla-ciudad.ts';
import { comedias as teatro, llamaCiudad } from '../sim/ciudad-despues.ts';
import { otraGente, sinMuros } from '../sim/epoca.ts';
import { jaumeEnojado, precioJoao, faltaJoao } from '../sim/ciudad-joao.ts';
import { tienePaso, trancado } from '../sim/ciudad-porton.ts';
import { NOMBRE_FARDO, fardos, pila, porQueNoChanga, soldadoMira, valenFardos } from '../sim/ciudad-trabajo.ts';
import { asiento, cuartoPago, ganadoCon, invitado, mesesPagos, porQueNoFuncion, porQueNoTambores, precioCuarto } from '../sim/ciudad-vida.ts';
import { CASA, CHANGA, COMEDIAS, CONTRABANDO, GUARDIA, JOAO, TRAJE } from '../sim/numeros-ciudad.ts';
import { MINUTOS_DIA } from '../sim/tiempo.ts';
import { FARDOS, type ClaseChanga, type EstadoCiudad } from '../sim/tipos-ciudad.ts';
import type { Forastero, Mundo } from '../sim/tipos.ts';
import { mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends EstadoCiudad['tipo']> = Extract<EstadoCiudad, { tipo: T }>;
type Vista = De<'ciudad'>;

const VISTA_DE: Partial<Record<Forastero['oficio'], [vista: string, rotulo: string]>> = {
  patrona: ['alquiler', 'El cuarto'], escribano: ['casa', 'La casa'], capataz: ['bultos', 'Changa'], aguatero: ['agua', 'Changa'], farolero: ['faroles', 'Changa'],
  barraquero: ['barraca', 'La pila'], marinero: ['contrabando', 'Fardos'], tendera: ['tienda', 'Ropa'], comica: ['comedias', 'La función'], lavandera: ['joao', 'João'], letrado: ['letrado', 'João'],
};
const COLOCA: readonly Forastero['oficio'][] = ['pulpero', 'estanciera', 'puestero', 'posta', 'cacique'];

/** Lo que se suma al pie de la charla con esa persona. Los id empiezan con 'ciudad-'. */
export function botonesCiudad(m: Mundo, g: Forastero): Opcion[] {
  if (g.quien === 'joao') return [];
  if (g.sitio !== 'intramuros') return fardos(m) && COLOCA.includes(g.oficio) ? [{ id: 'ciudad-colocar', rotulo: 'Fardos', destacado: true }] : [];
  const q = VISTA_DE[g.oficio];
  if (!q) return [];
  const j = m.ciudad.joao;
  if (g.oficio === 'letrado' && (!j.sabe || j.fin || j.tasado)) return [];
  if (g.oficio === 'escribano' && m.ciudad.casa) return [];
  // La sobrina nieta de Jacinta no tiene a nadie que comprar.
  if (g.oficio === 'lavandera' && otraGente()) return [];
  return [{ id: `ciudad-${q[0]}`, rotulo: q[1] }];
}

const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };
const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const plata = (m: Mundo): Parrafo => p(`Tenés ${reales(m.jugador.plata)}.`, 'tenue');
const de = (e: Vista, titulo: string, parrafos: Parrafo[], lista: Opcion[] = [], pie: Opcion[] = [VOLVER]): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true });
/** Una opción apagada dice por qué en su detalle. */
const si = (id: string, rotulo: string, detalle: string, puede = true): Opcion => ({ id, rotulo, detalle, tenue: !puede });

function guardia(m: Mundo, e: De<'guardia'>): Panel {
  const lista: Opcion[] = [];
  let dicho: string;
  if (trancado(m)) dicho = sitiada(m.minuto) ? '«Sitio puesto. Para el campo no se abre.»' : '«Cerrado hasta las seis. Orden es orden.»';
  else if (tienePaso(m)) dicho = '«Pasá nomás.»';
  else {
    dicho = '«Alto. ¿Quién sos y a qué venís?»';
    const multa = m.cabildo.multa ? multaEnGuardia(m) : 0;
    if (multa) {
      dicho = '«Alto. Acá figura una multa a tu nombre.»';
      lista.push(si('multa', 'Pagar la multa', reales(multa), m.jugador.plata >= multa), si('labia', 'Convencerlo', ''));
    } else {
      if (papeleta(m)) lista.push(si('papel', 'Mostrar la papeleta', ''));
      lista.push(si('pagarPaso', 'Pagar para la vela', reales(GUARDIA.peaje), m.jugador.plata >= GUARDIA.peaje), si('labia', 'Convencerlo', ''));
    }
  }
  return { titulo: 'La guardia', parrafos: [p(dicho), ...mensaje(e.mensaje)], lista, pie: [{ id: 'vuelta', rotulo: 'Pegar la vuelta' }], cerrar: true };
}

function cuarto(m: Mundo, e: Vista): Panel {
  const c = m.ciudad;
  const titulo = c.casa ? 'Tu casa' : 'Tu cuarto';
  const adentro = `En el arcón: ${c.arcon.reduce((s, b) => s + b.cantidad, 0)} cosas y ${reales(c.guardada)}.`;
  if (e.vista === 'guardar' || e.vista === 'sacar') return arcon(m, e, titulo);
  if (!c.casa && !cuartoPago(m)) return de(e, titulo, [p(`El cuarto está vencido y con llave. ${llamaCiudad('patrona')} guarda tus cosas un mes.`, 'alerta')], [], []);
  return de(e, titulo, [p(adentro), ...(c.casa ? [] : [p(`Pago por ${mesesPagos(m)} ${mesesPagos(m) === 1 ? 'mes' : 'meses'}.`, 'tenue')])], [
    si('dormir', 'Dormir', 'bajo techo'), si('ver:guardar', 'Guardar cosas', ''), si('ver:sacar', 'Sacar cosas', ''),
    ...(c.traje ? [si('vestir', c.deCampo ? 'Ponerte la ropa de campo' : 'Vestirte de ciudad', '')] : []),
  ], []);
}

function alquiler(m: Mundo, e: Vista): Panel {
  const vencido = !!m.ciudad.cuarto && !cuartoPago(m);
  return de(e, 'El cuarto', [
    p(vencido ? '«Se le venció. Pague lo atrasado y le devuelvo la llave.»' : '«Cama, arcón y puerta con tranca. Por mes y adelantado.»'),
    plata(m),
    ...(cuartoPago(m) ? [p(`Pago por ${mesesPagos(m)} ${mesesPagos(m) === 1 ? 'mes' : 'meses'}.`, 'tenue')] : []),
  ], [1, 3].map((n) => si(`alquilar:${n}`, n === 1 ? 'Un mes' : 'Tres meses', reales(precioCuarto(m, n)), m.jugador.plata >= precioCuarto(m, n))));
}

function casa(m: Mundo, e: Vista): Panel {
  if (m.ciudad.casa) return de(e, 'La casa', [p('«La casa ya es suya. La puerta está al sur de la plaza.»')]);
  return de(e, 'La casa', [p('«Azotea chica, al sur de la plaza. Con cama y arcón. Escritura y todo.»'), plata(m)],
    [si('comprarCasa', 'Comprar la casa', reales(CASA.precio), m.jugador.plata >= CASA.precio)]);
}

function changa(m: Mundo, e: Vista, clase: ClaseChanga): Panel {
  const q = quienCuida[clase];
  const c = m.ciudad.changa;
  const lista: Opcion[] = [];
  if (c?.clase === clase) lista.push(si('dejarChanga', 'Dejarlo así', `${c.hecho} de ${c.total}`));
  else {
    const no = porQueNoChanga(m, clase);
    lista.push(si('changa', q.pide, reales(CHANGA[clase].paga), !no));
  }
  if (clase === 'agua' && ganadoCon(m, 'aguatero')) lista.push(...reyes(m, 'aguatero'));
  return de(e, q.titulo, [p(q.que)], lista);
}

/** La invitación a los tambores, y el día. */
function reyes(m: Mundo, quien: 'aguatero' | 'lavandera'): Opcion[] {
  if (!ganadoCon(m, quien)) return [];
  if (!invitado(m)) return [si('invitacion', '¿Y el día de Reyes?', '')];
  return [si('tambores', 'Ir a los tambores', porQueNoTambores(m) ? 'en enero' : 'hoy', !porQueNoTambores(m))];
}

function barraca(m: Mundo, e: Vista): Panel {
  if (jaumeEnojado(m)) return de(e, 'La barraca', [p('«Con usted no hago negocios. Sabe bien por qué.»')]);
  const q = pila(m);
  const parrafos = [p('«Compro la pila entera. Miro marca por marca.»'), p(q.cueros ? `Traés ${q.cueros} ${q.cueros === 1 ? 'cuero' : 'cueros'}${q.marcados ? `, ${q.marcados} con marca ajena` : ''}.` : 'No traés cueros.', 'tenue')];
  if (q.marcados && soldadoMira(m)) parrafos.push(p('Hay un soldado en la puerta, mirando.', 'alerta'));
  return de(e, 'La barraca', parrafos, q.cueros ? [si('barraca', 'Vender la pila', reales(q.paga))] : []);
}

function contrabando(m: Mundo, e: Vista): Panel {
  return de(e, 'Sin papeles', [p(`${llamaCiudad('marinero')}: «Good stuff, no stamp. ${sinMuros() ? 'Lo vende afuera y gana. Y ni portón hay. Lindo país.' : 'Lo compra afuera y gana. En el portón, cuidado.'}»`), p(`Llevás ${fardos(m)} de ${CONTRABANDO.tope} fardos. Tenés ${reales(m.jugador.plata)}.`, 'tenue')],
    FARDOS.map((k) => si(`fardo:${k}`, NOMBRE_FARDO[k], reales(CONTRABANDO.compra[k]), fardos(m) < CONTRABANDO.tope && m.jugador.plata >= CONTRABANDO.compra[k])));
}

function colocar(m: Mundo, e: Vista): Panel {
  return de(e, 'Sin sello', [p(fardos(m) ? '«¿Eso viene sin sello? Mejor. Te lo tomo todo.»' : 'No llevás fardos.')], fardos(m) ? [si('colocar', 'Vender los fardos', reales(valenFardos(m)))] : []);
}

function tienda(m: Mundo, e: Vista): Panel {
  const c = m.ciudad;
  return de(e, 'La tienda', [p(`${llamaCiudad('tendera')}: «Con esa ropa lo atienden en la vereda. Con esta, adentro.»`), plata(m)],
    [c.traje ? si('vestir', c.deCampo ? 'Ponerte la ropa de campo' : 'Vestirte de ciudad', '') : si('traje', 'Ropa de ciudad', reales(TRAJE.precio), m.jugador.plata >= TRAJE.precio)]);
}

function comedias(m: Mundo, e: Vista): Panel {
  const a = asiento(m);
  const visto = m.ciudad.funcion === Math.floor(m.minuto / MINUTOS_DIA);
  if (visto) return de(e, teatro(), [p(comentario(m)), p(josefa(m))]);
  return de(e, teatro(), [p(`Hoy dan ${obra(m)}.`), p(`Te toca ${ASIENTO[a].nombre}. ${ASIENTO[a].que}`, 'tenue'), ...(porQueNoFuncion(m) ? [p(porQueNoFuncion(m)!, 'tenue')] : [])],
    [si('funcion', 'Ver la función', reales(COMEDIAS.precio[a]), !porQueNoFuncion(m) && m.jugador.plata >= COMEDIAS.precio[a])]);
}

function joao(m: Mundo, e: Vista): Panel {
  const j = m.ciudad.joao;
  if (e.vista === 'tambores') return de(e, 'Día de Reyes', TAMBORES_TEXTO.map((t) => p(t)));
  if (j.fin) return de(e, 'João', [p(DESTINO[j.destino ?? 'puerto']), ...(j.fin === 'fuga' ? [p('Jacinta: «Me preguntan por él. No sé nada, y así va a quedar».', 'tenue')] : [])], reyes(m, 'lavandera'));
  if (!j.sabe) return de(e, 'Jacinta', [p('«Lavo para media ciudad. No me sobra el tiempo, pero pregunte.»')], [si('escuchar', '¿Para qué junta?', ''), ...reyes(m, 'lavandera')]);
  const falta = faltaJoao(m);
  const lista: Opcion[] = [
    ...JOAO.montos.filter((n) => n < falta).map((n) => si(`poner:${n}`, `Poner ${reales(n)}`, '', m.jugador.plata >= n)),
    ...(falta ? [si(`poner:${falta}`, 'Poner lo que falta', reales(falta), m.jugador.plata >= falta)] : [si('pagar', 'Que vaya con la plata', reales(precioJoao(m)))]),
    ...(j.quiere || j.huye ? [] : [si('fuga', 'Sacarlo de noche', 'preguntale a él')]),
    ...reyes(m, 'lavandera'),
  ];
  return de(e, 'João', [...(!j.puso && !j.quiere && !j.huye && !j.pleito && !j.subio ? [p(historiaJoao)] : []), p(`Juntados ${Math.floor(j.junta)} de ${precioJoao(m)} reales.`), p(estadoJoao(m), 'tenue')], j.huye ? [] : lista);
}

function letrado(m: Mundo, e: Vista): Panel {
  const j = m.ciudad.joao;
  if (!j.sabe) return de(e, 'El letrado', [p('«¿Pleito? Cuando tenga uno, venga.»')]);
  if (j.fin || j.tasado) return de(e, 'El letrado', [p('«Lo de João está resuelto en los papeles.»')]);
  return de(e, 'El letrado', [p('«El defensor puede pedir que un juez le ponga precio a su libertad. No la regala: la fija.»'), p(j.pleito ? 'Ya está presentado. Falta el fallo.' : `Don Jaume se va a ofender. Tenés ${reales(m.jugador.plata)}.`, 'tenue')],
    j.pleito ? [] : [si('pleito', 'Presentar el pedido', reales(JOAO.letrado), m.jugador.plata >= JOAO.letrado)]);
}

const VISTAS: Record<string, (m: Mundo, e: Vista) => Panel> = {
  cuarto, guardar: cuarto, sacar: cuarto, alquiler, casa, barraca, contrabando, colocar, tienda, comedias, joao, letrado, tambores: joao,
  bultos: (m, e) => changa(m, e, 'bultos'), agua: (m, e) => changa(m, e, 'agua'), faroles: (m, e) => changa(m, e, 'faroles'),
};

export function deCiudad(m: Mundo, e: EstadoCiudad): Panel {
  if (e.tipo === 'guardia') return guardia(m, e);
  return (VISTAS[e.vista] ?? cuarto)(m, e);
}
