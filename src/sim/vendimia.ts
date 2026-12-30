/** La vendimia de la chacra, y el vino: lo que da, lo que marea y lo que se rompe. */
import { avisar, cartel } from './avisos.ts';
import { dar, gastar } from './bolsa.ts';
import { ponerMal } from './cuerpo.ts';
import { entero, num, propio, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import { OBJETOS, type Punto } from './mapa.ts';
import { dejarEn } from './montones.ts';
import { RADIO, TRATO, VENDIMIA, VINO } from './numeros.ts';
import { anotar, atiende, correrVoz } from './recuerdos.ts';
import { MINUTOS_POR_SEGUNDO, fecha, fechaDe } from './tiempo.ts';
import type { AccionPosible, Mundo, Vendimia } from './tipos.ts';

const PARRAS: Punto[] = OBJETOS.filter((o) => o.tipo === 'parra');
const LAGAR: Punto = OBJETOS.find((o) => o.tipo === 'lagar')!;
const EN_LAGAR = VENDIMIA.radio + 14;
const PASOS_EN_CURSO: readonly Vendimia['paso'][] = ['cortar', 'cargar', 'pisar'];

export const temporada = (m: Mundo): boolean => { const { mes } = fecha(m); return mes >= VENDIMIA.desdeMes && mes <= VENDIMIA.hastaMes; };

/** ¿Cuelga uva de la viña? En temporada, hasta que se terminó de cortar. */
export const conUva = (m: Mundo): boolean => {
  const { paso, anio } = m.vendimia;
  return temporada(m) && (anio !== fecha(m).anio || paso === 'cortar' || paso === 'cargar');
};

const relojes = new WeakMap<Mundo, number>();
/** 0 a 1 y vuelta. */
const pulso = (m: Mundo): number => { const f = ((relojes.get(m) ?? 0) / VENDIMIA.periodo) % 2; return f < 1 ? f : 2 - f; };
export function latir(m: Mundo, dt: number): void { relojes.set(m, ((relojes.get(m) ?? 0) + dt) % (VENDIMIA.periodo * 2)); }

export function sumarse(m: Mundo): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const v = m.vecinos.find((q) => q.quien === 'chacarera');
  const f = fecha(m);
  if (!v?.presente || dist(v.pos, m.jugador.pos) > RADIO.trato) return no('La chacarera no está.');
  if (!atiende(m, 'chacarera')) return no('La chacarera no te quiere en su viña.');
  if (m.vendimia.paso === 'espera' || m.vendimia.paso === 'listo') return no('El vino de la otra vez todavía está en la chacra.');
  if (m.vendimia.paso !== 'nada') return no('Ya estás en la vendimia.');
  if (!temporada(m)) return no('La vendimia es de febrero a abril.');
  if (f.hora < VENDIMIA.desde || f.hora >= VENDIMIA.hasta) return no('Se vendimia de día. Vení mañana.');
  if (m.vendimia.anio === f.anio) return no('Este año ya vendimiaste.');
  m.vendimia = { paso: 'cortar', avance: 0, canastos: 0, aciertos: 0, golpes: 0, desde: m.minuto, anio: f.anio };
  cartel(m, '«Arrimate a una parra y cortá sin apuro.»');
  return true;
}

export function accionVendimia(m: Mundo): AccionPosible | null {
  const v = m.vendimia;
  if (!PASOS_EN_CURSO.includes(v.paso) || !temporada(m)) return null;
  const p = m.jugador.pos;
  const enParra = (): boolean => PARRAS.some((q) => dist(q, p) <= VENDIMIA.radio);
  const enLagar = (): boolean => dist(LAGAR, p) <= EN_LAGAR;
  if (v.paso === 'cortar') return enParra() ? { tipo: 'compas', tarea: 'cortar', pulso: pulso(m), avance: v.avance } : null;
  if (v.paso === 'pisar') return enLagar() ? { tipo: 'compas', tarea: 'pisar', pulso: pulso(m), avance: v.avance } : null;
  if (!v.avance) return enParra() ? { tipo: 'canasto', que: 'levantar' } : null;
  return enLagar() ? { tipo: 'canasto', que: 'volcar' } : null;
}

export function tocarVendimia(m: Mundo, a: Extract<AccionPosible, { tipo: 'compas' | 'canasto' }>): void {
  const v = m.vendimia;
  if (a.tipo === 'canasto') {
    if (v.paso !== 'cargar') return;
    if (a.que === 'levantar') { v.avance = 1; cartel(m, 'Al lagar con el canasto.'); return; }
    v.canastos++;
    v.avance = 0;
    v.paso = v.canastos >= VENDIMIA.canastos ? 'pisar' : 'cortar';
    cartel(m, v.paso === 'pisar' ? 'Ahora, a pisar.' : 'Canasto volcado. A las parras.');
    return;
  }
  if (v.paso !== a.tarea) return;
  const bien = a.pulso >= VENDIMIA.franja[0]! && a.pulso <= VENDIMIA.franja[1]! ? 1 : 0;
  v.aciertos = Math.max(0, Math.min(1, (v.aciertos * v.golpes + bien) / (v.golpes + 1)));
  v.golpes++;
  const total = v.paso === 'cortar' ? VENDIMIA.golpes : VENDIMIA.pisadas;
  v.avance = Math.min(1, v.avance + 1 / total);
  if (v.avance < 1 - 1e-9) return;
  v.avance = 0;
  if (v.paso === 'cortar') { v.paso = 'cargar'; cartel(m, 'Canasto lleno.'); return; }
  v.paso = 'espera';
  v.desde = m.minuto;
  anotar(m, 'chacarera', 'vendimia', TRATO.vendimia);
  anotar(m, 'chacarero', 'vendimia', TRATO.vendimia);
  correrVoz(m, ['chacarera', 'chacarero'], TRATO.vendimia);
  cartel(m, '«El vino quiere tres días. Después vení.»');
}

export function cobrar(m: Mundo): boolean {
  const v = m.vendimia;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (v.paso === 'espera') return no('El vino todavía no está.');
  if (v.paso !== 'listo') return false;
  const cerca = dist(LAGAR, m.jugador.pos) <= EN_LAGAR + 20
    || m.vecinos.some((q) => (q.quien === 'chacarera' || q.quien === 'chacarero') && q.presente && dist(q.pos, m.jugador.pos) <= RADIO.trato);
  if (!cerca) return no('El vino está en la chacra.');
  if (!atiende(m, 'chacarera')) return no('La chacarera no te quiere atender.');
  const [min, max] = VENDIMIA.damajuanas as [number, number];
  const cantidad = min + Math.round((max - min) * v.aciertos);
  dejarEn(m, { x: LAGAR.x - 32, y: LAGAR.y + 8 }, [{ articulo: 'damajuana', cantidad, nacio: Math.floor(m.minuto), calidad: 0.4 + 0.6 * v.aciertos }], 0);
  if (!m.vida.vendimias && dar(m, 'sarmiento', VENDIMIA.sarmientos)) avisar(m, { tipo: 'consiguio', articulo: 'sarmiento', cantidad: VENDIMIA.sarmientos });
  m.vida.vendimias++;
  m.vendimia = { ...v, paso: 'nada', avance: 0, canastos: 0, golpes: 0, aciertos: 0 };
  cartel(m, `Te dejaron ${cantidad} damajuanas al lado del lagar.`);
  return true;
}

export function correrVendimia(m: Mundo): void {
  const v = m.vendimia;
  if (v.paso === 'espera' && m.minuto - v.desde >= VENDIMIA.espera) {
    v.paso = 'listo';
    cartel(m, 'El vino de la chacra ya debe estar.');
  } else if (PASOS_EN_CURSO.includes(v.paso) && (!temporada(m) || v.anio !== fechaDe(m.minuto).anio)) {
    m.vendimia = { ...v, paso: 'nada', avance: 0, canastos: 0, golpes: 0, aciertos: 0 };
    cartel(m, 'Se terminó la vendimia sin vos.');
  }
}

export function tomar(m: Mundo): boolean {
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'damajuana');
  if (i < 0) return false;
  gastar(m, i);
  const c = m.jugador.cuerpo;
  c.calor = Math.min(100, c.calor + VINO.calor);
  c.sueno = Math.max(0, c.sueno + VINO.sueno);
  ponerMal(m, 'borracho', Math.min(VINO.tope, (m.jugador.males.borracho ?? 0) + VINO.borracho));
  cartel(m, 'Calienta el cuerpo. El suelo, en cambio, se mueve.');
  return true;
}

export function despejarse(m: Mundo, antes: number): void {
  const b = m.jugador.males.borracho;
  if (b !== undefined) ponerMal(m, 'borracho', b - (m.minuto - antes) / MINUTOS_POR_SEGUNDO, 'Se te pasó la mona.');
}

/** Con vino encima el rumbo se va para los costados, despacio. */
export function torcer(m: Mundo, dir: Punto): Punto {
  const b = m.jugador.males.borracho;
  if (b === undefined) return dir;
  // Un vaso apenas se nota; una damajuana, del todo.
  const a = VINO.tuerce * Math.min(1, b / VINO.borracho) * Math.sin(m.minuto * 1.1);
  return { x: dir.x * Math.cos(a) - dir.y * Math.sin(a), y: dir.x * Math.sin(a) + dir.y * Math.cos(a) };
}

const salud = new WeakMap<Mundo, number>();
/** Un golpe de salud de una sola vez es una herida: se rompe una damajuana. */
export function cuidarDamajuanas(m: Mundo): void {
  const antes = salud.get(m);
  const ahora = m.jugador.cuerpo.salud;
  salud.set(m, ahora);
  if (antes === undefined || antes - ahora < VINO.golpe) return;
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'damajuana');
  if (i < 0) return;
  for (let n = 0; n < VINO.rotas && m.jugador.bolsa[i]?.articulo === 'damajuana'; n++) gastar(m, i);
  avisar(m, { tipo: 'rompio', donde: { x: m.jugador.pos.x, y: m.jugador.pos.y } });
  cartel(m, 'Se rompió una damajuana.');
}
export function olvidarSalud(m: Mundo): void { salud.delete(m); }

export function validarVendimia(dato: unknown, m: Mundo): void {
  const v = propio(dato, 'vendimia');
  m.vendimia = {
    paso: uno(propio(v, 'paso'), ['nada', 'cortar', 'cargar', 'pisar', 'espera', 'listo'] as const, 'nada'),
    avance: num(propio(v, 'avance'), 0, 1, 0), canastos: entero(propio(v, 'canastos'), 0, VENDIMIA.canastos, 0),
    aciertos: num(propio(v, 'aciertos'), 0, 1, 0), golpes: entero(propio(v, 'golpes'), 0, 1000, 0),
    desde: num(propio(v, 'desde'), 0, m.minuto, 0), anio: entero(propio(v, 'anio'), 0, 1e6, 0),
  };
}
