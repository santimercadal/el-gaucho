/** La yarará: vive en los pajonales y avisa moviendo el pasto antes de morder. La de coral es muy rara y no avisa ni duele. */
import { avisar, cartel } from './avisos.ts';
import { ponerMal } from './cuerpo.ts';
import { montado } from './caballos.ts';
import { cercanos } from './zonas.ts';
import { INICIO, MUNDO_AL, MUNDO_AN, PUESTOS, libre, type Punto } from './mapa.ts';
import { PAJONALES, dist } from './lugares.ts';
import { TOPES, VIBORA } from './numeros.ts';
import { CORAL } from './numeros-salud.ts';
import { picaCoral } from './salud.ts';
import { azar, fecha } from './tiempo.ts';
import type { Mundo, Vibora } from './tipos.ts';
import { choque } from './vivo.ts';

/** Ninguna nace al lado de donde se arranca ni del rancho. */
const NIDOS: Punto[] = PAJONALES.filter((p) => libre(p.x, p.y) && dist(p, INICIO) > 150 && dist(p, PUESTOS.curandera) > 150);

const enPago = (p: Punto): boolean => p.x > -300 && p.y > -300 && p.x < MUNDO_AN + 300 && p.y < MUNDO_AL + 300;
const sembrado = new WeakMap<Mundo, Punto>();

type Humor = { casa: Punto; t: number; descanso: number; rumbo: Punto };
const humores = new WeakMap<Vibora, Humor>();
function humor(v: Vibora): Humor {
  let h = humores.get(v);
  if (!h) humores.set(v, (h = { casa: { x: v.pos.x, y: v.pos.y }, t: 0, descanso: 0, rumbo: { x: 0, y: 0 } }));
  return h;
}

/** Al empezar el día se van las muertas y aparecen o se guardan según el calor. */
export function sembrarViboras(m: Mundo): void {
  const { pos } = m.jugador;
  sembrado.set(m, { x: pos.x, y: pos.y });
  const nidos = enPago(pos) ? NIDOS : cercanos(pos, 1100, ['pajonal', 'junco']);
  const cuantas = Math.min(TOPES.viboras, VIBORA.cuantas[fecha(m).estacion]);
  m.viboras = m.viboras.filter((v) => v.estado !== 'muerta');
  for (let i = m.viboras.length - 1; i >= 0 && m.viboras.length > cuantas; i--)
    if (dist(m.viboras[i]!.pos, m.jugador.pos) > 200) m.viboras.splice(i, 1);
  let id = m.viboras.reduce((n, v) => Math.max(n, v.id + 1), 0) % 100000;
  for (let intento = 0; intento < 30 && nidos.length && m.viboras.length < cuantas; intento++) {
    const nido = nidos[Math.floor(azar(m) * nidos.length)]!;
    if (dist(nido, pos) < 150 || !choque(m)(nido.x, nido.y)) continue;
    const espejo = azar(m) < 0.5;
    m.viboras.push({ id: id++, ...(azar(m) < CORAL.rara ? { clase: 'coral' as const } : {}), pos: { x: nido.x, y: nido.y }, espejo, estado: 'quieta' });
  }
}

function morder(m: Mundo, v: Vibora): void {
  const { jugador: j } = m;
  v.estado = 'ataca';
  humor(v).t = 0.4;
  const bota = j.ropa.botas.donde === 'puesta' && azar(m) < VIBORA.bota;
  // La de coral no despierta a nadie: ni se siente.
  if (v.clase === 'coral') {
    if (!bota) picaCoral(m);
    return;
  }
  j.durmiendo = false;
  if (bota) {
    cartel(m, 'Tiró a morder, pero la bota aguantó.');
    return;
  }
  avisar(m, { tipo: 'picadura' });
  cartel(m, 'Te picó la yarará. Buscá a la curandera.');
  ponerMal(m, 'veneno', 100);
}

export function moverViboras(m: Mundo, dt: number): void {
  const { pos } = m.jugador;
  const activa = fecha(m).luz > 0.5;
  // Viajando quedan atrás, y hay otras en los pajonales de adelante.
  const donde = sembrado.get(m);
  if (!donde) sembrado.set(m, { x: pos.x, y: pos.y });
  else if (dist(donde, pos) > 1200 && !(enPago(donde) && enPago(pos))) {
    m.viboras = m.viboras.filter((v) => dist(v.pos, pos) < 900);
    sembrarViboras(m);
  }
  const arriba = montado(m) !== null;
  for (const v of m.viboras) {
    if (v.estado === 'muerta') continue;
    const h = humor(v);
    const d = dist(v.pos, pos);
    h.descanso = Math.max(0, h.descanso - dt);
    if (v.estado === 'quieta') {
      // La de coral no se anuncia: muerde si se la pisa.
      if (v.clase === 'coral' && d < VIBORA.muerde && h.descanso === 0 && !arriba) morder(m, v);
      else if (v.clase !== 'coral' && d < VIBORA.alerta && h.descanso === 0 && !arriba) {
        v.estado = 'alerta';
        h.t = VIBORA.aviso;
        v.espejo = pos.x < v.pos.x;
        avisar(m, { tipo: 'pastoSeMueve', donde: { x: v.pos.x, y: v.pos.y } });
        m.jugador.durmiendo = false;
      } else if (activa && d > 60) {
        // Se arrastra un poco sin alejarse del nido.
        if (azar(m) < dt * 0.3) {
          const a = azar(m) * Math.PI * 2;
          h.rumbo = azar(m) < 0.5 ? { x: 0, y: 0 } : { x: Math.cos(a), y: Math.sin(a) };
        }
        arrastrar(m, v, h.rumbo, 6, dt, h.casa, 16);
      }
    } else if (v.estado === 'alerta') {
      h.t -= dt;
      if (h.t > 0) continue;
      if (d < VIBORA.muerde && !arriba) morder(m, v);
      else if (d >= VIBORA.alerta) v.estado = 'quieta';
      else h.t = 0;
    } else if (v.estado === 'ataca') {
      h.t -= dt;
      if (h.t <= 0) { v.estado = 'huye'; h.t = VIBORA.huye; }
    } else {
      h.t -= dt;
      arrastrar(m, v, { x: (v.pos.x - pos.x) / (d || 1), y: (v.pos.y - pos.y) / (d || 1) }, VIBORA.velocidad, dt, h.casa, 60);
      if (h.t <= 0) { v.estado = 'quieta'; h.descanso = VIBORA.descanso; }
    }
  }
}

function arrastrar(m: Mundo, v: Vibora, rumbo: Punto, velocidad: number, dt: number, casa: Punto, radio: number): void {
  const x = v.pos.x + rumbo.x * velocidad * dt;
  const y = v.pos.y + rumbo.y * velocidad * dt;
  if ((!rumbo.x && !rumbo.y) || !choque(m)(x, y) || Math.hypot(x - casa.x, y - casa.y) > radio) return;
  if (rumbo.x) v.espejo = rumbo.x < 0;
  v.pos.x = x;
  v.pos.y = y;
}

export function matar(m: Mundo, v: Vibora): void {
  v.estado = 'muerta';
  m.vida.viboras++;
  cartel(m, 'Le cortaste la cabeza.');
}
