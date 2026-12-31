/** La faena en curso, la gente con vida propia, la pareja y los hijos. Solo mira el Mundo. */
import { puestosDe } from '../sim/faenas.ts';
import { aspectoDeHoy, enAncas, talleDe } from '../sim/familia.ts';
import type { Punto } from '../sim/mapa.ts';
import { paseantes } from '../sim/paseantes.ts';
import { CORRAL } from '../sim/numeros-faenas.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Vestido } from './Album.ts';
import { cuadroBestia } from './mundo-vista.ts';
import { Elenco } from './Elenco.ts';
import { enPantalla, rumbos, seVe, type Vista } from './iso.ts';
import { BAJO_TODO } from './Zonas.ts';

/** Un hijo, según lo que creció. null: todavía va en brazos. */
export function vestidoDeHijo(h: Mundo['hijos'][number], minuto: number): Vestido | null {
  const talle = talleDe(h, minuto);
  return talle === 'brazos' ? null : { aspecto: h.aspecto, talle: talle === 'guri' ? 'guri' : 'mozo' };
}

export class Vida {
  private elenco: Elenco;
  private antes: Punto = { x: -1e9, y: 0 };

  constructor(escena: Phaser.Scene) {
    this.elenco = new Elenco(escena);
  }

  actualizar(m: Mundo, vista: Vista): void {
    const e = this.elenco, ve = (p: Punto): boolean => seVe(vista, p, 50, 80);
    e.empezar();
    this.faena(m, ve);
    for (const p of m.personas) if (p.pos && ve(p.pos)) {
      const k = `persona-${p.id}`;
      e.gente(k, { aspecto: aspectoDeHoy(p.aspecto, p.nacio, m.minuto) }, p.pos, rumbos.seguir(k, p.pos, p.mirada), p.mirada.paso);
    }
    // Los paseantes salen y se van fuera de cuadro; si el lugar recién se abre, ya están.
    const corrida = Math.abs(vista.x - this.antes.x) > 200 || Math.abs(vista.y - this.antes.y) > 200;
    this.antes = { x: vista.x, y: vista.y };
    for (const p of paseantes(m)) {
      if (!ve(p.pos)) continue;
      const q = enPantalla(p.pos), borde = q.x < vista.x || q.x > vista.x + vista.an || q.y < vista.y + 4 || q.y - 34 > vista.y + vista.al;
      if (!e.estaba(p.id) && !(p.anda && (borde || corrida))) continue;
      e.gente(p.id, { aspecto: p.aspecto, talle: p.guri ? 'guri' : 'grande' }, p.pos, rumbos.seguir(p.id, p.pos, p.mirada), p.mirada.paso);
    }
    const atras = enAncas(m);
    for (const h of m.hijos) {
      // El que va en ancas se dibuja con el caballo.
      if (!h.pos || !ve(h.pos) || h === atras) continue;
      const k = `hijo-${h.id}`, rumbo = rumbos.seguir(k, h.pos, h.mirada), quien = vestidoDeHijo(h, m.minuto);
      if (quien) { e.gente(k, quien, h.pos, rumbo, h.mirada.paso); continue; }
      e.cosa(`${k}-cuna`, 'cuna', h.pos);
      e.crio(k, { aspecto: h.aspecto }, h.pos, 1, 8);
    }
    e.terminar();
  }

  private faena(m: Mundo, ve: (p: Punto) => boolean): void {
    const f = m.faena, e = this.elenco;
    if (!f) return;
    // Lo del piso va sobre el suelo y debajo de todo lo parado.
    puestosDe(m).forEach((q, i) => {
      const img = ve(q) ? e.cosa(`puesto-${i}`, q.cuadro, q) : null;
      if (q.piso) img?.setDepth(BAJO_TODO + 0.5);
    });
    f.bestias.forEach((b, i) => {
      const echado = f.clase === 'yerra' && f.paso === 'marcar' && i === f.hechos;
      const cuadro = echado ? 'ternero-atado' : cuadroBestia(b, i);
      if (!cuadro || !ve(b.pos)) return;
      const k = `bestia-${i}`;
      if (!echado && cuadro !== 'oveja-maneada') { e.bicho(k, cuadro, b.pos, rumbos.seguirLado(`faena-${i}`, b.pos, b.espejo)); return; }
      // Echado ocupa más: se corre para adentro y mira al medio, así el cerco no le tapa la cabeza.
      const dx = b.pos.x - f.pos.x, borde = CORRAL.ancho - 22;
      e.bicho(k, cuadro, { x: f.pos.x + Math.max(-borde, Math.min(borde, dx)), y: b.pos.y }, dx > 0 ? 4 : 0);
    });
  }
}
