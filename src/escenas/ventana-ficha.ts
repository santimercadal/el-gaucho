/**
 * El panel de casilleros: las cosas en cuadritos a la izquierda y, a la derecha, la ficha de la elegida con sus botones.
 * Puro. Si no entra en la pantalla devuelve null, y el mismo panel se muestra como lista (ver enLista).
 */
import { renglon } from '../plataforma/ajustes.ts';
import { envolver, moverFoco, type Medir, type Rect, type Rumbo } from './logica.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';
import { enfocables, type Boton, type Medidas } from './ventana-medidas.ts';

export type MedidasFicha = {
  caja: Rect; icono: { x: number; y: number; /** 2, o 1 si la pantalla es chica. */ por: number } | null;
  pide: { x: number; y: number; an: number; icono: string; texto: string; falta: boolean }[];
  /** Los casilleros sin nada, para que se vea cuánto lugar queda. */
  vacias: Rect[]; carga: Rect | null;
};
const PAD = 6;
/** Holgado y, para las pantallas donde así no entra (1920×1080 completa da 384×216), apretado. */
const TALLES = [{ celda: 26, por: 2, pedido: 18, boton: 20 }, { celda: 22, por: 1, pedido: 16, boton: 16 }] as const;
const ANCHO_MINIMO = 370;
/** Con pocos casilleros van en menos columnas, y la ficha queda más ancha. */
const POCOS = 12;

export function medirFicha(p: Panel, an: number, al: number, fila: number, medir: Medir, pagina: number): Medidas | null {
  // Con el dedo los botones no se achican.
  for (const t of TALLES) {
    const m = fila > 20 && t.boton < 20 ? null : conTalle(p, an, al, Math.max(t.boton, fila > 20 ? fila : 0), medir, pagina, t);
    if (m) return m;
  }
  return null;
}

function conTalle(p: Panel, an: number, al: number, fila: number, medir: Medir, pagina: number, talle: (typeof TALLES)[number]): Medidas | null {
  const ICONO = 16 * talle.por;
  const PEDIDO = talle.pedido;
  const f = p.ficha!;
  const w = Math.min(an - 8, 460);
  if (w < ANCHO_MINIMO) return null;
  const x = Math.floor((an - w) / 2);
  const hMax = al - 8;
  const altoTitulo = Math.max(18, fila);
  const cabeza = altoTitulo + 3;
  const celda = Math.max(talle.celda, fila);
  const total = Math.max(p.lista.length, p.casillas ?? 0);
  const columnas = Math.min(Math.floor((w * 0.56) / celda), total <= POCOS ? POCOS / 2 : Infinity);
  const anGrilla = columnas * celda;
  const fx = x + PAD + anGrilla + 8;
  const anFicha = x + w - PAD - fx;

  // El pie de todo el panel, a lo ancho; los botones de la cosa van en la ficha.
  const anBoton = (o: Opcion): number => Math.max(fila, Math.ceil(medir(o.rotulo)) + 12);
  const enFilas = (l: Opcion[], ancho: number): Opcion[][] => {
    const filas: Opcion[][] = [];
    let usado = 0;
    for (const o of l) {
      const n = anBoton(o);
      if (!filas.length || usado + n + 3 > ancho + 3) { filas.push([]); usado = 0; }
      filas[filas.length - 1]!.push(o);
      usado += n + 3;
    }
    return filas;
  };
  const filasPie = enFilas(p.pie.filter((o) => !o.enFicha), w - PAD * 2);
  const filasAccion = enFilas(p.pie.filter((o) => o.enFicha), anFicha - 10);
  const altoPie = filasPie.length * (fila + 3);

  // La ficha: ícono con el nombre al lado, para qué sirve, lo que pide y los botones.
  const textos: { texto: string; tono?: Parrafo['tono']; y: number }[] = [];
  const titulo = envolver(f.titulo, anFicha - 10 - (f.icono ? ICONO + 6 : 0), medir);
  let fy = Math.max(f.icono ? ICONO + 4 : 0, titulo.length * renglon()) + 5;
  for (const q of f.textos) {
    for (const texto of envolver(q.texto, anFicha - 10, medir)) { textos.push({ texto, tono: q.tono, y: fy }); fy += renglon(); }
    fy += 3;
  }
  const altoPide = f.pide?.length ? f.pide.length * PEDIDO + 2 : 0;
  const altoFicha = fy + altoPide + filasAccion.length * (fila + 3) + 3;

  // Los casilleros, con lo que se avisa abajo.
  const altoCarga = p.carga ? 14 : 0;
  const avisos = p.parrafos.flatMap((q) => envolver(q.texto, anGrilla, medir).map((texto) => ({ texto, tono: q.tono })));
  const altoAvisos = Math.max(1, avisos.length) * renglon() + 4;
  const libre = hMax - cabeza - altoPie - PAD - altoCarga - altoAvisos;
  let filas = Math.ceil(total / columnas);
  let porPagina = filas * columnas;
  let paginas = 1;
  if (filas * celda > libre) {
    filas = Math.floor((libre - fila - 3) / celda);
    if (filas < 1) return null;
    porPagina = filas * columnas;
    paginas = Math.ceil(p.lista.length / porPagina) || 1;
  }
  const altoGrilla = altoCarga + filas * celda + (paginas > 1 ? fila + 3 : 0) + altoAvisos;
  const cuerpo = Math.max(altoGrilla, altoFicha);
  const h = cabeza + cuerpo + altoPie + PAD;
  if (h > hMax) return null;
  const y = Math.floor((al - h) / 2);
  const cy = y + cabeza;

  const hoja = Math.max(0, Math.min(paginas - 1, pagina));
  const gy = cy + altoCarga;
  const lugar = (i: number): Rect => ({ x: x + PAD + (i % columnas) * celda, y: gy + Math.floor(i / columnas) * celda, an: celda - 2, al: celda - 2 });
  const visibles = p.lista.slice(hoja * porPagina, (hoja + 1) * porPagina);
  const lista: Boton[] = visibles.map((o, i) => ({ id: o.id, opcion: o, ...lugar(i) }));
  const cuantasVacias = Math.min(porPagina, total) - visibles.length;
  const vacias = Array.from({ length: Math.max(0, cuantasVacias) }, (_, i) => lugar(visibles.length + i));
  let gx = gy + filas * celda;
  let paginador: Medidas['paginador'] = null;
  if (paginas > 1) {
    const lado = Math.max(fila, 28);
    paginador = {
      antes: { id: 'pag-', opcion: null, x: x + PAD, y: gx, an: lado, al: fila }, despues: { id: 'pag+', opcion: null, x: x + PAD + anGrilla - lado - 2, y: gx, an: lado, al: fila },
      y: gx, texto: `${hoja + 1} de ${paginas}`,
    };
    gx += fila + 3;
  }
  const renglones: Medidas['renglones'] = avisos.map((q, i) => ({ x: x + PAD, y: gx + 2 + i * renglon(), ...q }));

  // La ficha llega hasta donde llegan los casilleros, y sus botones van siempre abajo.
  const caja: Rect = { x: fx, y: cy, an: anFicha, al: cuerpo - 2 };
  for (const t of textos) renglones.push({ x: fx + 5, y: cy + t.y, texto: t.texto, tono: t.tono });
  const pide = (f.pide ?? []).map((q, i) => ({ x: fx + 5, y: cy + fy + i * PEDIDO, an: anFicha - 10, ...q }));
  // El nombre, al medio del ícono que tiene al lado.
  const arribaTitulo = !f.icono ? cy + 5 : Math.max(cy + 1, cy + 1 + Math.floor((ICONO - 7 - (titulo.length - 1) * renglon()) / 2));
  titulo.forEach((texto, i) => renglones.push({ x: fx + 5 + (f.icono ? ICONO + 6 : 0), y: arribaTitulo + i * renglon(), texto, tono: 'titulo' }));

  const pie: Boton[] = [];
  const repartir = (grupos: Opcion[][], px0: number, py0: number, ancho: number): void => grupos.forEach((grupo, k) => {
    const sobra = ancho - grupo.reduce((s, o) => s + anBoton(o), 0) - 3 * (grupo.length - 1);
    let px = px0;
    grupo.forEach((o, i) => {
      const extra = Math.floor(sobra / grupo.length) + (i < sobra % grupo.length ? 1 : 0);
      pie.push({ id: o.id, opcion: o, x: px, y: py0 + k * (fila + 3), an: anBoton(o) + extra, al: fila });
      px += anBoton(o) + extra + 3;
    });
  });
  repartir(filasAccion, fx + 5, caja.y + caja.al - filasAccion.length * (fila + 3) - 1, anFicha - 10);
  repartir(filasPie, x + PAD, y + h - PAD + 3 - altoPie, w - PAD * 2);

  return {
    caja: { x, y, an: w, al: h }, titulo: { x: x + PAD, y: y + 1, an: w - PAD * 2, al: altoTitulo - 2 }, renglones, retrato: null, grilla: [], campo: null,
    lista, pie, paginador, cerrar: p.cerrar ? { id: 'cerrar', opcion: null, x: x + w - altoTitulo - 1, y: y + 1, an: altoTitulo, al: altoTitulo - 2 } : null,
    pagina: hoja, paginas, porPagina, aparte: 0,
    ficha: { caja, icono: f.icono ? { x: fx + 5, y: cy + 3, por: talle.por } : null, pide, vacias, carga: p.carga ? { x: x + PAD, y: cy, an: anGrilla - 2, al: 11 } : null },
  };
}

/** Lo mismo, sin casilleros: para las pantallas donde no entran. */
export function enLista(p: Panel): Panel {
  const { ficha, casillas: _, carga, ...resto } = p;
  if (!ficha) return p;
  const pide = ficha.pide?.length ? [{ texto: `Pide: ${ficha.pide.map((q) => q.texto).join('; ')}.` }] : [];
  const [primero, ...demas] = ficha.textos;
  return {
    ...resto,
    parrafos: [...(carga ? [{ texto: carga.texto, tono: carga.parte > carga.marca ? 'alerta' as const : 'tenue' as const }] : []),
      { ...primero, texto: `${ficha.titulo}${primero ? `: ${primero.texto}` : ''}` }, ...demas, ...pide, ...p.parrafos],
  };
}

/** Flechas en un panel de casilleros: se anda por ellos; a la derecha está la ficha y abajo, el pie. */
export function moverEnFicha(m: Medidas, actual: string, rumbo: Rumbo, elegida: string | undefined): string {
  const todo = enfocables(m);
  const desde = todo.find((b) => b.id === actual);
  if (!desde) return todo[0]?.id ?? actual;
  const acciones = m.pie.filter((b) => b.opcion?.enFicha && b.opcion.activo !== false);
  const resto = todo.filter((b) => !acciones.includes(b) && !m.lista.includes(b));
  const de = (ids: Boton[]): string => {
    const id = moverFoco([desde, ...ids.filter((b) => b !== desde)], actual, rumbo);
    const b = ids.find((q) => q.id === id);
    // moverFoco da la vuelta al llegar al borde: acá eso es no haber encontrado nada.
    const avanza = b && (rumbo === 'abajo' ? b.y > desde.y : rumbo === 'arriba' ? b.y < desde.y : rumbo === 'derecha' ? b.x > desde.x : b.x < desde.x);
    return avanza ? id : '';
  };
  if (m.lista.includes(desde)) return de(m.lista) || (rumbo === 'derecha' ? acciones[0]?.id : '') || (rumbo === 'izquierda' ? '' : de(resto)) || actual;
  if (acciones.includes(desde)) return de(acciones) || (rumbo === 'izquierda' ? m.lista.find((b) => b.id === elegida)?.id ?? m.lista[0]?.id : '') || de(resto) || actual;
  return de(resto) || (rumbo === 'arriba' ? de(m.lista) || de(acciones) : '') || actual;
}
