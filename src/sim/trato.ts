/** Los pedidos de los paneles: comer, vestirse, comerciar, curarse y preguntar. */
import { empunar } from './armas.ts';
import { avisar, cartel } from './avisos.ts';
import { dar, esCarne, gastar, pasada, tiene } from './bolsa.ts';
import { turna } from './charla-oficios.ts';
import { ponerMal } from './cuerpo.ts';
import { pedidoSaberes, regateo } from './destrezas.ts';
import { cercaDeFogon, dist, perchaEn } from './lugares.ts';
import { pedidoMate } from './mate.ts';
import { dejarEn } from './montones.ts';
import { juntoAMesa } from './obras.ts';
import { enterrar, llevar } from './muertos.ts';
import { pedidoOficio } from './oficio.ts';
import { pedidoPago } from './pago.ts';
import { pedidoPulperia } from './pulperia.ts';
import { atiende, recordarSaqueo } from './recuerdos.ts';
import { BUSCADO, CARNE, COMIDA, CURA, DORMIR, MALES, PRECIOS, RADIO, TOPES } from './numeros.ts';
import { seVende } from './alambre-traza.ts';
import { azar, fecha } from './tiempo.ts';
import { pedidoFaenas } from './faenas.ts';
import { pedidoFamilia } from './familia.ts';
import { atenderSabina, hayQueTapar, paraSabina, pedidoSalud, tapar, yuyosEquivocados } from './salud.ts';
import { pedidoBandos } from './bandos.ts';
import { pedidoCampana } from './campana.ts';
import { pedidoCabildo } from './cabildo.ts';
import { pedidoCiudad } from './ciudad.ts';
import { pedidoSeguidores } from './seguidores.ts';
import { pedidoViaje } from './viaje.ts';
import { pedidoAcomodo } from './acomodo.ts';
import { PRENDAS_CUERPO, type Articulo, type Mundo, type Pedido, type QuienVecino } from './tipos.ts';

export type Precios = { compra: Partial<Record<Articulo, number>>; venta: Partial<Record<Articulo, number>> };
/** compra: lo que paga el pulpero por cada cosa (un cuero entero, a calidad 1). venta: lo que cobra. */
export function precios(m: Mundo): Precios {
  const r = regateo(m);
  const por = (lista: Partial<Record<Articulo, number>>, k: number): Partial<Record<Articulo, number>> => Object.fromEntries(Object.entries(lista).map(([a, v]) => [a, Math.max(1, Math.round(v * k))]));
  const venta = por(PRECIOS.venta, r.paga);
  // Antes del alambre no hay tenaza que vender.
  if (!seVende('tenaza', fecha(m).anio)) delete venta.tenaza;
  return { compra: por(PRECIOS.compra, r.cobra), venta };
}

const junto = (m: Mundo, quien: QuienVecino, radio: number): boolean =>
  m.vecinos.some((v) => v.quien === quien && v.presente && dist(v.pos, m.jugador.pos) <= radio);

export function hacerPedido(m: Mundo, p: Pedido): boolean {
  if (m.muerte) return false;
  const { jugador: j } = m;
  const c = j.cuerpo;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  switch (p.tipo) {
    case 'mover':
    case 'ordenar':
    case 'maleta': return pedidoAcomodo(m, p);
    case 'llevar': {
      const t = m.tumbas[p.tumba];
      const visto = t?.saqueoVisto;
      const hecho = llevar(m, p.tumba, p.que);
      if (!visto && t?.saqueoVisto) recordarSaqueo(m);
      return hecho;
    }
    case 'empunar':
      return empunar(m, p.arma);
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
      if (a !== 'carneAsada' && a !== 'carneCruda' && a !== 'galleta' && a !== 'charque' && a !== 'pan' && a !== 'leche' && a !== 'queso') return false;
      c.comida = Math.min(100, c.comida + COMIDA[a] + (juntoAMesa(m) ? COMIDA.mesa : 0));
      if (a === 'leche') c.agua = Math.min(100, c.agua + COMIDA.leche);
      if (pasada(b, m.minuto) && azar(m) < CARNE.enferma) {
        ponerMal(m, 'empacho', MALES.empacho);
        cartel(m, `${esCarne(a) ? 'La carne' : 'La leche'} estaba pasada: te empachaste.`);
      }
      gastar(m, p.bulto);
      return true;
    }
    case 'tirar': {
      const b = j.bolsa[p.bulto];
      if (!b) return false;
      if (!dejarEn(m, j.pos, [b], 0)) return no('No hay dónde dejarlo.');
      j.bolsa.splice(p.bulto, 1);
      return true;
    }
    case 'tomarChifle':
      if (!tiene(m, 'chifle')) return false;
      if (j.chifle < 1) return no('El chifle está vacío.');
      j.chifle--;
      c.agua = Math.min(100, c.agua + COMIDA.trago);
      return true;
    case 'usarYuyos': {
      const i = j.bolsa.findIndex((b) => b.articulo === 'yuyos');
      const { veneno, empacho, enfriado } = j.males;
      if (i < 0) return false;
      // Son para el veneno: a los otros males les caen mal.
      if (veneno === undefined && empacho === undefined && enfriado === undefined) {
        if (!yuyosEquivocados(m)) return false;
        gastar(m, i);
        return true;
      }
      if (veneno !== undefined && veneno > MALES.pisoYuyos) j.males.veneno = Math.max(MALES.pisoYuyos, veneno - MALES.yuyos);
      if (empacho !== undefined) j.males.empacho = empacho / 2;
      if (enfriado !== undefined) j.males.enfriado = enfriado / 2;
      gastar(m, i);
      cartel(m, 'Los yuyos alivian un poco.');
      return true;
    }
    case 'vendarse': {
      const e = j.ropa.panuelo;
      if (j.males.sangrado === undefined && !hayQueTapar(m)) return false;
      if (e.donde !== 'puesta' && e.donde !== 'guardada') return no('No tenés el pañuelo a mano.');
      j.ropa.panuelo = { donde: 'perdida', agua: 0, lugar: null };
      delete j.males.sangrado;
      cartel(m, 'Te vendaste con el pañuelo.');
      tapar(m);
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
        const percha = perchaEn(m, j.pos);
        if (!percha && !cercaDeFogon(m, j.pos)) return no('Para colgar la ropa hace falta un fogón cerca o una percha.');
        // Cada prenda en su lugar, en fila.
        const base = percha ? percha.pos : j.pos;
        const lugar = { x: base.x + (PRENDAS_CUERPO.indexOf(p.prenda) - 2) * (percha ? 3 : 8), y: base.y };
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
      if (!atiende(m, 'pulpero')) return no(turna(m, 'pulpero', ['«Con usted no hay trato.»', '«El mostrador es para la gente que yo quiera. Usted no.»']));
      const base = b && precios(m).compra[b.articulo];
      if (!b || !base) return false;
      const paga = Math.max(1, Math.round(base * b.calidad));
      if (b.articulo === 'cueroMarcado' || b.articulo === 'cueroSecoMarcado') {
        m.buscado = Math.min(100, m.buscado + BUSCADO.venta);
        cartel(m, turna(m, 'pulpero', ['«Por el cuero con esa marca, la mitad. La otra mitad es mi silencio.»', '«¿Marca ajena? Va por la mitad, y abajo de los otros.»']));
      }
      j.plata = Math.min(TOPES.plata, j.plata + paga);
      gastar(m, p.bulto);
      return true;
    }
    case 'comprar': {
      const a = p.articulo;
      if (!junto(m, 'pulpero', RADIO.trato)) return no('El pulpero no está.');
      if (!atiende(m, 'pulpero')) return no(turna(m, 'pulpero', ['«Con usted no hay trato.»', '«Ni con la plata en la mano. Siga camino.»']));
      if (!Object.hasOwn(PRECIOS.venta, a)) return false;
      const precio = precios(m).venta[a];
      if (precio === undefined) return no(turna(m, 'pulpero', ['«No me queda. Pregunte cuando pase la carreta.»', '«Eso acá no lo pide nadie. Hasta hoy.»']));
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
      const simple = hayVeneno || sangrado !== undefined || empacho !== undefined || enfriado !== undefined;
      if (!simple && !paraSabina(m)) return false;
      delete j.males.sangrado;
      delete j.males.empacho;
      delete j.males.enfriado;
      const hondo = atenderSabina(m);
      if (!hayVeneno) { if (!hondo) cartel(m, turna(m, 'curandera', ['«Listo. Cuidate un poco.»', '«Ya está. Quejate en tu casa, que acá hay otros.»', '«Andá. Y comé algo caliente, que estás de dar lástima.»'])); }
      else if (azar(m) < CURA) { delete j.males.veneno; cartel(m, turna(m, 'curandera', ['«El veneno salió. Tuviste suerte.»', '«Salió. Feo, pero salió. Mirá dónde pisás.»'])); }
      else { j.males.veneno = MALES.frenado; cartel(m, turna(m, 'curandera', ['«No salió todo, pero lo frené. Quedate quieto.»', '«Algo quedó adentro. Si no te movés, no camina.»'])); }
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
      return pedidoMate(m, p) ?? pedidoOficio(m, p) ?? pedidoPago(m, p) ?? pedidoViaje(m, p) ?? pedidoSalud(m, p) ?? pedidoFaenas(m, p) ?? pedidoFamilia(m, p) ?? pedidoPulperia(m, p) ?? pedidoSeguidores(m, p) ?? pedidoSaberes(m, p) ?? pedidoCiudad(m, p) ?? pedidoCabildo(m, p) ?? pedidoBandos(m, p) ?? pedidoCampana(m, p) ?? false;
  }
}
