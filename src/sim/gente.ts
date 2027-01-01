/** La gente de los pueblos, postas, estancias y tolderías. Lo que dicen y ofrecen está en charla-pais.ts. */
import { cartel, avisar } from './avisos.ts';
import { dar, gastar, tiene } from './bolsa.ts';
import { caballoNuevo, hayLugarParaOtro, montado, nombreCaballo, sumarCaballo } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { clavePaces, habitante, lugaresCerca, MARCADOS, radioDe, renombreDe, semillaCaballo, temasDe, tratosDe } from './charla-pais.ts';
import { contar } from './carta.ts';
import { alarma } from './cruces.ts';
import { num, propio } from './guardado.ts';
import { dist } from './lugares.ts';
import { BUSCADO, CABALLO, PAISANOS, RADIO, RENOMBRE, TOPES } from './numeros.ts';
import { SITIOS, abierto, elSitio, type OficioSitio, type Sitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fechaDe } from './tiempo.ts';
import type { AccionPosible, Forastero, Mirada, Mundo, Pedido } from './tipos.ts';
import { noEstaEnLoSuyo } from './parroquia.ts';
import { choque, lugarLibre } from './vivo.ts';

// ---------- Renombre ----------
export function sumar(m: Mundo, sitio: string, delta: number): void {
  if (!elSitio(sitio)) return;
  const v = Math.max(-100, Math.min(100, renombreDe(m, sitio) + delta));
  if (v === 0) { delete m.renombre[sitio]; return; }
  m.renombre[sitio] = v;
  const claves = Object.keys(m.renombre);
  if (claves.length > TOPES.sitios) delete m.renombre[claves.reduce((a, b) => (Math.abs(m.renombre[b]!) < Math.abs(m.renombre[a]!) ? b : a))];
}
/** Comprar y vender hace amigos, pero solo hasta cierto punto. */
const trato = (m: Mundo, sitio: string, cuanto: number = RENOMBRE.trato): void => {
  if (renombreDe(m, sitio) < RENOMBRE.topeTrato) sumar(m, sitio, cuanto);
};

/** Con el reloj, también durmiendo: todo se va olvidando. antes: minuto previo. */
export function correrGente(m: Mundo, antes: number): void {
  const olvido = (RENOMBRE.olvida * (m.minuto - antes)) / MINUTOS_DIA;
  for (const [s, v] of Object.entries(m.renombre)) {
    if (Math.abs(v) <= olvido) delete m.renombre[s];
    else m.renombre[s] = v - Math.sign(v) * olvido;
  }
}

// ---------- Quién está ----------
/** De qué hora a qué hora anda afuera. Los que faltan están siempre. */
const HORARIO: Partial<Record<OficioSitio, readonly [number, number]>> = {
  pulpero: [6, 22], puestero: [6, 20], estanciera: [7, 20], baqueana: [6, 21], cura: [7, 19], vecina: [7, 19], vecino: [6, 20], herrero: [7, 19],
};
function afuera(s: Sitio, oficio: OficioSitio, hora: number, tormenta: boolean): boolean {
  if (s.clase === 'toldos') return true;
  if (tormenta && (oficio === 'vecina' || oficio === 'vecino')) return false;
  const h = HORARIO[oficio];
  return !h || (hora >= h[0] && hora < h[1]);
}

type Vista = { clave: string; lista: Forastero[]; robados: Set<number>; alarma: number };
const vistas = new WeakMap<Mundo, Vista>();

/** Aparecen los de cerca, se van los de lejos. Solo se rehace al cambiar de cuadro de mapa o de hora. */
function poblar(m: Mundo): void {
  const { pos } = m.jugador;
  const { anio, hora } = fechaDe(m.minuto);
  const antes = new Map(m.gente.map((g) => [g.quien, g]));
  const tormenta = m.clima === 'tormenta';
  const nueva: Forastero[] = [];
  for (const s of SITIOS) {
    if (!abierto(s, anio) || Math.hypot(s.pos.x - pos.x, s.pos.y - pos.y) > PAISANOS.seVa + s.radio) continue;
    s.gente.forEach((puesto, n) => {
      const quien = `${s.id}:${n}`;
      if (noEstaEnLoSuyo(m, quien)) return;
      const esta = antes.get(quien);
      const p = { x: s.pos.x + puesto.dx, y: s.pos.y + puesto.dy };
      if (!afuera(s, puesto.oficio, hora, tormenta) || dist(p, pos) > (esta ? PAISANOS.seVa : PAISANOS.aparece)) return;
      if (esta) { nueva.push(esta); return; }
      const h = habitante(s, n);
      nueva.push({ quien, sitio: s.id, oficio: puesto.oficio, nombre: h.nombre, aspecto: h.aspecto, pos: lugarLibre(p, choque(m)), mirada: { vista: 'frente', espejo: false, paso: 0 } });
    });
  }
  m.gente = nueva;
}

const mirarA = (g: Forastero, x: number, y: number): void => {
  const dx = x - g.pos.x;
  const dy = y - g.pos.y;
  const vista: Mirada['vista'] = Math.abs(dx) > Math.abs(dy) ? 'costado' : dy > 0 ? 'frente' : 'espalda';
  const espejo = vista === 'costado' && dx < 0;
  if (g.mirada.vista !== vista || g.mirada.espejo !== espejo) g.mirada = { vista, espejo, paso: 0 };
};

/** Cada cuadro: aparece la gente de los sitios de alrededor y se va la de los que quedaron lejos. */
export function moverGente(m: Mundo, _dt: number): void {
  const { pos } = m.jugador;
  let v = vistas.get(m);
  if (!v) vistas.set(m, (v = { clave: '', lista: m.gente, robados: new Set(m.caballos.filter((c) => c.robado).map((c) => c.id)), alarma: -1e9 }));
  const clave = `${Math.floor(pos.x / 64)},${Math.floor(pos.y / 64)},${Math.floor(m.minuto / 60)},${m.clima}`;
  if (v.clave !== clave || v.lista !== m.gente) {
    v.clave = clave;
    poblar(m);
    v.lista = m.gente;
  }
  // Un caballo que acaba de pasar a robado, a la vista de alguien: en ese sitio se acuerdan.
  for (const c of m.caballos) {
    if (!c.robado || v.robados.has(c.id)) continue;
    v.robados.add(c.id);
    const testigo = m.gente.find((g) => dist(g.pos, pos) < PAISANOS.testigo);
    if (testigo) sumar(m, testigo.sitio, RENOMBRE.robo);
  }
  for (const g of m.gente) {
    const d = dist(g.pos, pos);
    if (d > PAISANOS.mira) continue;
    mirarA(g, pos.x, pos.y);
    // Cerca de los pueblos, al muy buscado lo conocen. Una voz de alto cada seis horas, como mucho.
    if (g.oficio === 'soldado' && m.buscado >= PAISANOS.reconoce && d < PAISANOS.alarma && m.minuto - v.alarma > 360 && !m.jugador.durmiendo && alarma(m, g.pos)) {
      v.alarma = m.minuto;
      avisar(m, { tipo: 'grito', donde: { ...g.pos }, texto: '¡Alto! ¡Ese es el que andan buscando!' });
    }
  }
}

/** El botón: hablar con quien esté al lado, a pie. */
export function accionGente(m: Mundo): AccionPosible | null {
  if (montado(m)) return null;
  let mejor: Forastero | null = null;
  let d: number = RADIO.hablar;
  for (const g of m.gente) {
    // João, mientras viene atrás tuyo, no se para a charlar.
    if (g.quien === 'joao') continue;
    const e = dist(g.pos, m.jugador.pos);
    if (e <= d) { mejor = g; d = e; }
  }
  return mejor ? { tipo: 'hablarCon', quien: mejor.quien } : null;
}

// ---------- Pedidos ----------
/** null: ese pedido no es de acá. */
export function pedidoGente(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'preguntarA' && p.tipo !== 'venderA' && p.tipo !== 'comprarA' && p.tipo !== 'cambiarCaballo' && p.tipo !== 'comprarCaballo' && p.tipo !== 'venderCaballo') return null;
  const j = m.jugador;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const g = m.gente.find((q) => q.quien === p.quien);
  if (!g) return no('No está. Se habrá ido a dormir o a otra cosa.');
  if (j.durmiendo) return false;
  if (montado(m)) return no('Bajate primero: de arriba no se conversa.');
  if (dist(g.pos, j.pos) > RADIO.trato) return no('Arrimate más, que no te oye.');

  if (p.tipo === 'preguntarA') {
    if (!temasDe(m, g.quien).some((t) => t.id === p.tema)) return false;
    const anotar = (clave: string): boolean => {
      if (m.sabidos.includes(clave)) return false;
      m.sabidos.push(clave);
      if (m.sabidos.length > TOPES.sabidos) m.sabidos.shift();
      return true;
    };
    if (p.tema === 'paces') { if (anotar(clavePaces(m, g.sitio))) sumar(m, g.sitio, RENOMBRE.paces); return true; }
    if (p.tema === 'rumbos') {
      const de = elSitio(g.sitio)?.pos ?? g.pos;
      const nuevos = contar(m, de, radioDe(g.oficio));
      // El que queda más lejos que el redondel también se anota: se lo nombró.
      for (const s of lugaresCerca(m, de, radioDe(g.oficio), g.sitio)) nuevos.push(...contar(m, s.pos, 1));
      if (nuevos.length) cartel(m, `Anotaste en la carta: ${nuevos.slice(0, 4).join(', ')}.`);
    }
    if (anotar(`${g.quien}/${p.tema}`)) trato(m, g.sitio, RENOMBRE.rumbos);
    return true;
  }

  if (renombreDe(m, g.sitio) <= RENOMBRE.niega) return no(turna(m, g.quien, ['«Con vos no hay trato.»', '«Guardá la plata. La tuya no la quiero.»', '«Para vos está cerrado. Para los demás, no.»']));
  if (g.oficio === 'soldado') return no(turna(m, g.quien, ['«Soy soldado, no bolichero.»', '«Lo único que tengo para dar es el alto.»']));
  const t = tratosDe(m, g.quien);
  const pagar = (precio: number): void => { j.plata = Math.min(TOPES.plata, Math.max(0, j.plata - precio)); };

  if (p.tipo === 'venderA') {
    const oferta = t.compra.find((o) => o.bulto === p.bulto);
    const b = j.bolsa[p.bulto];
    if (!oferta || !b) return no(turna(m, g.quien, ['«Eso no me sirve.»', '«¿Y yo qué hago con eso?»', '«Llevalo nomás. De eso ya tengo de sobra.»']));
    pagar(-oferta.precio);
    if (MARCADOS.includes(b.articulo)) {
      m.buscado = Math.min(100, m.buscado + BUSCADO.venta);
      sumar(m, g.sitio, RENOMBRE.marca);
      cartel(m, turna(m, g.quien, ['«Con esa marca, te doy la mitad. Y yo no vi nada.»', '«Esa marca tiene dueño. Va la mitad, y se tapa con una lona.»', '«La mitad. La otra mitad es por el susto.»']));
    } else trato(m, g.sitio);
    gastar(m, p.bulto);
    return true;
  }
  if (p.tipo === 'comprarA') {
    const oferta = t.venta.find((o) => o.articulo === p.articulo);
    if (!oferta) return no(turna(m, g.quien, ['«De eso no tengo.»', '«Se acabó. Cuando venga la carreta, capaz.»', '«No trabajo eso. Preguntá más adelante.»']));
    if (j.plata < oferta.precio) return no('No te alcanza la plata.');
    if (!dar(m, oferta.articulo, 1)) return no('No entra más en la bolsa.');
    pagar(oferta.precio);
    trato(m, g.sitio);
    avisar(m, { tipo: 'consiguio', articulo: oferta.articulo, cantidad: 1 });
    return true;
  }
  if (p.tipo === 'comprarCaballo') {
    if (!t.caballo) return no(turna(m, g.quien, ['«No tengo caballos para vender.»', '«Los que ves son los que uso. No se venden.»']));
    if (!hayLugarParaOtro(m)) return no('No podés tener más caballos.');
    if (j.plata < t.caballo.precio) return no('No te alcanza la plata.');
    const c = sumarCaballo(m, { pos: { x: g.pos.x + 24, y: g.pos.y + 16 }, semilla: semillaCaballo(m, g.sitio), manso: 100 });
    if (!c) return false;
    pagar(t.caballo.precio);
    trato(m, g.sitio, RENOMBRE.caballo);
    cartel(m, `Compraste ${nombreCaballo(c)}. Te espera ahí.`);
    return true;
  }
  if (p.tipo === 'venderCaballo') {
    if (!t.caballo) return no(turna(m, g.quien, ['«No compro caballos.»', '«¿Otro más para darle de comer? No.»']));
    const oferta = t.compraCaballos.find((o) => o.caballo === p.caballo);
    const c = m.caballos.find((q) => q.id === p.caballo);
    if (!oferta || !c) return no('Traé el caballo hasta acá.');
    if (c.recado || c.carga.length) return no('Sacale antes la carga y el recado.');
    m.caballos.splice(m.caballos.indexOf(c), 1);
    pagar(-oferta.precio);
    if (c.robado) {
      sumar(m, g.sitio, RENOMBRE.robado);
      if (azar(m) < 0.6) m.buscado = Math.min(100, m.buscado + CABALLO.robado.buscado / 2);
      cartel(m, turna(m, g.quien, ['«Este tiene dueño. Te doy la mitad, y que no se sepa.»', '«Lo vi con otro arriba. La mitad, y de acá sale de noche.»']));
    } else trato(m, g.sitio, RENOMBRE.caballo);
    return true;
  }
  // Cambiar: el más cansado de los tuyos que esté ahí.
  if (t.cambio === null) return no(turna(m, g.quien, ['«No cambio caballos.»', '«El mío por el tuyo, no. Le tengo cariño.»']));
  const c = m.caballos.filter((q) => q.dueno === 'mio' && q.estado !== 'montado' && dist(q.pos, g.pos) <= PAISANOS.caballo).sort((a, b) => a.fondo - b.fondo)[0];
  if (!c) return no('Traé el caballo hasta acá.');
  if (c.fondo > 90 && !c.robado) return no(turna(m, g.quien, ['«Ese está entero. ¿Para qué lo vas a cambiar?»', '«Si ese está cansado, yo soy obispo. Seguí con él.»']));
  const enDamajuana = g.oficio === 'cacique';
  const precio = t.cambio * (c.robado ? 2 : 1);
  if (enDamajuana && !tiene(m, 'damajuana')) return no(turna(m, g.quien, ['«El cambio es por una damajuana.»', '«Plata no. Traeme una damajuana y elegís.»']));
  if (!enDamajuana && j.plata < precio) return no('No te alcanza la plata.');
  if (enDamajuana) gastar(m, j.bolsa.findIndex((b) => b.articulo === 'damajuana'));
  else pagar(precio);
  if (c.robado) {
    sumar(m, g.sitio, RENOMBRE.robado);
    m.buscado = Math.min(100, m.buscado + CABALLO.robado.buscado / 3);
    cartel(m, turna(m, g.quien, ['«A este lo conozco. Te lo cambio, pero no me gusta nada.»', '«Este caballo ya paró acá, con otro. Cambialo y no me cuentes.»']));
  } else trato(m, g.sitio);
  const fresco = caballoNuevo({ id: m.serie++, pos: c.pos, semilla: azar(m), dueno: 'mio', manso: 100, recado: c.recado });
  Object.assign(fresco, { estado: c.estado, alforjas: c.alforjas, carga: c.carga, casa: c.casa });
  m.caballos[m.caballos.indexOf(c)] = fresco;
  cartel(m, `Ahora es tuyo ${nombreCaballo(fresco)}, descansado.`);
  return true;
}

export function validarGente(dato: unknown, m: Mundo): void {
  m.renombre = {};
  const d = propio(dato, 'renombre');
  if (typeof d !== 'object' || d === null || Array.isArray(d)) return;
  for (const s of Object.keys(d).slice(0, TOPES.sitios * 2)) {
    const v = num(propio(d, s), -100, 100, 0);
    if (v && elSitio(s) && Object.keys(m.renombre).length < TOPES.sitios) m.renombre[s] = v;
  }
}
