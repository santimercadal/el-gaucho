/** Dejar correr los años: quién puede seguir en 1872, quién llegó vivo y qué se guarda. Lo que toca el mundo entero está en mundo.ts. */
import { azar as deCelda } from '../arte/lienzo.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { minutoDelMes } from './campanas.ts';
import { rancho } from './casas.ts';
import { DE_SIEMPRE, anosEnLetras, enPrimera } from './charla-anos.ts';
import { generoDe, vidaDe } from './familia.ts';
import { PILA, conVos, deGrande, mezclar } from './hijos.ts';
import { cercaDeFogon, dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { SALTO, VIEJO } from './numeros-anos.ts';
import { ANIO, HIJOS } from './numeros-familia.ts';
import { TOPES } from './numeros.ts';
import { laPareja } from './pareja.ts';
import { alArbol, alguien, casaPara, deLaFamilia, edadDe, idNuevo, linaje, nombresUsados, padresDe, sembrar } from './personas.ts';
import { apuntar } from './salud.ts';
import { MINUTOS_DIA, fecha, fechaDe, mes } from './tiempo.ts';
import type { Cuento, PaginaVida, Viejo } from './tipos-anos.ts';
import { CARACTERES, type Genero, type Hijo, type Mundo, type Persona } from './tipos.ts';
import { choque, hecha, lugarLibre } from './vivo.ts';

/** El minuto en que se despierta en 1872. */
export const LLEGA = minutoDelMes(mes(SALTO.anio, SALTO.mes)) + SALTO.hora * 60;
/** Azar propio: no gasta el de la partida, y con el panel abierto da siempre lo mismo. */
const suerte = (id: number, nacio: number, que: number): number => deCelda(id * 131 + que, Math.abs(Math.floor(nacio)) % 100003, 971);

// ---------- Cuándo y dónde ----------
/** Tu rancho terminado, si estás en la puerta. */
export function enLaPuerta(m: Mundo): boolean {
  const o = rancho(m);
  return !!o && hecha(o) && dist({ x: o.pos.x, y: o.pos.y + 14 }, m.jugador.pos) <= SALTO.puerta;
}
const generoDeYo = (m: Mundo): Genero | null => m.yo.genero ?? generoDe({ aspecto: m.aspecto });
export function puedeSaltar(m: Mundo): boolean {
  const { anio } = fecha(m);
  return anio >= SALTO.desde && anio <= SALTO.ultimo && m.anos.salto === null && !m.muerte && !m.jugador.durmiendo && !m.guerra.preso && !m.cabildo.preso
    && edadDe(m.yo.nacio, LLEGA) >= SALTO.minimo && (enLaPuerta(m) || cercaDeFogon(m, m.jugador.pos));
}

// ---------- Quién sigue ----------
export type Candidato = {
  clave: string; nombre: string; genero: Genero; aspecto: Aspecto; nacio: number; detalle: string;
  /** El hijo tuyo del que sale; 'propio': es hijo tuyo y nació después; 'criado': de alguien que se crió en el rancho. */
  de: { hijo: number; mismo?: true } | 'propio' | 'criado';
};
type Alguien = { nombre: string; aspecto: Aspecto; nacio: number; genero: Genero };

/** El nombre de la familia: el del primero de la línea que se jugó. */
export function apellidoDe(m: Mundo): string {
  const linea = linaje(m, m.yo.id);
  const primera = m.anos.vidas.find((v) => linea.has(v.id));
  return m.anos.apellido || (primera?.nombre ?? m.nombre).split(' ').at(-1)!;
}
function conApellido(m: Mundo, pila: string): string {
  const a = apellidoDe(m);
  const entero = `${pila} ${a}`;
  return PILA.ella.includes(a) || PILA.el.includes(a) || entero.length > 14 ? pila : entero;
}
/** Cuándo pudo nacer, con padre o madre de esa edad, después del salto y con 20 a 30 años en 1872. null: no da. */
function nacimiento(m: Mundo, de: { nacio: number; genero: Genero | null }, t: number): number | null {
  const [desde, hasta] = de.genero === 'el' ? SALTO.el : SALTO.ella;
  const [joven, mayor] = SALTO.nietos;
  const lo = Math.max(LLEGA - (mayor! + 0.9) * ANIO, de.nacio + desde! * ANIO, m.minuto + 9 * MINUTOS_DIA);
  const hi = Math.min(LLEGA - joven! * ANIO, de.nacio + hasta! * ANIO);
  return hi < lo ? null : Math.floor(lo + t * (hi - lo));
}
function nuevo(m: Mundo, clave: string, padre: Alguien, semilla: number, genero: Genero, usados: string[], de: Candidato['de'], detalle: (g: Genero) => string, otra?: Aspecto): Candidato | null {
  const nacio = nacimiento(m, padre, deCelda(semilla, 1, 972));
  if (nacio === null) return null;
  const pareja = otra ?? alguien(m, semilla * 13 + 5, padre.genero === 'el')?.aspecto ?? padre.aspecto;
  const aspecto = mezclar({ semilla: semilla >>> 0 }, padre.aspecto, pareja, genero);
  const libres = PILA[genero].filter((n) => !usados.includes(n));
  const pila = libres[Math.floor(deCelda(semilla, 2, 972) * libres.length)] ?? PILA[genero][0]!;
  usados.push(pila);
  // El sombrero, a la mitad: de grande ya no va en cabeza.
  const grande = deGrande({ aspecto, genero, id: semilla % 997 });
  if (genero === 'el') grande.sombrero = deCelda(semilla, 3, 972) < 0.75 ? 1 + Math.floor(deCelda(semilla, 4, 972) * 2) : 0;
  return { clave, nombre: conApellido(m, pila), genero, aspecto: grande, nacio, de, detalle: `${detalle(genero)}, ${edadDe(nacio, LLEGA)} años.` };
}
const de = (n: string): string => `de ${n}`;
const siguen = (h: Hijo): boolean => h.estado !== 'murio' && h.rumbo !== 'lejos' && (h.estado !== 'seFue' || h.carino >= HIJOS.carinoVuelve);

/** Quien se crió en el rancho, si no hubo hijos: es la madre o el padre de quien sigue. */
export function criado(m: Mundo): Alguien {
  const semilla = m.yo.id * 7 + (Math.abs(Math.floor(m.yo.nacio)) % 9973);
  const genero: Genero = deCelda(semilla, 5, 972) < 0.5 ? 'ella' : 'el';
  const q = alguien(m, semilla * 3 + 1, genero === 'ella') ?? { nombre: genero === 'ella' ? 'Justa' : 'Justo', aspecto: m.aspecto };
  return { ...q, genero, nacio: Math.floor(LLEGA - (44 + deCelda(semilla, 6, 972) * 3) * ANIO) };
}
/** Dos o tres para elegir. Puro y estable: los mismos mientras no cambie la familia. */
export function candidatos(m: Mundo): Candidato[] {
  const usados = nombresUsados(m);
  const r: Candidato[] = [];
  const suma = (c: Candidato | null): void => { if (c && r.length < SALTO.candidatos) r.push(c); };
  const hijos = m.hijos.filter(siguen).sort((a, b) => Number(conVos(b)) - Number(conVos(a)) || a.nacio - b.nacio);
  const da = (h: Hijo): boolean => nacimiento(m, h, 0) !== null;
  const conNietos = hijos.filter(da);
  for (const h of conNietos.slice(0, SALTO.candidatos)) {
    const s = h.id * 7919 + (Math.abs(Math.floor(h.nacio)) % 99991);
    const primero: Genero = deCelda(s, 7, 972) < 0.5 ? 'ella' : 'el';
    // Con un hijo solo, se elige entre dos hermanos.
    for (const g of conNietos.length > 1 ? [primero] : [primero, primero === 'ella' ? 'el' : 'ella'] as Genero[])
      suma(nuevo(m, `n${h.id}${g}`, { ...h, aspecto: deGrande(h) }, s + (g === 'ella' ? 1 : 2), g, usados, { hijo: h.id }, (q) => `${q === 'ella' ? 'Tu nieta' : 'Tu nieto'}, ${q === 'ella' ? 'hija' : 'hijo'} ${de(h.nombre)}`));
  }
  for (const h of hijos.filter((q) => !da(q) && edadDe(q.nacio, LLEGA) <= SALTO.hijo && edadDe(q.nacio, LLEGA) >= SALTO.nietos[0]!))
    suma({ clave: `h${h.id}`, nombre: h.nombre, genero: h.genero, aspecto: deGrande(h), nacio: h.nacio, de: { hijo: h.id, mismo: true }, detalle: `${h.genero === 'ella' ? 'Tu hija' : 'Tu hijo'}, ${edadDe(h.nacio, LLEGA)} años.` });
  if (r.length) return r;
  const s = m.yo.id * 7919 + (Math.abs(Math.floor(m.yo.nacio)) % 99991);
  const yo: Alguien = { nombre: m.nombre, aspecto: m.aspecto, nacio: m.yo.nacio, genero: generoDeYo(m) ?? 'ella' };
  const pareja = laPareja(m);
  const suyo = nacimiento(m, yo, 0) !== null && (!pareja || pareja.genero === 'el' || nacimiento(m, pareja, 0) !== null);
  for (const g of ['ella', 'el'] as const) {
    if (suyo) suma(nuevo(m, `p${g}`, yo, s + (g === 'ella' ? 1 : 2), g, usados, 'propio', (q) => `${q === 'ella' ? 'Tu hija' : 'Tu hijo'}. Nació después`, pareja?.aspecto));
    else suma(nuevo(m, `c${g}`, criado(m), s + (g === 'ella' ? 3 : 4), g, usados, 'criado', (q) => `${q === 'ella' ? 'Hija' : 'Hijo'} ${de(criado(m).nombre)}, que se crió en tu rancho`));
  }
  return r;
}

// ---------- El libro ----------
const CALLAR = /sigue en el rancho|^Pasaste una estación|^Quisiste dejar/;
/** Su almanaque, dicho por quien lo vivió. */
const suyos = (m: Mundo, desde: number): Cuento[] => m.apuntes.filter((q) => q.minuto >= desde && !CALLAR.test(q.texto)).map((q) => ({ minuto: q.minuto, texto: enPrimera(q.texto) }));
/** Pocos y repartidos a lo largo de la vida. Lo vivido va antes que lo que contaron. */
export function salteados(todos: readonly Cuento[], cuantos: number): Cuento[] {
  const vividos = todos.filter((q) => !q.texto.startsWith('Me contaron'));
  const de = vividos.length >= cuantos ? vividos : todos;
  return de.length <= cuantos ? [...de] : Array.from({ length: cuantos }, (_, i) => de[Math.floor(((i + 0.5) * de.length) / cuantos)]!);
}
function deQuien(m: Mundo, genero: Genero | null, padres: readonly number[]): string {
  const todos = [...m.arbol, ...m.personas, ...m.hijos];
  const nombres = padres.flatMap((p) => todos.find((q) => q.id === p)?.nombre ?? []).slice(0, 3);
  if (!nombres.length) return 'Llegó al pago sin decir de quién era.';
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)!}` : nombres[0]!;
  return `${genero === 'ella' ? 'Hija de' : genero === 'el' ? 'Hijo de' : 'De la casa de'} ${lista}.`;
}
export function pagina(m: Mundo, q: Omit<PaginaVida, 'de' | 'hechos' | 'donde'>, padres: readonly number[], donde: Punto | null): PaginaVida {
  const desde = Math.max(0, ...m.anos.vidas.map((v) => v.murio ?? 0));
  return { ...q, de: deQuien(m, q.genero, padres), hechos: salteados(suyos(m, desde), 3).map((c) => c.texto), donde };
}

// ---------- Las cruces ----------
/** Un lugar libre en la hilera de cruces, al costado de la casa. */
export function sepultura(m: Mundo, casa: Punto): Punto {
  const libre = choque(m);
  for (let i = 0; i < 24; i++) {
    const p = { x: casa.x + 78 + (i % 4) * 22, y: casa.y - 22 + Math.floor(i / 4) * 26 };
    if (libre(p.x, p.y) && !m.tumbas.some((t) => dist(t.pos, p) < 18)) return p;
  }
  return lugarLibre({ x: casa.x + 78, y: casa.y - 22 }, libre);
}
export function cruz(m: Mundo, quien: { nombre: string; aspecto: Aspecto }, minuto: number, pos: Punto): void {
  m.tumbas.push({ pos, nombre: quien.nombre, minuto, enterrada: true, tela: quien.aspecto.tela, bolsa: [], plata: 0 });
  while (m.tumbas.length > TOPES.cruces) m.tumbas.shift();
}

// ---------- El salto ----------
/** Lo que el salto borra y hay que saber después. */
export type Antes = { minuto: number; nombre: string; aspecto: Aspecto; genero: Genero | null; vida: string; apellido: string; fama: number; cuentos: Cuento[]; pagina: PaginaVida; lugar: Punto; renombre: Mundo['renombre']; sabe: Mundo['sabe']; visto: Mundo['visto']; apuntes: number };
export function recordar(m: Mundo): Antes {
  const genero = generoDeYo(m);
  const vida = vidaDe(m);
  const casa = rancho(m);
  return {
    minuto: m.minuto, nombre: m.nombre, aspecto: { ...m.aspecto }, genero, vida, apellido: apellidoDe(m), fama: m.fama, cuentos: suyos(m, Math.floor(m.vida.nacio)),
    pagina: pagina(m, { id: m.yo.id, nombre: m.nombre, genero, aspecto: { ...m.aspecto }, nacio: Math.floor(m.yo.nacio), murio: null, vida }, m.yo.padres, null),
    lugar: casa && hecha(casa) ? { ...casa.pos } : { ...m.jugador.pos }, renombre: m.renombre, sabe: m.sabe, visto: m.visto, apuntes: m.apuntes.length,
  };
}

const NADIE = { vista: 'frente', espejo: false, paso: 0 } as const;
/** Mezclados siempre igual, con algo de lo que cuenta cualquiera. */
function mezclados(todos: Cuento[], id: number, cuando: number): Cuento[] {
  const de = [...salteados(todos, VIEJO.cuentos - 3), ...DE_SIEMPRE.slice(0, todos.length > 8 ? 3 : 4).map((texto, i) => ({ minuto: Math.max(0, Math.floor(cuando - (3 + i * 2) * ANIO)), texto }))];
  return de.map((q, i) => ({ q, t: deCelda(id * 31 + i, 9, 973) })).sort((a, b) => a.t - b.t).map(({ q }) => q);
}
/** Con todo lo demás ya reiniciado: quién quedó, quién no, y quién sos. m.yo, m.hijos y m.personas son todavía los de antes. */
export function asentar(m: Mundo, c: Candidato, antes: Antes): void {
  const yo = m.yo;
  const pareja = laPareja(m);
  const deLaCasa = m.personas.filter((p) => deLaFamilia(m, p));
  const hijos = m.hijos.filter((h) => h.estado !== 'murio');
  const nietoDe = typeof c.de === 'object' ? c.de.hijo : -1;
  const mismo = typeof c.de === 'object' && c.de.mismo === true;
  let id = idNuevo(m);
  const crio = c.de === 'criado' ? { id: id++, ...criado(m), padres: [yo.id] } : null;
  const seguis = mismo ? nietoDe : id++;
  const edad = (nacio: number): number => edadDe(nacio, LLEGA);
  const vive = (q: { id: number; nacio: number }): boolean => {
    const e = edad(q.nacio);
    return e <= SALTO.tope && suerte(q.id, q.nacio, 1) < (e < 55 ? SALTO.joven : SALTO.joven + ((SALTO.viejo - SALTO.joven) * (e - 55)) / (SALTO.tope - 55));
  };
  /** Un día entre el salto y la llegada, a una edad creíble y nunca antes de "desde". */
  const muere = (q: { id: number; nacio: number }, desde = 0): number => {
    const lo = Math.max(antes.minuto + 6 * MINUTOS_DIA, desde);
    const hi = Math.min(LLEGA - 24 * MINUTOS_DIA, Math.max(lo + ANIO, q.nacio + SALTO.tope * ANIO));
    const t = Math.max(suerte(q.id, q.nacio, 2), edad(q.nacio) - 55 > 0 ? 0.35 : 0);
    return Math.floor(lo + t * Math.max(0, hi - lo));
  };

  // Primero los nombres, después quién vive: el árbol necesita que todos existan.
  m.hijos = [];
  m.pareja = null;
  m.personas = [];
  const persona = (q: { id: number; nombre: string; aspecto: Aspecto; nacio: number; genero: Genero; padres: readonly number[] }, casa: string): void => {
    m.personas.push({ id: q.id, nombre: q.nombre, genero: q.genero, aspecto: { ...q.aspecto }, nacio: Math.floor(q.nacio), caracter: CARACTERES[q.id % CARACTERES.length]!, plan: 'tierra', casa, aprecio: 60, recuerdos: [], conocio: Math.floor(LLEGA),
      estado: 'comprometida', murio: 0, pos: null, mirada: { ...NADIE }, ...(q.padres.length ? { padres: [...q.padres] } : {}) } satisfies Persona);
  };
  const finados: { minuto: number; hace: () => void }[] = [];
  const muerto = (q: { id: number; nombre: string; aspecto: Aspecto; nacio: number; genero: Genero | null; padres: readonly number[] }, vida: string, pareja: string, desde = 0): void => {
    const minuto = muere(q, desde);
    finados.push({ minuto, hace: () => {
      const pos = sepultura(m, antes.lugar);
      cruz(m, q, minuto, pos);
      alArbol(m, { id: q.id, nombre: q.nombre, aspecto: { ...q.aspecto }, nacio: Math.floor(q.nacio), murio: minuto, causa: 'Por los años', padres: [...q.padres], pareja, vida, tumba: { ...pos }, ...(q.genero ? { genero: q.genero } : {}) });
      if (q.id === yo.id) Object.assign(antes.pagina, { murio: minuto, donde: { ...pos } });
    } });
  };

  // Quien se jugaba: si la edad le da, llegó.
  const yoVive = edad(yo.nacio) <= SALTO.tope;
  const suYo = { id: yo.id, nombre: antes.nombre, aspecto: antes.aspecto, nacio: yo.nacio, genero: antes.genero, padres: yo.padres };
  if (yoVive) persona({ ...suYo, genero: antes.genero ?? 'el' }, 'rancho');
  else muerto(suYo, antes.vida, pareja?.nombre ?? '');

  // Tu madre o tu padre: si no hay otro que cuente, llegó seguro.
  const madre = crio ?? hijos.find((h) => h.id === nietoDe && !mismo) ?? null;
  let cuenta: { id: number; nombre: string; aspecto: Aspecto; genero: Genero | null } | null = yoVive ? suYo : null;
  if (madre) {
    const q = { ...madre, aspecto: 'origen' in madre ? deGrande(madre) : madre.aspecto };
    if (!cuenta || vive(q)) { persona(q, 'rancho'); cuenta ??= q; }
    else muerto(q, 'Vivió y trabajó en el rancho.', '', c.nacio + ANIO);
  }
  for (const p of deLaCasa) {
    const deCasa = p.casa === 'rancho' || p === pareja;
    const cuentaElla = !cuenta && p === pareja && edad(p.nacio) <= SALTO.tope;
    if (cuentaElla || (vive(p) && deCasa)) { persona({ ...p, padres: padresDe(p) }, 'rancho'); if (cuentaElla) cuenta = p; }
    else if (deCasa) muerto({ ...p, padres: padresDe(p) }, p === pareja ? `Vivió con ${antes.nombre}.` : 'Terminó sus días en el rancho.', p === pareja ? antes.nombre : '', c.de === 'propio' && p === pareja ? c.nacio + ANIO : 0);
  }
  // Tus tíos: algunos andan por el pago, otros tienen su cruz, de los demás no se supo.
  let tios = 0;
  for (const h of hijos) {
    if (h.id === nietoDe || tios >= SALTO.tios) continue;
    tios++;
    const q = { ...h, aspecto: deGrande(h) };
    if (vive(h)) persona(q, casaPara(LLEGA, h.id * 7 + 3, true));
    else if (conVos(h)) muerto(q, 'Se quedó en el pago.', '');
  }
  for (const f of finados.sort((a, b) => a.minuto - b.minuto)) f.hace();

  const padres = mismo ? hijos.find((h) => h.id === nietoDe)!.padres : c.de === 'propio' ? [yo.id, ...(pareja && pareja.nacio + 18 * ANIO < c.nacio ? [pareja.id] : [])] : [madre!.id];
  const hijo = mismo ? hijos.find((h) => h.id === nietoDe)! : null;
  const sabe = Object.fromEntries(Object.keys(yo.sabe).map((k) => [k, Math.round(hijo ? hijo.sabe[k as keyof typeof hijo.sabe] : 12 + suerte(seguis, c.nacio, k.length + 5) * 14)])) as Mundo['yo']['sabe'];
  m.yo = { id: seguis, nacio: c.nacio, sabe, padres, genero: c.genero };
  // Que nadie quede como hijo de quien ya no está en ninguna lista.
  const estan = new Set([m.yo, ...m.arbol, ...m.personas].map((q) => q.id));
  for (const q of [m.yo, ...m.arbol, ...m.personas]) if (q.padres) q.padres = q.padres.filter((p) => estan.has(p));
  for (const p of m.personas) if (p.padres && !p.padres.length) delete p.padres;
  sembrar(m, true);
  m.cura = { paso: Math.floor(m.minuto) - MINUTOS_DIA, esta: false };

  // Lo que se hereda sin haberlo hecho: parte de la fama, el conocimiento del campo y el nombre.
  m.fama = Math.round(antes.fama * SALTO.fama);
  m.renombre = Object.fromEntries(Object.entries(antes.renombre).map(([k, v]) => [k, Math.round((v ?? 0) * SALTO.renombre)]).filter(([, v]) => v !== 0)) as Mundo['renombre'];
  m.sabe = [...antes.sabe];
  m.visto = [...antes.visto];
  const viejo: Viejo | null = cuenta && {
    id: cuenta.id, nombre: cuenta.nombre, aspecto: { ...cuenta.aspecto }, genero: cuenta.genero, propio: cuenta.id === yo.id, fin: null, van: 0, cuentos: mezclados(antes.cuentos, yo.id, antes.minuto),
    hasta: finDe(cuenta.id, m.personas.find((p) => p.id === cuenta.id)!.nacio),
  };
  m.anos = { version: 1, salto: Math.floor(antes.minuto), apellido: antes.apellido, fama: m.fama, lugar: antes.lugar, viejo, vidas: [...m.anos.vidas.filter((v) => v.id !== yo.id), antes.pagina] };
  m.apuntes = [];
  apuntar(m, `Pasaron ${anosEnLetras(SALTO.anio - fechaDe(antes.minuto).anio)} años.`);
  apuntar(m, `${m.nombre} sigue en el rancho.`);
}
/** Una mañana entre 1873 y 1879. Con muchos años encima, más cerca. */
function finDe(id: number, nacio: number): number {
  const anos = VIEJO.hasta - VIEJO.desde + 1;
  const mucho = edadDe(nacio, LLEGA) > 76 ? 0.6 : 1;
  return minutoDelMes(mes(VIEJO.desde, 1)) + Math.floor(suerte(id, nacio, 3) * mucho * anos * 12) * MINUTOS_DIA + VIEJO.hora * 60;
}
