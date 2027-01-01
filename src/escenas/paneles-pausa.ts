/** La pausa y los ajustes como paneles, y qué pasa al elegir. Puro: no toca la pantalla ni guarda nada. */
import {
  FILAS, REASIGNABLES, SECCIONES, choques, nombreDeTecla, porDefecto, rotuloDeAccion, teclaPrincipal, type Ajustes, type Fila, type Seccion,
} from '../plataforma/ajustes.ts';
import type { Accion } from '../plataforma/entrada.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

export type Vista =
  | { v: 'pausa'; mensaje: string }
  | { v: 'ajustes' }
  | { v: 'seccion'; seccion: Seccion }
  | { v: 'teclas'; esperando: Accion | null }
  | { v: 'ayuda' };
/** raiz: dónde se abrió. Desde la portada se entra derecho a los ajustes. */
export type Raiz = 'pausa' | 'ajustes';
export type Contexto = { dedo: boolean; ajustes: Ajustes; /** Los tamaños que cambian algo en esta pantalla. */ tamanos: readonly Ajustes['tamano'][] };

/** Lo que ofrece la pausa. Para sumar algo: una fila acá y su caso en `elegir`. */
export const EN_PAUSA: readonly Opcion[] = [
  { id: 'seguir', rotulo: 'Seguir' },
  { id: 'ajustes', rotulo: 'Ajustes' },
  { id: 'ayuda', rotulo: 'Cómo se juega' },
  { id: 'copiar', rotulo: 'Guardar una copia' },
  { id: 'portada', rotulo: 'Salir a la portada' },
];

/** Las filas que se muestran: las que cambian algo jugando así y en esta pantalla. */
export const filasDe = (seccion: Seccion, c: Contexto): Fila[] => FILAS.filter((f) =>
  f.seccion === seccion && !f.oculta && (!f.solo || (f.solo === 'dedo') === c.dedo) && (f.clave !== 'tamano' || c.tamanos.length > 1));

/** El valor de al lado, dando la vuelta (o hasta el tope, con `tope`). Se saltean los que esta pantalla no aguanta. */
export function alLado(f: Fila, a: Ajustes, paso: 1 | -1, c: Contexto, tope = false): Ajustes {
  const valores = f.valores.map((q) => q.v).filter((v) => f.clave !== 'tamano' || c.tamanos.includes(v as Ajustes['tamano']));
  const i = Math.max(0, valores.indexOf(a[f.clave]));
  const j = tope ? Math.max(0, Math.min(valores.length - 1, i + paso)) : (i + paso + valores.length) % valores.length;
  return { ...a, [f.clave]: valores[j]! } as Ajustes;
}

const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };

function opciones(seccion: Seccion, c: Contexto): Opcion[] {
  return filasDe(seccion, c).map((f) => ({
    id: `op:${f.clave}`, rotulo: f.rotulo,
    ...(f.escala ? { escalones: { van: Number(c.ajustes[f.clave]), de: f.valores.length - 1 } } : null),
    // Un tamaño que acá no entra se ve como el normal, que es como queda la pantalla.
    detalle: f.valores.find((q) => q.v === (f.clave === 'tamano' && !c.tamanos.includes(c.ajustes.tamano) ? 'normal' : c.ajustes[f.clave]))!.rotulo,
  }));
}

function teclas(esperando: Accion | null, c: Contexto): Panel {
  const chocan = choques(c.ajustes);
  const parrafos: Parrafo[] = esperando
    ? [{ texto: `Apretá la tecla para «${rotuloDeAccion(esperando)}». Con Escape queda como está.`, tono: 'titulo' }]
    : chocan.slice(0, 2).map((q) => ({ texto: `${nombreDeTecla(q.tecla)} está en dos: ${q.acciones.map(rotuloDeAccion).join(' y ')}.`, tono: 'alerta' }));
  if (!parrafos.length) parrafos.push({ texto: 'Elegí qué querés cambiar. Escape y Tab quedan como están.', tono: 'tenue' });
  return {
    titulo: 'Teclas', parrafos, cerrar: true, angosto: true,
    lista: REASIGNABLES.map((r) => {
      const mal = chocan.some((q) => q.acciones.includes(r.accion));
      return {
        id: `tecla:${r.accion}`, rotulo: r.rotulo, destacado: mal,
        detalle: esperando === r.accion ? '…' : `${mal ? '¡Repetida! ' : ''}${nombreDeTecla(teclaPrincipal(c.ajustes, r.accion))}`,
      };
    }),
    pie: [VOLVER, { id: 'de-siempre', rotulo: 'Las de siempre' }],
  };
}

/** Lo que hay que saber para empezar, sin nombrar teclas al que juega con el dedo. */
export function comoSeJuega(c: Contexto): string[] {
  const t = (a: Accion): string => nombreDeTecla(teclaPrincipal(c.ajustes, a));
  const anda = (['arriba', 'izquierda', 'abajo', 'derecha'] as const).map(t).join(' ');
  const palanca = c.ajustes.lado === 'derecha' ? 'derecha' : 'izquierda';
  const manejo = c.dedo ? [
    `Para andar, apoyá el pulgar a la ${palanca} y arrastralo. Poquito, caminás; más allá del circulito, corrés.`,
    `El botón de la mano hace lo que dice el cartel de abajo: hablar, beber, enlazar. ${c.ajustes.sostener === 'tocar' ? 'Las acciones largas se empiezan y se cortan con un toque.' : 'Las acciones largas piden dejarlo apretado.'}`,
    'La bolsa guarda lo tuyo, y desde ahí se fabrica y se construye. El papel doblado es el mapa, y la herradura, el caballo.',
  ] : [
    `Para andar: las flechas o ${anda}. Correr: ${t('correr')}. Agacharse: ${t('agacharse')}.`,
    `Con ${t('confirmar')} o espacio hacés lo que dice el cartel de abajo. ${c.ajustes.sostener === 'tocar' ? 'Las acciones largas se empiezan y se cortan con un toque.' : 'Las acciones largas piden dejarla apretada.'}`,
    `Bolsa: ${t('bolsa')}. Construir: ${t('construir')}. Ver lo de al lado: ${t('obra')}. Montar: ${t('montar')}. Mapa: ${t('mapa')}.`,
    `Almanaque: ${t('almanaque')}. Los tuyos: ${t('familia')}. Lo que sabés: ${t('saberes')}.`,
  ];
  return [
    ...manejo,
    'Arriba a la izquierda están la salud, la comida, el agua, el sueño, el abrigo y el aire. La barra que se alarga pide que hagas algo.',
    c.dedo ? 'La partida se guarda sola. El botón de las dos rayas, arriba, para todo.' : 'La partida se guarda sola. Escape cierra lo que esté abierto y, andando, para todo.',
  ];
}

export function panelDePausa(vista: Vista, raiz: Raiz, c: Contexto): Panel {
  const base = { parrafos: [] as Parrafo[], cerrar: true, angosto: true };
  switch (vista.v) {
    case 'pausa': return { ...base, titulo: 'En pausa', parrafos: vista.mensaje ? [{ texto: vista.mensaje, tono: 'titulo' }] : [], lista: [...EN_PAUSA], pie: [] };
    case 'ajustes': return {
      ...base, titulo: 'Ajustes', pie: [raiz === 'ajustes' ? { id: 'volver', rotulo: 'Listo' } : VOLVER],
      lista: [...SECCIONES.filter((s) => filasDe(s.id, c).length).map((s) => ({ id: `sec:${s.id}`, rotulo: s.rotulo, detalle: '→' })),
        ...(c.dedo ? [] : [{ id: 'teclas', rotulo: 'Cambiar las teclas', detalle: '→' }])],
    };
    case 'seccion': return { ...base, titulo: SECCIONES.find((s) => s.id === vista.seccion)!.rotulo, lista: opciones(vista.seccion, c), pie: [VOLVER] };
    case 'teclas': return teclas(vista.esperando, c);
    case 'ayuda': return { ...base, titulo: 'Cómo se juega', parrafos: comoSeJuega(c).map((texto) => ({ texto })), lista: [], pie: [VOLVER] };
  }
}

/** Lo que deja una elección: otra vista, ajustes nuevos, o algo que hace quien abrió la pausa. */
export type Paso = { vista?: Vista; ajustes?: Ajustes; hacer?: 'seguir' | 'copiar' | 'portada'; /** Al mover un volumen se oye cómo quedó. */ muestra?: 'efectos' | 'ambiente' };

/** Un escalón para atrás. Desde el principio, se sigue. */
export function volver(vista: Vista, raiz: Raiz): Paso {
  if (vista.v === 'teclas' && vista.esperando) return { vista: { v: 'teclas', esperando: null } };
  if (vista.v === 'seccion' || vista.v === 'teclas') return { vista: { v: 'ajustes' } };
  if (vista.v === 'pausa' || (vista.v === 'ajustes' && raiz === 'ajustes')) return { hacer: 'seguir' };
  return { vista: { v: 'pausa', mensaje: '' } };
}

export function elegir(vista: Vista, raiz: Raiz, id: string, c: Contexto, paso: 1 | -1 = 1, /** Con las flechas, un volumen no salta del máximo al mínimo. */ conFlechas = false): Paso {
  if (id === 'volver' || id === 'cerrar') return volver(vista, raiz);
  if (id === 'seguir' || id === 'copiar' || id === 'portada') return { hacer: id };
  if (id === 'ajustes' || id === 'ayuda') return { vista: { v: id } };
  if (id === 'teclas') return { vista: { v: 'teclas', esperando: null } };
  if (id === 'de-siempre') return { vista: { v: 'teclas', esperando: null }, ajustes: { ...c.ajustes, teclas: porDefecto().teclas } };
  if (id.startsWith('sec:')) return { vista: { v: 'seccion', seccion: id.slice(4) as Seccion } };
  if (id.startsWith('tecla:')) return { vista: { v: 'teclas', esperando: id.slice(6) as Accion } };
  const fila = id.startsWith('op:') && FILAS.find((f) => f.clave === id.slice(3));
  if (!fila) return {};
  const ajustes = alLado(fila, c.ajustes, paso, c, conFlechas && fila.escala);
  return fila.seccion === 'sonido' ? { ajustes, muestra: fila.clave === 'volAmbiente' ? 'ambiente' : 'efectos' } : { ajustes };
}

/** Le pone a la acción que se estaba esperando la tecla apretada. */
export function ponerTecla(a: Ajustes, accion: Accion, codigo: string): Ajustes {
  const teclas = { ...a.teclas, [accion]: codigo };
  if (REASIGNABLES.find((r) => r.accion === accion)?.tecla === codigo) delete teclas[accion];
  return { ...a, teclas };
}
