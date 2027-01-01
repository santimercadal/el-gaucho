/** Los paneles de la salud, el almanaque, las faenas y la familia. Sin Phaser. */
import { conHabla } from './habla.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { almanaque as elAlmanaque } from '../sim/almanaque.ts';
import { nombreCorto } from '../sim/charla.ts';
import { botonesAlmanaque } from './paneles-anos.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import { ofertas } from '../sim/faenas.ts';
import { arbolDe, aspectoDeHoy, sucesores, talleDe, vistaHijo, vistaPersona, type VistaGente } from '../sim/familia.ts';
import { hayAgua } from '../sim/lugares.ts';
import { CALENDARIO } from '../sim/numeros-faenas.ts';
import { HONDO, VIRUELA } from '../sim/numeros-salud.ts';
import { hayQueTapar } from '../sim/salud.ts';
import { fecha } from '../sim/tiempo.ts';
import { MALES_HONDOS, type ClaseFaena, type Faena, type Hijo, type Mal, type MalHondo, type Mundo } from '../sim/tipos.ts';
import { conCantidad, icono, mayuscula, mensaje, pesoBulto } from './paneles-comun.ts';
import type { Estado, Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;
const seFue = (titulo: string, texto: string): Panel => ({ titulo, parrafos: [{ texto }], lista: [], pie: [{ id: 'cerrar', rotulo: 'Está bien' }], cerrar: true });
const paginado = (titulo: string, paginas: string[], pagina: number): Panel => ({
  titulo,
  parrafos: [{ texto: paginas[pagina] ?? '' }, ...(paginas.length > 1 ? [{ texto: `${pagina + 1} de ${paginas.length}`, tono: 'tenue' as const }] : [])],
  lista: [], pie: [{ id: 'seguir', rotulo: pagina < paginas.length - 1 ? 'Seguir' : 'Está bien' }], cerrar: true,
});

// ---------- La salud ----------

/** Qué es cada mal y qué ayuda, dicho como lo diría la gente. */
const MALES: Record<Mal, { nombre: string; ayuda: string }> = {
  veneno: { nombre: 'Veneno de yarará', ayuda: 'Los yuyos de {c}, y pronto.' },
  sangrado: { nombre: 'Sangrás', ayuda: 'Vendate con el pañuelo.' },
  empacho: { nombre: 'Empacho', ayuda: 'Té de marcela y paciencia.' },
  enfriado: { nombre: 'Enfriamiento', ayuda: 'Ropa seca, fuego y techo.' },
  borracho: { nombre: 'Vino encima', ayuda: 'Se pasa durmiendo.' },
  infeccion: { nombre: 'Herida infectada', ayuda: 'Lavarla, taparla y descansar.' },
  descompostura: { nombre: 'Descompostura', ayuda: 'Agua limpia, marcela y cama.' },
  pulmonia: { nombre: 'Pulmonía', ayuda: 'Guaco, techo, fuego y cama.' },
  viruela: { nombre: 'Viruela', ayuda: 'No hay remedio: cama y alguien que te cuide.' },
  coral: { nombre: 'Picadura de coral', ayuda: 'Quietud, y que no quedes solo.' },
};
const esHondo = (k: Mal): k is MalHondo => (MALES_HONDOS as readonly string[]).includes(k);
const cuanto = (v: number): string => (v >= HONDO.grave ? 'grave' : v >= HONDO.medio ? 'serio' : 'leve');

export const males = (m: Mundo): Mal[] => (Object.keys(m.jugador.males) as Mal[]).filter((k) => m.jugador.males[k] !== undefined);
const sucia = (m: Mundo): boolean => m.jugador.males.infeccion !== undefined || (!!m.salud.herida && !m.salud.herida.lavada);
/** Si hay algo que mirar en el panel de la salud. */
export const haySalud = (m: Mundo): boolean => males(m).length > 0 || hayQueTapar(m) || sucia(m);

export function salud(m: Mundo, e: De<'salud'>): Panel {
  const j = m.jugador;
  const tiene = (a: string): boolean => j.bolsa.some((b) => b.articulo === a);
  const parrafos: Parrafo[] = [];
  const h = m.salud.herida;
  if (h && j.males.infeccion === undefined) {
    const falta = [h.lavada ? '' : 'lavarla', h.tapada ? '' : 'taparla'].filter(Boolean).join(' y ');
    parrafos.push({ texto: `Tenés una herida abierta. ${falta ? `Falta ${falta}.` : 'Está limpia y tapada: que cierre.'}`, tono: falta ? 'alerta' : undefined });
  }
  // Uno o dos se cuentan enteros; más, van en lista y cada uno dice qué lo ayuda al tocarlo.
  const tengo = males(m);
  const enLista = tengo.length > 2;
  if (!enLista) for (const k of tengo) {
    parrafos.push({ texto: `${MALES[k].nombre}${esHondo(k) ? `: ${cuanto(j.males[k]!)}` : ''}`, tono: 'titulo' }, { texto: MALES[k].ayuda, tono: 'tenue' });
  }
  const lista = enLista ? tengo.map((k): Opcion => ({ id: `mal:${k}`, icono: `icono-${k}`, rotulo: MALES[k].nombre, detalle: esHondo(k) ? cuanto(j.males[k]!) : '' })) : [];
  if (!parrafos.length && !enLista) parrafos.push({ texto: 'Estás entero. Que dure.' });
  if (m.salud.inmune) parrafos.push({ texto: 'La viruela ya no te agarra.', tono: 'tenue' });
  const pie: Opcion[] = [];
  if (sucia(m)) {
    pie.push({ id: 'lavar:agua', rotulo: 'Lavar con agua', activo: hayAgua(m, j.pos) || (j.chifle >= 1 && tiene('chifle')) });
    if (tiene('damajuana')) pie.push({ id: 'lavar:vino', rotulo: 'Lavar con vino' });
  }
  if (j.males.sangrado !== undefined || hayQueTapar(m)) pie.push({ id: 'vendarse', rotulo: 'Vendarse', destacado: j.males.sangrado !== undefined });
  if (males(m).length) {
    if (tiene('yuyos')) pie.push({ id: 'yuyos', rotulo: `Yuyos de ${nombreCorto('curandera')}` });
    if (tiene('marcela')) pie.push({ id: 'te:marcela', rotulo: 'Té de marcela' });
    if (tiene('guaco')) pie.push({ id: 'te:guaco', rotulo: 'Té de guaco' });
  }
  pie.push({ id: 'ver-bolsa', rotulo: 'Ver la bolsa' });
  return { titulo: 'Cómo estás', parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true };
}
/** Qué ayuda contra un mal. */
export const ayudaPara = (k: string): string => (MALES[k as Mal]?.ayuda ?? '').replace('{c}', nombreCorto('curandera'));

/** La vacuna la ponen en Montevideo desde julio de 1805: se pregunta a la vecina de la plaza. */
export function hayVacuna(m: Mundo, quien: string): boolean {
  const g = m.gente.find((q) => q.quien === quien);
  const { anio, mes } = fecha(m);
  const v = VIRUELA.vacuna;
  return g?.sitio === v.sitio && g.oficio === 'vecina' && !m.salud.inmune && (anio > v.anio || (anio === v.anio && mes >= v.mes));
}

// ---------- El almanaque ----------

export function almanaque(m: Mundo, e: De<'almanaque'>): Panel {
  const a = elAlmanaque(m);
  const p = a.estacionPosible;
  if (e.confirma) return {
    titulo: a.titulo,
    parrafos: [
      { texto: '¿Dejar pasar tres meses en el rancho?', tono: 'titulo' }, { texto: `Se gasta: ${p.gasta.charAt(0).toLowerCase()}${p.gasta.slice(1)}` },
      { texto: 'El campo no para: si pasa algo, te despiertan.', tono: 'tenue' }, ...mensaje(e.mensaje),
    ],
    lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'pasar-si', rotulo: 'Dejar pasar', destacado: true, activo: p.puede }], cerrar: true,
  };
  return {
    titulo: a.titulo,
    parrafos: [
      { texto: `${mayuscula(a.estacion)}. ${a.tiempo}` },
      { texto: 'Trabajo de este mes', tono: 'titulo' }, ...a.faenas.map((texto): Parrafo => ({ texto })),
      ...(a.novedades.length ? [{ texto: 'Lo que pasó', tono: 'titulo' as const }, ...a.novedades.slice(0, 5).map((texto): Parrafo => ({ texto, tono: 'tenue' }))] : []),
      ...(p.puede ? [] : [{ texto: `Para dejar pasar la estación: ${p.motivo.charAt(0).toLowerCase()}${p.motivo.slice(1)}`, tono: 'tenue' as const }]),
      ...mensaje(e.mensaje),
    ],
    lista: [],
    pie: [{ id: 'familia', rotulo: 'Los tuyos (G)' }, { id: 'pasar', rotulo: 'Dejar pasar la estación', activo: p.puede }, ...botonesAlmanaque(m)],
    cerrar: true,
  };
}

// ---------- Las faenas ----------

const SUMARSE: Record<ClaseFaena, string> = { yerra: 'Sumarme a la yerra', trigo: 'Ir al trigo', esquila: 'Ayudar en la esquila', tambo: 'Ordeñar en el tambo' };
/** Las que son de este mes. La que no se puede ahora se ve apagada, y al tocarla dice por qué. */
export function opcionesFaena(m: Mundo, quien: string): Opcion[] {
  const { mes } = fecha(m);
  return ofertas(m, quien).filter((o) => CALENDARIO[o.clase].meses.includes(mes))
    .map((o) => ({ id: `f:${o.clase}`, rotulo: SUMARSE[o.clase], detalle: o.motivo ? '' : 'trabajo', tenue: !!o.motivo }));
}

const NOMBRE_FAENA: Record<ClaseFaena, string> = { yerra: 'La yerra', trigo: 'El trigo', esquila: 'La esquila', tambo: 'El tambo' };
const COMO: Record<ClaseFaena, string> = {
  yerra: 'Enlazá el ternero, aguantá los tirones y apoyá el hierro el tiempo justo.',
  trigo: 'Se siega a compás, se trilla dando vueltas a la era y se avienta cuando sopla.',
  esquila: 'Arrinconá la oveja despacio, maneala y cortá solo mientras está quieta.',
  tambo: 'Arrimale el ternero a la vaca y ordeñá parejo, sin apurarte.',
};
const cuantos = (f: Faena): string => `Van ${f.hechos} de ${f.total}.`;
export function faena(m: Mundo, e: De<'faena'>): Panel {
  const f = m.faena;
  if (!f) return seFue('La faena', e.mensaje || 'Ya terminó.');
  return {
    titulo: NOMBRE_FAENA[f.clase],
    parrafos: [{ texto: COMO[f.clase] }, { texto: cuantos(f), tono: 'tenue' }, { texto: 'Si la dejás ahora, te pagan lo hecho y no les va a gustar.', tono: 'tenue' }, ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'cerrar', rotulo: 'Seguir trabajando', destacado: true }, { id: 'dejar', rotulo: 'Dejar la faena' }], cerrar: true,
  };
}

// ---------- La gente que se conoce y los hijos ----------

const LARGO_LISTA = 5;
/** El retrato de alguien: un hijo que no creció sale chico; el de brazos no lleva. */
function retratoDe(aspecto: Aspecto, h: Hijo | undefined, m: Mundo): Pick<Panel, 'retrato' | 'cara'> {
  const talle = h && talleDe(h, m.minuto);
  return talle === 'brazos' ? {} : { retrato: true, cara: { aspecto, ...(talle ? { chico: talle } : {}) } };
}
function caraDe(m: Mundo, e: De<'persona'> | De<'hijo'>): Pick<Panel, 'retrato' | 'cara'> {
  if (e.tipo === 'hijo') { const h = m.hijos.find((q) => q.id === e.hijo); return h ? retratoDe(h.aspecto, h, m) : {}; }
  const p = m.personas.find((q) => q.id === e.persona);
  return p ? retratoDe(aspectoDeHoy(p.aspecto, p.nacio, m.minuto), undefined, m) : {};
}
function deVista(m: Mundo, v: VistaGente, e: De<'persona'> | De<'hijo'>): Panel {
  if (e.paginas) return paginado(v.titulo, e.paginas, e.pagina);
  if (e.tipo === 'persona' && e.eligiendo) return {
    titulo: v.titulo, parrafos: [{ texto: m.jugador.bolsa.length ? '¿Qué le das?' : 'No llevás nada.' }, ...mensaje(e.mensaje)],
    lista: m.jugador.bolsa.map((b, i) => ({ id: `r:${i}`, icono: icono(b, m.minuto), rotulo: conCantidad(b), detalle: pesoBulto(b) })),
    pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true,
  };
  if (e.tipo === 'hijo' && e.nombrando) return {
    titulo: v.titulo, parrafos: [{ texto: '¿Cómo se va a llamar? Escribilo y apretá Enter.' }, ...mensaje(e.mensaje)],
    campo: e.nombre, lista: [],
    pie: [{ id: 'nombrar', rotulo: 'Así se llama', destacado: true, activo: !!limpiarNombre(e.nombre) }, { id: 'volver', rotulo: 'Después' }], cerrar: true,
  };
  const opciones = v.opciones.map((o) => ({ id: `q:${o.id}`, rotulo: o.rotulo, activo: o.activo }));
  // Pocas, van de botones; muchas, en lista.
  const enLista = opciones.length > LARGO_LISTA;
  return {
    titulo: v.titulo,
    parrafos: e.mensaje ? [{ texto: e.mensaje }] : v.parrafos.map((texto): Parrafo => ({ texto })),
    lista: enLista ? opciones.map(({ activo, ...o }) => ({ ...o, tenue: !activo })) : [],
    pie: [...(enLista ? [] : opciones), { id: 'cerrar', rotulo: 'Chau' }], cerrar: true,
  };
}
export function persona(m: Mundo, e: De<'persona'>): Panel {
  const v = vistaPersona(m, e.persona);
  if (!v) return seFue('En el pago', e.mensaje || 'Ya no está acá.');
  const panel = { ...deVista(m, v, e), ...caraDe(m, e) };
  // Eligiendo qué darle se mira la bolsa: es un panel como los otros.
  return e.eligiendo && !e.paginas ? panel : conHabla(m, { tipo: 'persona', id: e.persona }, panel);
}
export function hijo(m: Mundo, e: De<'hijo'>): Panel {
  const v = vistaHijo(m, e.hijo);
  if (!v) return seFue('En casa', e.mensaje || 'Ya no está acá.');
  const panel = { ...deVista(m, v, e), ...caraDe(m, e) };
  return e.nombrando && !e.paginas ? panel : conHabla(m, { tipo: 'hijo', id: e.hijo }, panel);
}

// ---------- Quién sigue ----------

/** Después de los dos años: los tuyos que pueden seguir, y alguien de afuera. Se elige, se mira y se confirma. */
export function sigue(m: Mundo, e: De<'sigue'>): Panel {
  const mios = sucesores(m);
  const q = mios.find((s) => s.quien === e.quien);
  if (q) return {
    titulo: q.nombre, retrato: true, cara: { aspecto: q.aspecto },
    parrafos: [{ texto: q.detalle }, { texto: 'Conserva el rancho, la marca y parte de lo que el pago pensaba de vos.', tono: 'tenue' }, ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'seguir', rotulo: 'Seguir su vida', destacado: true }, { id: 'volver', rotulo: 'Ver a los demás' }], cerrar: false,
  };
  return {
    titulo: '¿Quién sigue?',
    parrafos: [{ texto: 'Pasaron dos años. Alguien tiene que hacerse cargo.' }, ...mensaje(e.mensaje)],
    lista: [...mios.map((s): Opcion => ({ id: `s:${s.quien}`, rotulo: s.nombre, detalle: s.detalle.split('.')[0]! })), { id: 's:nadie', rotulo: 'Un desconocido', detalle: 'empieza de cero' }],
    pie: [], cerrar: false,
  };
}

// ---------- Los tuyos ----------

/** El árbol: del más viejo al más nuevo, y al tocar a alguien, su vida en unas líneas. */
export function familia(m: Mundo, e: De<'familia'>): Panel {
  const ramas = arbolDe(m);
  const q = ramas.find((r) => r.id === e.quien);
  if (q) {
    const anios = q.murio === null ? `Nació en ${q.nacio}.` : `${q.nacio} a ${q.murio}.`;
    return {
      titulo: q.nombre, ...retratoDe(q.aspecto, q.murio === null ? m.hijos.find((h) => h.id === q.id) : undefined, m),
      parrafos: ([
        { texto: `${mayuscula(q.parentesco)}. ${anios}`, tono: 'titulo' },
        ...(q.vida ? [{ texto: q.vida }] : []),
        { texto: q.vive ? `${q.donde}.` : `${q.causa ? `${mayuscula(q.causa)}. ` : ''}${q.donde ? `Descansa ${minuscula(q.donde)}.` : ''}`, tono: 'tenue' },
      ] satisfies Parrafo[] as Parrafo[]).filter((p) => p.texto.trim()),
      lista: [], pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true,
    };
  }
  return {
    titulo: 'Los tuyos',
    parrafos: [...(ramas.length < 2 ? [{ texto: 'Por ahora, nadie más que vos.', tono: 'tenue' as const }] : []), ...mensaje(e.mensaje)],
    lista: ramas.map((r) => ({ id: `r:${r.id}`, rotulo: r.nombre, detalle: `${r.parentesco === 'vivió antes en este rancho' ? 'del rancho' : r.parentesco}, ${r.nacio}${r.murio === null ? '' : `-${r.murio}`}`, tenue: !r.vive })),
    pie: [{ id: 'tu-gente', rotulo: 'Los que te siguen' }, { id: 'almanaque', rotulo: 'El almanaque (L)' }], cerrar: true,
  };
}
const minuscula = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
