/** Lo que se ve del campo: la gente, los cañones, el humo y el lugar donde te tienen. Arma las listas; las pinta Campana.ts. */
import { anotarUtileria } from './campana-cajas.ts';
import { retratoDe } from './charla-seguidores.ts';
import { CARAS_PELEA, canonesDe, cosasDe, puestosDe, type Momento } from './guerra-campo.ts';
import { cabeza, miradaSoldado, rato } from './guerra-rato.ts';
import { campoVivo } from './guerra-mano.ts';
import { montaSoldado } from './guerra-soldados.ts';
import type { Punto } from './mapa.ts';
import type { ArmaDeGuerra, Figurante, Uniforme, Utileria } from './tipos-campana.ts';
import type { EnCurso, Soldado } from './tipos-guerra.ts';
import type { Mirada, Mundo } from './tipos.ts';
import type { Lado } from './campanas.ts';
import { cambioEn } from './vivo.ts';

import { mes, mesDe } from './tiempo.ts';

/** Un poco más que la pantalla para cada lado. */
const VE = { x: 460, y: 340 };
const seVe = (m: Mundo, p: Punto): boolean => Math.abs(p.x - m.jugador.pos.x) < VE.x && Math.abs(p.y - m.jugador.pos.y) < VE.y;
const QUIETA: Mirada = { vista: 'costado', espejo: false, paso: 0 };
const MARCHA = ['quieto', 'paso', 'galope'] as const;

function figura(b: EnCurso, k: Momento, s: Soldado): Figurante {
  const p = puestosDe(k.q)[s.n]!;
  const c = cabeza(s);
  const tirado = s.estado === 'caido' || s.estado === 'muerto';
  const monta = !tirado && montaSoldado(p, s);
  const signo = s.estado === 'rendido' && !s.atendido ? 'rinde'
    : c.modo === 'pide' || (s.estado === 'caido' && !s.atendido && (k.fase === 'despues' || b.papel === 'heridos')) ? 'pide'
      : p.clase === 'oficial' && b.papel === null && s.estado === 'fila' ? 'manda' : undefined;
  return {
    id: `guerra:${s.n}`, aspecto: CARAS_PELEA[p.cara], pos: s.pos, mirada: miradaSoldado(s), caballo: monta ? p.caballo : -1, marcha: MARCHA[c.anda],
    arma: tirado || s.estado === 'rendido' ? 'nada' : p.arma,
    // Agachado: apunta, o está por pegar. Es el aviso.
    postura: tirado ? 'acostado' : !monta && c.aviso > 0 ? 'agachado' : 'parado',
    ...(p.uniforme ? { uniforme: p.uniforme } : {}), ...(signo ? { signo } : {}),
  };
}

const ROPA: Record<Lado, (minuto: number) => Uniforme | undefined> = {
  artiguista: () => undefined, realista: () => 'realista', porteno: () => 'porteno', portugues: (minuto) => (mesDe(minuto) >= mes(1822, 10) ? 'imperio' : 'portugues'), ingles: () => 'ingles',
};
function enElEncierro(m: Mundo): Figurante[] {
  const p = m.guerra.preso!;
  const ropa = ROPA[p.bando](p.desde);
  const uno = (id: string, x: number, y: number, espejo: boolean, arma: ArmaDeGuerra, cara: keyof typeof CARAS_PELEA, postura: Figurante['postura'], uniforme?: Uniforme): Figurante =>
    ({ id: `preso:${id}`, aspecto: CARAS_PELEA[cara], pos: { x: p.pos.x + x, y: p.pos.y + y }, mirada: { ...QUIETA, espejo }, caballo: -1, marcha: 'quieto', arma, postura, ...(uniforme ? { uniforme } : {}) });
  return [
    uno('guardia', 46, 6, true, ropa ? 'fusil' : 'lanza', ropa ? 'moreno' : 'veterano', 'parado', ropa),
    uno('otro', -30, 8, false, 'nada', 'mozo', 'agachado'),
    uno('duerme', -52, -10, false, 'nada', 'pardo', 'acostado'),
  ];
}
export function figurantesGuerra(m: Mundo): readonly Figurante[] {
  if (m.guerra.preso) return enElEncierro(m);
  const v = campoVivo(m);
  if (!v) return NADIE;
  const { b, k } = v;
  const r: Figurante[] = [];
  for (const s of b.gente) {
    // Terminada la pelea, al muerto lo tapan con el poncho.
    if (s.estado === 'fuera' || (s.estado === 'muerto' && k.fase === 'despues') || !seVe(m, s.pos)) continue;
    r.push(figura(b, k, s));
  }
  for (const t of b.tuyos) r.push({ id: `guerra:tuyo:${t.id}`, aspecto: retratoDe(t.id).aspecto, pos: t.pos, mirada: QUIETA, caballo: -1, marcha: 'quieto', arma: 'nada', postura: 'acostado', ...(t.cargado ? {} : { signo: 'pide' as const }) });
  return r;
}
const NADIE: readonly never[] = [];

/** Las cosas puestas, sin los cañones: esos cambian al disparar. */
const fijas = (m: Mundo, b: EnCurso, k: Momento): readonly Utileria[] => (rato(m).manadaPerdida && b.lado !== null ? cosasDe(k.q).filter((u) => !u.id.startsWith(`guerra:${b.lado}:manada`)) : cosasDe(k.q));
const canones = (m: Mundo, k: Momento): Utileria[] => canonesDe(k.q).map((c, i) => ({
  id: `guerra:canon:${c.lado}:${c.i}`, cuadro: (rato(m).fogonazo[i] ?? 0) > 0 ? 'canon-fuego' : 'canon', pos: c.pos, espejo: c.lado === 1, base: [14, 5] as const,
}));
export function utileriaGuerra(m: Mundo): readonly Utileria[] {
  const p = m.guerra.preso;
  if (p) return celda(p.pos);
  const v = campoVivo(m);
  if (!v) return NADIE;
  const { b, k } = v;
  const r: Utileria[] = [...fijas(m, b, k), ...canones(m, k)];
  rato(m).humo.forEach((h, i) => r.push({ id: `guerra:humo:${i}`, cuadro: `humo-${Math.min(3, Math.floor(h.t))}`, pos: h.pos, espejo: i % 2 === 1 }));
  if (k.fase === 'despues') for (const s of b.gente) if (s.estado === 'muerto' && seVe(m, s.pos)) r.push({ id: `guerra:tapado:${s.n}`, cuadro: 'tapado', pos: s.pos, espejo: s.n % 2 === 0, piso: true });
  return r;
}
const celda = (p: Punto): Utileria[] => [
  { id: 'preso:toldo', cuadro: 'toldito', pos: { x: p.x - 52, y: p.y - 22 }, espejo: false }, { id: 'preso:fuego', cuadro: 'fogata', pos: { x: p.x + 24, y: p.y + 24 }, espejo: false, cuadros: 3, base: [8, 6] },
  { id: 'preso:poste', cuadro: 'poste-lanza', pos: { x: p.x + 62, y: p.y - 12 }, espejo: false },
];

/** Lo que frena se anota al armar el campo y se borra al irse. */
export function anotarCampo(m: Mundo, k: Momento | null, donde: Punto): void {
  anotarUtileria(m, 'guerra', k ? [...cosasDe(k.q), ...canones(m, k)] : []);
  cambioEn(m, donde, 620);
}
