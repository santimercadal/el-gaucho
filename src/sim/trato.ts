/** Los pedidos de los paneles: comer, vestirse, comerciar, curarse y preguntar. */
import { avisar, cartel } from './avisos.ts';
import { dar, esCarne, gastar, pasada, tiene } from './bolsa.ts';
import { ponerMal } from './cuerpo.ts';
import { cercaDeFogon, dist } from './lugares.ts';
import { enterrar, llevar } from './muertos.ts';
import { BUSCADO, CARNE, COMIDA, CURA, DORMIR, MALES, PRECIOS, RADIO, TOPES } from './numeros.ts';
import { azar } from './tiempo.ts';
import { PRENDAS_CUERPO, type Articulo, type Mundo, type Pedido, type QuienVecino } from './tipos.ts';

export type Precios = { compra: Partial<Record<Articulo, number>>; venta: Partial<Record<Articulo, number>> };
/** compra: lo que paga el pulpero por cada cosa (un cuero entero, a calidad 1). venta: lo que cobra. */
export const precios = (_m: Mundo): Precios => ({ compra: { ...PRECIOS.compra }, venta: { ...PRECIOS.venta } });

const junto = (m: Mundo, quien: QuienVecino, radio: number): boolean =>
  m.vecinos.some((v) => v.quien === quien && v.presente && dist(v.pos, m.jugador.pos) <= radio);

export function hacerPedido(m: Mundo, p: Pedido): boolean {
  if (m.muerte) return false;
  const { jugador: j } = m;
  const c = j.cuerpo;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  switch (p.tipo) {
    case 'llevar':
      return llevar(m, p.tumba, p.que);
    case 'enterrar':
      return enterrar(m, p.tumba);
    case 'despertar':
      if (!j.durmiendo || c.sueno < DORMIR.minimo) return false;
      j.durmiendo = false;
      return true;
    case 'comer': {
      const b = j.bolsa[p.bulto];
      if (!b) return false;
      const a = b.articulo;
      if (a !== 'carneAsada' && a !== 'carneCruda' && a !== 'galleta') return false;
      c.comida = Math.min(100, c.comida + COMIDA[a]);
      if (esCarne(a) && pasada(b, m.minuto) && azar(m) < CARNE.enferma) {
        ponerMal(m, 'empacho', MALES.empacho);
        cartel(m, 'La carne estaba pasada: te empachaste.');
      }
      gastar(m, p.bulto);
      return true;
    }
    case 'tirar':
      if (!j.bolsa[p.bulto]) return false;
      j.bolsa.splice(p.bulto, 1);
      return true;
    case 'tomarChifle':
      if (!tiene(m, 'chifle')) return false;
      if (j.chifle < 1) return no('El chifle está vacío.');
      j.chifle--;
      c.agua = Math.min(100, c.agua + COMIDA.trago);
      return true;
    case 'usarYuyos': {
      const i = j.bolsa.findIndex((b) => b.articulo === 'yuyos');
      const { veneno, empacho, enfriado } = j.males;
      if (i < 0 || (veneno === undefined && empacho === undefined && enfriado === undefined)) return false;
      if (veneno !== undefined && veneno > MALES.pisoYuyos) j.males.veneno = Math.max(MALES.pisoYuyos, veneno - MALES.yuyos);
      if (empacho !== undefined) j.males.empacho = empacho / 2;
      if (enfriado !== undefined) j.males.enfriado = enfriado / 2;
      gastar(m, i);
      cartel(m, 'Los yuyos alivian un poco.');
      return true;
    }
    case 'vendarse': {
      const e = j.ropa.panuelo;
      if (j.males.sangrado === undefined) return false;
      if (e.donde !== 'puesta' && e.donde !== 'guardada') return no('No tenés el pañuelo a mano.');
      j.ropa.panuelo = { donde: 'perdida', agua: 0, lugar: null };
      delete j.males.sangrado;
      cartel(m, 'Te vendaste con el pañuelo.');
      return true;
    }
    case 'sacarse':
    case 'ponerse':
    case 'colgar': {
      if (!PRENDAS_CUERPO.includes(p.prenda)) return false;
      const e = j.ropa[p.prenda];
      if (e.donde === 'perdida') return false;
      if (e.donde === 'colgada' && e.lugar && dist(e.lugar, j.pos) > RADIO.colgado) return no('Quedó colgada en otro lado.');
      if (p.tipo === 'colgar') {
        if (e.donde === 'colgada') return false;
        if (!cercaDeFogon(j.pos)) return no('Para colgar la ropa hace falta un fogón cerca.');
        // Cada prenda en su lugar, en fila.
        const lugar = { x: j.pos.x + (PRENDAS_CUERPO.indexOf(p.prenda) - 2) * 8, y: j.pos.y };
        j.ropa[p.prenda] = { donde: 'colgada', agua: e.agua, lugar };
        return true;
      }
      const donde = p.tipo === 'sacarse' ? 'guardada' : 'puesta';
      if (e.donde === donde) return false;
      j.ropa[p.prenda] = { donde, agua: e.agua, lugar: null };
      return true;
    }
    case 'vender': {
      const b = j.bolsa[p.bulto];
      if (!junto(m, 'pulpero', RADIO.trato)) return no('El pulpero no está.');
      if (!b || (b.articulo !== 'cuero' && b.articulo !== 'cueroMarcado')) return false;
      const paga = Math.max(1, Math.round(PRECIOS.compra[b.articulo] * b.calidad));
      if (b.articulo === 'cueroMarcado') {
        m.buscado = Math.min(100, m.buscado + BUSCADO.venta);
        cartel(m, '«Con esa marca, te doy la mitad. Y yo no vi nada.»');
      }
      j.plata = Math.min(TOPES.plata, j.plata + paga);
      gastar(m, p.bulto);
      return true;
    }
    case 'comprar': {
      const a = p.articulo;
      if (!junto(m, 'pulpero', RADIO.trato)) return no('El pulpero no está.');
      if (a !== 'galleta' && a !== 'yuyos' && a !== 'lazo' && a !== 'facon') return false;
      const precio = PRECIOS.venta[a];
      if (j.plata < precio) return no('No te alcanza la plata.');
      if (!dar(m, a, 1)) return no('No entra más en la bolsa.');
      j.plata -= precio;
      avisar(m, { tipo: 'consiguio', articulo: a, cantidad: 1 });
      return true;
    }
    case 'curarse': {
      if (!junto(m, 'curandera', RADIO.curar)) return no('La curandera está en su rancho.');
      const { veneno, sangrado, empacho, enfriado } = j.males;
      // El veneno que ya frenó no tiene segunda vuelta: hay que aguantarlo.
      const hayVeneno = veneno !== undefined && veneno > MALES.frenado;
      if (!hayVeneno && sangrado === undefined && empacho === undefined && enfriado === undefined) return false;
      delete j.males.sangrado;
      delete j.males.empacho;
      delete j.males.enfriado;
      if (!hayVeneno) cartel(m, '«Listo. Cuidate un poco.»');
      else if (azar(m) < CURA) { delete j.males.veneno; cartel(m, '«El veneno salió. Tuviste suerte.»'); }
      else { j.males.veneno = MALES.frenado; cartel(m, '«No salió todo, pero lo frené. Quedate quieto.»'); }
      return true;
    }
    case 'preguntar': {
      if (typeof p.tema !== 'string' || !p.tema || p.tema.length > TOPES.largoTema) return false;
      if (!m.sabidos.includes(p.tema)) {
        m.sabidos.push(p.tema);
        if (m.sabidos.length > TOPES.sabidos) m.sabidos.shift();
      }
      return true;
    }
    default:
      return false;
  }
}
