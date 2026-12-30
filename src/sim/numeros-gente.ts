/** Los números de tu gente y de lo que sabés. Sueltos acá para poder afinarlos. */
import type { OficioSitio } from './sitios.ts';
import type { QuienVecino, Saber } from './tipos.ts';

/** Lo que cambia cada destreza, y cuánto se sube con lo que se hace. */
export const DESTREZA = {
  /** Pasado esto en dos ramas, las demás suben arriba de ahí a esta parte. */ tope: 60, resto: 0.25,
  /** Cuánto se ensancha la franja buena del lazo, de cada lado. */ lazoFirme: 0.07,
  /** Parte del tiempo que lleva levantar una obra con buenas manos. */ buenasManos: 2 / 3,
  /** Veces que se ve y se aprende más lejos al llegar, y hasta dónde se anotan los pasos. */ baqueano: 2, vados: 7000,
  domador: 1, buenJinete: 1.6,
  /** Veces más lejos que te sigue un caballo tuyo, y que escucha el silbido. */ tropillero: 3, silbido: 2,
  guardia: 0.88, poncho: 0.5, leerAlOtro: 0.15,
  /** Parte de la distancia a la que te ven o te huelen agachado. */ pasoCallado: 0.65,
  /** Hasta dónde anota la carta tropas y baguales. */ rastros: 6000,
  /** Parte del tiempo y del trecho que aguanta una partida corriéndote. */ humo: 0.55,
  /** Árboles alrededor que hacen monte, y en cuánto. */ monte: 3, radioMonte: 46,
  regatear: 0.12, cara: 0.25, labia: 0.2,
  /** Puntos por cada cosa hecha. */
  sube: { pina: 3, asalto: 4, acecho: 1, zafar: 4, talar: 1, rastro: 1 },
  /** Hasta dónde hay que acercarse, agachado y sin que te vea, y cada cuántos segundos enseña algo. */ acecho: 160, cadaAcecho: 6,
  /** A cuánto se leen los rastros de un animal. */ rastro: 220,
};

export type Maestro = { saber: Saber; hasta: number };
export const ENSENA: { minutos: number; rinde: number; lealtad: number; vecinos: Record<QuienVecino, Maestro>; sitios: Record<OficioSitio, Maestro> } = {
  minutos: 120,
  /** Lo que rinde una lección, como varios días de hacerlo solo. */ rinde: 6,
  /** Desde cuánta lealtad te enseña uno de los tuyos. */ lealtad: 30,
  vecinos: {
    curandera: { saber: 'monte', hasta: 80 }, pulpero: { saber: 'palabra', hasta: 60 }, paisano: { saber: 'pelea', hasta: 50 },
    carneador: { saber: 'campo', hasta: 65 }, carneadora: { saber: 'campo', hasta: 70 }, puestero: { saber: 'lazo', hasta: 75 },
    chacarera: { saber: 'manos', hasta: 70 }, chacarero: { saber: 'manos', hasta: 60 },
  },
  sitios: {
    posta: { saber: 'caballo', hasta: 65 }, pulpero: { saber: 'palabra', hasta: 60 }, puestero: { saber: 'lazo', hasta: 80 },
    estanciera: { saber: 'campo', hasta: 85 }, cacique: { saber: 'caballo', hasta: 90 }, baqueana: { saber: 'monte', hasta: 90 },
    cura: { saber: 'palabra', hasta: 80 }, soldado: { saber: 'pelea', hasta: 80 }, vecina: { saber: 'manos', hasta: 65 },
    vecino: { saber: 'mañas', hasta: 55 }, herrero: { saber: 'manos', hasta: 85 },
    alcalde: { saber: 'palabra', hasta: 75 }, escribano: { saber: 'mañas', hasta: 85 }, letrado: { saber: 'palabra', hasta: 95 }, barraquero: { saber: 'palabra', hasta: 70 },
    patrona: { saber: 'manos', hasta: 60 }, capataz: { saber: 'manos', hasta: 75 }, aguatero: { saber: 'mañas', hasta: 50 }, lavandera: { saber: 'manos', hasta: 65 },
    marinero: { saber: 'mañas', hasta: 75 }, comica: { saber: 'mañas', hasta: 90 }, tendera: { saber: 'palabra', hasta: 65 }, farolero: { saber: 'monte', hasta: 40 }, oficial: { saber: 'pelea', hasta: 90 },
  },
};
