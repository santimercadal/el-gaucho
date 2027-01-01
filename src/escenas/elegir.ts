/** Qué hace cada botón de cada panel. Sin Phaser: así se prueba que ninguno quede sin respuesta. */
import { respuesta } from '../sim/charla.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import { respuestaDe } from '../sim/charla-pais.ts';
import { respuestaHijo, respuestaPersona, vistaHijo, vistaPersona } from '../sim/familia.ts';
import type { Arma, Articulo, ClaseFaena, ClaseObra, Manera, Mundo, Pedido, PrendaCuerpo, Receta, Sucesor } from '../sim/tipos.ts';
import { obraCercana } from './mundo-vista.ts';
import { reales } from './paneles-comun.ts';
import { elCruce, forastero, miCaballo } from './paneles-etapa4.ts';
import { ayudaPara } from './paneles-etapa5.ts';
import { CERRAR, NO, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';
import { alMostrador, deCobrador, deLibreta, deMesa, dePinas, deTragos } from './elegir-etapa6.ts';
import { aTuGente, eligeTuGente, proponerle } from './elegir-gente.ts';
import { deSaberes, pedirLeccion } from './elegir-etapa7.ts';
import { desdeCharlaBandos, eligeBandos } from './elegir-bandos.ts';
import { desdeAlmanaque } from './elegir-anos.ts';
import { desdeCharlaCampana, eligeCampana } from './elegir-campana.ts';
import { desdeCharlaCabildo, eligeCabildo } from './elegir-cabildo.ts';
import { desdeCharlaCiudad, eligeCiudad } from './elegir-ciudad.ts';
import { abrirMate, deMate } from './paneles-mate.ts';
import type { Estado } from './paneles.ts';
import { LADO_MARCA, recetaCon, recetaElegida } from './paneles-etapa3.ts';

export type { Respuesta };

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
      if (id === 'matear') return panel(abrirMate(), true);
      if (id === 'deudas') return panel({ tipo: 'libreta', mensaje: '' }, true);
      if (id === 'ver-ropa') return panel({ tipo: 'ropa', elegida: 'torso', mensaje: '' }, true);
      if (id === 'menu') return { a: 'menu' };
      if (id === 'ver-obra') {
        const obra = obraCercana(m);
        return obra ? panel({ tipo: 'obra', obra: obra.id, vista: 'obra', mensaje: '' }, true) : null;
      }
      if (id === 'construir') return panel({ tipo: 'construir', elegida: 'enramada' }, true);
      if (id === 'salud') return panel({ tipo: 'salud', mensaje: '' }, true);
      if (id === 'almanaque') return panel({ tipo: 'almanaque', mensaje: '' }, true);
      if (id === 'saberes') return panel({ tipo: 'saberes', mensaje: '' }, true);
      if (id === 'fabricar') return panel({ tipo: 'fabricar', mensaje: '' }, true);
      if (id === 'hacer-con') return panel({ tipo: 'fabricar', elegida: recetaCon(m.jugador.bolsa[e.elegido]!.articulo), mensaje: '' }, true);
      if (id === 'tirar' && !e.tirando) return panel({ ...e, tirando: true });
      const luego = (ok: boolean, dicho: string): Respuesta => {
        const elegido = e.elegido < 0 && m.jugador.plata ? -1 : Math.max(0, Math.min(e.elegido, m.jugador.bolsa.length - 1));
        return panel({ ...e, elegido, tirando: false, mensaje: queDecir(ok, dicho) });
      };
      if (id === 'cavar') return pedir({ tipo: 'cavar' }, (ok, dicho) => (ok ? CERRAR : luego(ok, dicho)));
      if (id === 'esconder') return pedir({ tipo: 'esconder', que: e.elegido < 0 ? 'plata' : e.elegido }, luego);
      const p: Pedido | null = id === 'comer' ? { tipo: 'comer', bulto: e.elegido } : id === 'tirar' ? { tipo: 'tirar', bulto: e.elegido }
        : id === 'trago' ? { tipo: 'tomarChifle' } : id === 'yuyos' ? { tipo: 'usarYuyos' } : id === 'vendarse' ? { tipo: 'vendarse' }
          : id === 'ponerse-maleta' ? { tipo: 'maleta', que: 'ponerse' } : id === 'sacar-maleta' ? { tipo: 'maleta', que: 'sacarse' }
          : id === 'vino' ? { tipo: 'tomarVino' } : id === 'guardar-arma' ? { tipo: 'empunar', arma: null } : id === 'empunar' ? { tipo: 'empunar', arma: m.jugador.bolsa[e.elegido]!.articulo as Arma } : null;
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
      if (id === 'tragos' || id === 'libreta') return alMostrador(id, e.quien);
      if (clase === 'f') return alTrabajo(e, e.quien, dato);
      if (id === 'tratar') return panel({ tipo: 'trato', modo: 'comprar', elegido: 0, mensaje: '' }, true);
      if (id === 'regalar') return panel({ tipo: 'regalo', quien: e.quien, mensaje: '' }, true);
      if (id === 'ensename') return pedirLeccion(e.quien, (dicho) => panel({ ...e, mensaje: dicho }));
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
      if (id === 'fiado') return panel({ ...e, fiado: !e.fiado, mensaje: '' });
      if (clase === 'c' && e.fiado) return pedir({ tipo: 'fiar', articulo: dato as Articulo }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho, 'Anotado.') }));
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
      return id === 'heredar' ? { a: 'heredar', quien: 'nadie' } : id === 'quien' ? panel({ tipo: 'sigue', mensaje: '' }, true) : null;
    case 'sigue':
      if (id === 'volver') return panel({ tipo: 'sigue', mensaje: '' }, true);
      if (id === 'seguir' && e.quien !== undefined) return { a: 'heredar', quien: e.quien };
      if (clase !== 's') return null;
      if (dato === 'nadie') return { a: 'heredar', quien: 'nadie' };
      return panel({ tipo: 'sigue', mensaje: '', quien: /^\d+$/.test(dato) ? Number(dato) : (id.slice(2) as Sucesor) }, true);
    case 'salud': {
      const luego = (ok: boolean, dicho: string): Respuesta => panel({ ...e, mensaje: queDecir(ok, dicho) });
      if (id === 'ver-bolsa') return panel(bolsa(), true);
      if (clase === 'mal') return panel({ ...e, mensaje: ayudaPara(dato) });
      if (id === 'vendarse') return pedir({ tipo: 'vendarse' }, luego);
      if (id === 'yuyos') return pedir({ tipo: 'usarYuyos' }, luego);
      if (clase === 'lavar') return pedir({ tipo: 'lavarse', con: dato === 'vino' ? 'vino' : 'agua' }, luego);
      return clase === 'te' ? pedir({ tipo: 'remedio', que: dato === 'guaco' ? 'guaco' : 'marcela' }, luego) : null;
    }
    case 'saberes': return deSaberes(m, e, id);
    case 'almanaque': {
      if (id === 'familia') return panel({ tipo: 'familia', mensaje: '' }, true);
      if (id === 'pasar') return panel({ ...e, confirma: true, mensaje: '' }, true);
      if (id === 'no') return panel({ ...e, confirma: false, mensaje: '' }, true);
      if (id !== 'pasar-si') return desdeAlmanaque(id);
      return pedir({ tipo: 'pasarEstacion' }, (ok, dicho) => panel({ tipo: 'almanaque', mensaje: queDecir(ok, dicho) }, true));
    }
    case 'familia':
      if (id === 'almanaque') return panel({ tipo: 'almanaque', mensaje: '' }, true);
      if (id === 'tu-gente') return aTuGente();
      if (id === 'volver') return panel({ tipo: 'familia', mensaje: '' }, true);
      return clase === 'r' ? panel({ tipo: 'familia', mensaje: '', quien: Number(dato) }, true) : null;
    case 'faena': return id === 'dejar' ? pedir({ tipo: 'dejarFaena' }, () => CERRAR) : null;
    case 'persona': case 'hijo': return delConocido(m, e, id);
    case 'construir': {
      if (clase === 'o') return panel({ tipo: 'construir', elegida: dato as ClaseObra });
      if (clase === 'r') return panel({ tipo: 'construir', elegida: 'rancho', manera: dato as Manera });
      if (id === 'colocar') return { a: 'colocar', obra: e.elegida, ...(e.manera ? { manera: e.manera } : null) };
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
      if (id === 'mudarse') return pedir({ tipo: 'mudarse', obra }, (ok, dicho) => decir(ok, dicho));
      if (id === 'matear') return panel(abrirMate(), true);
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
      if (id === 'construir') return panel({ tipo: 'construir', elegida: 'enramada' }, true);
      if (clase === 'f') return panel({ ...e, elegida: dato as Receta, mensaje: '' });
      if (id !== 'hacer') return null;
      // La receta queda elegida: así se hacen varias seguidas.
      const que = recetaElegida(m, e);
      return pedir({ tipo: 'fabricar', que }, (ok, dicho) => panel({ ...e, elegida: que, bien: ok, mensaje: queDecir(ok, dicho, 'Listo.') }));
    }
    case 'regalo': {
      const volver = (mensaje: string): Respuesta => panel({ tipo: 'charla', quien: e.quien, paginas: null, pagina: 0, mensaje }, true);
      if (id === 'volver') return volver('');
      if (clase !== 'g') return null;
      return pedir({ tipo: 'regalar', quien: e.quien, bulto: Number(dato) }, (ok, dicho) => (ok ? volver(dicho || '«Gracias.»') : panel({ ...e, mensaje: dicho || NO })));
    }
    case 'caballo': return delCaballo(m, e, id);
    case 'bautizarCaballo': {
      if (id === 'despues' || !miCaballo(m, e.caballo)) return CERRAR;
      if (id !== 'nombrar') return null;
      const nombre = limpiarNombre(e.nombre);
      if (!nombre) return panel({ ...e, mensaje: 'Escribile un nombre.' });
      return pedir({ tipo: 'nombrarCaballo', caballo: e.caballo, nombre }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));
    }
    case 'gente': return deLaGente(m, e, id);
    case 'tuGente': return id === 'bando' ? panel({ tipo: 'bando', vista: 'bando', mensaje: '' }, true) : eligeTuGente(m, e, id);
    case 'guardia': case 'ciudad': return eligeCiudad(m, e, id);
    case 'cabildo': case 'preso': return eligeCabildo(m, e, id);
    case 'bando': return eligeBandos(m, e, id);
    case 'campana': return eligeCampana(m, e, id);
    case 'cruce': {
      const [que, articulo] = dato.split(':') as [Extract<Pedido, { tipo: 'cruce' }>['que'], Articulo?];
      if (clase !== 'q') return null;
      if (!elCruce(m)) return CERRAR;
      return pedir({ tipo: 'cruce', que, ...(articulo ? { articulo } : {}) }, (ok, dicho) => {
        const texto = queDecir(ok, dicho);
        // Si ya no espera, se cierra; lo que haya dicho se lee antes.
        return m.cruce?.estado === 'espera' || texto ? panel({ ...e, mensaje: texto }) : CERRAR;
      });
    }
    case 'mesa': return deMesa(m, e, id);
    case 'tragos': return deTragos(m, e, id);
    case 'libreta': return deLibreta(m, e, id);
    case 'mate': return deMate(id);
    case 'cobrador': return deCobrador(m, e, id);
    case 'pinas': return dePinas(e, id);
  }
}

function delCaballo(m: Mundo, e: Estado & { tipo: 'caballo' }, id: string): Respuesta | null {
  if (!miCaballo(m, e.caballo)) return CERRAR;
  const [clase, dato] = id.split(':');
  const caballo = e.caballo;
  // Si mientras tanto se perdió, no hay más que mirar.
  const quedarse = (cambio: Partial<Estado & { tipo: 'caballo' }>): Respuesta => (miCaballo(m, caballo) ? panel({ ...e, ...cambio }) : CERRAR);
  const decir = (ok: boolean, dicho: string): Respuesta => quedarse({ soltando: false, mensaje: queDecir(ok, dicho) });
  if (id === 'carga') return panel({ ...e, vista: 'carga', lado: 'cargar', mensaje: '' }, true);
  if (id === 'volver') return panel({ ...e, vista: 'caballo', mensaje: '' }, true);
  if (id === 'lado') return panel({ ...e, lado: e.lado === 'cargar' ? 'descargar' : 'cargar', mensaje: '' }, true);
  if (id === 'nombre') return panel({ tipo: 'bautizarCaballo', caballo, nombre: miCaballo(m, caballo)!.nombre, mensaje: '' }, true);
  if (id === 'soltar') return panel({ ...e, soltando: true, mensaje: '' }, true);
  if (id === 'no') return panel({ ...e, soltando: false, mensaje: '' }, true);
  if (id === 'soltar-si') return pedir({ tipo: 'caballo', caballo, que: 'soltar' }, (ok, dicho) => (ok ? CERRAR : decir(ok, dicho)));
  if (id === 'seguir' || id === 'quedarse') return pedir({ tipo: 'caballo', caballo, que: id }, (ok, dicho) => (ok ? CERRAR : decir(ok, dicho)));
  if (id === 'ensillar' || id === 'desensillar' || id === 'alforjas' || id === 'sinAlforjas') return pedir({ tipo: 'caballo', caballo, que: id }, decir);
  if (clase === 'c') return pedir({ tipo: 'cargar', caballo, bulto: Number(dato) }, decir);
  if (clase === 'd') return pedir({ tipo: 'descargar', caballo, bulto: Number(dato) }, decir);
  return null;
}

function deLaGente(m: Mundo, e: Estado & { tipo: 'gente' }, id: string): Respuesta | null {
  if (!forastero(m, e.quien)) return CERRAR;
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  const quien = e.quien;
  const a = (vista: (Estado & { tipo: 'gente' })['vista']): Respuesta => panel({ tipo: 'gente', quien, vista, paginas: null, pagina: 0, mensaje: '' }, true);
  if (id === 'chau') return CERRAR;
  if (id === 'ensename') return pedirLeccion(quien, (dicho) => panel({ ...e, mensaje: dicho }));
  if (id === 'proponer') return proponerle(quien, (dicho) => panel({ ...e, mensaje: dicho }));
  if (id === 'tragos' || id === 'libreta') return alMostrador(id, quien);
  if (id === 'fiado') return panel({ ...e, fiado: !e.fiado, mensaje: '' });
  if (clase === 'c' && e.fiado) return pedir({ tipo: 'fiar', articulo: dato as Articulo }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho, 'Anotado.') }));
  if (id.startsWith('ciudad-')) return desdeCharlaCiudad(m, quien, id);
  if (id.startsWith('cabildo-')) return desdeCharlaCabildo(m, quien, id);
  if (id.startsWith('bandos-')) return desdeCharlaBandos(m, quien, id);
  if (/^(guerra|tropa|hechos|anos|alambre|razas|sueltos)-/.test(id)) return desdeCharlaCampana(m, quien, id);
  if (clase === 'f') return alTrabajo(e, quien, dato);
  if (id === 'vacuna') return pedir({ tipo: 'vacunarse' }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho) }));
  if (id === 'ver-vender') return a('vender');
  if (id === 'ver-comprar') return a('comprar');
  if (id === 'ver-caballos') return a('caballos');
  if (id === 'volver') return a('charla');
  if (id === 'no') return a('caballos');
  if (id === 'seguir') {
    const otra = e.pagina + 1 < (e.paginas?.length ?? 0);
    return panel(otra ? { ...e, pagina: e.pagina + 1 } : { ...e, paginas: null, pagina: 0 });
  }
  if (clase === 't') {
    // La respuesta se arma antes de preguntar: después, lo contado puede cambiar el texto.
    const paginas = juntar(respuestaDe(m, quien, dato));
    // Lo que avise la simulación queda dicho al volver de las páginas.
    return pedir({ tipo: 'preguntarA', quien, tema: dato }, (ok, dicho) =>
      panel(ok && paginas.length ? { ...e, paginas, pagina: 0, mensaje: dicho } : { ...e, mensaje: queDecir(ok, dicho) }));
  }
  const tratar = (pedido: Pedido): Respuesta => {
    const plata = m.jugador.plata;
    return pedir(pedido, (ok, dicho) => {
      const diferencia = m.jugador.plata - plata;
      const cuenta = !ok || !diferencia ? '' : diferencia > 0 ? `Cobraste ${reales(diferencia)}.` : `Pagaste ${reales(-diferencia)}.`;
      return panel({ ...e, vendiendo: undefined, mensaje: [dicho, cuenta].filter(Boolean).join(' ') || (ok ? 'Trato hecho.' : NO) });
    });
  };
  if (clase === 'v') return tratar({ tipo: 'venderA', quien, bulto: Number(dato) });
  if (clase === 'c') return tratar({ tipo: 'comprarA', quien, articulo: dato as Articulo });
  if (id === 'cambiar') return tratar({ tipo: 'cambiarCaballo', quien });
  if (id === 'comprar-caballo') return tratar({ tipo: 'comprarCaballo', quien });
  if (clase === 'vc') return panel({ ...e, vendiendo: Number(dato), mensaje: '' }, true);
  if (id === 'vender-si' && e.vendiendo !== undefined) return tratar({ tipo: 'venderCaballo', quien, caballo: e.vendiendo });
  return null;
}

/** Sumarse a una faena: si no se puede, dice por qué y se sigue charlando. */
const alTrabajo = (e: Estado & { tipo: 'charla' | 'gente' }, quien: string, clase: string): Respuesta =>
  pedir({ tipo: 'sumarseFaena', clase: clase as ClaseFaena, quien }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: dicho || NO })));

/** Alguien del pago con vida propia, o un hijo: los dos ofrecen lo que diga la simulación. */
function delConocido(m: Mundo, e: Estado & { tipo: 'persona' | 'hijo' }, id: string): Respuesta | null {
  const deHijo = e.tipo === 'hijo';
  const v = deHijo ? vistaHijo(m, e.hijo) : vistaPersona(m, e.persona);
  if (!v) return CERRAR;
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  const limpio: Estado = deHijo ? { tipo: 'hijo', hijo: e.hijo, paginas: null, pagina: 0, mensaje: '', nombre: '' } : { tipo: 'persona', persona: e.persona, paginas: null, pagina: 0, mensaje: '' };
  if (id === 'volver') return panel(limpio, true);
  if (id === 'seguir') {
    const otra = e.pagina + 1 < (e.paginas?.length ?? 0);
    return panel(otra ? { ...e, pagina: e.pagina + 1 } : limpio);
  }
  const hacer = (que: string, extra: { bulto?: number; nombre?: string } = {}): Respuesta => {
    // La respuesta se arma antes: después de hecho, el mundo ya es otro.
    const paginas = juntar(deHijo ? respuestaHijo(m, e.hijo, que, extra.nombre) : respuestaPersona(m, e.persona, que, extra.bulto));
    const pedido: Pedido = deHijo ? { tipo: 'hijo', hijo: e.hijo, que, ...(extra.nombre ? { nombre: extra.nombre } : {}) } : { tipo: 'persona', persona: e.persona, que, ...(extra.bulto === undefined ? {} : { bulto: extra.bulto }) };
    return pedir(pedido, (ok, dicho) => panel(ok && paginas.length ? { ...limpio, paginas, mensaje: dicho } : { ...limpio, mensaje: queDecir(ok, dicho) }, true));
  };
  if (clase === 'q') {
    const o = v.opciones.find((q) => q.id === dato);
    if (!o) return null;
    if (o.bulto && !deHijo) return panel({ ...limpio, eligiendo: dato } as Estado, true);
    if (o.nombre && deHijo) return panel({ ...limpio, nombrando: dato } as Estado, true);
    return hacer(dato);
  }
  if (clase === 'r' && !deHijo && e.eligiendo) return hacer(e.eligiendo, { bulto: Number(dato) });
  if (id === 'nombrar' && deHijo && e.nombrando) {
    const nombre = limpiarNombre(e.nombre);
    return nombre ? hacer(e.nombrando, { nombre }) : panel({ ...e, mensaje: 'Escribile un nombre.' });
  }
  return null;
}

/** Lo que alguien contesta, en las menos pantallas posibles: una frase suelta no pide una tecla para ella sola. */
export function juntar(frases: readonly string[], largo = 230): string[] {
  const r: string[] = [];
  for (const f of frases) {
    const ultima = r.at(-1);
    if (ultima !== undefined && ultima.length + 1 + f.length <= largo) r[r.length - 1] = `${ultima} ${f}`;
    else r.push(f);
  }
  return r;
}
