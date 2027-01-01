/** Dónde va cada cosa del cuadro de charla. Puro: `Charla.ts` solo dibuja lo que sale de acá. */
import { BUSTO } from '../arte/iso/busto.ts';
import { renglon as paso } from '../plataforma/ajustes.ts';
import { ordenar, pagina as hoja, paginas, POR_PAGINA } from '../sim/charla-caja.ts';
import type { Habla } from './habla.ts';
import { envolver, type Medir, type Rect } from './logica.ts';
import type { Opcion } from './paneles.ts';
import type { Boton, Medidas } from './ventana-medidas.ts';

export type Renglon = { x: number; y: number; texto: string; tono?: string };
export type MedidasCharla = {
  /** Lo que entiende la ventana: la caja y los botones. */ base: Medidas;
  retrato: Rect;
  /** Nombre, oficio y cómo te tiene. */ cabeza: Renglon[];
  /** Lo que dice ahora: los renglones ya cortados de esta parte. */ dicho: Renglon[];
  /** Cuántas veces hay que seguir para leerlo todo. */ partes: number; parte: number;
  /** La rayita que separa conversar de hacer algo. */ raya: Rect | null;
  /** Dónde va el triangulito de «hay más». */ sigue: { x: number; y: number };
  /** El alto más grande que tuvo la caja en esta charla: la cámara mira desde ahí y no salta. */ mayor: number;
};
export type Pedida = {
  an: number; al: number; fila: number; medir: Medir;
  /** Hoja de las respuestas y parte del texto. */ pagina: number; parte: number;
  /** Lo más que midió la caja en esta charla. */ minimo: number;
  /** Ayuda de teclado, o vacío. */ pista: string;
  cerrar: boolean;
};

const recortar = (s: string, ancho: number, medir: Medir): string => {
  if (medir(s) <= ancho) return s;
  let q = s;
  while (q && medir(`${q}…`) > ancho) q = q.slice(0, -1);
  return `${q.trimEnd()}…`;
};

export function medirCharla(h: Habla, p: Pedida): MedidasCharla {
  const { an, al, fila, medir } = p;
  const pad = 6, angosto = an < 360, bajo = al < 230;
  const w = Math.min(an - 8, 460), x = Math.floor((an - w) / 2);
  const marco = { an: BUSTO.an + 4, al: BUSTO.al + 4 };
  // En la compu y acostado, el retrato asoma por arriba de la caja: así no le roba alto al mundo.
  const asoma = angosto ? 0 : 34;
  const ladoX = x + pad + marco.an + 6, anLado = x + w - pad - ladoX;
  // El texto va siempre al lado del retrato, debajo del nombre: así la caja queda baja y el mundo a la vista.
  const anTexto = anLado, xTexto = ladoX;

  // ---- La cabeza: el nombre y, al lado o abajo, el oficio y cómo te tiene ----
  const cabeza: Renglon[] = [];
  let altoCabeza = 0;
  const linea = (texto: string, tono: string, dx = 0): void => { cabeza.push({ x: ladoX + dx, y: altoCabeza, texto, tono }); altoCabeza += paso(); };
  const nombre = envolver(h.nombre, anLado, medir);
  nombre.forEach((s) => linea(s, 'titulo'));
  const datos = [h.oficio, h.vinculo].filter(Boolean).join(' · ');
  const junto = angosto ? -1 : anLado - medir(nombre[nombre.length - 1]!) - 10;
  if (medir(datos) <= junto) cabeza.push({ x: ladoX + medir(nombre[nombre.length - 1]!) + 10, y: altoCabeza - paso(), texto: datos, tono: 'dato' });
  else if (medir(datos) <= anLado) linea(datos, 'dato');
  else for (const s of [h.oficio, h.vinculo]) for (const q of envolver(s, anLado, medir).slice(0, 2)) linea(recortar(q, anLado, medir), 'dato');
  const ayuda = angosto ? h.parte ?? '' : p.pista;
  if (ayuda) {
    const usa = cabeza.filter((r) => r.y === 0).reduce((n, r) => Math.max(n, r.x + medir(r.texto)), 0);
    const px = x + w - pad - medir(ayuda);
    if (px > usa + 12) cabeza.push({ x: px, y: 0, texto: ayuda, tono: 'tenue' });
  }

  // ---- Lo que dice, partido en lo que entra ----
  const todo: { texto: string; tono?: string }[] = [
    ...envolver(h.dicho, anTexto, medir).map((texto) => ({ texto })),
    ...h.avisos.flatMap((a) => envolver(a.texto, anTexto, medir).map((texto) => ({ texto, ...(a.tono ? { tono: a.tono } : {}) }))),
  ];
  const porParte = angosto ? 6 : bajo ? 2 : 3;
  const partes = Math.max(1, Math.ceil(todo.length / porParte)), parte = Math.min(p.parte, partes - 1);
  const ultima = parte === partes - 1;
  // Parado sobra alto: la caja se ajusta a lo que hay para leer.
  const altoTexto = (angosto ? Math.max(1, Math.min(porParte, todo.length)) : porParte) * paso();
  const yTexto = altoCabeza + 3;
  const arriba = Math.max(yTexto + altoTexto, marco.al - asoma - (angosto ? 0 : pad));

  // ---- Las respuestas ----
  // Mientras queda texto por leer no se ofrece nada más que seguir.
  const preguntas = ultima ? ordenar(h.respuestas) : [];
  // Con precio al lado hace falta el ancho entero, salvo donde no sobra alto.
  const columnas = angosto || (!bajo && preguntas.some((o) => o.detalle && medir(o.rotulo) + medir(o.detalle) > (w - pad * 2) / 2 - 24)) ? 1 : 2;
  const hojas = paginas(preguntas.length), k = ((p.pagina % hojas) + hojas) % hojas;
  const visibles = hoja(preguntas, k);
  const anMas = hojas > 1 && !angosto ? Math.max(fila, Math.ceil(medir('Más 8/8')) + 10) : 0;
  const anResp = Math.floor((w - pad * 2 - (anMas ? anMas + 3 : 0) - (columnas - 1) * 3) / columnas);
  // Una pregunta larga pide dos renglones; se mira todas, para que la caja no cambie al pasar de hoja.
  const altoResp = preguntas.some((o) => medir(o.rotulo) + (o.detalle ? medir(o.detalle) + 8 : 0) > anResp - 14) ? Math.max(fila, paso() * 2 + 2) : fila;
  const filasResp = preguntas.length > POR_PAGINA ? POR_PAGINA / columnas : Math.ceil(preguntas.length / columnas);
  const altoGrilla = filasResp ? filasResp * (altoResp + 3) + (hojas > 1 && angosto ? fila + 3 : 0) : 0;

  // ---- Lo que se hace, y cómo se sale ----
  const salida: Opcion | null = ultima ? h.salida : { id: 'mas-texto', rotulo: 'Seguir' };
  const acciones = ultima ? h.acciones : [];
  const anBoton = (o: Opcion): number => Math.min(w - pad * 2, Math.max(fila, Math.ceil(medir(o.rotulo)) + 14));
  const filas: Opcion[][] = [[]];
  let usado = 0;
  for (const o of [...acciones, ...(salida ? [salida] : [])]) {
    const n = anBoton(o);
    if (usado && usado + n > w - pad * 2) { filas.push([]); usado = 0; }
    filas[filas.length - 1]!.push(o);
    usado += n + 3;
  }
  const altoPie = filas[0]!.length ? filas.length * (fila + 3) : 0;

  const justo = pad + arriba + (altoGrilla ? 3 + altoGrilla : 0) + (altoPie ? 5 + altoPie : 0) + 3;
  const alto = Math.min(al - 8 - asoma, justo);
  const y = al - 4 - alto;

  const lista: Boton[] = visibles.map((o, i) => ({
    id: o.id, opcion: o, x: x + pad + (i % columnas) * (anResp + 3), y: y + pad + arriba + 3 + Math.floor(i / columnas) * (altoResp + 3), an: anResp, al: altoResp,
  }));
  if (hojas > 1) {
    const mas: Opcion = { id: 'pag+', rotulo: angosto ? `Otras preguntas ${k + 1}/${hojas}` : 'Más', ...(angosto ? {} : { detalle: `${k + 1}/${hojas}` }) };
    const yg = y + pad + arriba + 3;
    lista.push(angosto
      ? { id: 'pag+', opcion: mas, x: x + pad, y: yg + filasResp * (altoResp + 3), an: w - pad * 2, al: fila }
      : { id: 'pag+', opcion: mas, x: x + w - pad - anMas, y: yg, an: anMas, al: filasResp * (altoResp + 3) - 3 });
  }
  const pie: Boton[] = [];
  const yPie = y + alto - 3 - altoPie;
  filas.forEach((f, j) => {
    let bx = x + pad;
    for (const o of f) {
      const n = anBoton(o);
      // La salida va sola contra la derecha.
      pie.push({ id: o.id, opcion: o, x: o === salida ? x + w - pad - n : bx, y: yPie + j * (fila + 3), an: n, al: fila });
      bx += n + 3;
    }
  });
  const raya = altoPie && altoGrilla ? { x: x + pad, y: yPie - 4, an: w - pad * 2, al: 1 } : null;
  const cerrar: Boton | null = p.cerrar && !salida ? { id: 'cerrar', opcion: null, x: x + w - fila, y, an: fila, al: fila } : null;

  const caja = { x, y, an: w, al: alto };
  return {
    base: {
      caja, titulo: { x: ladoX, y: y + pad, an: anLado, al: paso() }, renglones: [], retrato: null, grilla: [], campo: null,
      lista, pie, paginador: null, cerrar, pagina: k, paginas: hojas, porPagina: POR_PAGINA, aparte: 0,
    },
    retrato: { x: x + pad - 2, y: y + pad - asoma - 2, ...marco },
    cabeza: cabeza.map((r) => ({ ...r, y: y + pad - 2 + r.y })),
    dicho: todo.slice(parte * porParte, (parte + 1) * porParte).map((r, i) => ({ ...r, x: xTexto, y: y + pad - 2 + yTexto + i * paso() })),
    partes, parte, raya,
    sigue: { x: xTexto + anTexto - 6, y: y + pad + yTexto + Math.min(altoTexto, todo.length ? Math.min(porParte, todo.length - parte * porParte) * paso() : 0) },
    mayor: Math.max(alto, p.minimo),
  };
}
