/** Lo que hacés vos en la pelea: qué ofrece el botón, una sola cosa por vez, y hacerlo. */
import { accionCargar, accionTiro, alcanceDe, cuantasTira, enAbanico, gestarCargar, gestarTiro, puedeCargar } from './armas.ts';
import { armaEnMano, hojaPara, tiraDeLejos, type DeTiro, type Hoja } from './armas-mano.ts';
import { avisar, cartel } from './avisos.ts';
import { dar, tiene } from './bolsa.ts';
import { tratarBando } from './bandos.ts';
import { hayLugarParaOtro } from './caballos.ts';
import { loDe, nombreDeCompanero } from './charla-seguidores.ts';
import { aprendeVos } from './destrezas.ts';
import { accionBolas, gestarBolas, type Blanco } from './guerra-bolas.ts';
import { carreta, manada, momento, puestosDe, sePelea, type Momento } from './guerra-campo.ts';
import { cuentaDe, puntosDe } from './guerra-cierre.ts';
import { atajar } from './guerra-dano.ts';
import { sumarMerito } from './guerra-grado.ts';
import { caerPreso } from './guerra-preso.ts';
import { aCaballo, cabeza, enPie, masCerca, rato } from './guerra-rato.ts';
import { caer, montaSoldado } from './guerra-soldados.ts';
import { salvarTuyo } from './guerra-tuyos.ts';
import { dist } from './lugares.ts';
import { DESPOJO, HOJA, SABLAZO, TRABUCO } from './numeros-armas.ts';
import { ANIMO, BOLAS, CABALLADA, CUERPO_A_CUERPO, MERITO, TU_FACON, TU_LANZA, VENDAR } from './numeros-guerra.ts';
import { CABALLO, RADIO } from './numeros.ts';
import { azar } from './tiempo.ts';
import type { AccionCampana } from './tipos-campana.ts';
import type { EnCurso, HECHOS_PELEA, Soldado } from './tipos-guerra.ts';
import type { Articulo, Caballo, Mundo, Orden } from './tipos.ts';

// ---------- Las cuentas ----------
/** Se anota lo que hiciste. Después de la cuenta final, lo que hagas por los caídos todavía suma. */
export function hacer(m: Mundo, k: Momento, que: (typeof HECHOS_PELEA)[number]): void {
  const b = m.guerra.batalla!;
  const antes = puntosDe(b);
  b.hizo[que] = Math.min(99, b.hizo[que] + 1);
  const firme = m.guerra.hechas.find((h) => h.id === b.id)?.como === 'firme';
  if (!b.cerrada || !firme || b.lado === null) return;
  const cuenta = cuentaDe(m, k.q, b.lado);
  if (cuenta && puntosDe(b) !== antes) sumarMerito(m, cuenta, puntosDe(b) - antes);
}
const ladoDe = (k: Momento, s: Soldado): 0 | 1 => puestosDe(k.q)[s.n]!.lado;
/** Los de enfrente. Mirando de afuera, solo quien se te viene. */
export const enemigo = (b: EnCurso, k: Momento, s: Soldado): boolean => (b.lado === null ? cabeza(s).contra === 'vos' : ladoDe(k, s) !== b.lado);

/** Le pegaste. El que va montado y aguanta, termina a pie. */
function golpear(m: Mundo, k: Momento, s: Soldado, saca: number): void {
  const b = m.guerra.batalla!;
  const c = cabeza(s);
  const lado = ladoDe(k, s);
  avisar(m, { tipo: 'golpe', donde: { ...s.pos } });
  s.vida = Math.max(0, s.vida - saca * (c.abierto > 0 ? 1.4 : 1));
  Object.assign(c, { aturdido: 0.5, aviso: 0, contra: null });
  const r = rato(m);
  // En el desbande nadie pega primero; si pegás, contestan.
  r.resiste = 5;
  r.empuje[lado] = Math.max(-ANIMO.tope, r.empuje[lado] - ANIMO.vos);
  if (s.vida > 0) { if (montaSoldado(puestosDe(k.q)[s.n]!, s)) Object.assign(s, { aPie: true }); return; }
  caer(m, s);
  hacer(m, k, 'derribos');
  aprendeVos(m, 'pelea', 0.6);
  if (b.hizo.derribos === 1) cartel(m, 'Cayó uno. No era como lo contaban.');
}

// ---------- Qué hay a mano ----------
type Que =
  | { que: 'manos' | 'dejar' | 'calmar' | 'lanza' | 'bolas' | 'recargar'; blanco?: Blanco | null }
  | { que: 'atajar' | 'pegar' | 'vendar' | 'cargar' | 'remonta' | 'despojo'; s: Soldado } | { que: 'tiro'; s: Soldado | null }
  | { que: 'espantar'; van: Soldado[] } | { que: 'tuyo'; id: string } | { que: 'riendas'; c: Caballo } | { que: 'ver'; vista: 'oficial' | 'voz' | 'rendido'; s: Soldado };

/** El campo a la vista, o null: sin batalla cerca no se mira nada más. */
export function campoVivo(m: Mundo): { b: EnCurso; k: Momento } | null {
  const b = m.guerra.batalla;
  if (!b?.gente.length) return null;
  const k = momento(m.minuto);
  return k?.q.id === b.id ? { b, k } : null;
}
/** Los caballos sin jinete que quedaron. */
export const esSuelto = (c: Caballo): boolean => c.id <= SUELTO;
export const SUELTO = -2_000_000_000;

function queHay(m: Mundo, b: EnCurso, k: Momento): Que | null {
  const j = m.jugador.pos;
  const r = rato(m);
  const { gente } = b;
  const ps = puestosDe(k.q);
  const arriba = aCaballo(m);
  const pelea = sePelea(k.fase);
  if (r.rendite > 0) return { que: 'manos' };
  const vivo = (s: Soldado): boolean => enPie(s) && s.n !== b.carga && enemigo(b, k, s);
  if (pelea && !arriba) {
    const amaga = masCerca(j, gente, CUERPO_A_CUERPO.alcance + 8, (s) => s.estado === 'fila' && cabeza(s).contra === 'vos' && cabeza(s).aviso > 0 && cabeza(s).modo === 'trenza');
    if (amaga) return { que: 'atajar', s: amaga };
  }
  // Con alguien a la rastra no quedan manos para otra cosa.
  if (b.carga >= 0 || b.tuyos.some((t) => t.cargado)) return { que: 'dejar' };
  if (b.papel === 'caballada' && b.lado !== null && !r.manadaPerdida && pelea) {
    const en = manada(k.q, b.lado);
    if (dist(en, j) < 170) {
      const van = gente.filter((s) => s.estado === 'fila' && cabeza(s).modo === 'manada' && dist(s.pos, j) < CABALLADA.espanta);
      if (van.length) return { que: 'espantar', van };
      const pide = masCerca(j, gente, RADIO.hablar, (s) => s.estado === 'fila' && cabeza(s).modo === 'pide' && ps[s.n]!.lado === b.lado);
      if (pide) return { que: 'remonta', s: pide };
      if (r.susto > CABALLADA.avisa * 0.5 && dist({ x: en.x, y: en.y + 12 }, j) < CABALLADA.radio) return { que: 'calmar' };
    }
  }
  const hoja = hojaPara(m, arriba);
  const deLejos = tiraDeLejos(m);
  if (pelea && hoja && (arriba ? hoja === 'sable' : true)) {
    const cerca = masCerca(j, gente, arriba ? SABLAZO.alcance : HOJA[hoja].alcance, (s) => s.estado === 'fila' && vivo(s) && (b.papel !== 'heridos' || cabeza(s).contra === 'vos'));
    if (cerca) return { que: 'pegar', s: cerca };
  }
  if (arriba && pelea && hoja === 'lanza' && !deLejos) {
    // En el entrevero, siempre: apretar un instante antes no te puede bajar del caballo en el medio.
    if (r.ristre || (k.fase === 'choque' && b.lado !== null && dist(j, k.q.pos) < TU_LANZA.campo) || masCerca(j, gente, TU_LANZA.ofrece, vivo)) return { que: 'lanza' };
  }
  const tuyo = b.tuyos.find((t) => dist(t.pos, j) < VENDAR.radio);
  if (tuyo && !arriba) return { que: 'tuyo', id: tuyo.id };
  if (!arriba) {
    const caido = masCerca(j, gente, VENDAR.radio, (s) => s.estado === 'caido' && !s.atendido);
    if (caido) return { que: 'vendar', s: caido };
    const listo = masCerca(j, gente, VENDAR.radio, (s) => s.estado === 'caido' && s.atendido);
    if (listo) return { que: 'cargar', s: listo };
  }
  if (deLejos && pelea && b.papel !== 'heridos') {
    const arma = armaEnMano(m) as DeTiro;
    const s = arma === 'trabuco' ? m.armas.cargado : cuantasTira(m, arma) > 0;
    const blanco = s ? masCerca(j, gente, alcanceDe(arma), vivo) : null;
    if (blanco || r.sosten?.clave === 'tiro') return { que: 'tiro', s: blanco };
  }
  if (tiene(m, 'boleadoras') && pelea && !deLejos && (!tiene(m, 'lanza') || armaEnMano(m) === 'boleadoras')) {
    // A pie, el caballo propio al lado va primero.
    const suyo = !arriba && m.caballos.some((c) => c.dueno === 'mio' && dist(c.pos, j) <= CABALLO.montar);
    const s = suyo ? null : masCerca(j, gente, BOLAS.max, (q) => vivo(q) && montaSoldado(ps[q.n]!, q));
    if (s || r.sosten?.clave === 'bolas') return { que: 'bolas', blanco: s ? { pos: s.pos, jinete: s } : null };
  }
  const rendido = masCerca(j, gente, RADIO.hablar, (s) => s.estado === 'rendido' && !s.atendido && b.lado !== ps[s.n]!.lado);
  if (rendido) return { que: 'ver', vista: 'rendido', s: rendido };
  if (k.fase === 'despues') {
    const c = m.caballos.find((q) => esSuelto(q) && dist(q.pos, j) <= CABALLO.montar);
    if (c && !arriba) return { que: 'riendas', c };
    const muerto = arriba ? null : masCerca(j, gente, VENDAR.radio, (s) => s.estado === 'muerto' && !s.atendido);
    if (muerto) return { que: 'despojo', s: muerto };
  }
  if (k.fase !== 'choque' && k.fase !== 'desbande') {
    const voz = masCerca(j, gente, RADIO.hablar, (s) => s.estado === 'fila' && ps[s.n]!.voz !== undefined);
    if (voz) return { que: 'ver', vista: ps[voz.n]!.voz === 'oficial' ? 'oficial' : 'voz', s: voz };
  } else {
    const jefe = masCerca(j, gente, RADIO.hablar, (s) => s.estado === 'fila' && ps[s.n]!.clase === 'oficial' && b.papel === null);
    if (jefe) return { que: 'ver', vista: 'oficial', s: jefe };
  }
  return puedeCargar(m) ? { que: 'recargar' } : null;
}

/** 0 a 1: con cuánto llega la lanza según cómo venís. */
export const fuerza = (m: Mundo): number => Math.max(0, Math.min(1, (rato(m).vel - TU_LANZA.desde) / (TU_LANZA.entera - TU_LANZA.desde)));
const gesta = (rotulo: string, avance: number | null = null): AccionCampana => ({ tipo: 'gesta', de: 'guerra', rotulo, avance });
const enSosten = (m: Mundo, clave: string, total: number): number | null => { const s = rato(m).sosten; return s?.clave === clave ? Math.min(1, s.t / total) : null; };

const GOLPE: Record<Hoja, string> = { lanza: 'Tirar un lanzazo', sable: 'Tirar un sablazo', caronero: 'Tirar una puñalada', facon: 'Tirar una puñalada' };
export function accionEnCampo(m: Mundo): AccionCampana | null {
  const v = campoVivo(m);
  const q = v && queHay(m, v.b, v.k);
  if (!v || !q) return null;
  const { b, k } = v;
  switch (q.que) {
    case 'manos': return gesta('Levantar las manos');
    case 'atajar': return gesta('Atajar con el poncho');
    case 'dejar': return gesta(junto(m, k) ? 'Subirlo a la carreta' : 'Dejarlo acá');
    case 'pegar': return gesta(GOLPE[hojaPara(m, aCaballo(m)) ?? 'facon'], cabeza(q.s).abierto > 0 ? 1 : null);
    case 'espantar': return gesta('Revolear el poncho');
    case 'remonta': return gesta('Darle un caballo');
    case 'calmar': return gesta('Hablarles a los caballos', 1 - rato(m).susto / 100);
    case 'lanza': return gesta(rato(m).vel < TU_LANZA.desde ? 'Lanzazo corto' : 'Bajar la lanza', fuerza(m));
    case 'tuyo': return gesta(`Levantar a ${nombreDeCompanero(q.id)}`, enSosten(m, `tuyo:${q.id}`, VENDAR.segundos));
    case 'vendar': return gesta(ladoDe(k, q.s) === b.lado || b.lado === null ? 'Vendarlo y darle agua' : 'Vendar al de enfrente', enSosten(m, `vendar:${q.s.n}`, VENDAR.segundos));
    case 'cargar': return gesta('Llevarlo a la rastra');
    case 'riendas': return gesta('Agarrar las riendas');
    case 'bolas': return accionBolas(m, q.blanco ?? null);
    case 'tiro': return accionTiro(m, q.s && { pos: q.s.pos, soldado: q.s });
    case 'recargar': return accionCargar(m);
    case 'despojo': return gesta('Levantarle el arma');
    case 'ver': return { tipo: 'verCampana', de: 'guerra', vista: q.vista, dato: String(q.s.n), rotulo: q.vista === 'oficial' ? 'Hablar con el oficial' : q.vista === 'rendido' ? 'Encarar al rendido' : 'Hablar' };
  }
}
const junto = (m: Mundo, k: Momento): boolean => ([0, 1] as const).some((l) => dist(carreta(k.q, l), m.jugador.pos) < VENDAR.carreta);

/** Mantener apretado hasta terminar. true: las manos están ocupadas. */
function sostener(m: Mundo, clave: string, total: number, aprieta: boolean, nueva: boolean, dt: number, luego: () => void): boolean {
  const r = rato(m);
  if (r.sosten?.clave !== clave) { if (!nueva) return false; r.sosten = { clave, t: 0 }; }
  if (!aprieta) { r.sosten = null; return false; }
  r.sosten!.t += dt;
  if (r.sosten!.t < total) return true;
  r.sosten = null;
  luego();
  return true;
}

/** Con la lanza baja: lo que quede adelante y cerca de la punta. */
function lancear(m: Mundo, b: EnCurso, k: Momento, nueva: boolean): void {
  const r = rato(m);
  if (r.cd > 0) return;
  const j = m.jugador.pos;
  const sirve = (s: Soldado): boolean => enPie(s) && enemigo(b, k, s) && s.n !== b.carga;
  if (r.vel < TU_LANZA.desde) {
    // Parado, la lanza es un palo largo.
    const s = nueva ? masCerca(j, b.gente, TU_LANZA.alcanceCorto, sirve) : null;
    if (nueva) r.cd = TU_LANZA.cada;
    if (s) golpear(m, k, s, TU_LANZA.corto);
    return;
  }
  const s = masCerca(j, b.gente, TU_LANZA.largo + 6, (q) => {
    if (!sirve(q)) return false;
    const dx = q.pos.x - j.x;
    const dy = q.pos.y - j.y;
    const adelante = dx * r.dir.x + dy * r.dir.y;
    return adelante > -4 && adelante < TU_LANZA.largo && Math.abs(dy * r.dir.x - dx * r.dir.y) < TU_LANZA.ancho;
  });
  if (!s) return;
  r.cd = TU_LANZA.cada;
  golpear(m, k, s, TU_LANZA.saca + TU_LANZA.porFuerza * fuerza(m));
}

export function gestarEnCampo(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  const v = campoVivo(m);
  const q = v && queHay(m, v.b, v.k);
  if (!v || !q) return false;
  const { b, k } = v;
  const r = rato(m);
  const aprieta = orden.accion === true;
  r.ristre = q.que === 'lanza' && aprieta;
  switch (q.que) {
    case 'bolas': {
      const pego = gestarBolas(m, q.blanco ?? null, aprieta, nueva, dt);
      if (pego?.jinete) { hacer(m, k, 'derribos'); cartel(m, 'Se le trabaron las manos al caballo. Está en el suelo.'); }
      return false;
    }
    case 'tiro': {
      const saca = gestarTiro(m, q.s && { pos: q.s.pos, soldado: q.s }, aprieta, nueva, dt);
      if (saca === null || !q.s) return false;
      const hacia = { ...q.s.pos };
      // La perdigonada se abre: agarra a los de al lado.
      const mas = armaEnMano(m) === 'trabuco' ? b.gente.filter((s) => s !== q.s && enPie(s) && s.n !== b.carga && enemigo(b, k, s) && enAbanico(m.jugador.pos, hacia, s.pos)).slice(0, TRABUCO.mas) : [];
      golpear(m, k, q.s, saca);
      for (const s of mas) golpear(m, k, s, saca / 2);
      return false;
    }
    case 'recargar': return gestarCargar(m, aprieta, nueva, dt);
    case 'lanza': if (aprieta) lancear(m, b, k, nueva); return false;
    case 'vendar': return sostener(m, `vendar:${q.s.n}`, VENDAR.segundos, aprieta, nueva, dt, () => vendar(m, b, k, q.s));
    case 'tuyo': return sostener(m, `tuyo:${q.id}`, VENDAR.segundos, aprieta, nueva, dt, () => {
      const t = b.tuyos.find((c) => c.id === q.id);
      if (t) t.cargado = true;
      cartel(m, `${loDe(q.id) === 'la' ? 'La' : 'Lo'} llevás a la rastra. A la carreta, o lejos.`);
    });
    case 'calmar':
      if (!aprieta) return false;
      if (r.susto > 0 && (r.susto = Math.max(0, r.susto - CABALLADA.calma * dt)) <= CABALLADA.avisa * 0.5) { r.susto = 0; r.avisoManada = false; hacer(m, k, 'calma'); cartel(m, 'Bajan las orejas. Por ahora.'); }
      return true;
    default: break;
  }
  if (!nueva) return false;
  switch (q.que) {
    case 'manos': if (b.lado !== null) caerPreso(m, k, b.lado); return true;
    case 'atajar': atajar(m, q.s); avisar(m, { tipo: 'golpe', donde: { ...m.jugador.pos } }); aprendeVos(m, 'pelea', 0.2); return true;
    case 'pegar':
      if (r.cd > 0) return false;
      if (aCaballo(m)) { r.cd = SABLAZO.cada; golpear(m, k, q.s, SABLAZO.saca + SABLAZO.porFuerza * fuerza(m)); return false; }
      r.cd = TU_FACON.cada;
      golpear(m, k, q.s, HOJA[hojaPara(m, false) ?? 'facon'].saca);
      return true;
    case 'despojo': despojar(m, k, q.s); return true;
    case 'dejar': dejar(m, b, k); return true;
    case 'cargar': b.carga = q.s.n; cartel(m, 'Pesa más de lo que parece. A la carreta.'); return true;
    case 'espantar':
      for (const s of q.van) Object.assign(cabeza(s), { modo: 'vuelve', espera: 6, contra: null });
      r.roban = 0;
      avisar(m, { tipo: 'relincho', donde: { ...m.jugador.pos } });
      hacer(m, k, 'espanto');
      cartel(m, 'Les espantaste los caballos. Se vuelven con las manos vacías.');
      return true;
    case 'remonta':
      q.s.aPie = false;
      Object.assign(cabeza(q.s), { modo: 'vuelve', espera: 1 });
      hacer(m, k, 'remonta');
      cartel(m, '«Este no es el mío.» Se fue igual, al galope.');
      return true;
    case 'riendas': agarrar(m, b, q.c); return true;
    default: return false;
  }
}

/** Lo que llevaba el muerto. El fusil lo junta la tropa; las cargas, el que llega primero. */
function despojar(m: Mundo, k: Momento, s: Soldado): void {
  const { arma } = puestosDe(k.q)[s.n]!;
  if (arma === 'nada') { s.atendido = true; cartel(m, 'No llevaba nada. Ni las botas.'); return; }
  const [articulo, cantidad]: [Articulo, number] = arma === 'fusil' ? ['polvora', DESPOJO.cargas] : [arma === 'facon' && azar(m) < DESPOJO.caronero ? 'caronero' : arma, 1];
  if (!dar(m, articulo, cantidad)) { cartel(m, 'No entra más en la bolsa.'); return; }
  s.atendido = true;
  avisar(m, { tipo: 'consiguio', articulo, cantidad });
}
function vendar(m: Mundo, b: EnCurso, k: Momento, s: Soldado): void {
  const lado = ladoDe(k, s);
  s.atendido = true;
  hacer(m, k, 'vendas');
  const suyo = k.q.lados[lado];
  // Al de enfrente también se le nota, del otro lado.
  if (suyo !== 'ingles' && lado !== b.lado && b.hizo.vendas <= 6) tratarBando(m, suyo, 1);
  cartel(m, lado === b.lado || b.lado === null ? '«Agua», dice. Después dice un nombre.' : 'Te mira la cinta, y después toma igual.');
}
function dejar(m: Mundo, b: EnCurso, k: Momento): void {
  const enCarreta = junto(m, k);
  const t = b.tuyos.find((c) => c.cargado);
  if (t) { if (enCarreta) salvarTuyo(m, t); else t.cargado = false; return; }
  const s = b.gente[b.carga];
  b.carga = -1;
  if (!s) return;
  s.pos = { x: m.jugador.pos.x + 8, y: m.jugador.pos.y + 4 };
  if (!enCarreta) return;
  s.estado = 'fuera';
  hacer(m, k, 'salvo');
  cartel(m, 'A la carreta. Uno menos en el suelo.');
}
function agarrar(m: Mundo, b: EnCurso, c: Caballo): void {
  if (!hayLugarParaOtro(m)) { cartel(m, 'No podés tener más caballos.'); return; }
  Object.assign(c, { id: m.serie++, dueno: 'mio', estado: 'queda', casa: { ...c.pos } });
  b.sueltos = Math.max(0, b.sueltos - 1);
  cartel(m, 'Tenía dueño esta mañana. Ahora te sigue a vos.');
}

// ---------- Pedidos del panel ----------
export function resolverRendido(m: Mundo, n: number, que: string): string | null {
  const v = campoVivo(m);
  const s = v?.b.gente[n];
  if (!v || s?.estado !== 'rendido' || s.atendido || dist(s.pos, m.jugador.pos) > RADIO.trato) return null;
  const { b, k } = v;
  const lado = ladoDe(k, s);
  const trato = (l: 0 | 1, cuanto: number): void => { const c = k.q.lados[l]; if (c !== 'ingles') tratarBando(m, c, cuanto); };
  const fama = (cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };
  if (que === 'perdonar' || que === 'soltar') {
    s.atendido = true;
    trato(lado, MERITO.perdonar.trato);
    fama(MERITO.perdonar.fama);
    hacer(m, k, 'perdono');
    if (que === 'perdonar') return 'Le hiciste una seña para que se siente con los otros. Se sentó, y se puso a llorar.';
    s.estado = 'corre';
    if (b.lado !== null) trato(b.lado, -1);
    return 'Le señalaste el monte. Corrió sin mirar para atrás. Uno de los tuyos te miró feo.';
  }
  if (que !== 'rematar') return null;
  Object.assign(s, { estado: 'muerto', vida: 0 });
  fama(MERITO.rematar.fama);
  trato(0, MERITO.rematar.trato);
  trato(1, MERITO.rematar.trato);
  hacer(m, k, 'remato');
  for (const c of m.companeros) if (c.hace === 'sigue') c.lealtad = Math.max(0, c.lealtad - 4);
  return 'Tenía las manos levantadas. Lo vieron los dos lados, y nadie dijo nada.';
}
