/** Los textos largos de la pieza «razas». */
import type { Clave, Fina } from './tipos-razas.ts';

export const NOMBRE_RAZA: Record<Clave, string> = {
  criolla: 'criolla', durham: 'durham', hereford: 'hereford', angus: 'angus',
  'mestiza-durham': 'mestiza durham', 'mestiza-hereford': 'mestiza hereford', 'mestiza-angus': 'mestiza angus',
};
export const SOBRE_EL_TORO: Record<Fina, string> = {
  durham: '«Durham. Colorado, blanco o rosillo. Echa carne que da gusto.»',
  hereford: '«Hereford. Colorado y de cara blanca. Camina más que los otros, que tampoco es mucho.»',
  angus: '«Aberdeen Angus. Negro y mocho de nacimiento. Cuerno no le va a ver.»',
};
export const AVISO_FINA = '«Eso sí: la criolla aguanta cualquier cosa. Estas piden aguada o corral cuando aprieta.»';
export const DESCORNE_QUE_ES = [
  'Descornar es quemarle a la ternera, con el hierro, el botón de donde le iba a salir el cuerno.',
  'Le duele. Después anda mocha: no lastima a las otras, el cuero sale sano y la carne sin machucones.',
  'No es obligatorio. La que no tocás cría sus cuernos, como toda la vida.',
];
export const DESCORNADA = 'El hierro chirría en el botón del cuerno. La ternera bala y a vos se te revuelve algo. No va a tener cuernos.';
/** El rumor de 1820 se cierra. */
export const rumorPropio = 'Mirás esas vacas gordas un rato largo. «Yo dije que las iban a traer. Nadie me creyó.»';
export const rumorHeredado = (nombre: string): string => `Esas vacas gordas. ${nombre} contaba: «Yo dije que las iban a traer. Nadie me creyó.»`;
