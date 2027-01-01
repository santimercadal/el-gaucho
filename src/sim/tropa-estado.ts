/** El estado guardado de la pieza tropa: cómo nace, qué se hereda y cómo se valida entero. */
import { BATALLAS } from './campanas.ts';
import { tirarAlforjas } from './caballos.ts';
import { bool, entero, lista, num, propio, uno } from './guardado.ts';
import { TOPES } from './numeros.ts';
import { BANDOS, type IdBando } from './tipos-bandos.ts';
import { TAREAS, type Enganche, type Requisa, type Tropa, type Vale } from './tipos-tropa.ts';
import type { Mundo } from './tipos.ts';

export const tropaNuevo = (): { tropa: Tropa } => ({ tropa: { version: 1, enganche: null, desertor: {}, requisa: null, proxRequisa: 0, vales: [], leva: 0, curado: -1, reyuno: 0 } });

/** Quien sigue en la familia se queda con los vales. */
export function heredarTropa(m: Mundo, sigue: boolean): void {
  const { vales } = m.tropa;
  Object.assign(m, tropaNuevo());
  if (sigue) m.tropa.vales = vales;
}

const LEJOS = 1e9;
const bandoDe = (v: unknown): IdBando | null => (BANDOS.includes(v as IdBando) ? (v as IdBando) : null);

function engancheDe(v: unknown, ahora: number): Enganche | null {
  const bando = bandoDe(propio(v, 'bando'));
  const hasta = num(propio(v, 'hasta'), 0, LEJOS, 0);
  if (!bando || !hasta) return null;
  const orden = propio(v, 'orden');
  const clase = uno(propio(orden, 'clase'), ['', ...TAREAS] as const, '');
  const plazo = num(propio(orden, 'plazo'), 0, LEJOS, 0);
  const batalla = propio(v, 'batalla');
  const id = BATALLAS.find((q) => q.id === propio(batalla, 'id'))?.id;
  return {
    bando, desde: num(propio(v, 'desde'), 0, ahora, Math.floor(ahora)), hasta,
    debe: entero(propio(v, 'debe'), 0, TOPES.plata, 0), caja: uno(String(propio(v, 'caja')), ['0', '0.5', '1'] as const, '0') === '1' ? 1 : propio(v, 'caja') === 0.5 ? 0.5 : 0,
    faltas: entero(propio(v, 'faltas'), 0, 99, 0), merito: entero(propio(v, 'merito'), 0, 999, 0), licencia: num(propio(v, 'licencia'), 0, LEJOS, 0),
    orden: clase && plazo ? { clase, plazo } : null,
    ordenes: entero(propio(v, 'ordenes'), 0, 1e6, 0), ordenDia: entero(propio(v, 'ordenDia'), -1, 1e7, -1), racionDia: entero(propio(v, 'racionDia'), -1, 1e7, -1),
    visto: num(propio(v, 'visto'), 0, ahora, ahora),
    batalla: id ? { id, estuvo: bool(propio(batalla, 'estuvo')) } : null,
  };
}

function requisaDe(v: unknown): Requisa | null {
  const bando = bandoDe(propio(v, 'bando'));
  const fase = uno(propio(v, 'fase'), ['', 'aviso', 'llego'] as const, '');
  if (!bando || !fase) return null;
  return {
    fase, bando, llega: num(propio(v, 'llega'), 0, LEJOS, 0),
    vacas: entero(propio(v, 'vacas'), 0, 3, 0), caballos: entero(propio(v, 'caballos'), 0, 2, 0), escondidos: bool(propio(v, 'escondidos')),
  };
}

export function validarTropa(dato: unknown, m: Mundo): void {
  Object.assign(m, tropaNuevo());
  const d = propio(dato, 'tropa');
  const t = m.tropa;
  t.enganche = engancheDe(propio(d, 'enganche'), m.minuto);
  t.requisa = requisaDe(propio(d, 'requisa'));
  t.proxRequisa = num(propio(d, 'proxRequisa'), 0, LEJOS, 0);
  t.leva = num(propio(d, 'leva'), 0, m.minuto, 0);
  t.curado = entero(propio(d, 'curado'), -1, 1e7, -1);
  for (const b of BANDOS) {
    const cuando = num(propio(propio(d, 'desertor'), b), 0, m.minuto, -1);
    if (cuando >= 0) t.desertor[b] = cuando;
  }
  t.vales = lista(propio(d, 'vales'), 5).flatMap((v): Vale[] => {
    const bando = bandoDe(propio(v, 'bando'));
    const reales = entero(propio(v, 'reales'), 1, 999, 0);
    return bando && reales ? [{ bando, reales, desde: num(propio(v, 'desde'), 0, m.minuto, 0), bueno: bool(propio(v, 'bueno')) }] : [];
  });
  // El caballo prestado no se guarda: vuelve a la caballada.
  const reyuno = entero(propio(d, 'reyuno'), 0, 1e9, 0);
  if (reyuno) {
    const prestado = m.caballos.find((c) => c.id === reyuno);
    if (prestado) tirarAlforjas(m, prestado);
    m.caballos = m.caballos.filter((c) => c.id !== reyuno);
  }
}
