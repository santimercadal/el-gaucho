/** El arcón del cuarto o de la casa: guardar y sacar. Sin Phaser. */
import { pesoDe } from '../sim/bolsa.ts';
import { MONTON } from '../sim/numeros.ts';
import type { EstadoCiudad } from '../sim/tipos-ciudad.ts';
import type { Mundo } from '../sim/tipos.ts';
import { conCantidad, icono, kilos, mensaje, pesoBulto, reales } from './paneles-comun.ts';
import type { Opcion, Panel } from './paneles.ts';

export function arcon(m: Mundo, e: Extract<EstadoCiudad, { tipo: 'ciudad' }>, titulo: string): Panel {
  const guardar = e.vista === 'guardar';
  const lista: Opcion[] = (guardar ? m.jugador.bolsa : m.ciudad.arcon).map((b, i) => ({ id: `${guardar ? 'guardar' : 'sacar'}:${i}`, icono: icono(b, m.minuto), rotulo: conCantidad(b), detalle: pesoBulto(b) }));
  const plata = guardar ? m.jugador.plata : m.ciudad.guardada;
  if (plata) lista.push({ id: `${guardar ? 'guardar' : 'sacar'}:plata`, icono: 'item-plata', rotulo: 'Plata', detalle: reales(plata) });
  return {
    titulo,
    parrafos: [{ texto: `${guardar ? 'Guardar' : 'Sacar'}. El arcón tiene ${kilos(pesoDe(m.ciudad.arcon))} de ${MONTON.arcon} kg.`, tono: 'tenue' }, ...(lista.length ? [] : [{ texto: 'No hay nada.' }]), ...mensaje(e.mensaje)],
    lista, pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true,
  };
}
