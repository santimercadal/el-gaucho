/** Los paneles de la pulpería: la mesa, los tragos, la libreta, quien viene a cobrar y las piñas. Sin Phaser. */
import { conHabla } from './habla.ts';
import { nombreCaballo } from '../sim/caballos.ts';
import { apuro, aMano, aspectoCobrador, credito, debeJuego, nombreCobrador, pulperoCerca, valeEnPago } from '../sim/deudas.ts';
import { dist } from '../sim/lugares.ts';
import { noPagaElJuego, ponchoPuesto, seNiega, valeApuesta, valeEnMesa } from '../sim/mesa.ts';
import { reglasConga } from '../sim/conga.ts';
import { RADIO } from '../sim/numeros.ts';
import { FIADO, MESA, MONA, PINAS, TRAGO } from '../sim/numeros-pulperia.ts';
import { aspectoParroquiano, conocido, elParroquiano, nombreCon, presentes } from '../sim/parroquia.ts';
import { LEE } from '../sim/pinas.ts';
import { NOMBRE_TRAGO, carta, mareo } from '../sim/tragos.ts';
import type { Apuesta, Deuda, Mesa, Mundo } from '../sim/tipos.ts';
import { enMano, NOMBRE_ARTICULO, icono, mayuscula, mensaje, reales } from './paneles-comun.ts';
import { invitar } from './paneles-gente.ts';
import type { Estado, Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;
type Juego = Mesa['juego'];

const aviso = (titulo: string, texto: string, boton = 'Está bien'): Panel => ({ titulo, parrafos: [{ texto }], lista: [], pie: [{ id: 'cerrar', rotulo: boton }], cerrar: true });
const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };

// ---------- El mostrador ----------

/** Los botones que suma la charla con el pulpero que se tiene al lado. */
export function mostrador(m: Mundo, con: string): Opcion[] {
  const aca = pulperoCerca(m)?.con === con;
  const pie: Opcion[] = [];
  if (aca && carta(m).length) pie.push({ id: 'tragos', rotulo: 'Tomar algo' });
  if (m.deudas.length || m.deben.length || (aca && credito(m, con) > 0)) pie.push({ id: 'libreta', rotulo: 'Libreta' });
  return pie;
}
/** El que alterna entre pagar en el acto y anotar. Solo si hay crédito, o para volver atrás. */
export function botonFiado(m: Mundo, con: string, fiado: boolean): Opcion[] {
  const hay = pulperoCerca(m)?.con === con && credito(m, con) > 0;
  return fiado || hay ? [{ id: 'fiado', rotulo: fiado ? 'Pagar' : 'A la libreta' }] : [];
}
export const cuantoFia = (m: Mundo, con: string): Parrafo => ({ texto: `Te fían todavía ${reales(credito(m, con))}.`, tono: 'tenue' });

export function tragos(m: Mundo, e: De<'tragos'>): Panel {
  const hay = pulperoCerca(m)?.con === e.con ? carta(m) : [];
  const lista: Opcion[] = hay.map((t) => ({
    id: `tr:${t}`, rotulo: NOMBRE_TRAGO[t], detalle: reales(TRAGO[t].precio),
    tenue: TRAGO[t].precio > (e.fiado ? credito(m, e.con) : m.jugador.plata),
  }));
  const mareado = mareo(m) >= MONA.mareado / MONA.tumba;
  return {
    titulo: 'El mostrador',
    parrafos: [
      { texto: !hay.length ? 'No hay quién sirva.' : mareado ? 'El mostrador se mueve solo. Vos sabrás.' : '¿Qué va a ser?' },
      e.fiado ? cuantoFia(m, e.con) : { texto: enMano(m), tono: 'tenue' },
      ...mensaje(e.mensaje),
    ],
    lista, pie: [...botonFiado(m, e.con, e.fiado), VOLVER], cerrar: true,
  };
}

// ---------- La libreta ----------

export const comoViene = (m: Mundo, d: Deuda): string => ['al día', 'atrasada', 'te buscan'][apuro(m, d)]!;
/** Lo que llevás y alguien toma en pago. */
const enPago = (m: Mundo, prefijo: string): Opcion[] => m.jugador.bolsa.flatMap((b, i) => {
  const vale = valeEnPago(b.articulo, b.calidad);
  return vale ? [{ id: `${prefijo}:${i}`, icono: icono(b, m.minuto), rotulo: NOMBRE_ARTICULO[b.articulo], detalle: `vale ${vale}${b.cantidad > 1 ? ' c/u' : ''}` }] : [];
});

export function libreta(m: Mundo, e: De<'libreta'>): Panel {
  const d = m.deudas.find((q) => q.con === e.con);
  const d0 = m.deudas.length > 0;
  if (!d) {
    const lista: Opcion[] = [
      ...m.deudas.map((q) => ({ id: `d:${q.con}`, rotulo: nombreCon(q.con), detalle: `-${q.cuanto} · ${q.clase} · ${comoViene(m, q)}`, destacado: apuro(m, q) > 0 })),
      ...m.deben.map((q) => ({ id: `h:${q.quien}`, rotulo: nombreCon(q.quien), detalle: `te debe ${q.cuanto}` })),
    ];
    return {
      titulo: 'La libreta',
      parrafos: [
        { texto: lista.length ? 'Las cuentas, en reales.' : 'No debés ni te deben. Raro.' },
        ...(d0 ? [{ texto: `${enMano(m)}`, tono: 'tenue' as const }] : []),
        ...(debeJuego(m) ? [{ texto: 'La deuda de juego es la peor vista.', tono: 'alerta' as const }] : []),
        ...mensaje(e.mensaje),
      ],
      lista, pie: [VOLVER], cerrar: true,
    };
  }
  const titulo = `Deuda con ${nombreCon(d.con)}`;
  const aca = aMano(m, d.con);
  if (aca && e.pagando) {
    const lista = enPago(m, 'b');
    return {
      titulo,
      parrafos: [{ texto: lista.length ? `Debés ${reales(d.cuanto)}. ¿Qué dejás?` : 'No llevás nada que le sirva.' }, ...mensaje(e.mensaje)],
      lista, pie: [VOLVER], cerrar: true,
    };
  }
  if (aca && e.confirma) return {
    titulo, cerrar: true, lista: [],
    parrafos: [{ texto: `¿Le decís en la cara que no le pagás los ${reales(d.cuanto)}?`, tono: 'alerta' }, { texto: 'Te quedás con la plata. Perdés el nombre, no te fía nadie y va a salir a buscarte.' }, ...mensaje(e.mensaje)],
    pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'negarse', rotulo: 'No le pago', destacado: true }],
  };
  const pulpero = !elParroquiano(d.con);
  const parrafos: Parrafo[] = [
    { texto: `Debés ${reales(d.cuanto)}, de ${d.clase}. ${d.niega ? 'Le dijiste que no pagás.' : ['Viene al día.', 'Está atrasada.', 'Ya te mandan a buscar.'][apuro(m, d)]!}`, ...(apuro(m, d) ? { tono: 'alerta' as const } : {}) },
    { texto: enMano(m), tono: 'tenue' },
  ];
  if (!aca) parrafos.push({ texto: 'No está acá. Se paga en la cara.' });
  else if (pulpero) parrafos.push({ texto: `Trabajando se descuentan hasta ${reales(FIADO.trabajo)}, y se te va el día.`, tono: 'tenue' });
  const { plata } = m.jugador;
  const mitad = Math.ceil(d.cuanto / 2);
  const lista: Opcion[] = aca ? [
    { id: 'plata', rotulo: plata > 0 && plata < d.cuanto ? 'Pagar lo que tenés' : 'Pagar todo', detalle: reales(Math.min(d.cuanto, plata || d.cuanto)), tenue: !plata },
    ...(mitad < d.cuanto && plata > mitad ? [{ id: 'mitad', rotulo: 'Pagar la mitad', detalle: reales(mitad) }] : []),
    { id: 'cosas', rotulo: 'Pagar con cosas' },
    ...(pulpero ? [{ id: 'trabajo', rotulo: 'Trabajar por la deuda' }] : []),
  ] : [];
  const pie: Opcion[] = [e.trasMesa === undefined ? VOLVER : { id: 'volver', rotulo: 'Quedar debiendo' }, ...(aca && !d.niega ? [{ id: 'nada', rotulo: 'No le pago' }] : [])];
  return { titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true };
}

// ---------- Quien viene a cobrar ----------

/** Está encima: recién ahí se le puede contestar. */
const alLado = (m: Mundo): boolean => !!m.cobrador && dist(m.cobrador.pos, m.jugador.pos) <= RADIO.trato + 12;

function reclamo(d: Deuda, cuantos: number): string {
  const n = reales(d.cuanto);
  const de = elParroquiano(d.con) ? 'los míos' : `los de ${nombreCon(d.con)}`;
  const dicho = d.faltas === 0 ? `«Buenas. Vengo por ${n}: ${de}.»` : d.faltas === 1 ? `«Ya hablamos de ${n}. Yo hablé, por lo menos.»` : `«${n}. Hoy.»`;
  return cuantos > 1 ? `${dicho} Vino con ${cuantos - 1} más, que no abren la boca.` : dicho;
}
export function cobrador(m: Mundo, e: De<'cobrador'>): Panel {
  const p = reclamando(m, e), c = m.cobrador;
  return c && p.retrato && e.vista !== 'cosas' ? conHabla(m, { tipo: 'parroquiano', id: c.con }, p) : p;
}
function reclamando(m: Mundo, e: De<'cobrador'>): Panel {
  const c = m.cobrador;
  const d = c && c.estado !== 'seVa' ? m.deudas.find((q) => q.con === c.con) : undefined;
  if (!c || !d) return aviso('Por la deuda', e.mensaje || 'Ya se fue.');
  const p = elParroquiano(c.con);
  const base = { titulo: nombreCobrador(c.con), retrato: true, cara: { aspecto: p ? aspectoParroquiano(p) : aspectoCobrador() }, cerrar: true };
  if (e.vista === 'cosas') {
    const lista = aMano(m, c.con) ? enPago(m, 'b') : [];
    return { ...base, parrafos: [{ texto: lista.length ? '«A ver qué traés.»' : 'No llevás nada que le sirva.' }, ...mensaje(e.mensaje)], lista, pie: [VOLVER] };
  }
  const lista: Opcion[] = [];
  if (aMano(m, c.con)) lista.push({ id: 'plata', rotulo: 'Pagar con plata', detalle: reales(d.cuanto) }, { id: 'cosas', rotulo: 'Pagar con cosas' });
  if (alLado(m)) lista.push({ id: 'plazo', rotulo: 'Pedir plazo' }, { id: 'mentir', rotulo: '«Ya pagué»' }, { id: 'pelear', rotulo: 'Pelear', destacado: true });
  return {
    ...base,
    parrafos: [{ texto: reclamo(d, c.cuantos) }, ...(lista.length ? [] : [{ texto: 'Todavía está lejos.', tono: 'tenue' as const }]), ...mensaje(e.mensaje)],
    lista, pie: lista.length ? [] : [{ id: 'cerrar', rotulo: 'Está bien' }],
  };
}

// ---------- A las piñas ----------

const comoEsta = (parte: number): string => (parte >= 0.6 ? 'entero' : parte >= 0.3 ? 'golpeado' : 'tambaleando');
export function pinas(m: Mundo, e: De<'pinas'>): Panel {
  const p = m.pinas;
  if (!p) return { ...aviso('Las piñas', e.mensaje || 'Se terminó.', e.mensaje.includes('en el suelo') ? 'Levantarse' : 'Está bien'), cerrar: false };
  const q = elParroquiano(p.contra);
  const nombre = q?.nombre ?? nombreCobrador(p.contra);
  return {
    titulo: nombre,
    retrato: true, cara: { aspecto: q ? aspectoParroquiano(q) : aspectoCobrador() },
    parrafos: [
      { texto: LEE[p.amaga], tono: 'titulo' },
      { texto: `Vos: ${comoEsta(p.vos / 100)}. El otro: ${comoEsta(p.otro / (80 + (p.cuantos - 1) * 100 * PINAS.otro))}.` },
      ...(p.cuantos > 1 ? [{ texto: `Son ${p.cuantos} contra vos.`, tono: 'alerta' as const }] : []),
      { texto: 'Pegar le gana a agarrar; agarrar, a cubrirse; cubrirse, a pegar.', tono: 'tenue' },
      ...mensaje(e.mensaje),
    ],
    lista: [{ id: 'g:pegar', rotulo: 'Pegar' }, { id: 'g:cubrirse', rotulo: 'Cubrirse' }, { id: 'g:agarrar', rotulo: 'Agarrar' }],
    pie: [{ id: 'g:correr', rotulo: 'Correr' }],
    cerrar: false,
  };
}

// ---------- La mesa ----------

export const NOMBRE_JUEGO: Record<Juego, string> = { truco: 'Truco', conga: 'Conga', taba: 'Taba' };
/** ¿Con esa cantidad de gente, además de vos, se arma? */
export const seArma = (juego: Juego, n: number): boolean => (juego === 'truco' ? n === 1 || n === 3 || n === 5 : n >= 1 && n <= 3);
export const CUPO: Record<Juego, number> = { truco: 5, conga: 3, taba: 3 };
export const estanEn = (m: Mundo, lugar: string): string[] => presentes(m, lugar).map((q) => q.quien.id);
/** Los marcados que todavía están. */
export const marcados = (m: Mundo, e: De<'mesa'>): string[] => { const hay = estanEn(m, e.lugar); return e.con.filter((id) => hay.includes(id)); };
/** Lo que cuesta convidar a todos, o 0 si no hay quién sirva o a quién. */
const vuelta = (m: Mundo, lugar: string): number => { const n = estanEn(m, lugar).length; return pulperoCerca(m) && n ? (n + 1) * TRAGO.cana.precio : 0; };

export const REGLAS: Record<Juego, readonly string[]> = {
  truco: [
    'Tres cartas cada uno. Se da vuelta otra: la muestra. Gana la mano quien gana dos de tres vueltas. Se juega a 30 o a 40.',
    'Las piezas son del palo de la muestra: 2, 4, 5, 11 y 10, en ese orden. Si la muestra es una de ellas, el 12 toma su lugar.',
    'Abajo, las matas: 1 de espada, 1 de basto, 7 de espada, 7 de oro.',
    'Después: 3, 2, 1 de copa y de oro, 12, 11, 10, 7 de copa y de basto, 6, 5 y 4.',
    'Parda es empate. Parda la primera: decide la que sigue. Parda otra: gana quien ganó la primera. Las tres: gana el mano.',
    'Truco querido vale 2; retruco, 3; vale cuatro, 4. No querido, uno menos. Sube solo quien quiso el canto anterior.',
    'El envido se canta antes de tirar la primera carta. Dos del mismo palo: se suman, más 20. Las figuras valen 0.',
    'Las tres distintas: la más alta. Empate: gana el mano.',
    'Con pieza: la pieza (2: 30; 4: 29; 5: 28; 11 y 10: 27) más la mejor de las otras.',
    'Envido vale 2; real envido, 3; falta envido, lo que le falta al que va ganando. Se suman. No querer paga lo ya querido, o 1.',
    'Flor: tres del mismo palo, una pieza y dos del mismo palo, o dos piezas. Vale 3, va antes de la primera carta y anula el envido.',
    'La flor sin piezas suma las tres más 20. Con piezas: la mayor entera, la última cifra de las otras, y las comunes.',
    'Contra otra flor: flor contra flor (3), con flor envido (5), con flor real envido (6) o contraflor al resto (el partido).',
    'La flor nadie te la avisa. Si no la cantás y se ve, son 3 para el otro, más el truco, y perdés la mano.',
    'Los tantos los decís vos. Contarlos mal cuesta los tantos y la mano. Si el otro contó mal, reclamá al ver las cartas.',
    'Cantar sin cartas está permitido. Que te crean es otra cosa.',
  ],
  conga: [
    'De dos a cuatro, siete cartas. En tu turno levantás del mazo o del pozo y tirás una.',
    'Juegos: tres o cuatro del mismo número, o escalera de tres o más del mismo palo. Después del 7 viene el 10.',
    'El comodín hace de cualquier carta, uno por juego. Suelto, cuesta 25.',
    'Cortás con lo suelto sumando 5 o menos. Hay mesas donde solo se corta en cero. Cortar en cero resta 10.',
    'Cada uno suma lo que le quedó suelto. El 10 vale 8, el 11 vale 9 y el 12 vale 10. Las demás, su número.',
    'El que llega a la meta sale. Una vez puede reengancharse, pagando otra apuesta.',
    'Conga es una escalera de siete del mismo palo: gana la partida. Con comodín no vale: se corta en cero y se sigue.',
  ],
  taba: [
    'Se tira por turnos a una raya. Suerte, ganás. Culo, perdés. De costado, se repite. Pinino, vale doble.',
    'El tiro va a compás: fuerza y pulso arriman la suerte. El vino los tuerce.',
    'Hay tabas cargadas. Podés pedir de revisarla. Si estaba limpia, el dueño se acuerda.',
    'La plata va en el suelo, tiro por tiro, y te levantás cuando querés.',
  ],
};
/** Lo que se avisa antes de sentarse a la conga. */
export function deEstaMesa(lugar: string): string {
  const r = reglasConga(lugar);
  return `Acá se juega a ${r.hasta}, ${r.corte ? `se corta con ${r.corte} o menos` : 'se corta solo en cero'} y el mazo lleva ${r.comodines === 1 ? 'un comodín' : 'dos comodines'}.`;
}
const avisoConga = (lugar: string, juego: Juego): { texto: string }[] => (juego === 'conga' ? [{ texto: deEstaMesa(lugar) }] : []);
const JUEGOS: readonly Juego[] = ['truco', 'conga', 'taba'];
const elegirJuego = (activo = true): Opcion[] => JUEGOS.map((j) => ({ id: `j:${j}`, rotulo: NOMBRE_JUEGO[j], tenue: !activo }));

const enFrase = (nombres: string[]): string => (nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`);

/** Cómo te mira. El número no se muestra. */
const miradaDe = (aprecio: number): string => (aprecio < MESA.aprecio ? 'Con vos no quiere saber nada.' : aprecio < -15 ? 'Te mira torcido.'
  : aprecio < 15 ? 'Te mira como a cualquiera.' : aprecio < 45 ? 'Te tiene simpatía.' : 'Te quiere bien.');

function quien(m: Mundo, e: De<'mesa'>): Panel {
  const p = elParroquiano(e.quien ?? '');
  if (!p) return { titulo: 'La mesa', parrafos: [{ texto: 'Ya no está.' }], lista: [], pie: [VOLVER], cerrar: true };
  const c = conocido(m, p.id);
  const debe = m.deben.find((q) => q.quien === p.id);
  const base = { titulo: p.nombre, retrato: true, cara: { aspecto: aspectoParroquiano(p) }, cerrar: true, lista: [] };
  if (debe && e.confirma) return {
    ...base, parrafos: [{ texto: `¿A las piñas con ${p.nombre}, por ${reales(debe.cuanto)}?`, tono: 'alerta' }, ...mensaje(e.mensaje)],
    pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'pelear-si', rotulo: 'Sí, a las piñas', destacado: true }],
  };
  const aca = aMano(m, p.id);
  const debes = m.deudas.find((q) => q.con === p.id);
  return {
    ...base,
    parrafos: [
      { texto: p.dicen },
      { texto: c.jugadas ? `Jugaron ${c.jugadas} y ganaste ${c.ganadas}. ${miradaDe(c.aprecio)}` : `Todavía no jugaron. ${miradaDe(c.aprecio)}`, tono: 'tenue' },
      ...(debe ? [{ texto: `Te debe ${reales(debe.cuanto)}.`, tono: 'titulo' as const }] : []),
      ...(debes ? [{ texto: `Le debés ${reales(debes.cuanto)}.`, tono: 'alerta' as const }] : []),
      ...mensaje(e.mensaje),
    ],
    pie: [...(debes ? [{ id: 'saldar', rotulo: 'Lo que le debés' }] : []), ...(debe && aca ? [{ id: 'cobrar', rotulo: 'Cobrar' }, { id: 'perdonar', rotulo: 'Perdonar' }, { id: 'pelear', rotulo: 'Pelear' }] : []), ...(aca ? invitar(m, p.id) : []), VOLVER],
  };
}

function reglas(e: De<'mesa'>): Panel {
  if (!e.juego) return { titulo: 'Cómo se juega', parrafos: [{ texto: '¿Cuál?' }], lista: elegirJuego(), pie: [VOLVER], cerrar: true };
  const hojas = REGLAS[e.juego];
  const i = Math.max(0, Math.min(hojas.length - 1, e.pagina));
  return {
    titulo: `${NOMBRE_JUEGO[e.juego]}: cómo se juega`,
    parrafos: [{ texto: hojas[i]! }, ...avisoConga(e.lugar, e.juego), { texto: `${i + 1} de ${hojas.length}`, tono: 'tenue' }],
    lista: [],
    pie: [{ id: 'antes', rotulo: 'Antes', activo: i > 0 }, { id: 'sigue', rotulo: 'Seguir', activo: i < hojas.length - 1 }, VOLVER],
    cerrar: true,
  };
}

function quienes(m: Mundo, e: De<'mesa'>, juego: Juego): Panel {
  const con = marcados(m, e);
  const lista: Opcion[] = estanEn(m, e.lugar).map((id) => {
    const i = con.indexOf(id);
    const no = seNiega(m, id, 2);
    return {
      id: `c:${id}`, rotulo: nombreCon(id), destacado: i >= 0, tenue: i < 0 && !!no,
      detalle: i >= 0 ? (juego === 'truco' ? (i % 2 ? 'con vos' : 'en contra') : 'juega') : no ? 'no quiere' : '',
    };
  });
  return {
    titulo: `${NOMBRE_JUEGO[juego]}: ¿con quiénes?`,
    parrafos: [
      { texto: juego === 'truco' ? 'Van uno, tres o cinco más. Se reparten: en contra, con vos, en contra.' : 'Van de uno a tres más.', tono: 'tenue' },
      ...avisoConga(e.lugar, juego),
      ...mensaje(e.mensaje),
    ],
    lista, pie: [{ id: 'apostar', rotulo: 'Apostar', activo: seArma(juego, con.length) }, VOLVER], cerrar: true,
  };
}

export type Puesta = { id: string; rotulo: string; detalle: string; icono?: string; /** Cuántas veces se puede sumar. */ hay: number };
/** Lo que podés poner arriba de la mesa hoy. En la taba, cada una es una apuesta entera; en lo demás se van sumando. */
export function puestas(m: Mundo, juego: Juego, con: readonly string[]): Puesta[] {
  const { plata, bolsa } = m.jugador;
  // Cada tiro de taba tiene que alcanzar para cubrir a toda la rueda.
  if (juego === 'taba') return MESA.tiro.filter((n) => n * con.length <= plata).map((n) => ({ id: `ap:plata:${n}`, rotulo: reales(n), detalle: 'por tiro', hay: 1 }));
  const r: Puesta[] = MESA.plata.filter((n) => n <= plata).map((n) => ({ id: `ap:plata:${n}`, rotulo: reales(n), detalle: 'plata', hay: 1 }));
  if (plata && !MESA.plata.includes(plata)) r.push({ id: `ap:plata:${plata}`, rotulo: `Toda la plata: ${plata}`, detalle: 'plata', hay: 1 });
  for (const n of MESA.palabra) if (valeApuesta(m, { clase: 'palabra', cuanto: n }, con)) r.push({ id: `ap:palabra:${n}`, rotulo: `Tu palabra: ${n}`, detalle: 'a deber', hay: 1 });
  bolsa.forEach((b, i) => {
    const vale = valeEnMesa(b);
    if (vale) r.push({ id: `ap:cosa:${i}`, rotulo: NOMBRE_ARTICULO[b.articulo], detalle: b.cantidad > 1 ? `hay ${b.cantidad} · ${vale} c/u` : `vale ${vale}`, icono: `item-${b.articulo}`, hay: b.cantidad });
  });
  if (ponchoPuesto(m)) r.push({ id: 'ap:poncho:1', rotulo: 'El poncho', detalle: `vale ${MESA.poncho}`, hay: 1 });
  for (const c of m.caballos) if (valeApuesta(m, { clase: 'caballo', caballo: c.id, cuanto: 0 }, con)) r.push({ id: `ap:caballo:${c.id}`, rotulo: mayuscula(nombreCaballo(c)), detalle: `vale ${FIADO.caballo}`, hay: 1 });
  return r;
}
/** Tocar algo lo pone; una cosa repetida suma otra, y pasado el tope vuelve toda. De plata, palabra y caballo va uno solo. */
export function poner(pone: readonly string[], q: Puesta): string[] {
  const van = pone.filter((x) => x === q.id).length;
  const clase = q.id.split(':')[1]!;
  const queda = pone.filter((x) => (clase === 'cosa' ? x !== q.id || van < q.hay : x.split(':')[1] !== clase));
  return clase !== 'cosa' && van ? queda : clase === 'cosa' && van >= q.hay ? queda : [...queda, q.id];
}
/** Lo puesto, hecho apuesta; o null si no hay nada. */
export function apuestaDe(m: Mundo, pone: readonly string[], con: readonly string[]): Apuesta | null {
  const de = (clase: string): number[] => pone.map((x) => x.split(':')).filter((x) => x[1] === clase).map((x) => Number(x[2]));
  const plata = de('plata')[0] ?? 0;
  const palabra = de('palabra')[0] ?? 0;
  const caballo = de('caballo')[0] ?? 0;
  const poncho = de('poncho').length > 0;
  const indices = de('cosa');
  const cosas = [...new Set(indices)].flatMap((i) => { const b = m.jugador.bolsa[i]; return b ? [{ ...b, cantidad: indices.filter((k) => k === i).length }] : []; });
  const solo = !cosas.length && !poncho && !caballo;
  const a: Apuesta = solo && !palabra ? { clase: 'plata', cuanto: plata } : solo && !plata ? { clase: 'palabra', cuanto: palabra } : { clase: 'lote', plata, palabra, cosas, poncho, caballo, cuanto: 0 };
  const cuanto = valeApuesta(m, a, con);
  return cuanto ? { ...a, cuanto } : null;
}

function apuesta(m: Mundo, e: De<'mesa'>, juego: Juego): Panel {
  const con = marcados(m, e);
  const arma = seArma(juego, con.length);
  const pone = e.pone ?? [];
  const va = juego === 'taba' ? null : apuestaDe(m, pone, con);
  const chico = va ? con.find((id) => seNiega(m, id, va.cuanto)) : undefined;
  const lista: Opcion[] = arma ? puestas(m, juego, con).map((q) => {
    const van = pone.filter((x) => x === q.id).length;
    return { id: q.id, rotulo: q.rotulo, detalle: van ? (q.hay > 1 ? `van ${van} de ${q.hay}` : 'va') : q.detalle, ...(q.icono ? { icono: q.icono } : {}), destacado: van > 0,
      tenue: juego === 'taba' && con.some((id) => seNiega(m, id, Number(q.id.split(':')[2])) !== null) };
  }) : [];
  return {
    titulo: `${NOMBRE_JUEGO[juego]}: ¿por cuánto?`,
    parrafos: [
      { texto: !arma ? 'Alguno se levantó. Volvé a armar la mesa.' : lista.length ? `Contra ${enFrase(con.filter((_, i) => juego !== 'truco' || i % 2 === 0).map(nombreCon))}.`
        : 'No tenés nada que poner. Ni la palabra te toman.' },
      ...avisoConga(e.lugar, juego),
      ...(chico ? [{ texto: `${nombreCon(chico)}: ${seNiega(m, chico, va!.cuanto)!.toLowerCase()}`, tono: 'alerta' as const }] : []),
      ...mensaje(e.mensaje),
    ],
    lista,
    pie: [...(juego === 'taba' ? [] : [{ id: 'jugar', rotulo: va ? `Jugar por ${va.cuanto}` : 'Jugar', activo: !!va && !chico, destacado: !!va && !chico }]),
      ...(juego === 'truco' ? [{ id: 'hasta', rotulo: `A ${e.hasta}` }] : []), VOLVER], cerrar: true,
  };
}

export function mesa(m: Mundo, e: De<'mesa'>): Panel {
  if (e.paso === 'quien') return quien(m, e);
  if (e.paso === 'reglas') return reglas(e);
  if (e.paso === 'con' && e.juego) return quienes(m, e, e.juego);
  if (e.paso === 'apuesta' && e.juego) return apuesta(m, e, e.juego);
  const estan = estanEn(m, e.lugar);
  const cuesta = vuelta(m, e.lugar);
  return {
    titulo: 'La mesa',
    parrafos: [
      { texto: estan.length ? `${estan.length > 1 ? 'Están' : 'Está'} ${enFrase(estan.map(nombreCon))}.` : 'La mesa está vacía.' },
      ...(noPagaElJuego(m) ? [{ texto: 'No pagaste lo del juego: con vos no se sienta nadie.', tono: 'alerta' as const }] : debeJuego(m) ? [{ texto: enMano(m), tono: 'tenue' as const }] : []),
      ...mensaje(e.mensaje),
    ],
    lista: [
      ...elegirJuego(estan.length > 0),
      ...estan.map((id): Opcion => {
        const debe = m.deben.find((q) => q.quien === id);
        return { id: `p:${id}`, rotulo: nombreCon(id), detalle: debe ? `te debe ${debe.cuanto}` : 'ver', tenue: true };
      }),
    ],
    pie: [{ id: 'reglas', rotulo: 'Cómo se juega' }, ...(cuesta ? [{ id: 'convidar', rotulo: `Convidar una vuelta (${cuesta})` }] : []), VOLVER],
    cerrar: true,
  };
}
