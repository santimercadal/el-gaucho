/** Qué hace cada botón de cada panel. Sin Phaser: así se prueba que ninguno quede sin respuesta. */
import { respuesta } from '../sim/charla.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import type { ClaseObra, Mundo, Pedido, PrendaCuerpo, Receta } from '../sim/tipos.ts';
import { obraCercana } from './mundo-vista.ts';
import { LADO_MARCA } from './paneles-etapa3.ts';
import type { Estado } from './paneles.ts';

export type Respuesta =
  | { a: 'cerrar' } | { a: 'menu' } | { a: 'heredar' } | { a: 'colocar'; obra: ClaseObra }
  /** nuevo: es otro panel, el foco arranca de cero. */
  | { a: 'panel'; estado: Estado; nuevo?: boolean }
  /** dicho: los carteles que contestó la simulación. */
  | { a: 'pedir'; pedido: Pedido; luego: (ok: boolean, dicho: string) => Respuesta };

const CERRAR: Respuesta = { a: 'cerrar' };
const panel = (estado: Estado, nuevo = false): Respuesta => ({ a: 'panel', estado, nuevo });
const NO = 'Ahora no se puede.';
const pedir = (pedido: Pedido, luego: (ok: boolean, dicho: string) => Respuesta): Respuesta => ({ a: 'pedir', pedido, luego });
const queDecir = (ok: boolean, dicho: string, si = ''): string => dicho || (ok ? si : NO);

export const bitMarca = (dibujo: readonly number[], x: number, y: number): boolean => ((dibujo[y] ?? 0) >> (LADO_MARCA - 1 - x) & 1) === 1;
export function pintar(dibujo: readonly number[], x: number, y: number, si: boolean): number[] {
  const nuevo = Array.from({ length: LADO_MARCA }, (_, i) => dibujo[i] ?? 0);
  const bit = 1 << (LADO_MARCA - 1 - x);
  nuevo[y] = si ? nuevo[y]! | bit : nuevo[y]! & ~bit;
  return nuevo;
}

const bolsa = (mensaje = '', elegido = 0): Estado => ({ tipo: 'bolsa', elegido, tirando: false, mensaje });

/** null: ese botón no es de este panel. */
export function responder(m: Mundo, e: Estado, id: string): Respuesta | null {
  if (id === 'cerrar') return CERRAR;
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  switch (e.tipo) {
    case 'bolsa': {
      if (clase === 'b') return panel({ ...e, elegido: Number(dato), tirando: false, mensaje: '' });
      if (id === 'ver-ropa') return panel({ tipo: 'ropa', elegida: 'torso', mensaje: '' }, true);
      if (id === 'menu') return { a: 'menu' };
      if (id === 'ver-obra') {
        const obra = obraCercana(m);
        return obra ? panel({ tipo: 'obra', obra: obra.id, vista: 'obra', mensaje: '' }, true) : null;
      }
      if (id === 'construir') return panel({ tipo: 'construir', elegida: 'enramada' }, true);
      if (id === 'fabricar') return panel({ tipo: 'fabricar', mensaje: '' }, true);
      if (id === 'tirar' && !e.tirando) return panel({ ...e, tirando: true });
      const luego = (ok: boolean, dicho: string): Respuesta => {
        const elegido = e.elegido < 0 && m.jugador.plata ? -1 : Math.max(0, Math.min(e.elegido, m.jugador.bolsa.length - 1));
        return panel({ ...e, elegido, tirando: false, mensaje: queDecir(ok, dicho) });
      };
      if (id === 'cavar') return pedir({ tipo: 'cavar' }, (ok, dicho) => (ok ? CERRAR : luego(ok, dicho)));
      if (id === 'esconder') return pedir({ tipo: 'esconder', que: e.elegido < 0 ? 'plata' : e.elegido }, luego);
      const p: Pedido | null = id === 'comer' ? { tipo: 'comer', bulto: e.elegido } : id === 'tirar' ? { tipo: 'tirar', bulto: e.elegido }
        : id === 'trago' ? { tipo: 'tomarChifle' } : id === 'yuyos' ? { tipo: 'usarYuyos' } : id === 'vendarse' ? { tipo: 'vendarse' }
          : id === 'vino' ? { tipo: 'tomarVino' } : null;
      return p ? pedir(p, luego) : null;
    }
    case 'ropa': {
      if (clase === 'r') return panel({ ...e, elegida: dato as PrendaCuerpo, mensaje: '' });
      if (id === 'ver-bolsa') return panel(bolsa(), true);
      if (id !== 'sacarse' && id !== 'ponerse' && id !== 'colgar' && id !== 'vendarse') return null;
      return pedir(id === 'vendarse' ? { tipo: 'vendarse' } : { tipo: id, prenda: e.elegida }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho) }));
    }
    case 'charla': {
      if (clase === 't') {
        // La respuesta se arma antes de anotar la pregunta: así se sabe si ya la habías hecho.
        const paginas = respuesta(m, e.quien, dato);
        return pedir({ tipo: 'preguntar', tema: dato }, () => panel({ ...e, paginas, pagina: 0, mensaje: '' }));
      }
      if (id === 'chau') return CERRAR;
      if (id === 'tratar') return panel({ tipo: 'trato', modo: 'comprar', elegido: 0, mensaje: '' }, true);
      if (id === 'regalar') return panel({ tipo: 'regalo', quien: e.quien, mensaje: '' }, true);
      if (id === 'seguir') {
        const otra = e.pagina + 1 < (e.paginas?.length ?? 0);
        return panel(otra ? { ...e, pagina: e.pagina + 1 } : { ...e, paginas: null, pagina: 0 });
      }
      const decir = (dicho: string): Respuesta => panel({ ...e, mensaje: dicho });
      if (id === 'curarse') return pedir({ tipo: 'curarse' }, (ok, dicho) => decir(dicho || (ok ? '' : '«No tenés nada que yo pueda curar.»')));
      if (id === 'sumarse') return pedir({ tipo: 'sumarseVendimia' }, (ok, dicho) => decir(queDecir(ok, dicho, 'A la viña, entonces.')));
      if (id === 'cobrar') return pedir({ tipo: 'cobrarVino' }, (ok, dicho) => decir(queDecir(ok, dicho, 'Tu vino está al lado del lagar.')));
      return null;
    }
    case 'trato': {
      if (id === 'volver') return panel({ tipo: 'charla', quien: 'pulpero', paginas: null, pagina: 0, mensaje: '' }, true);
      if (id === 'modo') return panel({ ...e, modo: e.modo === 'comprar' ? 'vender' : 'comprar', mensaje: '' }, true);
      if (clase !== 'c' && clase !== 'v') return null;
      const plata = m.jugador.plata;
      return pedir(clase === 'c' ? { tipo: 'comprar', articulo: dato as 'galleta' } : { tipo: 'vender', bulto: Number(dato) }, (ok, dicho) => {
        const diferencia = m.jugador.plata - plata;
        const cuenta = !ok ? '' : diferencia > 0 ? `Cobraste ${diferencia}.` : `Pagaste ${-diferencia}.`;
        return panel({ ...e, mensaje: [dicho, cuenta].filter(Boolean).join(' ') || NO });
      });
    }
    case 'saqueo': {
      if (id === 'dejar') return CERRAR;
      if (id === 'enterrar') return pedir({ tipo: 'enterrar', tumba: e.tumba }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
      if (clase !== 'l' && id !== 'todo') return null;
      const que = id === 'todo' ? 'todo' : dato === 'plata' ? 'plata' : Number(dato);
      return pedir({ tipo: 'llevar', tumba: e.tumba, que }, (ok, dicho) => panel({ ...e, mensaje: dicho || (ok ? '' : 'No podés cargar más.') }));
    }
    case 'muerte':
      return id === 'anios' ? panel({ tipo: 'anios', paso: 0 }, true) : null;
    case 'anios':
      return id === 'heredar' ? { a: 'heredar' } : null;
    case 'construir': {
      if (clase === 'o') return panel({ ...e, elegida: dato as ClaseObra });
      if (id === 'colocar') return { a: 'colocar', obra: e.elegida };
      return id === 'ver-bolsa' ? panel(bolsa(), true) : null;
    }
    case 'monton': {
      if (id === 'lado') return panel({ ...e, lado: e.lado === 'sacar' ? 'dejar' : 'sacar', mensaje: '' }, true);
      // Si se vació y desapareció, no hay más que mirar.
      const luego = (ok: boolean, dicho: string): Respuesta =>
        (m.montones.some((q) => q.id === e.monton) ? panel({ ...e, mensaje: queDecir(ok, dicho) }) : CERRAR);
      if (id === 'airear') return pedir({ tipo: 'airear', monton: e.monton }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho, 'Aireaste los cueros.') }));
      if (id === 'todo') return pedir({ tipo: 'sacar', monton: e.monton, que: 'todo' }, luego);
      const que = dato === 'plata' ? 'plata' : Number(dato);
      if (clase === 's') return pedir({ tipo: 'sacar', monton: e.monton, que }, luego);
      if (clase === 'd') return pedir({ tipo: 'meter', monton: e.monton, bulto: que }, luego);
      return null;
    }
    case 'obra': {
      const decir = (ok: boolean, dicho: string, si = ''): Respuesta => panel({ ...e, vista: 'obra', mensaje: queDecir(ok, dicho, si) });
      const oCerrar = (ok: boolean, dicho: string): Respuesta => (ok ? CERRAR : decir(ok, dicho));
      const obra = e.obra;
      if (id === 'desarmar') return panel({ ...e, vista: 'desarmar', mensaje: '' }, true);
      if (id === 'no') return panel({ ...e, vista: 'obra', mensaje: '' }, true);
      if (id === 'desarmar-si') return pedir({ tipo: 'desarmar', obra }, oCerrar);
      if (id === 'poner') return pedir({ tipo: 'poner', obra }, (ok, dicho) => decir(ok, dicho));
      if (id === 'llamar') return pedir({ tipo: 'llamarGente', obra }, oCerrar);
      if (id === 'baile') return pedir({ tipo: 'baile', obra }, oCerrar);
      if (id === 'lena') return pedir({ tipo: 'echarLena', obra }, (ok, dicho) => decir(ok, dicho, 'Echaste leña.'));
      if (id === 'sacar-cueros') return pedir({ tipo: 'sacarCueros', obra }, (ok, dicho) => decir(ok, dicho));
      if (clase === 'cu') return pedir({ tipo: 'cargarCuero', obra, bulto: Number(dato) }, (ok, dicho) => decir(ok, dicho));
      if (id === 'fabricar') return panel({ tipo: 'fabricar', mensaje: '' }, true);
      if (id === 'marca') return panel({ tipo: 'marca', dibujo: Array.from({ length: LADO_MARCA }, (_, i) => m.marca?.[i] ?? 0), mensaje: '' }, true);
      if (id === 'abrir') {
        const q = m.montones.find((o) => o.obra === obra);
        return q ? panel({ tipo: 'monton', monton: q.id, lado: 'sacar', mensaje: '' }, true) : decir(false, '');
      }
      return null;
    }
    case 'perro': {
      if (id === 'nombre') return panel({ tipo: 'bautizar', nombre: m.perro.nombre, mensaje: '' }, true);
      if (id !== 'seguir' && id !== 'quedarse') return null;
      return pedir({ tipo: 'perro', que: id }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
    }
    case 'bautizar': {
      if (id === 'despues') return CERRAR;
      if (id !== 'nombrar') return null;
      const nombre = limpiarNombre(e.nombre);
      if (!nombre) return panel({ ...e, mensaje: 'Escribile un nombre.' });
      return pedir({ tipo: 'nombrarPerro', nombre }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
    }
    case 'visita':
      if (id !== 'pagar' && id !== 'hablar' && id !== 'negarse') return null;
      return pedir({ tipo: 'visita', que: id }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
    case 'pelea':
      if (id !== 'separar' && id !== 'dejar') return null;
      return pedir({ tipo: 'pelea', que: id }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
    case 'marca': {
      if (clase === 'g') {
        const [x, y] = dato.split(':').map(Number) as [number, number];
        return panel({ ...e, dibujo: pintar(e.dibujo, x, y, !bitMarca(e.dibujo, x, y)), mensaje: '' });
      }
      if (id === 'borrar') return panel({ ...e, dibujo: Array<number>(LADO_MARCA).fill(0), mensaje: '' });
      if (id !== 'guardar') return null;
      return pedir({ tipo: 'marca', dibujo: e.dibujo }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
    }
    case 'fabricar': {
      if (id === 'ver-bolsa') return panel(bolsa(), true);
      if (clase !== 'f') return null;
      return pedir({ tipo: 'fabricar', que: dato as Receta }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho, 'Listo.') }));
    }
    case 'regalo': {
      const volver = (mensaje: string): Respuesta => panel({ tipo: 'charla', quien: e.quien, paginas: null, pagina: 0, mensaje }, true);
      if (id === 'volver') return volver('');
      if (clase !== 'g') return null;
      return pedir({ tipo: 'regalar', quien: e.quien, bulto: Number(dato) }, (ok, dicho) => (ok ? volver(dicho || '«Gracias.»') : panel({ ...e, mensaje: dicho || NO })));
    }
  }
}
