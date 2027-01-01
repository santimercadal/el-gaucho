/** Pieza «tropa» de las campañas: el campamento, el enganche, las obligaciones, la licencia y la requisa. Contrato en docs/etapa-9.md. */
import { cartel, reales } from './avisos.ts';
import { dar } from './bolsa.ts';
import { losDe, vigente } from './bandos-base.ts';
import { tratarBando } from './bandos.ts';
import { batallaDelMes, laBatalla, ladoDe, type Campamento0 } from './campanas.ts';
import { anotarUtileria } from './campana-cajas.ts';
import { turna } from './charla-oficios.ts';
import { PARA_ROTULO, TAREA_DICHA, type Rol } from './charla-tropa.ts';
import { enBatalla } from './guerra.ts';
import { apuntarHecho } from './hechos.ts';
import { dist } from './lugares.ts';
import { TOPES } from './numeros.ts';
import { CAMPO, CARGA, CURA, ENGANCHE, ORDEN, REQUISA } from './numeros-tropa.ts';
import { MINUTOS_DIA, azar, fecha, mesDe } from './tiempo.ts';
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import { PLAZOS_ENGANCHE, TAREAS } from './tipos-tropa.ts';
import type { Mundo, Orden, Pedido } from './tipos.ts';
import { campoA, campoDe, cosasDe, genteDe, rolCerca } from './tropa-campo.ts';
import { cobrable, darLicencia, deLicencia, desertar, diaDe, enganchado, enganchar, faltar, licenciar, pagaDelMes } from './tropa-enganche.ts';
import { heredarTropa as heredarEstado } from './tropa-estado.ts';
import { correrRequisa, estaLaPartida, figurantesRequisa, puedeEsconder, responderRequisa } from './tropa-requisa.ts';
import { accionTarea, cursoDe, gestarTarea, intruso, moverTarea, soltarTarea } from './tropa-tareas.ts';
import { cambioEn } from './vivo.ts';

export { tropaNuevo, validarTropa } from './tropa-estado.ts';
export function heredarTropa(m: Mundo, sigue: boolean): void {
  soltarTarea(m);
  heredarEstado(m, sigue);
}

/** Cuánto va de la arriada al monte. */
const arriando = new WeakMap<Mundo, number>();

/** Lo que ofrece el botón, a pie o a caballo. */
export function accionTropa(m: Mundo): AccionCampana | null {
  if (m.muerte || m.cabildo.preso) return null;
  if (m.tropa.requisa) {
    if (puedeEsconder(m)) return { tipo: 'gesta', de: 'tropa', rotulo: 'Arrear al monte', avance: (arriando.get(m) ?? 0) / CARGA.segundos };
    if (estaLaPartida(m)) return { tipo: 'verCampana', de: 'tropa', vista: 'requisa', rotulo: 'Atender a la partida' };
  }
  const tarea = accionTarea(m);
  if (tarea) return tarea;
  const c = campoA(m, CAMPO.rx, CAMPO.ry);
  const rol = c && rolCerca(m, c);
  return rol ? { tipo: 'verCampana', de: 'tropa', vista: 'gente', dato: rol, rotulo: `Hablar ${PARA_ROTULO[rol]}` } : null;
}

/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export function gestarTropa(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  if (!puedeEsconder(m)) return gestarTarea(m, orden, nueva, dt);
  const t = orden.accion ? (arriando.get(m) ?? 0) + dt : 0;
  arriando.set(m, t);
  if (t < CARGA.segundos) return t > 0;
  arriando.delete(m);
  m.tropa.requisa!.escondidos = true;
  cartel(m, 'Los animales quedaron en el monte, sin un mugido. Por ahora.');
  return false;
}

/** El campamento cuyas cosas están puestas, para que frenen el paso. */
const puestos = new WeakMap<Mundo, Campamento0>();
export function moverTropa(m: Mundo, dt: number): void {
  const c = campoA(m, CAMPO.vista, CAMPO.vista);
  const antes = puestos.get(m);
  if ((c ?? undefined) !== antes) {
    anotarUtileria(m, 'tropa', c ? cosasDe(c) : []);
    if (antes) cambioEn(m, antes.pos, 320);
    if (c) { cambioEn(m, c.pos, 320); puestos.set(m, c); } else puestos.delete(m);
  }
  moverTarea(m, dt);
}

/** Lo que pide el tiempo a quien dio la palabra. */
function correrEnganche(m: Mundo, antes: number): void {
  const t = m.tropa;
  let e = t.enganche;
  if (!e) return;
  if (!vigente(e.bando, m.minuto)) { licenciar(m, 'Ya no hay a quién servir. Quedás libre.'); return; }
  if (m.cabildo.preso) { e.visto = m.minuto; e.orden = null; return; }
  if (e.licencia && e.licencia <= m.minuto) {
    e.licencia = 0;
    // Queda un mes para volver.
    e.visto = m.minuto - (ENGANCHE.ausencia - 1) * MINUTOS_DIA;
    cartel(m, 'Se te venció la licencia. Volvé al campamento.');
  }
  const hoy = diaDe(m.minuto);
  const campo = campoDe(m.minuto, e.bando);
  const presente = !!campo && dist(m.jugador.pos, campo.pos) <= CAMPO.presente;

  // La pelea: hay que presentarse.
  const q = batallaDelMes(m.minuto);
  const hayPelea = !!q && ladoDe(q, e.bando) !== null;
  if (e.batalla && e.batalla.id !== q?.id) {
    const { id, estuvo } = e.batalla;
    e.batalla = null;
    if (!estuvo && (laBatalla(id)?.mes ?? Infinity) < mesDe(m.minuto)) faltar(m);
  }
  e = t.enganche;
  if (!e) return;
  if (q && hayPelea && !deLicencia(m)) {
    const tarde = fecha(m).hora >= q.termina;
    if (!e.batalla) {
      e.batalla = { id: q.id, estuvo: tarde };
      if (!tarde) cartel(m, `Hay pelea en ${q.nombre}. Hay que presentarse.`);
    }
    if (!e.batalla.estuvo && (enBatalla(m) || dist(m.jugador.pos, q.pos) < 900)) e.batalla.estuvo = true;
    if (!e.batalla.estuvo && tarde) {
      e.batalla.estuvo = true;
      cartel(m, `La pelea de ${q.nombre} fue sin vos.`);
      faltar(m);
      return;
    }
    e.visto = m.minuto;
  }

  if (m.minuto >= e.hasta && !enBatalla(m)) {
    tratarBando(m, e.bando, ENGANCHE.cumplido);
    apuntarHecho(m, `Cumpliste tu tiempo con ${losDe(e.bando, m.minuto)}.`, true);
    licenciar(m, 'Cumpliste tu tiempo. Quedás libre, con la frente alta.');
    return;
  }

  if (hoy !== diaDe(antes)) {
    e.debe = Math.min(TOPES.plata, e.debe + pagaDelMes(m, e.bando));
    if ((hoy - diaDe(e.desde)) % ENGANCHE.cada === 0) {
      const r = azar(m);
      e.caja = r < ENGANCHE.sinCaja ? 0 : r < ENGANCHE.media ? 0.5 : 1;
      if (e.caja && presente) cartel(m, 'Llegó la caja de la paga. Arrimate a la mesa antes que se vacíe.');
    }
  }

  if (e.orden && m.minuto >= e.orden.plazo && !cursoDe(m)) {
    e.orden = null;
    cartel(m, 'No cumpliste la orden.');
    faltar(m);
    e = t.enganche;
    if (!e) return;
  }
  // Entre un campamento y otro la tropa anda en marcha: no se cuenta a nadie.
  if (!campo) { e.visto = m.minuto; e.orden = null; return; }
  if (!presente) {
    if (!deLicencia(m) && !hayPelea && m.minuto - e.visto > ENGANCHE.ausencia * MINUTOS_DIA) {
      e.visto = m.minuto - (ENGANCHE.ausencia - 1) * MINUTOS_DIA;
      cartel(m, `Hace rato que no te ven en ${campo.nombre}.`);
      faltar(m);
    }
    return;
  }
  e.visto = m.minuto;
  if (e.racionDia !== hoy) {
    e.racionDia = hoy;
    const algo = dar(m, 'charque', 2);
    if (dar(m, 'galleta', 1) || algo) cartel(m, 'Tu ración: charque y galleta.');
  }
  if (!e.orden && e.ordenDia !== hoy && !deLicencia(m) && !(hayPelea && !enBatalla(m) && fecha(m).hora < q!.termina)) {
    const clase = TAREAS[e.ordenes % TAREAS.length]!;
    e.orden = { clase, plazo: (hoy + ORDEN.plazo) * MINUTOS_DIA };
    e.ordenes++;
    e.ordenDia = hoy;
    cartel(m, `Orden del sargento: ${TAREA_DICHA[clase].corto}.`);
  }
}

/** Con el reloj, también durmiendo. */
export function correrTropa(m: Mundo, antes: number): void {
  if (m.muerte) return;
  if (m.tropa.requisa || m.obras.length) correrRequisa(m, antes);
  correrEnganche(m, antes);
}

/** Quien está en ese puesto del campamento, al alcance. */
const ante = (m: Mundo, rol: Rol): Campamento0 | null => {
  const c = campoA(m, CAMPO.rx, CAMPO.ry);
  return c && rolCerca(m, c, rol) ? c : null;
};
export function pedidoTropa(m: Mundo, p: PedidoCampana): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (m.jugador.durmiendo || m.cabildo.preso || m.muerte) return no('Ahora no.');
  if (p.que === 'requisa') return responderRequisa(m, String(p.dato));
  const c = ante(m, p.que === 'enganchar' || p.que === 'licencia' ? 'sargento' : p.que === 'curar' ? 'curandera' : p.que === 'desertar' ? 'volvedor' : 'pagador');
  if (!c) return no('No está. Arrimate donde anda.');
  const t = m.tropa;
  switch (p.que) {
    case 'enganchar': return (PLAZOS_ENGANCHE as readonly unknown[]).includes(p.dato) && enganchar(m, c.bando, c.nombre, p.dato as number);
    case 'licencia': return t.enganche?.bando === c.bando && darLicencia(m);
    case 'cobrar': {
      const e = t.enganche;
      const paga = e?.bando === c.bando ? cobrable(m) : 0;
      if (!e || !paga) return no(turna(m, c.id, ['«La caja está vacía. Volvé otro mes.»', '«¿Paga? Mirá el fondo del cofre. Es de buena madera.»']));
      e.debe -= paga;
      e.caja = 0;
      m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + paga);
      cartel(m, `Cobraste ${reales(paga)}. Contalos.`);
      return true;
    }
    case 'vales': {
      const maduros = t.vales.filter((v) => v.bando === c.bando && m.minuto - v.desde >= REQUISA.cobra * MINUTOS_DIA);
      if (!maduros.length) return no(turna(m, c.id, ['«Para eso todavía no hay fondos.»', '«El vale es bueno. Lo que no hay es con qué. Guardalo.»']));
      const total = maduros.reduce((s, v) => s + (v.bueno ? v.reales : 0), 0);
      t.vales = t.vales.filter((v) => !maduros.includes(v));
      m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + total);
      cartel(m, total ? `Te pagaron ${reales(total)} por los vales.` : turna(m, c.id, ['«Esta firma no la conoce nadie.» El vale no valía nada.', '«El que firmó esto ya no manda.» El vale no valía nada.']));
      return true;
    }
    case 'curar': {
      if (t.curado === diaDe(m.minuto)) return no(turna(m, c.id, ['«Ya te vi hoy. Los trapos no sobran.»', '«Otra vez vos. Hay uno sin pierna esperando.»']));
      t.curado = diaDe(m.minuto);
      delete m.jugador.males.sangrado;
      m.jugador.cuerpo.salud = Math.min(100, m.jugador.cuerpo.salud + CURA.salud);
      cartel(m, turna(m, c.id, ['Ña Rosaura te lavó y vendó sin preguntar cómo fue.', 'Ña Rosaura te vendó apretado y te mandó a dormir con un gesto.']));
      return true;
    }
    case 'desertar':
      if (t.enganche?.bando !== c.bando) return false;
      soltarTarea(m);
      desertar(m);
      return true;
    default: return false;
  }
}
/** Lo que lleva tiempo. */
export function trasTropa(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo === 'campana' && p.de === 'tropa' && p.que === 'curar') pasar(m, CURA.minutos);
}

/** Lo que hay que dibujar cerca de quien juega. */
export function figurantesTropa(m: Mundo): readonly Figurante[] {
  const c = campoA(m, CAMPO.vista, CAMPO.vista);
  if (!c) return m.tropa.requisa ? figurantesRequisa(m) : NADIE;
  return [...genteDe(m, c), ...intruso(m, c), ...figurantesRequisa(m)];
}
const NADIE: readonly Figurante[] = [];
const NADA: readonly Utileria[] = [];
export function utileriaTropa(m: Mundo): readonly Utileria[] {
  const c = campoA(m, CAMPO.vista, CAMPO.vista);
  return c ? cosasDe(c) : NADA;
}

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
/** Con quién diste la palabra (enganchado), se anota una falta (faltar) o te fuiste (desertar). Viven en tropa-enganche.ts. */
export { enganchado, faltar, desertar };
/** El campamento en el que se está parado, o null. */
export const campamentoCerca = (m: Mundo): Campamento0 | null => campoA(m, CAMPO.rx, CAMPO.ry);
