/** Pieza «guerra» de las campañas: la entrada. Contrato en docs/etapa-9.md; cada parte vive en su archivo guerra-*.ts. */
import { accionTiro, blancoDeTiro, gestarCargar, gestarTiro } from './armas.ts';
import { hojaPara, tiraDeLejos } from './armas-mano.ts';
import { cartel } from './avisos.ts';
import { accionBolas, blancoEnCampo, gestarBolas } from './guerra-bolas.ts';
import { montado } from './caballos.ts';
import { batallaDelMes } from './campanas.ts';
import { momento, puestoDe } from './guerra-campo.ts';
import { presentarse } from './guerra-cierre.ts';
import { enBatalla as enElCampo, heredarGuerra as heredarEstado } from './guerra-estado.ts';
import { accionEnCampo, campoVivo, gestarEnCampo, resolverRendido } from './guerra-mano.ts';
import { correrPresoGuerra, pasarPreso, pedidoPreso } from './guerra-preso.ts';
import { olvidarRato, rato } from './guerra-rato.ts';
import { moverVos, saltar } from './guerra-vos.ts';
import { dist } from './lugares.ts';
import { CAMPO_PELEA } from './numeros-guerra.ts';
import { RADIO } from './numeros.ts';
import type { AccionCampana, PedidoCampana } from './tipos-campana.ts';
import { PAPELES, type Papel } from './tipos-guerra.ts';
import type { Mundo, Orden, Pedido } from './tipos.ts';

export { enBatalla, guerraNuevo, validarGuerra } from './guerra-estado.ts';
export { NOMBRE_GRADO, gradoDe, sumarMerito } from './guerra-grado.ts';
export { figurantesGuerra, utileriaGuerra } from './guerra-dibujo.ts';

/** Lo que ofrece el botón, a pie o a caballo. */
export function accionGuerra(m: Mundo): AccionCampana | null {
  if (m.guerra.preso) return { tipo: 'verCampana', de: 'guerra', vista: 'preso', rotulo: 'Ver cómo salir' };
  return campoVivo(m) ? accionEnCampo(m) : tiraDeLejos(m) ? accionTiro(m, blancoDeTiro(m)) : accionBolas(m, blancoEnCampo(m));
}
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export function gestarGuerra(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  if (campoVivo(m)) return gestarEnCampo(m, orden, nueva, dt);
  const aprieta = orden.accion === true;
  if (!tiraDeLejos(m)) { gestarBolas(m, blancoEnCampo(m), aprieta, nueva, dt); return false; }
  const blanco = blancoDeTiro(m);
  if (!accionTiro(m, blanco)) return gestarCargar(m, aprieta, nueva, dt);
  gestarTiro(m, blanco, aprieta, nueva, dt);
  return false;
}
export function moverGuerra(m: Mundo, dt: number): void {
  if (m.guerra.preso || m.cabildo.preso) return;
  moverVos(m, dt);
}
/** Con el reloj, también durmiendo. */
export function correrGuerra(m: Mundo, antes: number): void {
  if (m.guerra.preso) { correrPresoGuerra(m); return; }
  const q = batallaDelMes(m.minuto);
  if (!q) return;
  // Un salto grande: la gente queda como estaría a esta hora.
  if (m.minuto - antes > 20) saltar(m);
  const k = momento(m.minuto);
  if (k?.fase !== 'frente' || momento(antes)?.fase !== 'junta') return;
  const d = dist(m.jugador.pos, q.pos);
  if (d > CAMPO_PELEA.arma && d < CAMPO_PELEA.oye) cartel(m, `Se oyen tiros lejos. Es para el lado de ${q.nombre}.`.replace('de el ', 'del '));
}
export function pedidoGuerra(m: Mundo, p: PedidoCampana): boolean {
  if (m.muerte || m.jugador.durmiendo) return false;
  if (m.guerra.preso) return pedidoPreso(m, p.que);
  const v = campoVivo(m);
  const [uno, dos] = String(p.dato ?? '').split(':') as [string, string?];
  if (!v) return false;
  if (p.que === 'presentarse') {
    const s = v.b.gente[Number(uno)];
    if (!s || dist(s.pos, m.jugador.pos) > RADIO.trato || !PAPELES.includes(dos as Papel)) { cartel(m, 'Arrimate más, que no te oye.'); return false; }
    const { ok, dicho } = presentarse(m, v.k, puestoDe(v.k.q.id, Number(uno))!.lado, dos as Papel);
    cartel(m, dicho);
    return ok;
  }
  if (p.que !== 'rendido') return false;
  const dicho = resolverRendido(m, Number(uno), dos ?? '');
  if (dicho) cartel(m, dicho);
  return dicho !== null;
}
export function trasGuerra(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo === 'campana' && p.de === 'guerra') pasarPreso(m, pasar);
}
export function heredarGuerra(m: Mundo, _sigue: boolean): void { olvidarRato(m); heredarEstado(m); }
/** De más cuando se lleva a alguien a la rastra: parte de la velocidad de a pie. */
export function lastreGuerra(m: Mundo): number {
  const b = m.guerra.batalla;
  return b && (b.carga >= 0 || b.tuyos.some((t) => t.cargado)) ? 0.72 : 1;
}
/** Cómo llevás la lanza en el campo, para dibujarla. null: no estás ahí, o no tenés. */
export function lanzaEnMano(m: Mundo): 'arriba' | 'ristre' | null {
  if (!m.guerra.batalla || !enElCampo(m) || tiraDeLejos(m) || hojaPara(m, true) !== 'lanza' || m.jugador.durmiendo) return null;
  return rato(m).ristre && montado(m) ? 'ristre' : 'arriba';
}
