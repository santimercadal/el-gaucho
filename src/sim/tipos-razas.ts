/** El estado que guarda razas.ts, y las razas que hay. Sin nada que importar: lo usan el dibujo y las pruebas. */
export const FINAS = ['durham', 'hereford', 'angus'] as const;
export type Fina = (typeof FINAS)[number];
export const RAZAS = [...FINAS, 'mestiza-durham', 'mestiza-hereford', 'mestiza-angus'] as const;
export type Raza = (typeof RAZAS)[number];
/** Con sin-raza: la de siempre. */
export type Clave = Raza | 'criolla';
/** Cuántos pelajes distintos tiene cada una. Las hereford y las angus son todas iguales a la vista. */
export const PELOS_DE: Record<Clave, number> = { criolla: 3, durham: 3, hereford: 1, angus: 1, 'mestiza-durham': 3, 'mestiza-hereford': 3, 'mestiza-angus': 3 };
/** De nacimiento sin cuernos: el angus, y sus cruzas, porque el carácter se impone. */
export const SIN_CUERNOS: readonly Clave[] = ['angus', 'mestiza-angus'];

export type Razas = {
  version: 1;
  /** Vacas tuyas preñadas: quién, de qué toro y cuándo pare. */
  crias: { madre: number; toro: Fina; nace: number }[];
  /** Id de tu torito, o null. */
  torito: number | null;
  /** Minuto en que el torito vuelve a servir. */
  sirve: number;
  /** Quién oyó el rumor de las vacas inglesas (id del árbol y nombre), o null. */
  oyo: { id: number; nombre: string } | null;
  /** Ya se dijo «yo dije que las iban a traer». */
  contado: boolean;
  /** Dónde quedó el hierro caliente después de una yerra, y hasta cuándo. */
  brasero: { x: number; y: number; hasta: number } | null;
  /** Último día en que se miró el tiempo. */
  dia: number;
};
