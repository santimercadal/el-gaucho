/** El estado guardado de la guerra: cómo nace, cómo se arma el campo al llegar, qué se hereda y cómo se valida entero. */
import { azar as deCelda } from '../arte/lienzo.ts';
import { IDS_BATALLA, type Batalla0, type Lado } from './campanas.ts';
import { momento, puestosDe, type Momento } from './guerra-campo.ts';
import { meritoCero, meritoGuardado } from './guerra-grado.ts';
import { bool, coordenada, entero, lista, num, propio, uno } from './guardado.ts';
import { CAMPO_PELEA, PRESO, TROPA } from './numeros-guerra.ts';
import { MINUTOS_DIA } from './tiempo.ts';
import { BANDOS } from './tipos-bandos.ts';
import { COMOS, ESTADOS_SOLDADO, HECHOS_PELEA, PAPELES, type EnCurso, type Fase, type Guerra, type Hizo, type Soldado } from './tipos-guerra.ts';
import type { Mundo } from './tipos.ts';

export const guerraNuevo = (): { guerra: Guerra } => ({ guerra: { version: 1, merito: meritoCero(), hechas: [], batalla: null, preso: null } });
/** Quien sigue empieza de abajo: el grado no se hereda. */
export function heredarGuerra(m: Mundo): void { Object.assign(m, guerraNuevo()); }

const hizoCero = (): Hizo => Object.fromEntries(HECHOS_PELEA.map((k) => [k, 0])) as Hizo;
export const batallaNueva = (q: Batalla0): EnCurso => ({ id: q.id, lado: null, papel: null, gente: [], hizo: hizoCero(), cerrada: false, carga: -1, tuyos: [], noVan: [], sueltos: 3 });

/** Qué parte de cada lado ya cayó a esa altura. Lo dice el reloj, no quien juega. */
export function parteCaida(q: Batalla0, lado: 0 | 1, fase: Fase, t: number): number {
  const i = lado === q.gana ? 1 : 0;
  const c = TROPA.caen;
  if (fase === 'junta') return 0;
  if (fase === 'frente') return c.frente[i] * t;
  if (fase === 'choque') return c.frente[i] + (c.choque[i] - c.frente[i]) * t;
  return c.choque[i] + (c.desbande[i] - c.choque[i]) * (fase === 'desbande' ? t : 1);
}

/** La gente del campo como estaría a esa hora: también para quien llega con la pelea empezada. */
export function armarGente({ q, fase, t }: Momento): Soldado[] {
  const al = (n: number, k: number): number => deCelda(n, q.mes, 990 + k);
  const pierde = 1 - q.gana;
  const lejos = fase === 'junta' || fase === 'frente';
  return puestosDe(q).map((p): Soldado => {
    const s: Soldado = { n: p.n, pos: { x: q.pos.x + p.en.x, y: q.pos.y + p.en.y }, vida: 100, estado: p.reserva ? 'fuera' : 'fila', aPie: false, atendido: false };
    if (p.reserva) return s;
    const pelea = p.clase === 'infante' || p.clase === 'jinete' || p.clase === 'lanza';
    if (!lejos && pelea) {
      const adentro = p.lado === 0 ? -1 : 1;
      s.pos = { x: q.pos.x + adentro * (12 + al(p.n, 1) * 70), y: q.pos.y + p.en.y * 0.8 + (al(p.n, 2) - 0.5) * 40 };
    }
    if (pelea && al(p.n, 3) < parteCaida(q, p.lado, fase, t)) { s.estado = al(p.n, 4) < TROPA.muere ? 'muerto' : 'caido'; s.vida = 0; s.aPie = true; return s; }
    if (p.lado === pierde && (fase === 'desbande' || fase === 'despues')) {
      if (pelea && al(p.n, 5) < TROPA.rinde) s.estado = 'rendido';
      else s.estado = fase === 'desbande' && pelea ? 'corre' : p.clase === 'enfermera' ? 'fila' : 'fuera';
      if (s.estado === 'rendido') s.aPie = true;
    }
    return s;
  });
}

/** Está en el campo, un día de pelea, con las fuerzas formadas. */
export function enBatalla(m: Mundo): boolean {
  const b = m.guerra.batalla;
  if (!b?.gente.length) return false;
  const q = momento(m.minuto)?.q;
  return q?.id === b.id && Math.hypot(m.jugador.pos.x - q.pos.x, m.jugador.pos.y - q.pos.y) < CAMPO_PELEA.seFue;
}

const LADOS: readonly Lado[] = [...BANDOS, 'ingles'];
const ladoDe = (v: unknown): 0 | 1 | null => (v === 0 || v === 1 ? v : null);

function enCursoDe(v: unknown, m: Mundo): EnCurso | null {
  const cuando = momento(m.minuto);
  if (!cuando || propio(v, 'id') !== cuando.q.id) return null;
  const { q } = cuando;
  const b = batallaNueva(q);
  b.lado = ladoDe(propio(v, 'lado'));
  const papel = propio(v, 'papel');
  b.papel = b.lado !== null && PAPELES.includes(papel as (typeof PAPELES)[number]) ? (papel as EnCurso['papel']) : null;
  if (!b.papel) b.lado = null;
  for (const k of HECHOS_PELEA) b.hizo[k] = entero(propio(propio(v, 'hizo'), k), 0, 99, 0);
  b.cerrada = bool(propio(v, 'cerrada'));
  b.sueltos = entero(propio(v, 'sueltos'), 0, 3, 0);
  const guardada = lista(propio(v, 'gente'), 60);
  // Lo que falte o venga roto se rehace como estaría a esta hora.
  if (guardada.length) {
    b.gente = armarGente(cuando);
    for (const d of guardada) {
      const s = b.gente[entero(propio(d, 'n'), 0, b.gente.length - 1, -1)];
      const pos = coordenada(propio(d, 'pos'));
      if (!s || !pos || Math.abs(pos.x - q.pos.x) > 1200 || Math.abs(pos.y - q.pos.y) > 900) continue;
      Object.assign(s, { pos, vida: num(propio(d, 'vida'), 0, 100, s.vida), estado: uno(propio(d, 'estado'), ESTADOS_SOLDADO, s.estado), aPie: bool(propio(d, 'aPie')), atendido: bool(propio(d, 'atendido')) });
    }
    const carga = entero(propio(v, 'carga'), -1, b.gente.length - 1, -1);
    if (carga >= 0 && b.gente[carga]!.estado === 'caido') b.carga = carga;
  }
  const activo = (id: unknown): id is string => m.companeros.some((c) => c.id === id && c.hace === 'sigue');
  for (const d of lista(propio(v, 'tuyos'), 12)) {
    const id = propio(d, 'id');
    const pos = coordenada(propio(d, 'pos'));
    if (activo(id) && pos && !b.tuyos.some((c) => c.id === id)) b.tuyos.push({ id, pos, cargado: b.carga < 0 && bool(propio(d, 'cargado')) && !b.tuyos.some((c) => c.cargado) });
  }
  b.noVan = [...new Set(lista(propio(v, 'noVan'), 12).filter(activo))];
  return b;
}

export function validarGuerra(dato: unknown, m: Mundo): void {
  Object.assign(m, guerraNuevo());
  const d = propio(dato, 'guerra');
  const g = m.guerra;
  g.merito = meritoGuardado(propio(d, 'merito'));
  for (const h of lista(propio(d, 'hechas'), IDS_BATALLA.length * 2)) {
    const id = IDS_BATALLA.find((q) => q === propio(h, 'id'));
    if (id && !g.hechas.some((k) => k.id === id)) g.hechas.push({ id, lado: ladoDe(propio(h, 'lado')), como: uno(propio(h, 'como'), COMOS, 'miro') });
  }
  if (m.muerte) return;
  const p = propio(d, 'preso');
  const bando = LADOS.find((b) => b === propio(p, 'bando'));
  const pos = coordenada(propio(p, 'pos'));
  const desde = num(propio(p, 'desde'), 0, m.minuto, -1);
  if (bando && pos && desde >= 0 && !m.cabildo.preso) {
    const hasta = num(propio(p, 'hasta'), desde, desde + PRESO.tope * MINUTOS_DIA, desde + PRESO.dias * MINUTOS_DIA);
    g.preso = { bando, pos, desde, hasta, fuga: entero(propio(p, 'fuga'), -1, 1e7, -1), charlas: entero(propio(p, 'charlas'), 0, 99, 0) };
    return;
  }
  g.batalla = enCursoDe(propio(d, 'batalla'), m);
}
