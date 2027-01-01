/**
 * Las reglas del cuadro de charla: cómo te tiene el que habla, con qué cara dice las cosas, en qué orden van las
 * respuestas, cómo aparece el texto y cuándo alguien te saluda al pasar. Puro: solo mira.
 */
import type { Gesto } from '../arte/iso/busto.ts';
import { fechaDe } from './tiempo.ts';
import { renombreDe } from './charla-pais.ts';
import { RENOMBRE, TRATO } from './numeros.ts';
import type { Mundo, QuienVecino } from './tipos.ts';

export type { Gesto };
/** Con quién se habla. */
export type Quien =
  | { tipo: 'vecino'; id: QuienVecino }
  | { tipo: 'sitio'; id: string }
  | { tipo: 'persona'; id: number }
  | { tipo: 'hijo'; id: number }
  | { tipo: 'tuyo'; id: string }
  | { tipo: 'parroquiano'; id: string }
  | { tipo: 'cruce'; id: string }
  /** Cualquier otro que hable en un panel suyo: el de la puerta, un escribano, un soldado. */
  | { tipo: 'otro'; id: string };

export type Vinculo = 'amigo' | 'conocido' | 'teDebe' | 'leDebes' | 'entreOjos' | 'nuevo' | 'pareja' | 'hijo' | 'hija' | 'sigue';
export const VINCULOS: Record<Vinculo, string> = {
  amigo: 'Amigo', conocido: 'Conocido', teDebe: 'Te debe plata', leDebes: 'Le debés plata', entreOjos: 'Te tiene entre ojos',
  nuevo: 'Recién se conocen', pareja: 'Tu pareja', hijo: 'Tu hijo', hija: 'Tu hija', sigue: 'Anda con vos',
};

/** De la gente con vida propia: el aprecio no se muestra, pero se le nota. */
const APRECIA = { mal: -10, bien: 34 };

const deuda = (m: Mundo, con: string): Vinculo | null => {
  const debo = m.deudas.find((d) => d.con === con);
  return debo ? 'leDebes' : m.deben.some((d) => d.quien === con) ? 'teDebe' : null;
};

export function vinculo(m: Mundo, q: Quien): Vinculo {
  switch (q.tipo) {
    case 'vecino': {
      const t = m.trato[q.id];
      if (t <= TRATO.putea) return 'entreOjos';
      return deuda(m, q.id) ?? (t >= TRATO.amigo ? 'amigo' : t !== 0 || m.regalos[q.id] !== undefined || m.sabidos.some((s) => s.startsWith(`${q.id}-`)) ? 'conocido' : 'nuevo');
    }
    case 'sitio': {
      const sitio = q.id.split(':')[0]!, r = renombreDe(m, sitio);
      if (r <= RENOMBRE.frio || m.deudas.some((d) => d.con === q.id && d.niega)) return 'entreOjos';
      return deuda(m, q.id) ?? (r >= RENOMBRE.amigo ? 'amigo' : r !== 0 || m.sabidos.some((s) => s.startsWith(`${q.id}/`)) ? 'conocido' : 'nuevo');
    }
    case 'persona': {
      const p = m.personas.find((x) => x.id === q.id);
      if (!p) return 'nuevo';
      if (p.estado === 'conmigo') return 'pareja';
      if (p.aprecio <= APRECIA.mal) return 'entreOjos';
      return p.aprecio >= APRECIA.bien ? 'amigo' : p.conocio >= 0 ? 'conocido' : 'nuevo';
    }
    case 'hijo': return m.hijos.find((x) => x.id === q.id)?.genero === 'ella' ? 'hija' : 'hijo';
    case 'tuyo': return deuda(m, q.id) ?? 'sigue';
    case 'parroquiano': {
      const c = m.parroquia[q.id];
      if (c && c.aprecio <= APRECIA.mal) return 'entreOjos';
      return deuda(m, q.id) ?? (c && c.aprecio >= APRECIA.bien ? 'amigo' : c ? 'conocido' : 'nuevo');
    }
    case 'cruce': case 'otro': return 'nuevo';
  }
}

// ---------- La cara ----------
const PENA = /\b(perd[oó]n|l[aá]stima|muri[oó]|muerto|difunt|finad|enterr|pobre|extra[ñn]|pena\b|no se supo|llor|triste|sent[ií] mucho|tapera|viud)/i;
const BRONCA = /\b(mandate|andate|lo pari[oó]|con vos no|ladr[oó]n|qu[eé] quer[eé]s|¡alto|fuera de|no hablo|carajo|desgraciad|sinverg)/i;
const ALEGRIA = /\b(me alegr|gracias|qu[eé] gusto|lind[oa]\b|bailar|fiesta|ja,|se festej|bienvenid|sos de la casa|para vos siempre)/i;

/** El trato manda; después, lo que está diciendo. */
export function gesto(m: Mundo, q: Quien, dicho: string): Gesto {
  const v = vinculo(m, q);
  if (PENA.test(dicho)) return 'apenado';
  if (v === 'entreOjos' || BRONCA.test(dicho)) return 'enojado';
  if (q.tipo === 'tuyo') {
    const lealtad = m.companeros.find((c) => c.id === q.id)?.lealtad ?? 50;
    if (lealtad < 30) return 'apenado';
    if (lealtad >= 70) return 'contento';
  }
  if (q.tipo === 'hijo' && (m.hijos.find((h) => h.id === q.id)?.carino ?? 50) >= 60) return 'contento';
  return ALEGRIA.test(dicho) || v === 'amigo' || v === 'pareja' ? 'contento' : 'tranquilo';
}

// ---------- Las respuestas ----------
export const POR_PAGINA = 4;
/** Lo que no se preguntó, primero; lo ya preguntado, al final. Dentro de cada grupo, como venían. */
export function ordenar<T extends { tenue?: boolean }>(opciones: readonly T[]): T[] {
  return [...opciones.filter((o) => !o.tenue), ...opciones.filter((o) => o.tenue)];
}
export const paginas = (cuantas: number, porPagina = POR_PAGINA): number => Math.max(1, Math.ceil(cuantas / porPagina));
export function pagina<T>(l: readonly T[], k: number, porPagina = POR_PAGINA): T[] {
  const n = paginas(l.length, porPagina), i = ((k % n) + n) % n;
  return l.slice(i * porPagina, (i + 1) * porPagina);
}

// ---------- El texto que aparece ----------
/** Cuánto se espera después de cada signo, en letras. */
const PAUSA: Readonly<Record<string, number>> = { ',': 5, ';': 7, ':': 7, '.': 11, '?': 11, '!': 11, '…': 11 };
/** A los cuántos milisegundos se ve cada letra. Los signos hacen pausa solo si sigue un espacio: «1.500» no frena. */
export function tiempos(texto: string, msPorLetra: number): number[] {
  const t: number[] = [];
  let ms = 0;
  for (let i = 0; i < texto.length; i++) {
    t.push(ms);
    ms += msPorLetra * (1 + (texto[i + 1] === ' ' ? PAUSA[texto[i]!] ?? 0 : 0));
  }
  return t;
}
export function visibles(t: readonly number[], ms: number): number {
  let a = 0, b = t.length;
  while (a < b) { const c = (a + b) >> 1; if (t[c]! <= ms) a = c + 1; else b = c; }
  return a;
}
/** Los renglones ya cortados, mostrando solo las primeras n letras: el corte no cambia mientras aparece. Entre renglón y renglón hay un espacio. */
export function recortados(renglones: readonly string[], n: number): string[] {
  let quedan = n;
  return renglones.map((r) => {
    const s = r.slice(0, Math.max(0, quedan));
    quedan -= r.length + 1;
    return s;
  });
}

// ---------- El saludo al pasar ----------
/** cerca: a qué distancia saluda. otraVez: cuánto tarda la misma persona en volver a hacerlo. entre: silencio entre dos saludos. En ms. */
export const SALUDO = { cerca: 46, otraVez: 150_000, entre: 9_000, dura: 2_600 };
export type Saludos = { /** Cuándo saludó cada uno. */ de: Map<string, number>; /** Quiénes estaban cerca la vez pasada. */ cerca: Set<string>; ultimo: number };
export const saludosNuevos = (): Saludos => ({ de: new Map(), cerca: new Set(), ultimo: -Infinity });
/** A quién le toca saludar: alguien que recién entra en la distancia, si no saludó hace poco ni acaba de saludar otro. */
export function quienSaluda(s: Saludos, cercanos: readonly { clave: string; dist: number }[], ahora: number): string | null {
  const ahi = cercanos.filter((c) => c.dist <= SALUDO.cerca).sort((a, b) => a.dist - b.dist);
  const llega = ahi.find((c) => !s.cerca.has(c.clave) && ahora - (s.de.get(c.clave) ?? -Infinity) >= SALUDO.otraVez);
  s.cerca = new Set(ahi.map((c) => c.clave));
  if (!llega || ahora - s.ultimo < SALUDO.entre) return null;
  s.de.set(llega.clave, ahora);
  s.ultimo = ahora;
  return llega.clave;
}

/** Lo que dice al verte pasar quien no te conoce mucho, según lo que hace. */
const AL_PASAR: Partial<Record<string, readonly string[]>> = {
  pulpero: ['Pase, pase.', 'Hay yerba fresca.', 'Se fía mañana.'], curandera: ['Andá con cuidado.', 'Abrigate, que refresca.', 'No pises la ruda.'],
  paisano: ['Güen día.', '¿Pa dónde, che?', 'Lindo pingo, el mío.'], carneador: ['Buenas, paisano.', 'Ojo con la sangre.', '¿Sabés cuerear?'],
  carneadora: ['No pise el cuero.', 'Con permiso, que quema.', 'Hay asado a la tarde.'],
  chacarera: ['Buen día nos dé Dios.', 'Cuidado la huerta.', '¡Fuera, gallina!'], chacarero: ['Hay que regar.', 'Lindo día para arar.', 'Hum. Buenas.'],
  puestero: ['Buenas y santas.', 'Arrimate después.', '¿Viste una colorada?'], soldado: ['Circule.', 'Sin novedad.', 'Nada de armar líos.'],
  oficial: ['Siga.', 'Buenas, civil.', 'Marche derecho.'], alcalde: ['Buen día tenga.', 'Vaya con Dios.', 'La ley lo saluda.'],
  escribano: ['Doy fe: buen día.', 'Sin firmar nada.', 'Cuidado la tinta.'], letrado: ['Muy buenos días.', 'A su orden.', 'Consulte sin miedo.'],
  cacique: ['Buen camino.', 'Te vimos venir.', 'Andá tranquilo.'], baqueana: ['Va a cambiar el viento.', 'Ojo en el vado.', 'Pisá por lo firme.'],
  cura: ['La paz contigo.', 'Lo espero el domingo.', 'Dios lo acompañe.'], vecina: ['Pase, que barrí.', '¡Ay, el pan!', 'Salude a los suyos.'],
  vecino: ['¿Hay changa?', 'Acá, tirando.', 'Adiós, compadre.'], lavandera: ['¡Ojo la canasta!', 'El agua está helada hoy.', 'No salpique.'],
  aguatero: ['¡Agua fresca!', '¡Aguaaá!', '¡Del pozo, la buena!'], herrero: ['Ojo con las chispas.', '¿Anda herrado?', 'Hable fuerte.'],
  posta: ['¿Muda de caballo?', 'Hay sombra y pasto.', 'Desensille.'], estanciera: ['Cierre la tranquera.', 'Buenas tardes tenga.', 'No me espante el ganado.'],
  capataz: ['¡Paso, que pesa!', 'Siga, que hay barco.', 'Cuidado el fardo.'], barraquero: ['Se compran cueros.', 'Huele a plata.', '¿Trae suela?'],
  patrona: ['Se alquila cuarto.', 'Límpiese los pies.', 'Sin gritos, gracias.'], marinero: ['Hello, amigo.', '¿Taberna? ¿Dónde?', 'Buen dia, yes.'],
  comica: ['¡Venga el domingo!', 'Aplauda algo.', '¡Qué público!'], tendera: ['Llegó percal.', 'Mire sin tocar.', '¡Qué chaqueta!'],
  farolero: ['Voy a prender.', 'Cuidado la escalera.', 'Noche sin luna.'],
};
const DE_CUALQUIERA = ['Buenas.', 'Buen día.', 'Adiós, pues.'];

/** El saludo corto del globo. oficio: el del sitio o el del vecino. azar: para no repetir siempre el mismo. */
export function saludoCorto(m: Mundo, q: Quien, oficio: string, azar: number): string {
  const v = vinculo(m, q), f = fechaDe(m.minuto);
  const de = (l: readonly string[]): string => l[Math.abs(Math.floor(azar)) % l.length]!.replace('{n}', () => m.nombre);
  if (v === 'entreOjos') return de(['Hm.', 'Seguí de largo.', 'Ojo vos.']);
  if (v === 'pareja') return de(['No tardes.', 'Acá estoy.']);
  if (v === 'leDebes') return de(['Acordate de lo mío.', 'Tenemos una cuenta.']);
  if (v === 'amigo') return de(['¡{n}!', '¡Dichosos los ojos!', '¡Che, {n}! ¿Cómo andás?']);
  if (m.clima === 'lluvia' || m.clima === 'tormenta') return de(['¡Qué manera de llover!', 'A cubierto, que te mojás.']);
  if (f.luz < 0.5) return de(['Buenas noches.', 'Linda hora de andar.']);
  return de(AL_PASAR[oficio] ?? DE_CUALQUIERA);
}
