/** Las obligaciones: guardia de noche, lanza al poste, juntar la caballada, leña y agua. Lo que va haciéndose no se guarda. */
import { cartel, avisar } from './avisos.ts';
import { caballoNuevo, montado, sumarCaballo } from './caballos.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { ARREO, CAMPO, CARGA, GUARDIA, LANZA } from './numeros-tropa.ts';
import type { Campamento0 } from './campanas.ts';
import { campoA, CARAS, en, mirar, SITIO } from './tropa-campo.ts';
import { cumplirOrden, devolver, faltar } from './tropa-enganche.ts';
import { azar, fecha } from './tiempo.ts';
import type { AccionCampana, Figurante } from './tipos-campana.ts';
import type { ClaseTarea } from './tipos-tropa.ts';
import type { Mundo, Orden } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

export type Curso =
  | { clase: 'guardia'; campo: string; t: number; cabeceos: number; espera: number; ruidoEn: number; gente: boolean; oido: boolean; dicho: boolean; falsas: number }
  | { clase: 'lanza'; campo: string; t: number; tiros: number; aciertos: number; armado: boolean; antes: Punto; vel: number }
  | { clase: 'arreo'; campo: string; t: number; ids: number[] }
  | { clase: 'lena' | 'agua'; campo: string; t: number; lleva: boolean };

const cursos = new WeakMap<Mundo, Curso>();
export const cursoDe = (m: Mundo): Curso | null => cursos.get(m) ?? null;

/** Se termina o se corta: lo prestado vuelve a la caballada. */
export function soltarTarea(m: Mundo): void {
  const c = cursos.get(m);
  if (c?.clase === 'arreo') m.caballos = m.caballos.filter((q) => !(c.ids.includes(q.id) && q.dueno === 'ajeno'));
  cursos.delete(m);
  if (m.tropa.reyuno) {
    const q = m.caballos.find((z) => z.id === m.tropa.reyuno);
    if (q) devolver(m, q.alforjas ? [...q.carga, { articulo: 'alforjas', cantidad: 1, nacio: Math.floor(m.minuto), calidad: 1 }] : q.carga);
    m.caballos = m.caballos.filter((z) => z !== q);
    m.tropa.reyuno = 0;
  }
}
function fallar(m: Mundo, texto: string): void {
  soltarTarea(m);
  if (m.tropa.enganche) m.tropa.enganche.orden = null;
  cartel(m, texto);
  faltar(m);
}
function lograr(m: Mundo, texto: string, merito = 1): void {
  soltarTarea(m);
  cumplirOrden(m, texto, merito);
}

const lugarDe = (c: Campamento0, clase: ClaseTarea): Punto => en(c, clase === 'guardia' ? SITIO.guardia : clase === 'lanza' ? SITIO.poste : clase === 'arreo' ? SITIO.sogas : clase === 'lena' ? SITIO.lena : SITIO.agua);
const cerca = (m: Mundo, p: Punto, radio: number): boolean => dist(m.jugador.pos, p) <= radio;
export const horaDeGuardia = (m: Mundo): boolean => { const h = fecha(m).hora; return h >= GUARDIA.desde || h < GUARDIA.hasta; };

/** El campamento propio que se tiene a la vista. */
const campoPropio = (m: Mundo): Campamento0 | null => (m.tropa.enganche ? campoA(m, CAMPO.vista, CAMPO.vista, m.tropa.enganche.bando) : null);

const gesta = (rotulo: string, avance: number | null = null): AccionCampana => ({ tipo: 'gesta', de: 'tropa', rotulo, avance });

export function accionTarea(m: Mundo): AccionCampana | null {
  const c = campoPropio(m);
  if (!c) return null;
  const q = cursos.get(m);
  if (q) {
    switch (q.clase) {
      case 'guardia': return gesta(q.espera > 0 ? '¡Despertate!' : q.oido && !q.dicho && q.t < q.ruidoEn + GUARDIA.voz ? 'Dar la voz' : 'De guardia', q.t / GUARDIA.dura);
      case 'lanza': return montado(m) ? gesta('¡Lanzazo!', q.tiros / LANZA.tiros) : null;
      case 'arreo': return null;
      default:
        if (q.lleva) return cerca(m, en(c, SITIO.fogon), CARGA.radio + 10) ? gesta(q.clase === 'lena' ? 'Dejar la leña' : 'Dejar el agua') : null;
        return cerca(m, lugarDe(c, q.clase), CARGA.radio + 12) ? gesta(q.clase === 'lena' ? 'Juntar leña' : 'Sacar agua', q.t / CARGA.segundos) : null;
    }
  }
  const o = m.tropa.enganche!.orden;
  if (!o) return null;
  const p = lugarDe(c, o.clase);
  switch (o.clase) {
    case 'guardia': return horaDeGuardia(m) && cerca(m, p, CARGA.radio) && !montado(m) ? gesta('Tomar la guardia') : null;
    case 'lanza': return cerca(m, p, 55) ? gesta('Empezar el ejercicio') : null;
    case 'arreo': return cerca(m, p, 46) ? gesta('Juntar la caballada') : null;
    default: return cerca(m, p, CARGA.radio + 12) ? gesta(o.clase === 'lena' ? 'Juntar leña' : 'Sacar agua', 0) : null;
  }
}

const SUELTOS: readonly (readonly [number, number])[] = [[60, -110], [70, 110], [-50, 140], [75, 30]];

function empezar(m: Mundo, c: Campamento0, clase: ClaseTarea): void {
  if (clase === 'guardia') {
    const [a, b] = GUARDIA.ruido;
    cursos.set(m, { clase, campo: c.id, t: 0, cabeceos: 0, espera: 0, ruidoEn: a + azar(m) * (b - a), gente: azar(m) < 0.5, oido: false, dicho: false, falsas: 0 });
    cartel(m, 'Tu turno. Ojos abiertos: cuando haya que gritar, gritá.');
    return;
  }
  if (clase === 'lanza') {
    if (!m.caballos.some((q) => q.dueno === 'mio')) {
      const p = en(c, { x: SITIO.poste.x - 60, y: SITIO.poste.y });
      const reyuno = sumarCaballo(m, { pos: p, semilla: azar(m), recado: true });
      if (!reyuno) { cartel(m, 'No hay caballo para vos.'); return; }
      m.tropa.reyuno = reyuno.id;
      cartel(m, '«No tenés flete. Montá el reyuno, y devolvelo entero.»');
    } else if (!montado(m)) cartel(m, '«¿A pie? Traé tu caballo.»');
    else cartel(m, 'Pasá al galope y pegá al llegar al poste.');
    cursos.set(m, { clase, campo: c.id, t: 0, tiros: 0, aciertos: 0, armado: true, antes: { ...m.jugador.pos }, vel: 0 });
    return;
  }
  if (clase === 'arreo') {
    const sogas = en(c, SITIO.sogas);
    const ids: number[] = [];
    for (let i = 0; i < ARREO.caballos; i++) {
      const [dx, dy] = SUELTOS[i]!;
      const q = caballoNuevo({ id: m.serie++, pos: lugarLibre({ x: sogas.x + dx, y: sogas.y + dy }, choque(m)), semilla: azar(m), dueno: 'ajeno', manso: 100 });
      m.caballos.push(q);
      ids.push(q.id);
    }
    cursos.set(m, { clase, campo: c.id, t: 0, ids });
    cartel(m, 'Se abrieron cuatro. Ponete del otro lado y traelos a las sogas.');
    return;
  }
  cursos.set(m, { clase, campo: c.id, t: 0, lleva: false });
}

/** nueva: el toque recién hecho. true: las manos están ocupadas. */
export function gestarTarea(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  const c = campoPropio(m);
  if (!c) return false;
  const q = cursos.get(m);
  if (!q) {
    const o = m.tropa.enganche!.orden;
    if (!o || !nueva) return false;
    empezar(m, c, o.clase);
    return false;
  }
  if (q.clase === 'lena' || q.clase === 'agua') {
    if (q.lleva) {
      if (nueva) lograr(m, q.clase === 'lena' ? 'Leña en el fogón. Por una vez, alguien agradece.' : 'Agua en el fogón, y casi toda adentro del balde.');
      return false;
    }
    if (!orden.accion) { q.t = 0; return false; }
    q.t += dt;
    if (q.t < CARGA.segundos) return true;
    q.lleva = true;
    cartel(m, q.clase === 'lena' ? 'Un buen atado. Llevalo al fogón.' : 'Baldes llenos. Llevalos al fogón.');
    return false;
  }
  if (!nueva) return false;
  if (q.clase === 'guardia') {
    if (q.espera > 0) { q.espera = 0; cartel(m, 'Sacudiste la cabeza. Sigue la noche.'); }
    else if (q.oido && !q.dicho && q.t < q.ruidoEn + GUARDIA.voz) {
      q.dicho = true;
      avisar(m, { tipo: 'grito', donde: { ...m.jugador.pos }, texto: '¡Quién vive!' });
      cartel(m, q.gente ? 'Las sombras echan a correr. Bomberos del enemigo.' : 'Era una vaca. Se despertó todo el campamento.');
    } else if (++q.falsas >= 3) fallar(m, 'Tres gritos al aire. El sargento te sacó del puesto.');
    else cartel(m, 'No era nada. El sargento ronca su opinión.');
    return false;
  }
  if (q.clase === 'lanza') {
    if (!montado(m) || !q.armado || !cerca(m, en(c, SITIO.poste), LANZA.alcance)) return false;
    q.armado = false;
    q.tiros++;
    const bien = q.vel >= LANZA.galope;
    if (bien) q.aciertos++;
    avisar(m, { tipo: 'golpe', donde: en(c, SITIO.poste) });
    cartel(m, bien ? '¡Al aro!' : 'Al paso no pincha ni una sandía.');
    if (q.tiros < LANZA.tiros) return false;
    if (q.aciertos >= LANZA.aciertos) lograr(m, `${q.aciertos} de ${LANZA.tiros}. «No está mal, para quien no la soltó.»`, 2);
    else lograr(m, `${q.aciertos} de ${LANZA.tiros}. «El poste te ganó.»`, 0);
  }
  return false;
}

export function moverTarea(m: Mundo, dt: number): void {
  const q = cursos.get(m);
  if (!q) return;
  const e = m.tropa.enganche;
  const c = campoPropio(m);
  if (m.muerte || m.cabildo.preso || !e || e.orden?.clase !== q.clase) { soltarTarea(m); return; }
  if (!c || c.id !== q.campo) { fallar(m, 'Te fuiste a mitad de la orden.'); return; }
  q.t += q.clase === 'lena' || q.clase === 'agua' ? 0 : dt;
  if (q.clase === 'guardia') {
    if (!cerca(m, en(c, SITIO.guardia), GUARDIA.puesto)) { fallar(m, 'Dejaste el puesto solo.'); return; }
    if (q.espera > 0 && (q.espera -= dt) <= 0) { fallar(m, 'Te dormiste de pie. Te despertó una patada.'); return; }
    if (q.cabeceos < GUARDIA.cabeceos.length && q.t >= GUARDIA.cabeceos[q.cabeceos]!) {
      q.cabeceos++;
      q.espera = GUARDIA.despertar;
      cartel(m, 'Se te cierran los ojos...');
    }
    if (!q.oido && q.t >= q.ruidoEn) {
      q.oido = true;
      cartel(m, q.gente ? 'Pasos en lo oscuro. Alguien tose bajito.' : 'Algo pisa en lo oscuro, resopla y mastica.');
    }
    if (q.gente && !q.dicho && q.t >= q.ruidoEn + GUARDIA.voz) { fallar(m, 'Se metieron y se llevaron caballos. Vos, mirando.'); return; }
    if (q.t >= GUARDIA.dura) lograr(m, 'Relevo. Se terminó tu guardia sin novedad que lamentar.', q.falsas || (q.dicho && !q.gente) ? 1 : 2);
  } else if (q.clase === 'lanza') {
    const { pos } = m.jugador;
    if (dt > 0) q.vel = dist(pos, q.antes) / dt;
    q.antes = { x: pos.x, y: pos.y };
    if (!q.armado && !cerca(m, en(c, SITIO.poste), LANZA.rearme)) q.armado = true;
    if (q.t > LANZA.dura) fallar(m, 'Se cansó el sargento de esperarte.');
  } else if (q.clase === 'arreo') {
    const sogas = en(c, SITIO.sogas);
    const libre = choque(m);
    let adentro = 0;
    for (const id of q.ids) {
      const h = m.caballos.find((z) => z.id === id);
      if (!h || h.dueno !== 'ajeno') { fallar(m, 'Te quisiste quedar con un caballo de la tropa.'); return; }
      if (dist(h.pos, sogas) <= ARREO.entra) adentro++;
      else {
        const d = dist(h.pos, m.jugador.pos);
        if (d < ARREO.huye && d > 0) {
          const dx = ((h.pos.x - m.jugador.pos.x) / d) * ARREO.corre * dt;
          const dy = ((h.pos.y - m.jugador.pos.y) / d) * ARREO.corre * dt;
          if (libre(h.pos.x + dx, h.pos.y + dy)) h.pos = { x: h.pos.x + dx, y: h.pos.y + dy };
          else if (libre(h.pos.x + dx, h.pos.y)) h.pos = { x: h.pos.x + dx, y: h.pos.y };
          else if (libre(h.pos.x, h.pos.y + dy)) h.pos = { x: h.pos.x, y: h.pos.y + dy };
          h.mirada = mirar(dx, dy, (Math.floor(q.t * 6) % 2 ? 1 : 2));
        }
      }
      h.casa = { x: h.pos.x, y: h.pos.y };
    }
    if (adentro === q.ids.length) lograr(m, 'Todos en las sogas. Hasta el tuerto.', 2);
    else if (q.t > ARREO.dura) fallar(m, 'Quedaron caballos sueltos hasta mañana.');
  }
}

/** El que se arrima en lo oscuro durante la guardia, si es gente. */
export function intruso(m: Mundo, campo: Campamento0): Figurante[] {
  const q = cursos.get(m);
  if (q?.clase !== 'guardia' || !q.gente || !q.oido || q.campo !== campo.id) return [];
  const k = Math.min(1, (q.t - q.ruidoEn) / GUARDIA.voz);
  const p = en(campo, SITIO.guardia);
  // Si le gritaron, se va por donde vino.
  const lejos = q.dicho ? 110 + (q.t - q.ruidoEn) * 30 : 110 - 60 * k;
  if (q.dicho && lejos > 220) return [];
  return [{
    id: 'tropa:intruso', aspecto: CARAS.paisano, pos: { x: Math.round(p.x - lejos * 0.6), y: Math.round(p.y - lejos * 0.8) },
    mirada: mirar(q.dicho ? -1 : 0.6, q.dicho ? -1 : 0.8, 1), caballo: -1, marcha: 'quieto', arma: 'facon', postura: q.dicho ? 'parado' : 'agachado',
  }];
}
