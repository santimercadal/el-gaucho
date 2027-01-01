/** Dónde va cada cosa de un panel. Puro: la escena solo dibuja lo que sale de acá. */
import { renglon as paso } from '../plataforma/ajustes.ts';
import { envolver, type Medir, type Rect } from './logica.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';
import { enLista, medirFicha, type MedidasFicha } from './ventana-ficha.ts';

export type Boton = Rect & { id: string; opcion: Opcion | null };
export type Medidas = {
  caja: Rect; titulo: Rect; renglones: { x: number; y: number; texto: string; tono?: string }[]; retrato: (Rect & { escala: number }) | null;
  /** Las casillas de la marca, por filas, y el renglón para escribir. */
  grilla: Boton[]; campo: Rect | null;
  lista: Boton[]; pie: Boton[]; paginador: { antes: Boton; despues: Boton; y: number; texto: string } | null; cerrar: Boton | null;
  pagina: number; paginas: number; porPagina: number;
  /** Cuántas hojas del principio son solo texto, cuando no entra junto con la lista. */ aparte: number;
  /** Si está, la lista son casilleros. */ ficha?: MedidasFicha;
};

/** Una hoja de un panel partido: textos son las hojas de solo texto y antes, las que ya pasaron. */
type Solo = { antes: number; textos: number; total?: number; porPagina?: number };
/** Parte los párrafos en hojas que entren en ese alto, renglón por renglón. */
function partir(parrafos: Parrafo[], alto: number, an: number, medir: Medir): Parrafo[][] {
  const hojas: Parrafo[][] = [[]];
  let usado = 0;
  for (const q of parrafos) {
    let nuevo = true;
    for (const texto of envolver(q.texto, an, medir)) {
      if (usado + paso() > alto && usado > 0) { hojas.push([]); usado = 0; nuevo = true; }
      const hoja = hojas[hojas.length - 1]!;
      if (nuevo) hoja.push({ ...q, texto });
      else hoja[hoja.length - 1]!.texto += ` ${texto}`;
      nuevo = false;
      usado += paso();
    }
    usado += 4;
  }
  return hojas;
}

/** `fila` es el alto de un botón: crece en pantallas táctiles. */
export function medirPanel(p: Panel, an: number, al: number, fila: number, medir: Medir, pagina: number, solo?: Solo): Medidas {
  if (p.ficha) return medirFicha(p, an, al, fila, medir, pagina) ?? medirPanel(enLista(p), an, al, fila, medir, pagina);
  const retratoAlLado = !!p.retrato && an >= 300;
  // En pantallas bajas el panel se ensancha: así los botones no se comen la lista.
  const w = Math.min(an - 8, p.angosto ? 304 : al < 300 ? 460 : retratoAlLado ? 360 : 304);
  const hMax = al - 8;
  const x = Math.floor((an - w) / 2);
  const pad = 6;
  const altoTitulo = Math.max(18, fila);
  // Un respiro entre la raya del título y lo que sigue.
  const cabeza = altoTitulo + 3;

  const escala = !p.retrato ? 0 : al >= 460 ? 3 : 2;
  const columna = retratoAlLado ? 24 * escala + 10 : 0;
  const anTexto = w - pad * 2 - columna;
  const altoRetrato = p.retrato && !retratoAlLado ? 36 * escala + 8 : 0;

  const renglones: Medidas['renglones'] = [];
  let altoTexto = 0;
  for (const q of p.parrafos) {
    for (const texto of envolver(q.texto, anTexto, medir)) {
      renglones.push({ x: x + pad, y: altoTexto, texto, tono: q.tono });
      altoTexto += paso();
    }
    altoTexto += 4;
  }

  // El pie: botones en filas, repartidos a lo ancho.
  const filasPie: Opcion[][] = [];
  const anBoton = (o: Opcion): number => Math.max(fila, Math.ceil(medir(o.rotulo)) + 14);
  let usado = 0;
  for (const o of p.pie) {
    const n = anBoton(o);
    if (!filasPie.length || usado + n + 3 > w - pad * 2 || o.solo || filasPie[filasPie.length - 1]![0]!.solo) { filasPie.push([]); usado = 0; }
    filasPie[filasPie.length - 1]!.push(o);
    usado += n + 3;
  }
  const altoPie = filasPie.length * (fila + 3);

  const libre = hMax - cabeza - altoRetrato - altoTexto - altoPie - pad;
  // Si los botones no dejan lugar para el texto y al menos un renglón de lista, van a la lista, que pagina.
  const minimo = !p.lista.length ? 0 : p.lista.length * (fila + 2) <= libre ? 0 : fila * 2 + 5;
  if (libre < minimo && p.pie.length > 1 && !p.grilla && p.campo === undefined) return medirPanel({ ...p, lista: [...p.lista, ...p.pie], pie: [] }, an, al, fila, medir, pagina);
  // Y si ni así, primero va el texto, en las hojas que pida, y después la lista.
  if (libre < minimo && !solo && p.parrafos.length && !p.grilla && p.campo === undefined) {
    const textos = partir(p.parrafos, hMax - cabeza - altoRetrato - altoPie - pad - fila - 7, anTexto, medir);
    const n = textos.length;
    const lista = medirPanel({ ...p, parrafos: [], retrato: false }, an, al, fila, medir, pagina - n, { antes: n, textos: n });
    if (pagina >= n && p.lista.length) return lista;
    const i = Math.max(0, Math.min(n - 1, pagina));
    return medirPanel({ ...p, parrafos: textos[i]!, lista: [] }, an, al, fila, medir, 0, { antes: i, textos: n, total: p.lista.length ? lista.paginas : n, porPagina: lista.porPagina });
  }
  const lado = p.grilla ? Math.max(5, Math.min(16, Math.floor(Math.min(libre - 4, w - pad * 2) / 11))) : 0;
  const altoGrilla = p.grilla ? lado * 11 + 4 : 0;
  const altoCampo = p.campo === undefined ? 0 : fila + 4;
  let porPagina = Math.max(1, Math.floor(libre / (fila + 2)));
  if (p.lista.length > porPagina || solo) porPagina = Math.max(1, Math.floor((libre - fila - 3) / (fila + 2)));
  const hojas = Math.max(1, Math.ceil(p.lista.length / porPagina));
  const paginas = solo ? solo.total ?? solo.antes + hojas : hojas;
  const hoja = Math.max(0, Math.min(hojas - 1, pagina));
  const visibles = p.lista.slice(hoja * porPagina, (hoja + 1) * porPagina);
  const filasVisibles = hojas > 1 && !solo ? porPagina : visibles.length;
  const altoLista = filasVisibles * (fila + 2) + (paginas > 1 ? fila + 3 : 0);

  const altoCuerpo = retratoAlLado ? Math.max(altoTexto + altoLista, 36 * escala + 6) : altoRetrato + altoTexto + altoLista + altoGrilla + altoCampo;
  const h = Math.min(hMax, cabeza + altoCuerpo + altoPie + pad);
  const y = p.abajo ? al - h - Math.max(4, Math.floor((al - h) / 12)) : Math.floor((al - h) / 2);

  let cy = y + cabeza;
  let retrato: Medidas['retrato'] = null;
  if (p.retrato) {
    retrato = retratoAlLado
      ? { x: x + w - pad - 2 - 24 * escala, y: cy + 2, an: 24 * escala, al: 36 * escala, escala }
      : { x: x + Math.floor((w - 24 * escala) / 2), y: cy + 2, an: 24 * escala, al: 36 * escala, escala };
    cy += altoRetrato;
  }
  for (const r of renglones) r.y += cy;
  cy += altoTexto;

  const campo = p.campo === undefined ? null : { x: x + pad, y: cy, an: w - pad * 2, al: fila };
  cy += altoCampo;
  // La cuadrícula y la muestra que lleva al costado se centran juntas.
  const gx = x + Math.floor((w - lado * 11 - 20) / 2) + 2;
  const grilla: Boton[] = p.grilla ? Array.from({ length: 121 }, (_, i) => ({
    id: `g:${i % 11}:${Math.floor(i / 11)}`, opcion: null, x: gx + (i % 11) * lado, y: cy + 2 + Math.floor(i / 11) * lado, an: lado, al: lado,
  })) : [];
  cy += altoGrilla;

  const lista: Boton[] = visibles.map((o, i) => ({ id: o.id, opcion: o, x: x + pad, y: cy + i * (fila + 2), an: anTexto, al: fila }));
  cy += filasVisibles * (fila + 2);
  let paginador: Medidas['paginador'] = null;
  if (paginas > 1) {
    const lado = Math.max(fila, 28);
    paginador = {
      antes: { id: 'pag-', opcion: null, x: x + pad, y: cy, an: lado, al: fila },
      despues: { id: 'pag+', opcion: null, x: x + pad + anTexto - lado, y: cy, an: lado, al: fila },
      y: cy, texto: `${(solo?.antes ?? 0) + hoja + 1} de ${paginas}`,
    };
  }

  const pie: Boton[] = [];
  let py = y + h - pad + 3 - altoPie;
  for (const grupo of filasPie) {
    const sobra = w - pad * 2 - grupo.reduce((s, o) => s + anBoton(o), 0) - 3 * (grupo.length - 1);
    let px = x + pad;
    grupo.forEach((o, i) => {
      const extra = Math.floor(sobra / grupo.length) + (i < sobra % grupo.length ? 1 : 0);
      pie.push({ id: o.id, opcion: o, x: px, y: py, an: anBoton(o) + extra, al: fila });
      px += anBoton(o) + extra + 3;
    });
    py += fila + 3;
  }

  const cerrar: Boton | null = p.cerrar ? { id: 'cerrar', opcion: null, x: x + w - altoTitulo - 1, y: y + 1, an: altoTitulo, al: altoTitulo - 2 } : null;
  return { caja: { x, y, an: w, al: h }, titulo: { x: x + pad, y: y + 1, an: w - pad * 2, al: altoTitulo - 2 }, renglones, retrato, grilla, campo, lista, pie, paginador, cerrar, pagina: (solo?.antes ?? 0) + hoja, paginas, porPagina: solo?.porPagina ?? porPagina, aparte: solo?.textos ?? 0 };
}

/** Lo que se puede enfocar, en orden de lectura. */
export function enfocables(m: Medidas): Boton[] {
  return [...m.grilla, ...m.lista, ...(m.paginador ? [m.paginador.antes, m.paginador.despues] : []), ...m.pie, ...(m.cerrar ? [m.cerrar] : [])]
    .filter((b) => b.opcion?.activo !== false);
}
