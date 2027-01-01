/** Quién habla en un panel de charla: su cara, su nombre, cómo te tiene y qué opciones son conversar. Puro: solo mira. */
import type { Edad, Gesto } from '../arte/iso/busto.ts';
import { GENTE, GENTE_DESPUES } from '../arte/gente.ts';
import type { Aspecto } from '../arte/personaje.ts';
import type { Id } from '../plataforma/banco.ts';
import { gesto, VINCULOS, vinculo, type Quien } from '../sim/charla-caja.ts';
import { nombreCorto, otraGente } from '../sim/charla.ts';
import { nombreOficio } from '../sim/charla-pais.ts';
import { retratoDe } from '../sim/charla-seguidores.ts';
import { aspectoCobrador, nombreCobrador } from '../sim/deudas.ts';
import { aspectoDeHoy, nombreDeCasa, talleDe } from '../sim/familia.ts';
import { aspectoParroquiano, elParroquiano } from '../sim/parroquia.ts';
import type { Punto } from '../sim/pais.ts';
import type { Mundo, QuienVecino } from '../sim/tipos.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

export type Habla = {
  /** Cambia cuando se habla con otro. */ clave: string;
  nombre: string; oficio: string; vinculo: string;
  cara: Aspecto; edad: Edad; voz: Id; gesto: Gesto;
  dicho: string; avisos: Parrafo[];
  /** «2 de 3», si viene en partes. */ parte?: string;
  /** Lo que es conversar, lo que es hacer algo, y lo que cierra o sigue. */
  respuestas: Opcion[]; acciones: Opcion[]; salida: Opcion | null;
  /** Dónde está parado, para que la cámara lo muestre. */ pos: Punto | null;
};

const OFICIOS: Record<QuienVecino, string> = {
  curandera: 'Curandera', pulpero: 'Pulpero', paisano: 'Paisano', carneador: 'Carneador', carneadora: 'Carneadora',
  chacarera: 'Chacarera', chacarero: 'Chacarero', puestero: 'Puestero',
};
const CRUCES = { tropero: 'Con la tropa', chasque: 'Chasque', mercachifle: 'Mercachifle', familia: 'Una familia de viaje', matrero: 'Matrero', partida: 'La partida', charruas: 'Charrúas' } as const;
const mayuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export type Ficha = { nombre: string; oficio: string; cara: Aspecto; edad?: Edad; mujer?: boolean; pos: Punto | null };

function ficha(m: Mundo, q: Quien, titulo: string): Ficha | null {
  switch (q.tipo) {
    case 'vecino': return { nombre: nombreCorto(q.id), oficio: OFICIOS[q.id], cara: (otraGente() ? GENTE_DESPUES : GENTE)[q.id], pos: m.vecinos.find((v) => v.quien === q.id && v.presente)?.pos ?? null };
    case 'sitio': {
      const g = m.gente.find((x) => x.quien === q.id);
      return g?.aspecto ? { nombre: g.nombre, oficio: mayuscula(nombreOficio(g.oficio)), cara: g.aspecto, pos: g.pos } : null;
    }
    case 'persona': {
      const p = m.personas.find((x) => x.id === q.id);
      if (!p) return null;
      const de = p.estado === 'conmigo' ? 'De tu casa' : `De ${nombreDeCasa(p.casa)}`.replace(/^De el /, 'Del ');
      return { nombre: titulo, oficio: de, cara: aspectoDeHoy(p.aspecto, p.nacio, m.minuto), mujer: p.genero === 'ella', pos: p.pos };
    }
    case 'hijo': {
      const h = m.hijos.find((x) => x.id === q.id);
      if (!h) return null;
      const t = talleDe(h, m.minuto);
      // De brazos no hay cara que mostrar.
      return t === 'brazos' ? null : { nombre: h.nombre, oficio: 'De tu casa', cara: h.aspecto, edad: t ?? 'grande', mujer: h.genero === 'ella', pos: h.pos };
    }
    case 'tuyo': {
      const r = retratoDe(q.id);
      return { nombre: r.nombre, oficio: mayuscula(r.que), cara: r.aspecto, mujer: r.mujer, pos: m.companeros.find((c) => c.id === q.id)?.pos ?? null };
    }
    case 'parroquiano': {
      const p = elParroquiano(q.id);
      return { nombre: nombreCobrador(q.id), oficio: 'Viene a cobrar', cara: p ? aspectoParroquiano(p) : aspectoCobrador(), ...(p ? { mujer: p.mujer } : {}), pos: m.cobrador?.pos ?? null };
    }
    // A estos los describe quien arma el panel (`habla-otros.ts`).
    case 'otro': return null;
    case 'cruce': {
      const c = m.cruce;
      return c ? { nombre: c.nombre, oficio: CRUCES[c.clase], cara: c.aspecto, pos: c.pos } : null;
    }
  }
}

/** La voz según quién es: por la edad, el sexo y los años. */
export function vozDe(cara: Aspecto, edad: Edad, mujer = cara.prenda === 3): Id {
  if (edad === 'guri') return 'vozGuri';
  if (mujer) return 'vozMujer';
  if (edad === 'mozo') return 'vozMozo';
  if (cara.pelo === 4 || (cara.barba === 2 && cara.tela % 2 === 0)) return 'vozHonda';
  return (cara.tela + cara.chiripa) % 3 === 0 ? 'vozMozo' : 'vozHombre';
}

/** Lo que se dice conversando, aparte de lo que se hace: los temas, saludar, pedir perdón, contestarle a quien cobra. */
export function esPregunta(q: Quien, id: string): boolean {
  if (id.startsWith('t:')) return true;
  if (q.tipo === 'cruce') return id.startsWith('q:hablar');
  if (q.tipo === 'parroquiano') return id === 'plazo' || id === 'mentir';
  return /^q:(saludar|charlar|perdon)/.test(id);
}
const esSalida = (q: Quien, id: string): boolean => id === 'chau' || id === 'cerrar' || id === 'seguir' || id === 'volver' || (q.tipo === 'cruce' && id === 'q:seguir') || (q.tipo === 'otro' && (id === 'vuelta' || id === 'salir' || id === 'atras' || id === 'no'));
const PARTE = /^\d+ de \d+$/;

/** El mismo panel, sabiendo quién habla. Sin cara que mostrar queda como estaba. */
export function conHabla(m: Mundo, q: Quien, panel: Panel, dada: Ficha | null = null): Panel {
  const f = dada ?? ficha(m, q, panel.titulo);
  // En los paneles de otros, la lista es lo que se puede decir o elegir (con su precio) y el pie, lo que se hace.
  const preguntas = q.tipo === 'otro' ? panel.lista : null;
  if (!f) return panel;
  const opciones = [...panel.lista, ...panel.pie];
  const dicho = panel.parrafos.filter((p) => !p.tono).map((p) => p.texto).join(' ');
  const parte = panel.parrafos.find((p) => PARTE.test(p.texto))?.texto;
  const edad = f.edad ?? 'grande';
  const habla: Habla = {
    clave: `${q.tipo}:${q.id}`,
    nombre: f.nombre, oficio: f.oficio, vinculo: VINCULOS[vinculo(m, q)],
    cara: f.cara, edad, voz: vozDe(f.cara, edad, f.mujer), gesto: gesto(m, q, dicho),
    dicho, avisos: panel.parrafos.filter((p) => p.tono && !PARTE.test(p.texto)), ...(parte ? { parte } : {}),
    respuestas: preguntas ?? opciones.filter((o) => esPregunta(q, o.id)),
    acciones: preguntas ? panel.pie.filter((o) => !esSalida(q, o.id)) : opciones.filter((o) => !esPregunta(q, o.id) && !esSalida(q, o.id)),
    salida: opciones.find((o) => esSalida(q, o.id)) ?? null,
    pos: f.pos,
  };
  return { ...panel, charla: habla };
}
