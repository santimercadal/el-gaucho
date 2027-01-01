/** Lo que se dice y se escribe en la pieza «anos». */
import type { Genero } from './tipos.ts';

const NUMEROS: Record<number, string> = {
  24: 'veinticuatro', 25: 'veinticinco', 26: 'veintiséis', 27: 'veintisiete', 28: 'veintiocho', 29: 'veintinueve', 30: 'treinta',
  40: 'cuarenta',
};
const UNIDAD = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
export function anosEnLetras(n: number): string {
  if (NUMEROS[n]) return NUMEROS[n]!;
  const decena = n >= 40 ? 'cuarenta' : 'treinta';
  // «Treinta y un años», no «y uno».
  return n >= 31 && n <= 49 ? `${decena} y ${n % 10 === 1 ? 'un' : UNIDAD[n % 10]!}` : String(n);
}

const IRREGULARES: Record<string, string> = {
  hiciste: 'hice', fuiste: 'fui', estuviste: 'estuve', tuviste: 'tuve', pudiste: 'pude', trajiste: 'traje', dijiste: 'dije', diste: 'di',
  pusiste: 'puse', viniste: 'vine', quisiste: 'quise', supiste: 'supe', anduviste: 'anduve', viste: 'vi', triste: 'triste', existe: 'existe', contraste: 'contraste',
};
const comoEstaba = (nuevo: string, viejo: string): string => (/^[A-ZÁÉÍÓÚ]/.test(viejo) ? nuevo.charAt(0).toUpperCase() + nuevo.slice(1) : nuevo);
/** El almanaque le habla a quien juega; quien lo vivió lo cuenta de sí. */
export function enPrimera(texto: string): string {
  return texto
    .replace('Van a tener un hijo', 'Íbamos a tener un hijo')
    .replace(/\bcon vos\b/g, 'conmigo').replace(/\b(a|de|por|para) vos\b/g, '$1 mí')
    .replace(/[a-záéíóúñü]+[ai]ste(?![a-záéíóúñü])/gi, (v) => {
      const k = v.toLowerCase();
      if (IRREGULARES[k]) return comoEstaba(IRREGULARES[k]!, v);
      if (k.endsWith('iste')) return `${v.slice(0, -4)}í`;
      const raiz = v.slice(0, -4);
      return `${raiz.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/z$/, 'c')}é`;
    })
    .replace(/(?<![a-záéíóúñü])te(?![a-záéíóúñü])/gi, (v) => comoEstaba('me', v))
    .replace(/(?<![a-záéíóúñü])tu(s?)(?![a-záéíóúñü])/gi, (v, s: string) => comoEstaba(`mi${s}`, v));
}

/** Lo que cuenta cualquiera que haya vivido esos años, tenga o no tenga almanaque. */
export const DE_SIEMPRE = [
  'Antes no había alambre. Uno salía derecho y llegaba. O no llegaba, pero derecho.',
  'La carne no valía nada. Se sacaba el cuero y lo demás era para los caranchos.',
  'La primera noche en este rancho llovió adentro igual que afuera. Después aprendí a quinchar.',
  'Había un vecino a dos leguas y nos parecía que estábamos amontonados.',
];
/** Se le mezclan los años: {a} es el que fue, {b} el que se le escapa. */
export const MARCOS = [
  'Eso fue en {a}. O en {b}, ya no sé. {t}',
  '{t} Fue por {a}, creo. Si no fue ese año, fue otro.',
  'No me apures. {t} Sería por {a}.',
  'Esto no se lo conté a nadie. O sí, a todos. {t} Por {b}.',
  '{t} Me acuerdo del año porque hacía frío: {a}.',
  'Decían que iba a quedar en los libros. {t} Fue en {a}. No sé si quedó.',
];
export const SALUDOS_VIEJO = ['«Sentate. El mate está recién empezado.»', '«Arrimate, que de lejos no oigo. De cerca tampoco, pero disimulo.»', '«¿Ya anduviste? Yo de acá veo todo. Lo que no veo, lo invento.»', '«Hoy me duele la rodilla. Va a llover. Ayer también me dolía y hubo sol, pero no importa.»'];
export const AGOTADO = '«Ya te conté todo, me parece. Si querés, empezamos de nuevo. Capaz que me acuerdo mejor.»';
/** Cuando quien cuenta no lo vivió. */
export const LE_CONTARON = (de: string, g: Genero | null): string => (g === 'ella' ? `Tu abuela ${de} contaba:` : g === 'el' ? `Tu abuelo ${de} contaba:` : `${de} contaba:`);

/** Los años que no se vieron, en tres renglones. */
export function tresRenglones(desde: number): string[] {
  return [
    desde < 1839 ? 'Vino la Guerra Grande. Montevideo estuvo sitiada más de ocho años, y el campo pagó por los dos lados.' : 'La Guerra Grande terminó en el 51. Dijeron que sin vencidos ni vencedores; muertos hubo.',
    desde < 1836 ? 'Aparecieron las divisas, blanca y colorada. Hay casas donde no se nombra una, y casas donde no se nombra la otra.' : 'Las divisas quedaron, blanca y colorada. En algunas mesas falta gente por eso.',
    'Después fue lo del Paraguay. De los que cruzaron volvieron pocos, y hablan menos.',
  ];
}
