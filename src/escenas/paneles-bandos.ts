/** Los paneles de los bandos. Sin Phaser. */
import { enemigosDe, losDe, nombreBando, nombreMio, porQueNoJurar, porQueNoLevantar, representa, seFia, vigentes, NOMBRE_DIVISA } from '../sim/bandos.ts';
import { lugarDe, ofertaDe, racionesEn, recibe } from '../sim/bandos-encargos.ts';
import { rancho } from '../sim/casas.ts';
import { causaDe, opinaDe } from '../sim/charla-bandos.ts';
import { cuanto, haciaDonde, nombreOficio } from '../sim/charla-pais.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import { ENCARGO } from '../sim/numeros-bandos.ts';
import { MESES, fechaDe } from '../sim/tiempo.ts';
import type { Forastero, Mundo } from '../sim/tipos.ts';
import type { Encargo, EstadoBando } from '../sim/tipos-bandos.ts';
import { mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };
const fin = (minuto: number): string => { const f = fechaDe(minuto); return `fin de ${MESES[f.mes]!} de ${f.anio}`; };
const persona = (quien: string): string => {
  const q = lugarDe(quien)!;
  return `${q.nombre}, ${nombreOficio(q.sitio.gente[Number(quien.split(':')[1])]!.oficio).toLowerCase()}`;
};
function pide(e: Encargo): string {
  switch (e.clase) {
    case 'parte': return `Llevar un parte a ${persona(e.destino)}, en ${lugarDe(e.destino)!.sitio.nombre}`;
    case 'caballos': return e.cuanto === 1 ? 'Conseguir un caballo, sin recado' : `Conseguir ${e.cuanto} caballos, sin recado`;
    case 'cueros': return `Juntar ${e.cuanto} cueros`;
    case 'viveres': return `Juntar ${e.cuanto} raciones de charque, galleta, pan o queso`;
    case 'esconder': return `Esconder a uno en tu rancho ${ENCARGO.esconder.dias} meses, y darle de comer`;
  }
}
/** El encargo en curso: qué, a quién, dónde y hasta cuándo. */
function enCurso(m: Mundo, e: Encargo): string {
  const partes = [`${pide(e)}.`];
  if (e.clase === 'parte') {
    const s = lugarDe(e.destino)!.sitio;
    partes.push(`Queda para el ${haciaDonde(m.jugador.pos, s.pos)}, ${cuanto(m.jugador.pos, s.pos)}.`);
  } else if (e.clase === 'esconder') {
    const casa = rancho(m);
    partes.push(`Está en tu rancho. Raciones que tiene: ${casa ? racionesEn(m, casa) : 0}.`);
  } else partes.push(`Van ${e.entregado} de ${e.cuanto}. Entregáselo a ${persona(e.dador)}, en ${lugarDe(e.dador)!.sitio.nombre}, o a otro de los suyos.`);
  partes.push(`Hasta ${fin(e.plazo)}.`);
  return partes.join(' ');
}
const tratoDicho = (n: number): string => (n <= -30 ? 'te tienen entre ojos' : n < 0 ? 'te miran torcido' : n < 8 ? 'no te conocen' : n < 20 ? 'te ubican' : 'te tienen aprecio');

/** El panel con quien se está hablando. */
function causa(m: Mundo, e: EstadoBando, g: Forastero): Panel {
  const q = representa(m, g);
  const parrafos: Parrafo[] = [];
  const pie: Opcion[] = [];
  const titulo = q ? `${g.nombre}, de ${losDe(q, m.minuto)}`.replace('de el ', 'del ') : g.nombre;
  if (q) {
    parrafos.push({ texto: causaDe(q, g, m.minuto) });
    const falta = porQueNoJurar(m, q, g.sitio);
    if (!falta) {
      const mio = m.bandos.mio;
      parrafos.push({ texto: '«Ya te conocemos. ¿Jurás con nosotros?»' });
      if (mio) parrafos.push({ texto: `Si jurás, dejás a los tuyos: ${nombreMio(m)}. Te lo van a cobrar.`, tono: 'alerta' });
      pie.push({ id: 'jurar', rotulo: 'Jurar', destacado: true }, { id: 'negar', rotulo: 'No, gracias' });
    } else if (m.bandos.mio?.cual !== q) parrafos.push({ texto: falta, tono: 'tenue' });
  } else parrafos.push({ texto: '«¿Traés algo para mí?»' });
  const curso = m.bandos.encargo;
  if (curso && recibe(m, g)) pie.push({ id: 'entregar', rotulo: 'Entregar', destacado: true });
  const oferta = ofertaDe(m, g);
  if (oferta) {
    parrafos.push({ texto: `Encargo: ${pide(oferta)}. Hasta ${fin(oferta.plazo)}. Pagan ${reales(oferta.paga)}.`, tono: 'tenue' });
    pie.push({ id: 'tomar', rotulo: 'Lo tomo' });
  }
  return { titulo, cara: { aspecto: g.aspecto }, retrato: true, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista: [], pie: [...pie, VOLVER], cerrar: true };
}

function levantar(e: EstadoBando): Panel {
  return {
    titulo: 'Tu propio bando', cerrar: true,
    parrafos: [{ texto: 'Nombre y divisa. Escribí el nombre.' }, ...mensaje(e.mensaje)],
    campo: e.nombre ?? '',
    lista: [],
    // Con un renglón para escribir no entra una lista: la divisa se va pasando con un botón.
    pie: [{ id: 'color', rotulo: `Divisa: ${NOMBRE_DIVISA[e.divisa ?? 0]!.toLowerCase()}` }, { id: 'nombrar', rotulo: 'Levantarlo', destacado: true, activo: !!limpiarNombre(e.nombre ?? '') }, VOLVER],
  };
}

function propio(m: Mundo, e: EstadoBando): Panel {
  const b = m.bandos;
  const mio = b.mio;
  const parrafos: Parrafo[] = [];
  if (!mio) parrafos.push({ texto: fechaDe(m.minuto).anio < 1810 ? 'Está el Rey, y los que andan por la suya. Todavía no hay mucho bando que jurar.' : 'No juraste con nadie. Cuando te conozcan, te van a proponer algo.' });
  else {
    const contra = mio.cual === 'propio' ? [] : enemigosDe(mio.cual, m.minuto).map((x) => losDe(x, m.minuto));
    const cinta = mio.cual === 'propio' ? ` Divisa ${NOMBRE_DIVISA[mio.divisa]!.toLowerCase()}.` : '';
    parrafos.push({ texto: `${mio.cual === 'propio' ? 'Es el tuyo' : 'Juraste'}, desde ${MESES[fechaDe(mio.desde).mes]!} de ${fechaDe(mio.desde).anio}.${cinta}${contra.length ? ` Enfrente: ${contra.join(', ')}.` : ''}` });
    if (!seFia(m)) parrafos.push({ texto: 'Todavía no te creen del todo.', tono: 'tenue' });
  }
  if (b.encargo) parrafos.push({ texto: enCurso(m, b.encargo), tono: 'tenue' });
  const pie: Opcion[] = [];
  if (mio?.cual !== 'propio') pie.push({ id: 'levantar', rotulo: 'Levantar el tuyo', tenue: porQueNoLevantar(m) !== null });
  if (mio) pie.push({ id: 'dejar', rotulo: 'Dejarlo' });
  if (b.encargo) pie.push({ id: 'soltar', rotulo: 'Soltar encargo' });
  return {
    titulo: mio ? nombreMio(m) : 'Los bandos', cerrar: true, parrafos: [...parrafos, ...mensaje(e.mensaje)],
    lista: vigentes(m.minuto).map((x) => ({ id: `v:${x}`, rotulo: nombreBando(x, m.minuto), detalle: tratoDicho(b.trato[x]), activo: false, destacado: mio?.cual === x })),
    pie: [...pie, VOLVER],
  };
}

/** Lo que se suma al pie de la charla con esa persona. Los id empiezan con 'bandos-'. Uno solo, para no llenar la pantalla. */
export function botonesBandos(m: Mundo, g: Forastero): Opcion[] {
  if (recibe(m, g)) return [{ id: 'bandos-causa', rotulo: 'El encargo', destacado: true }];
  const q = representa(m, g);
  // Antes de las juntas, solo quien sirve al Rey habla de esto.
  if (q) return [{ id: 'bandos-causa', rotulo: q === 'realista' && fechaDe(m.minuto).anio < 1808 ? 'El Rey' : 'Los bandos' }];
  return opinaDe(g, m.minuto) ? [{ id: 'bandos-opina', rotulo: 'Los bandos' }] : [];
}

export function deBandos(m: Mundo, e: EstadoBando): Panel {
  if (e.vista === 'levantar') return levantar(e);
  if (e.vista === 'dejar' || e.vista === 'soltar') {
    const dejar = e.vista === 'dejar';
    return {
      titulo: dejar ? 'Dejar el bando' : 'Soltar el encargo', cerrar: true, lista: [],
      parrafos: [{ texto: dejar ? `¿Dejás a los tuyos: ${nombreMio(m)}? No se olvidan, y en el pago se habla.` : '¿Lo dejás sin hacer? Algo se pierde.', tono: 'alerta' }, ...mensaje(e.mensaje)],
      pie: [{ id: 'volver', rotulo: 'No, volver' }, { id: `${e.vista}-si`, rotulo: 'Sí', destacado: true }],
    };
  }
  if (e.quien === undefined) return propio(m, e);
  const g = m.gente.find((x) => x.quien === e.quien);
  if (!g) return { titulo: 'Los bandos', cerrar: true, lista: [], parrafos: [{ texto: e.mensaje || 'Ya no está acá.' }], pie: [VOLVER] };
  if (e.vista === 'opina') return { titulo: g.nombre, cara: { aspecto: g.aspecto }, retrato: true, cerrar: true, lista: [], pie: [VOLVER], parrafos: [{ texto: opinaDe(g, m.minuto) ?? '«De eso no hablo.»' }, ...mensaje(e.mensaje)] };
  return causa(m, e, g);
}
