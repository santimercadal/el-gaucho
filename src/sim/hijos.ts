/** Los hijos: conversarlo, el embarazo y el parto, criar a un huérfano, lo que aprenden mirando y lo que eligen a los 16. */
import { azar as deCelda } from '../arte/lienzo.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { cartel } from './avisos.ts';
import { tiene } from './bolsa.ts';
import { rancho } from './casas.ts';
import { nombreCorto } from './charla.ts';
import { RUMBO_DICE, di, diHijo, diHijoNo } from './charla-familia.ts';
import { montado } from './caballos.ts';
import { danar } from './cuerpo.ts';
import { aprende, aprendeVos } from './destrezas.ts';
import { limpiarNombre } from './guardado.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { EDADES, EMBARAZO, ANIO, HIJOS, MES, SABE } from './numeros-familia.ts';
import { deNoche, despedir, despensa, enCasa, laPareja } from './pareja.ts';
import { alArbol, alguien, andarNuevo, caminar, diaDe, edadDe, esAdulto, hace, idNuevo, junto, mirarA, nombresUsados, querer, vivir, type Andar, type Opcion } from './personas.ts';
import { apuntar } from './salud.ts';
import { MINUTOS_DIA, azar, fecha, fechaDe } from './tiempo.ts';
import type { Genero, Hijo, Mundo, Persona, Saber } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

export type Talle = 'brazos' | 'guri' | 'grande';
/** Los tres tamaños de dibujo. Desde los 18 ya es una persona como cualquiera: 'grande'. */
export function talleDe(h: Pick<Hijo, 'nacio'>, minuto: number): Talle {
  const edad = edadDe(h.nacio, minuto);
  return edad < EDADES.brazos ? 'brazos' : edad < EDADES.grande ? 'guri' : 'grande';
}
export const sinSaber = (): Record<Saber, number> => ({ campo: 0, lazo: 0, caballo: 0, manos: 0, palabra: 0, 'mañas': 0, pelea: 0, monte: 0 });
/** Viven con vos: en la casa o al lado tuyo. */
export const conVos = (h: Hijo): boolean => h.estado === 'casa' || h.estado === 'sigue';
const edad = (m: Mundo, h: Hijo): number => edadDe(h.nacio, m.minuto);
const lo = (h: Hijo): string => (h.genero === 'ella' ? 'la' : 'lo');
const conFiebre = (h: Hijo): boolean => h.rumbo === 'fiebre' || h.rumbo === 'cuidado';

// ---------- Cómo son ----------
/** Campo por campo, de uno o del otro. Ropa y pelo, los de su edad. */
export function mezclar(m: Pick<Mundo, 'semilla'>, a: Aspecto, b: Aspecto, genero: Genero): Aspecto {
  const r = {} as Aspecto;
  for (const k of Object.keys(a) as (keyof Aspecto)[]) r[k] = azar(m) < 0.5 ? a[k] : b[k];
  // La piel puede quedar en el medio de las dos.
  if (azar(m) < 0.4) r.piel = Math.round((a.piel + b.piel) / 2);
  // Nadie nace con canas.
  const pelos = [a.pelo, b.pelo].filter((p) => p !== 4);
  r.pelo = pelos.length ? pelos[Math.floor(azar(m) * pelos.length)]! : Math.floor(azar(m) * 2);
  return deGuri(r, genero, azar(m));
}
function deGuri(a: Aspecto, genero: Genero, t: number): Aspecto {
  return { ...a, barba: 0, sombrero: 0, prenda: genero === 'ella' ? 3 : 1, peinado: genero === 'ella' ? 1 + Math.floor(t * 3) : Math.floor(t * 2) };
}

/** Nombres de pila de esos años. */
export const PILA: Record<Genero, readonly string[]> = {
  ella: ['Juana', 'Ana', 'Josefa', 'Petrona', 'Gregoria', 'Martina', 'Tomasa', 'Mercedes', 'Pilar', 'Encarnación', 'Bernarda', 'Justa', 'Paula', 'Isidora', 'Ramona', 'Felipa', 'Dolores', 'Victoria'],
  el: ['José', 'Juan', 'Pedro', 'Manuel', 'Santiago', 'Gregorio', 'Martín', 'Tomás', 'Lorenzo', 'Vicente', 'Bernardo', 'Justo', 'Pablo', 'Isidro', 'Ramón', 'Felipe', 'Gervasio', 'Agustín'],
};
/** Uno que no lleve nadie de la familia ni del pago. */
function nombrePropuesto(m: Mundo, genero: Genero): string {
  const usados = nombresUsados(m);
  const libres = PILA[genero].filter((n) => !usados.includes(n));
  const lista = libres.length ? libres : PILA[genero];
  return lista[Math.floor(azar(m) * lista.length)]!;
}

function sumar(m: Mundo, datos: Pick<Hijo, 'nombre' | 'genero' | 'aspecto' | 'nacio' | 'origen' | 'padres'>): Hijo {
  const h: Hijo = { id: idNuevo(m), ...datos, sabe: sinSaber(), carino: datos.origen === 'sangre' ? 50 : 38, estado: 'casa', rumbo: '', murio: 0, pos: null, mirada: { vista: 'frente', espejo: false, paso: 0 } };
  m.hijos.push(h);
  return h;
}

// ---------- Tenerlos ----------
/** Desde el sexto mes, si lo llevás vos: sin galope ni doma. */
export const embarazoAvanzado = (m: Mundo): boolean => m.pareja?.embarazo?.lleva === 'vos' && m.minuto - m.pareja.embarazo.desde >= EMBARAZO.avanzado;

type NoHijo = Parameters<typeof diHijoNo>[2];
function razonContraHijo(m: Mundo, p: Persona, lleva: 'vos' | 'pareja'): NoHijo | null {
  if (edadDe(lleva === 'vos' ? m.yo.nacio : p.nacio, m.minuto) >= EDADES.embarazo) return 'edad';
  if (m.hijos.some((h) => h.origen === 'sangre' && m.minuto - h.nacio < EMBARAZO.espera * MES)) return 'reciente';
  if (m.hijos.filter((h) => conVos(h) && edad(m, h) < 6).length >= EMBARAZO.chicos || m.hijos.length >= HIJOS.tope) return 'muchos';
  if (p.aprecio < EMBARAZO.aprecio || hace(m, p, 'duelo', 6)) return 'aprecio';
  return despensa(m) > 0 ? null : 'comida';
}
/** Lo conversan y tienen que querer los dos: quien juega, eligiéndolo; la otra persona, contestando. */
export function opcionesDeTenerHijos(m: Mundo, p: Persona): Opcion[] {
  const u = m.pareja;
  if (!u || u.persona !== p.id || !rancho(m) || !esAdulto(m.yo.nacio, m.minuto) || !esAdulto(p.nacio, m.minuto)) return [];
  const e = u.embarazo;
  if (e) {
    if (e.partera) return [];
    return [{ id: 'partera', rotulo: `Mandar avisar a ${nombreCorto('curandera')} para el parto`, activo: true, decide: () => (m.trato.curandera >= EMBARAZO.sabina
      ? { dice: [`${nombreCorto('curandera')} mandó decir que viene, y que tengan agua caliente.`], hace: () => { e.partera = true; } }
      : { dice: [`${nombreCorto('curandera')} mandó decir que con vos no tiene confianza todavía. Habría que arrimarse a hablar con ella.`] }) }];
  }
  // Si lo tuviera que llevar quien juega, se dice con todas las letras: nunca se da por hecho.
  const lleva = p.genero === 'ella' ? 'pareja' as const : 'vos' as const;
  return [{
    id: lleva === 'vos' ? 'hijo:vos' : 'hijo', rotulo: lleva === 'vos' ? 'Hablar de tener un hijo, y llevarlo vos' : 'Hablar de tener un hijo', activo: true,
    decide: () => {
      const r = razonContraHijo(m, p, lleva);
      return r ? { dice: [diHijoNo(m, p, r)] } : { dice: [di(m, p, 'hijoSi')], hace: () => { u.embarazo = { desde: Math.floor(m.minuto), lleva, partera: false }; apuntar(m, 'Van a tener un hijo.'); } };
    },
  }];
}

/** Lo que se arriesga hoy: quien pare y la criatura. */
export function riesgoDeParto(m: Mundo): { propio: number; criatura: number } {
  const e = m.pareja?.embarazo;
  const p = laPareja(m);
  if (!e || !p) return { propio: 0, criatura: 0 };
  const anios = edadDe(e.lleva === 'vos' ? m.yo.nacio : p.nacio, m.minuto);
  const mas = (anios >= EMBARAZO.desde ? EMBARAZO.anios : 0) + (despensa(m) ? 0 : EMBARAZO.hambre);
  const f = e.partera ? EMBARAZO.partera : 1;
  return { propio: (EMBARAZO.riesgo + mas) * f, criatura: (EMBARAZO.criatura + mas) * f };
}
/** Con cada hora: los avisos y el día del parto. */
export function correrEmbarazo(m: Mundo, antes: number): void {
  const e = m.pareja?.embarazo;
  if (!e) return;
  const cruzo = (t: number): boolean => antes < e.desde + t && m.minuto >= e.desde + t;
  if (cruzo(EMBARAZO.avanzado) && e.lleva === 'vos') cartel(m, 'Ya pesa la panza: por unos meses, ni galope ni doma.');
  if (cruzo(EMBARAZO.aviso) && !e.partera) cartel(m, riesgoDeParto(m).propio >= EMBARAZO.avisa ? `El parto puede venir difícil. Conviene avisarle a ${nombreCorto('curandera')}.` : `Falta poco para el parto. ${nombreCorto('curandera')} ayudaría.`);
  if (m.minuto >= e.desde + EMBARAZO.dura) parto(m);
}
function parto(m: Mundo): void {
  const u = m.pareja!;
  const e = u.embarazo!;
  const p = laPareja(m)!;
  const r = riesgoDeParto(m);
  const complica = azar(m) < r.propio;
  const vive = azar(m) >= r.criatura;
  u.embarazo = null;
  if (vive) {
    const h = nacer(m, m.yo.id, m.aspecto, p, Math.floor(e.desde + EMBARAZO.dura));
    vivir(m, p, 'nacimiento');
    querer(p, 8);
    apuntar(m, `Nació ${h.nombre}.`);
    cartel(m, `Nació ${h.nombre}. ${h.genero === 'ella' ? 'Es una nena' : 'Es un varón'}, y llora fuerte.`);
  } else {
    vivir(m, p, 'duelo');
    apuntar(m, 'La criatura nació sin vida.');
    cartel(m, 'La criatura no vivió. Nadie tuvo la culpa.');
  }
  if (e.lleva === 'vos') {
    if (complica) cartel(m, 'El parto fue largo y difícil.');
    danar(m, EMBARAZO.dano[complica ? 2 : e.partera ? 0 : 1]!, 'parto');
  } else if (complica) {
    cartel(m, `${p.nombre} murió en el parto. La casa quedó en silencio.`);
    despedir(m, p, 'En un parto');
  }
}
/** Hijo de dos personas. aspecto: el de quien juega o jugaba. */
export function nacer(m: Mundo, de: number, aspecto: Aspecto, p: Persona, nacio: number): Hijo {
  const genero: Genero = azar(m) < 0.5 ? 'ella' : 'el';
  return sumar(m, { nombre: nombrePropuesto(m, genero), genero, aspecto: mezclar(m, aspecto, p.aspecto, genero), nacio, origen: 'sangre', padres: [de, p.id] });
}

// ---------- Criar a quien quedó solo ----------
/** Siempre el mismo gurí durante tres días para la misma persona, así lo que se dice es lo que pasa. */
export function huerfanoDe(m: Mundo, p: Persona): Pick<Hijo, 'nombre' | 'genero' | 'aspecto' | 'nacio'> | null {
  if (!rancho(m) || !esAdulto(m.yo.nacio, m.minuto) || m.hijos.length >= HIJOS.tope || p.conocio < 0 || p.aprecio < 10) return null;
  if (hace(m, p, 'ayuda', 12) || m.hijos.filter((h) => conVos(h) && edad(m, h) < EDADES.grande).length >= EMBARAZO.chicos + 1) return null;
  const turno = Math.floor(diaDe(m.minuto) / 3);
  const s = p.id * 613 + turno * 17;
  if (deCelda(s, 1, 961) >= 0.3) return null;
  const mujer = deCelda(s, 2, 961) < 0.5;
  const q = alguien(m, s, mujer);
  if (!q) return null;
  const nacio = turno * 3 * MINUTOS_DIA - Math.floor((2 + deCelda(s, 3, 961) * 7) * ANIO);
  return { nombre: q.nombre.split(' ')[0]!, genero: mujer ? 'ella' : 'el', aspecto: deGuri(q.aspecto, mujer ? 'ella' : 'el', deCelda(s, 4, 961)), nacio };
}
export function ofrecerHuerfano(m: Mundo, p: Persona): Opcion[] {
  const q = huerfanoDe(m, p);
  if (!q) return [];
  const anios = edadDe(q.nacio, m.minuto);
  return [{ id: 'huerfano', rotulo: `Criar a ${q.nombre}, de ${anios} años, que quedó sin nadie`, activo: true, decide: () => {
    const u = laPareja(m);
    // En una casa de dos, esto también se decide de a dos.
    if (u && u.aprecio < 30) return { dice: [diHijoNo(m, u, 'aprecio')] };
    return { dice: [`${q.nombre} trae un atado con su ropa. No pregunta nada. Se sienta cerca del fuego.`], hace: () => {
      const h = sumar(m, { ...q, origen: 'crianza', padres: u ? [m.yo.id, u.id] : [m.yo.id] });
      vivir(m, p, 'ayuda');
      apuntar(m, `${h.nombre} vino a vivir al rancho.`);
      cartel(m, `${h.nombre} ya está en el rancho.`);
    } };
  } }];
}

// ---------- Hablar con ellos ----------
const mimos = new WeakMap<Hijo, number>();
/** Hermano o hermana cuando ya sigue un hijo. */
export const esHermano = (m: Mundo, h: Hijo): boolean => !h.padres.includes(m.yo.id) && h.padres.some((p) => m.yo.padres.includes(p));
/** Peligro para una criatura: tiros, víboras, gente que te corre. */
export function peligro(m: Mundo): boolean {
  const { pos } = m.jugador;
  return m.buscado >= 40 || m.cruce?.estado === 'persigue' || m.baile?.pelea === 'ahora'
    || m.peones.some((p) => (p.estado === 'persigue' || p.estado === 'apunta' || p.estado === 'recarga') && dist(p.pos, pos) < 340)
    || m.viboras.some((v) => (v.estado === 'alerta' || v.estado === 'ataca') && dist(v.pos, pos) < 80);
}
export function opcionesDeHijo(m: Mundo, h: Hijo): Opcion[] {
  if (!conVos(h)) return [];
  const anios = edad(m, h);
  const r: Opcion[] = [];
  const mimo = (id: string, rotulo: string, dice: string): void => {
    r.push({ id, rotulo, activo: true, decide: () => ({ dice: [dice], hace: () => { if (mimos.get(h) === diaDe(m.minuto)) return; mimos.set(h, diaDe(m.minuto)); h.carino = Math.min(100, h.carino + 3); } }) });
  };
  if (h.rumbo === 'fiebre') r.push({ id: 'cuidar', rotulo: 'Quedarte al lado y bajarle la fiebre', activo: true, decide: () => ({
    dice: [tiene(m, 'marcela') || tiene(m, 'yuyos') ? `Le diste un té de yuyos. ${h.nombre} respira mejor.` : `Le pusiste paños frescos. ${h.nombre} te agarra un dedo y se duerme.`],
    hace: () => { h.rumbo = 'cuidado'; h.carino = Math.min(100, h.carino + 5); } }) });
  if (anios < EDADES.brazos) {
    if (h.origen === 'sangre' && !esHermano(m, h)) r.push({ id: 'nombrar', rotulo: `Ponerle nombre (por ahora, ${h.nombre})`, activo: true, nombre: true, decide: ({ nombre }) => {
      if (nombre === undefined) return { dice: ['Se queda esperando, como si supiera.'] };
      const limpio = typeof nombre === 'string' ? limpiarNombre(nombre) : '';
      if (!limpio || (limpio !== h.nombre && [m.nombre, ...m.hijos.map((q) => q.nombre)].includes(limpio))) return null;
      return { dice: [`${limpio}. Le queda bien.`], hace: () => { h.nombre = limpio; } };
    } });
    mimo('upa', `Tener${lo(h)} a upa`, 'Te mira la cara como si la estuviera aprendiendo.');
    return r;
  }
  r.push({ id: 'charlar', rotulo: 'Conversar', activo: true, decide: () => ({ dice: [diHijo(m, h, anios)] }) });
  if (anios < EDADES.grande) mimo('cuento', 'Contarle un cuento', 'Te corrige las partes que ya sabe.');
  if (anios >= EDADES.acompana) {
    if (h.estado === 'sigue') r.push({ id: 'quedarse', rotulo: 'Mandar a la casa', activo: true, decide: () => ({ dice: ['Bueno. Pero después me contás.'], hace: () => { volver(h); } }) });
    else {
      const otro = m.hijos.some((q) => q.estado === 'sigue');
      r.push({ id: 'seguir', rotulo: 'Pedirle que te acompañe', activo: !otro && !conFiebre(h), decide: () => (peligro(m) ? { dice: ['Hoy no: hay peligro cerca. Se queda en la casa.'] } : { dice: ['¡Voy! ¿Adónde vamos?'], hace: () => { h.estado = 'sigue'; } }) });
    }
  }
  return r;
}
export function parrafosDeHijo(m: Mundo, h: Hijo): string[] {
  const anios = edad(m, h);
  const cuantos = anios < 1 ? 'menos de un año' : anios === 1 ? 'un año' : `${anios} años`;
  const r = [`Tiene ${cuantos}.${h.origen === 'crianza' && !esHermano(m, h) ? ' Llegó de otra casa, y esta ya es la suya.' : ''}`];
  if (h.estado === 'seFue') r.push(h.rumbo === 'familia' ? `No vive en el rancho: se fue con quien ${lo(h)} cuida.` : `Eligió su rumbo: ${{ ciudad: 'está en la ciudad', campo: 'anda por el campo', armas: 'anda con la gente de armas' }[h.rumbo] ?? 'está lejos'}.`);
  else if (h.rumbo === 'fiebre') r.push('Tiene fiebre. Necesita que alguien se quede al lado.');
  else if (h.rumbo === 'cuidado') r.push('Sigue con fiebre, pero está con cuidado.');
  else if (anios < EDADES.brazos) r.push('Duerme, come y manda.');
  return r;
}
function volver(h: Hijo): void { h.estado = 'casa'; }

// ---------- Los días ----------
const DECIDIDO = ['casa', 'ciudad', 'campo', 'armas', 'lejos'];
/** A los 16, según lo que vivió. */
export function elegir(m: Mundo, h: Hijo, minuto: number): void {
  const s = h.sabe;
  const { anio } = fechaDe(minuto);
  const puntos: [string, number][] = [
    ['casa', 18 + h.carino * 0.5 + (s.campo + s.manos) * 0.1], ['ciudad', 22 + s.palabra * 0.35 + s.manos * 0.15],
    ['campo', 22 + (s.caballo + s.lazo) * 0.2], ['armas', 4 + s['mañas'] * 0.3 + s.caballo * 0.1 + (anio >= 1811 ? 16 : 0)],
  ];
  let mejor = -Infinity;
  for (const [que, base] of puntos) { const v = base + azar(m) * 20; if (v > mejor) { mejor = v; h.rumbo = que; } }
  h.estado = h.rumbo === 'casa' ? 'casa' : 'seFue';
  if (h.estado === 'seFue') h.pos = null;
}
/** Una vez por día. */
export function diaDeHijos(m: Mundo): void {
  for (const h of [...m.hijos]) {
    const anios = edad(m, h);
    if (anios >= EDADES.elige && !DECIDIDO.includes(h.rumbo)) {
      elegir(m, h, m.minuto);
      apuntar(m, `${h.nombre} cumplió dieciséis y ${RUMBO_DICE[h.rumbo]}.`);
      cartel(m, `${h.nombre} cumplió dieciséis y ${RUMBO_DICE[h.rumbo]}.`);
    }
    if (!conVos(h)) continue;
    if (m.minuto - h.nacio >= EDADES.acompana * ANIO && m.minuto - h.nacio - MINUTOS_DIA < EDADES.acompana * ANIO) cartel(m, `${h.nombre} cumplió ocho. Ya te puede acompañar.`);
    h.carino = redondo(Math.max(0, h.carino - 0.6));
    if (enCasa(m) && anios >= EDADES.aprende && anios < EDADES.elige) { aprende(h.sabe, 'manos', 0.4); aprende(h.sabe, 'palabra', 0.4); }
    enfermar(m, h, anios);
  }
}
function enfermar(m: Mundo, h: Hijo, anios: number): void {
  if (conFiebre(h)) {
    const t = azar(m);
    const cuidado = h.rumbo === 'cuidado' || enCasa(m);
    if (t < (cuidado ? HIJOS.cuidado : HIJOS.muere)) {
      m.hijos.splice(m.hijos.indexOf(h), 1);
      alArbol(m, { id: h.id, nombre: h.nombre, aspecto: h.aspecto, nacio: h.nacio, murio: Math.floor(m.minuto), causa: 'De fiebre', padres: h.padres, pareja: '', vida: `Vivió poco, y ${lo(h)} quisieron mucho.`, tumba: junto(m), genero: h.genero });
      const p = laPareja(m);
      if (p) vivir(m, p, 'duelo');
      apuntar(m, `Murió ${h.nombre}, de fiebre.`);
      cartel(m, `${h.nombre} no pasó la noche.`);
    } else if (t > 1 - HIJOS.sana) { h.rumbo = ''; cartel(m, `A ${h.nombre} se le fue la fiebre.`); }
    // El cuidado de ayer no alcanza para hoy.
    else h.rumbo = 'fiebre';
    return;
  }
  if (anios >= 6 || h.estado !== 'casa') return;
  if (azar(m) < (m.salud.brotes.length ? HIJOS.brote : HIJOS.fiebre)) { h.rumbo = 'fiebre'; cartel(m, `${h.nombre} amaneció con fiebre. Hay que cuidar${lo(h)}.`); }
}

// ---------- Aprender mirando ----------
const redondo = (v: number): number => Math.round(v * 1000) / 1000;

type Cuenta = { carneo: number; lazo: boolean; obras: number; robos: number; ayudas: number; charla: number };
const contado = (m: Mundo): Cuenta => {
  const v = m.vida;
  let robados = 0;
  for (const c of m.caballos) if (c.robado) robados++;
  return { carneo: v.vacas + v.cueros, lazo: m.vacas.some((q) => q.estado === 'enlazada') || m.caballos.some((c) => c.estado === 'enlazado'), obras: v.obras + v.arboles, robos: v.robos + robados, ayudas: v.ayudas + v.vendimias, charla: m.sabidos.length + m.hechos.length };
};
type Ojos = { vida: Mundo['vida']; antes: Cuenta; falta: number };
const ojos = new WeakMap<Mundo, Ojos>();
/** Dos veces por segundo se mira qué cambió en el mundo: lo que hiciste, lo vieron los que estaban cerca. */
export function aprenderMirando(m: Mundo, dt: number): void {
  let o = ojos.get(m);
  if (!o || o.vida !== m.vida) { ojos.set(m, { vida: m.vida, antes: contado(m), falta: 0.5 }); return; }
  if ((o.falta -= dt) > 0) return;
  o.falta = 0.5;
  const a = o.antes;
  const b = contado(m);
  o.antes = b;
  const visto: [Saber, number][] = [];
  if (b.carneo > a.carneo) visto.push(['campo', SABE.carneada]);
  if (b.lazo && !a.lazo) visto.push(['lazo', SABE.lazo]);
  if (b.obras > a.obras) visto.push(['manos', SABE.manos]);
  if (b.charla > a.charla) visto.push(['palabra', SABE.palabra]);
  if (b.robos > a.robos) visto.push(['mañas', SABE.robo]);
  if (b.ayudas > a.ayudas) visto.push(['campo', SABE.ayuda], ['palabra', SABE.ayuda / 2]);
  if (montado(m) && !m.jugador.durmiendo) visto.push(['caballo', SABE.caballo / 2]);
  if (!visto.length) return;
  for (const [que, n] of visto) aprendeVos(m, que, n * SABE.yo);
  for (const h of m.hijos) if (h.pos && conVos(h) && edad(m, h) >= EDADES.aprende && dist(h.pos, m.jugador.pos) < HIJOS.ve) for (const [que, n] of visto) aprende(h.sabe, que, n);
}
/** Cada hora juntos los acerca. */
export function horaDeHijos(m: Mundo): void {
  if (!m.jugador.durmiendo) for (const h of m.hijos) if (h.pos && dist(h.pos, m.jugador.pos) < HIJOS.ve) h.carino = redondo(Math.min(100, h.carino + 0.35));
}

// ---------- Dónde andan ----------
const RINCONES: readonly Punto[] = [{ x: -30, y: 28 }, { x: 52, y: 34 }, { x: -70, y: 40 }, { x: 84, y: 22 }, { x: 6, y: 44 }, { x: -96, y: 20 }];
type Paso = Andar & { meta: Punto | null };
const pasos = new WeakMap<Hijo, Paso>();
const pasoDe = (h: Hijo): Paso => { let a = pasos.get(h); if (!a) pasos.set(h, (a = { ...andarNuevo(), meta: null })); return a; };
/** Al cambiar la hora o la casa. Los de brazos, adentro; los demás, por el patio. */
export function repartirHijos(m: Mundo): void {
  const casa = rancho(m);
  const cerca = casa && dist(casa.pos, m.jugador.pos) < 1100;
  const adentro = deNoche(m) || m.clima === 'tormenta';
  m.hijos.forEach((h, i) => {
    if (h.estado === 'sigue') return;
    const a = pasoDe(h);
    a.meta = null;
    if (cerca && h.estado === 'casa') {
      const enfermo = conFiebre(h);
      const r = RINCONES[(i + fecha(m).hora) % RINCONES.length]!;
      a.meta = lugarLibre(adentro || enfermo || edad(m, h) < EDADES.brazos ? { x: casa.pos.x + 12 + (i % 3) * 12, y: casa.pos.y - 34 + (i % 2) * 8 } : { x: casa.pos.x + r.x, y: casa.pos.y + r.y }, choque(m));
    }
    if (!a.meta) h.pos = null;
    else if (!h.pos || edad(m, h) < EDADES.brazos) h.pos = { ...a.meta };
  });
}
/** El que va con vos sube atrás cuando montás. */
export const enAncas = (m: Mundo): Hijo | null => (montado(m) && m.hijos.find((h) => h.estado === 'sigue')) || null;

export function moverHijos(m: Mundo, dt: number): void {
  const j = m.jugador.pos;
  let corre: boolean | null = null;
  for (const h of m.hijos) {
    if (h.estado !== 'sigue') {
      if (!h.pos) continue;
      const a = pasoDe(h);
      if (a.meta && dist(h.pos, a.meta) > 3) caminar(m, h, a.meta, HIJOS.andar, dt, a);
      else if (dist(h.pos, j) < 60 && !deNoche(m) && edad(m, h) >= EDADES.brazos) mirarA(h, j);
      else if (h.mirada.paso) h.mirada = { ...h.mirada, paso: 0 };
      continue;
    }
    if (corre ??= peligro(m)) {
      // Nunca queda en el medio: sale para la casa, y si es lejos lo arriman los vecinos.
      volver(h);
      const casa = rancho(m);
      if (!casa || dist(casa.pos, j) >= 1100) h.pos = null;
      else pasoDe(h).meta = lugarLibre({ x: casa.pos.x + 12, y: casa.pos.y - 30 }, choque(m));
      cartel(m, `Hay peligro: ${h.nombre} se vuelve a la casa.`);
      continue;
    }
    if (montado(m)) {
      if (!h.pos || h.pos.x !== j.x || h.pos.y !== j.y) h.pos = { x: j.x, y: j.y };
      if (h.mirada !== m.jugador.mirada) h.mirada = { ...m.jugador.mirada };
      continue;
    }
    const a = pasoDe(h);
    h.pos ??= lugarLibre({ x: j.x - 20, y: j.y + 6 }, choque(m));
    // Se bajó del caballo: baja al lado, no encima.
    if (!choque(m)(h.pos.x, h.pos.y)) h.pos = lugarLibre(h.pos, choque(m));
    const d = dist(h.pos, j);
    if (d > HIJOS.aparece) { h.pos = lugarLibre({ x: j.x + ((h.pos.x - j.x) / d) * HIJOS.atras, y: j.y + ((h.pos.y - j.y) / d) * HIJOS.atras }, choque(m)); a.ruta = andarNuevo().ruta; }
    else if (d > HIJOS.atras) caminar(m, h, j, Math.max(HIJOS.sigue, Math.min(HIJOS.corre, d * 1.5)), dt, a);
    else if (h.mirada.paso) h.mirada = { ...h.mirada, paso: 0 };
  }
}
/** Lo que le queda de la barba y el sombrero de sus padres se ve de grande. */
export function deGrande(h: Pick<Hijo, 'aspecto' | 'genero' | 'id'>): Aspecto {
  return h.genero === 'ella' ? { ...h.aspecto } : { ...h.aspecto, barba: h.id % 3, prenda: h.id % 2 };
}
