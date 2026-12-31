/** Qué hace cada botón de los paneles de la pulpería. Sin Phaser. */
import { aMano, pulperoCerca } from '../sim/deudas.ts';
import { seNiega } from '../sim/mesa.ts';
import { elParroquiano, mesaCerca, nombreCon } from '../sim/parroquia.ts';
import type { Apuesta, Golpe, Mundo, Pedido, Trago } from '../sim/tipos.ts';
import { CERRAR, NO, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';
import { CUPO, apuestaDe, estanEn, marcados, poner, puestas, seArma } from './paneles-etapa6.ts';
import { proponerle } from './elegir-gente.ts';
import type { Estado } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;

/** Los botones del mostrador en la charla del pulpero. */
export function alMostrador(id: string, con: string): Respuesta | null {
  if (id === 'tragos') return panel({ tipo: 'tragos', con, fiado: false, mensaje: '' }, true);
  return id === 'libreta' ? panel({ tipo: 'libreta', mensaje: '' }, true) : null;
}
/** De vuelta a la charla con ese pulpero; si no está, afuera. */
function alPulpero(m: Mundo, con: string | undefined): Respuesta {
  if (con === 'pulpero') return panel({ tipo: 'charla', quien: 'pulpero', paginas: null, pagina: 0, mensaje: '' }, true);
  return con && m.gente.some((g) => g.quien === con) ? panel({ tipo: 'gente', quien: con, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, true) : CERRAR;
}

export function deTragos(m: Mundo, e: De<'tragos'>, id: string): Respuesta | null {
  const [clase, dato] = id.split(':');
  if (id === 'volver') return alPulpero(m, e.con);
  if (id === 'fiado') return panel({ ...e, fiado: !e.fiado, mensaje: '' });
  if (clase !== 'tr') return null;
  return pedir({ tipo: 'trago', que: dato as Trago, fiado: e.fiado }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho, 'Salud.') }));
}

/** El pago de una deuda, sea en la libreta o frente a quien la cobra. */
const pagar = (con: string, que: 'plata' | 'mitad' | 'trabajo' | 'nada' | number, luego: (ok: boolean, dicho: string) => Respuesta): Respuesta => pedir({ tipo: 'pagarDeuda', con, que }, luego);

export function deLibreta(m: Mundo, e: De<'libreta'>, id: string): Respuesta | null {
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  const d = m.deudas.find((q) => q.con === e.con);
  if (id === 'volver') {
    if (e.trasMesa !== undefined && !e.pagando) return e.trasMesa ? panel(mesaNueva(e.trasMesa), true) : CERRAR;
    if (e.pagando) return panel({ ...e, pagando: false, mensaje: '' }, true);
    if (!d) return alPulpero(m, pulperoCerca(m)?.con);
    return panel({ tipo: 'libreta', mensaje: '' }, true);
  }
  if (clase === 'd') return panel({ tipo: 'libreta', con: dato, mensaje: '' }, true);
  if (clase === 'h') {
    const mesa = mesaCerca(m, 120);
    return mesa && aMano(m, dato)
      ? panel({ ...mesaNueva(mesa.id), paso: 'quien', quien: dato }, true)
      : panel({ ...e, mensaje: `${nombreCon(dato)} no está acá. Se cobra en la mesa, de frente.` });
  }
  if (!d) return null;
  if (id === 'cosas') return panel({ ...e, pagando: true, mensaje: '' }, true);
  const luego = (ok: boolean, dicho: string): Respuesta => {
    const mensaje = queDecir(ok, dicho);
    const sigue = m.deudas.some((q) => q.con === d.con);
    return panel(sigue ? { ...e, confirma: false, mensaje } : { tipo: 'libreta', mensaje, trasMesa: e.trasMesa }, !sigue);
  };
  if (id === 'nada' || id === 'no') return panel({ ...e, confirma: id === 'nada', mensaje: '' }, true);
  if (id === 'negarse') return pagar(d.con, 'nada', luego);
  if (id === 'plata' || id === 'mitad' || id === 'trabajo') return pagar(d.con, id, luego);
  return clase === 'b' ? pagar(d.con, Number(dato), luego) : null;
}

export function deCobrador(m: Mundo, e: De<'cobrador'>, id: string): Respuesta | null {
  const c = m.cobrador;
  if (!c || c.estado === 'seVa') return CERRAR;
  const [clase, dato] = id.split(':');
  if (id === 'cosas') return panel({ ...e, vista: 'cosas', mensaje: '' }, true);
  if (id === 'volver') return panel({ ...e, vista: 'habla', mensaje: '' }, true);
  // Si se armó la podrida, este panel sobra.
  const luego = (ok: boolean, dicho: string): Respuesta => (m.pinas ? CERRAR : panel({ tipo: 'cobrador', vista: 'habla', mensaje: queDecir(ok, dicho) }, true));
  if (id === 'plata') return pagar(c.con, 'plata', luego);
  if (clase === 'b') return pagar(c.con, Number(dato), luego);
  return id === 'plazo' || id === 'mentir' || id === 'pelear' ? pedir({ tipo: 'cobrador', que: id }, luego) : null;
}

export function dePinas(e: De<'pinas'>, id: string): Respuesta | null {
  const [clase, dato] = id.split(':');
  if (clase !== 'g') return null;
  return pedir({ tipo: 'pina', que: dato as Golpe | 'correr' }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho) }));
}

/** La mesa recién arrimada. */
export const mesaNueva = (lugar: string): De<'mesa'> => ({ tipo: 'mesa', lugar, paso: 'juego', juego: null, con: [], hasta: 30, pagina: 0, mensaje: '' });

export function deMesa(m: Mundo, e: De<'mesa'>, id: string): Respuesta | null {
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  const inicio = (): Respuesta => panel({ ...mesaNueva(e.lugar), hasta: e.hasta }, true);
  const decir = (mensaje: string): Respuesta => panel({ ...e, mensaje });
  switch (e.paso) {
    case 'juego': {
      if (id === 'volver') return CERRAR;
      if (id === 'reglas') return panel({ ...e, paso: 'reglas', juego: null, pagina: 0, mensaje: '' }, true);
      if (id === 'convidar') return pedir({ tipo: 'convidar' }, (ok, dicho) => decir(queDecir(ok, dicho, 'Salud.')));
      if (clase === 'p') return panel({ ...e, paso: 'quien', quien: dato, confirma: false, mensaje: '' }, true);
      if (clase !== 'j') return null;
      if (!estanEn(m, e.lugar).length) return decir('No hay con quién.');
      return panel({ ...e, paso: 'con', juego: dato as De<'mesa'>['juego'], con: [], mensaje: '' }, true);
    }
    case 'con': {
      if (id === 'volver' || !e.juego) return inicio();
      const con = marcados(m, e);
      if (id === 'apostar') return seArma(e.juego, con.length) ? panel({ ...e, paso: 'apuesta', con, pone: [], mensaje: '' }, true) : decir('Así no se arma la mesa.');
      if (clase !== 'c') return null;
      if (con.includes(dato)) return panel({ ...e, con: con.filter((x) => x !== dato), mensaje: '' });
      const no = seNiega(m, dato, 2);
      if (no) return decir(`${nombreCon(dato)}: ${no.charAt(0).toLowerCase()}${no.slice(1)}`);
      return con.length >= CUPO[e.juego] ? decir('No entra nadie más.') : panel({ ...e, con: [...con, dato], mensaje: '' });
    }
    case 'apuesta': {
      if (id === 'volver' || !e.juego) return panel({ ...e, paso: 'con', mensaje: '' }, true);
      if (id === 'hasta') return panel({ ...e, hasta: e.hasta === 30 ? 40 : 30, mensaje: '' });
      const con = marcados(m, e);
      const q = puestas(m, e.juego, con).find((x) => x.id === id);
      if (id !== 'jugar' && clase !== 'ap') return null;
      if (id !== 'jugar' && !q) return decir(NO);
      if (q && e.juego !== 'taba') return panel({ ...e, pone: poner(e.pone ?? [], q), mensaje: '' });
      const apuesta: Apuesta | null = q ? { clase: 'plata', cuanto: Number(dato.split(':')[1]) } : apuestaDe(m, e.pone ?? [], con);
      if (!apuesta) return decir('Poné algo arriba de la mesa.');
      const pedido: Pedido = { tipo: 'sentarse', juego: e.juego, con, apuesta, ...(e.juego === 'truco' ? { hasta: e.hasta } : {}) };
      return pedir(pedido, (ok, dicho) => (ok ? CERRAR : decir(dicho || NO)));
    }
    case 'reglas': {
      if (id === 'volver') return inicio();
      if (clase === 'j') return panel({ ...e, juego: dato as De<'mesa'>['juego'], pagina: 0 }, true);
      if (id === 'sigue') return panel({ ...e, pagina: e.pagina + 1 });
      return id === 'antes' ? panel({ ...e, pagina: Math.max(0, e.pagina - 1) }) : null;
    }
    case 'quien': {
      if (id === 'volver') return inicio();
      if (id === 'no') return panel({ ...e, confirma: false, mensaje: '' }, true);
      if (id === 'saldar') return panel({ tipo: 'libreta', con: e.quien, mensaje: '', trasMesa: e.lugar }, true);
      const quien = e.quien;
      if (id === 'proponer' && quien) return proponerle(quien, (dicho) => panel({ ...e, mensaje: dicho }));
      if (!quien || !elParroquiano(quien)) return inicio();
      if (id === 'pelear') return panel({ ...e, confirma: true, mensaje: '' }, true);
      const que = id === 'pelear-si' ? 'pelear' : id === 'cobrar' || id === 'perdonar' ? id : null;
      return que ? pedir({ tipo: 'deudor', quien, que }, (ok, dicho) => (m.pinas ? CERRAR : panel({ ...e, confirma: false, mensaje: queDecir(ok, dicho) }, true))) : null;
    }
  }
}
