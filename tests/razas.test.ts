import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dibujarAnimal } from '../src/arte/iso/animales.ts';
import { desdeCharlaRazas, eligeRazas } from '../src/escenas/elegir-razas.ts';
import { botonesRazas } from '../src/escenas/paneles-razas.ts';
import { armar } from '../src/escenas/paneles.ts';
import { minutoDelMes } from '../src/sim/campanas.ts';
import { carnear } from '../src/sim/ganado.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { VACAS_INICIALES } from '../src/sim/mapa.ts';
import { pedir } from '../src/sim/mundo.ts';
import { TOPES } from '../src/sim/numeros.ts';
import { CRIA, DESCORNE, PRECIO_SERVICIO, PRECIO_TORITO } from '../src/sim/numeros-razas.ts';
import { anioDeRaza, cuadroVaca, parteMestiza, razaDeZona, torosEn, valorPorRaza } from '../src/sim/razas-zona.ts';
import { accionRazas, amparada, correrRazas, descornables, heredarRazas, moverRazas, servibles, servicioPorDescuido, tiempoDuro, utileriaRazas, validarRazas } from '../src/sim/razas.ts';
import { SITIOS, esInglesa, nombreSitio } from '../src/sim/sitios.ts';
import { MINUTOS_DIA, mes } from '../src/sim/tiempo.ts';
import { FINAS, RAZAS } from '../src/sim/tipos-razas.ts';
import type { Forastero, Mundo, Vaca } from '../src/sim/tipos.ts';
import { contesta, entra } from './paneles-util.ts';
import { correr, despejar, nuevo, poner } from './util.ts';

const hora = (anio: number, m: number, h = 10): number => minutoDelMes(mes(anio, m)) + h * 60;
const ESTANCIAS = SITIOS.filter((s) => s.clase === 'estancia');
const LITORAL = ESTANCIAS.reduce((a, b) => (anioDeRaza(b.pos) < anioDeRaza(a.pos) ? b : a));
const ADENTRO = ESTANCIAS.reduce((a, b) => (anioDeRaza(b.pos) > anioDeRaza(a.pos) ? b : a));

function en(anio: number, m = 4, semilla = 1): Mundo {
  const w = nuevo(semilla);
  w.minuto = hora(anio, m);
  w.razas.dia = Math.floor(w.minuto / MINUTOS_DIA);
  despejar(w);
  return w;
}
/** Una vaca del pago, con tu marca. */
function mia(m: Mundo, i = 0, mas: Partial<Vaca> = {}): Vaca {
  m.marca ??= Array<number>(11).fill(5);
  return Object.assign(m.vacas[i]!, { mia: true, conDueno: false, estado: 'suelta', casa: { ...m.vacas[i]!.pos }, ...mas });
}
function ante(m: Mundo, sitio = LITORAL): Forastero {
  poner(m, sitio.pos);
  const g: Forastero = { quien: `${sitio.id}:0`, sitio: sitio.id, oficio: 'puestero', nombre: 'Alguien', aspecto: m.aspecto, pos: { x: m.jugador.pos.x + 10, y: m.jugador.pos.y }, mirada: { vista: 'frente', espejo: false, paso: 0 } };
  m.gente = [g];
  m.jugador.plata = 500;
  return g;
}
const pide = (m: Mundo, que: string, dato: string | number): boolean => pedir(m, { tipo: 'campana', de: 'razas', que, dato });
const pasar = (m: Mundo, minutos: number): void => { const antes = m.minuto; m.minuto += minutos; correrRazas(m, antes); };

test('antes de 1860 no hay raza nueva, ni hereford antes de 1865; adentro llega más tarde', () => {
  for (const s of ESTANCIAS) {
    for (const anio of [1797, 1830, 1859]) assert.deepEqual(torosEn(s.pos, anio), []);
    assert.ok(!torosEn(s.pos, 1864).includes('hereford'));
    assert.ok(anioDeRaza(s.pos) >= 1860 && anioDeRaza(s.pos) <= 1872);
    assert.equal(torosEn(s.pos, 1880).length, 3);
  }
  assert.ok(anioDeRaza(LITORAL.pos) < anioDeRaza(ADENTRO.pos));
  const m = en(1840);
  const g = ante(m);
  assert.deepEqual(botonesRazas(m, g.quien), []);
  assert.equal(pide(m, 'servicio:durham', g.quien), false);
});

test('mestizas: de 2 a 5 % en 1880, 10 % en 1900, salvo donde los ingleses', () => {
  let ingleses = 0;
  for (const s of ESTANCIAS) {
    const [en80, en00] = [parteMestiza(s.pos, 1880), parteMestiza(s.pos, 1900)];
    if (esInglesa(s, 1880)) { ingleses++; assert.ok(en80 > 0.3 && en00 <= 0.6); assert.notEqual(nombreSitio(s, 1880), nombreSitio(s, 1850)); continue; }
    assert.ok(en80 >= 0.02 && en80 <= 0.05, `${s.id}: ${en80}`);
    assert.ok(Math.abs(en00 - 0.1) < 1e-9 && parteMestiza(s.pos, 1870) <= en80 && parteMestiza(s.pos, 1890) < en00);
  }
  assert.equal(ingleses, 4);
});

test('el ganado de las zonas se mestiza con los años, siempre igual, y la criolla no desaparece', () => {
  const cuantas = (anio: number): number => {
    let n = 0;
    for (let bx = 0; bx < 40; bx++) for (let k = 0; k < 6; k++) {
      const raza = razaDeZona(bx, 7, k, LITORAL.pos, anio);
      assert.equal(raza, razaDeZona(bx, 7, k, LITORAL.pos, anio));
      if (raza) { n++; assert.ok(raza.startsWith('mestiza-')); }
      if (anio < 1865) assert.notEqual(raza, 'mestiza-hereford');
    }
    return n;
  };
  assert.equal(cuantas(1859), 0);
  assert.ok(cuantas(1864) > 0);
  assert.ok(cuantas(1880) > cuantas(1864));
  assert.ok(cuantas(1900) < 200, 'quedan criollas');
});

test('el servicio se paga, la ternera nace a los nueve meses, crece, y la segunda cruza queda pura', () => {
  const m = en(1875);
  const g = ante(m);
  assert.equal(pide(m, 'servicio:durham', g.quien), false, 'sin marca');
  const madre = mia(m, 0, { variante: 1 });
  assert.ok(pide(m, 'servicio:durham', g.quien));
  assert.equal(m.jugador.plata, 500 - PRECIO_SERVICIO);
  assert.equal(pide(m, 'servicio:durham', g.quien), false, 'ya está preñada');
  const antes = m.vacas.length;
  pasar(m, CRIA.prenez - MINUTOS_DIA);
  assert.equal(m.vacas.length, antes);
  pasar(m, MINUTOS_DIA);
  const hija = m.vacas.at(-1)!;
  assert.equal(hija.raza, 'mestiza-durham');
  assert.ok(hija.mia && hija.ternera !== undefined && !hija.mocha);
  assert.ok(!servibles(m).includes(hija), 'de ternera no se sirve');
  pasar(m, CRIA.ternera);
  assert.equal(hija.ternera, undefined);
  madre.mia = false;
  assert.ok(pide(m, 'servicio:durham', g.quien) || (ante(m), pide(m, 'servicio:durham', g.quien)));
  pasar(m, CRIA.prenez);
  assert.equal(m.vacas.at(-1)!.raza, 'durham');
});

test('el torito cuesta, queda en el rodeo y sirve solo; y se respeta el tope de vacas', () => {
  const m = en(1875);
  const g = ante(m);
  mia(m, 0);
  assert.ok(pide(m, 'torito:angus', g.quien));
  assert.equal(m.jugador.plata, 500 - PRECIO_TORITO);
  const toro = m.vacas.find((v) => v.id === m.razas.torito)!;
  assert.equal(toro.raza, 'angus');
  assert.equal(pide(m, 'torito:angus', g.quien), false);
  pasar(m, CRIA.torito);
  assert.equal(m.razas.crias.length, 1);
  for (let i = 0; i < 400; i++) {
    for (const v of m.vacas) if (v.id !== toro.id) Object.assign(v, { mia: true, casa: toro.casa });
    pasar(m, MINUTOS_DIA);
    assert.ok(m.vacas.length <= TOPES.vacas);
    assert.ok(m.vacas.filter((v) => v.id >= 1000).length <= TOPES.vacas - VACAS_INICIALES.length);
  }
});

test('la portera abierta: antes de 1860 no pasa nada; después, a veces', () => {
  const viejo = en(1850);
  mia(viejo);
  for (let i = 0; i < 50; i++) assert.equal(servicioPorDescuido(viejo, viejo.vacas[0]!.pos), false);
  const m = en(1885);
  mia(m);
  assert.ok(Array.from({ length: 50 }, () => servicioPorDescuido(m, m.vacas[0]!.pos)).some(Boolean));
  assert.equal(m.razas.crias.length, 1);
});

test('la fina vale más, también en carne; la flaca no', () => {
  const m = en(1875);
  const v = mia(m);
  assert.equal(valorPorRaza(v, 1880), 1);
  assert.ok(valorPorRaza({ ...v, raza: 'mestiza-angus' }, 1889) <= 1.1, 'hasta 1890 casi igual que la criolla');
  assert.ok(valorPorRaza({ ...v, raza: 'mestiza-angus' }, 1890) > 1.3);
  assert.ok(valorPorRaza({ ...v, raza: 'hereford' }, 1880) > valorPorRaza({ ...v, raza: 'mestiza-hereford' }, 1880));
  assert.equal(valorPorRaza({ ...v, raza: 'hereford', flaca: true }, 1880), 1);
  const carne = (mas: Partial<Vaca>): number => {
    const w = en(1875);
    w.jugador.bolsa = [];
    carnear(w, mia(w, 0, mas));
    return w.jugador.bolsa.find((b) => b.articulo === 'carneCruda')!.cantidad;
  };
  assert.ok(carne({ raza: 'durham' }) > carne({}));
});

test('en la seca la fina sin aguada enflaquece y puede morir; la criolla no', () => {
  const m = en(1880, 1);
  let anio = 1880;
  while (tiempoDuro(m) !== 'seca') m.minuto = hora(++anio, 1);
  const lejos = VACAS_INICIALES.map((_q, i) => i).find((i) => !amparada(m, mia(m, i)))!;
  assert.ok(lejos !== undefined);
  const fina = mia(m, lejos, { raza: 'durham' });
  const criolla = mia(m, (lejos + 1) % VACAS_INICIALES.length);
  m.razas.dia = 0;
  correrRazas(m, m.minuto);
  assert.equal(fina.flaca, true);
  assert.equal(criolla.flaca, undefined);
  for (let i = 0; i < 80 && fina.estado !== 'muerta'; i++) { m.razas.dia = 0; correrRazas(m, m.minuto); }
  assert.equal(fina.estado, 'muerta');
  assert.equal(criolla.estado, 'suelta');
  // Con corral al lado se salva.
  const otra = mia(m, lejos, { raza: 'angus', estado: 'suelta' });
  m.obras.push({ id: 1, clase: 'corral', pos: { ...otra.casa! }, avance: 1 } as Mundo['obras'][number]);
  for (let i = 0; i < 40; i++) { m.razas.dia = 0; correrRazas(m, m.minuto); }
  assert.ok(!otra.flaca && otra.estado === 'suelta');
});

function yerra(m: Mundo): void {
  m.faena = { clase: 'yerra', pos: { x: 500, y: 500 } } as Mundo['faena'];
  moverRazas(m, 0.05);
  m.faena = null;
  moverRazas(m, 0.05);
}

test('descornar: desde 1881, junto al hierro de la yerra, con ternera tuya y sin que nadie obligue', () => {
  for (const anio of [1797, 1880]) {
    const m = en(anio);
    mia(m, 0, { ternera: m.minuto });
    yerra(m);
    poner(m, { x: 370, y: 504 });
    assert.equal(accionRazas(m), null, `${anio}`);
    assert.equal(pide(m, 'descornar', m.vacas[0]!.id), false);
    assert.equal(m.vacas[0]!.mocha, undefined);
  }
  const m = en(DESCORNE.anio);
  const v = mia(m, 0, { ternera: m.minuto });
  mia(m, 1);
  mia(m, 2, { ternera: m.minuto, raza: 'angus' });
  assert.deepEqual(descornables(m), [v]);
  yerra(m);
  poner(m, { x: m.razas.brasero!.x, y: m.razas.brasero!.y });
  assert.equal(accionRazas(m)?.tipo, 'verCampana');
  assert.equal(utileriaRazas(m)[0]!.cuadro, 'brasero-yerra');
  const e = { tipo: 'campana' as const, de: 'razas' as const, vista: 'descorne', mensaje: '' };
  entra(armar(m, e));
  contesta(m, e);
  const antes = m.minuto;
  assert.ok(pide(m, 'descornar', v.id));
  assert.equal(v.mocha, true);
  assert.ok(m.minuto >= antes + DESCORNE.minutos);
  assert.equal(accionRazas(m), null, 'no queda ninguna');
});

test('el rumor de las vacas inglesas se cumple, y lo recuerda la familia', () => {
  const m = en(1822);
  m.sabidos.push('paisano-vacas');
  moverRazas(m, 0.05);
  assert.equal(m.razas.oyo?.nombre, m.nombre);
  m.sabidos = [];
  m.minuto = hora(1875, 4);
  heredarRazas(m, true);
  poner(m, m.vacas[0]!.pos);
  moverRazas(m, 0.05);
  assert.equal(m.razas.contado, false, 'sin vaca gorda a la vista no hay qué decir');
  m.vacas[0]!.raza = 'mestiza-durham';
  const dicho = correr(m, 0.1).map((a) => (a.tipo === 'cartel' ? a.texto : '')).join(' ');
  assert.match(dicho, /Yo dije que las iban a traer\. Nadie me creyó\./);
  assert.equal(m.razas.contado, true);
  const viejo = en(1800);
  viejo.sabidos.push('paisano-vacas');
  moverRazas(viejo, 0.05);
  assert.equal(viejo.razas.oyo, null, 'en 1800 todavía no se dice');
});

test('el guardado va y vuelve; lo roto se descarta', () => {
  const m = en(1885);
  const g = ante(m);
  mia(m, 0, { mocha: true, raza: 'mestiza-hereford' });
  mia(m, 1);
  assert.ok(pide(m, 'torito:hereford', g.quien));
  assert.ok(pide(m, 'servicio:durham', g.quien));
  m.razas.oyo = { id: 0, nombre: 'Cruz' };
  m.razas.brasero = { x: 500, y: 500, hasta: m.minuto + 30 };
  const v = deTexto(aTexto(m)!)!;
  assert.deepEqual(v.razas, m.razas);
  assert.equal(v.vacas[0]!.raza, 'mestiza-hereford');
  assert.equal(v.vacas[0]!.mocha, true);
  assert.equal(v.vacas.find((q) => q.id === m.razas.torito)!.raza, 'hereford');
  assert.equal(v.vacas[1]!.raza, undefined);

  const roto = JSON.parse(aTexto(m)!) as Record<string, unknown>;
  const mundo = (roto.mundo ?? roto) as { vacas: Record<string, unknown>[] };
  Object.assign(mundo.vacas[0]!, { raza: 'cebu', mocha: 'si', ternera: -5, flaca: 1 });
  const w = deTexto(JSON.stringify(roto))!;
  assert.ok(!('raza' in w.vacas[0]!) && !('mocha' in w.vacas[0]!) && !('ternera' in w.vacas[0]!) && !('flaca' in w.vacas[0]!));
  for (const basura of [null, 3, 'x', [], { razas: { crias: [{ madre: 9999, toro: 'cebu', nace: 'ya' }, null], torito: 1, oyo: { id: 'a' }, brasero: { x: 'a' }, contado: 'si', dia: -1, sirve: 1e99 } }]) {
    validarRazas(basura, w);
    assert.deepEqual(w.razas, { version: 1, crias: [], torito: null, sirve: 0, oyo: null, contado: false, brasero: null, dia: 0 });
  }
});

test('todos los nombres de cuadro posibles tienen dibujo: los vivos se arman, los huesos están en el atlas', () => {
  const atlas = (JSON.parse(readFileSync(new URL('../public/arte/objetos.json', import.meta.url), 'utf8')) as { frames: Record<string, unknown> }).frames;
  const hechos = new Map<string, boolean>();
  const hay = (n: string): boolean => hechos.get(n) ?? hechos.set(n, Boolean(atlas[n] ?? dibujarAnimal(n, 0))).get(n)!;
  for (const raza of [undefined, ...RAZAS])
    for (const variante of [0, 1, 2])
      for (const estado of ['suelta', 'enlazada', 'asustada', 'muerta', 'osamenta'] as const)
        for (const paso of [0, 1, 2] as const)
          for (const mocha of [false, true])
            for (const ternera of [false, true])
              for (const id of [-7, -2, 3, 1004]) {
                const nombre = cuadroVaca({ id, variante, paso, estado, ...(raza ? { raza } : {}), ...(mocha ? { mocha: true as const } : {}), ...(ternera ? { ternera: 0 } : {}) });
                assert.ok(hay(nombre), nombre);
              }
});

test('el panel de los toros entra en pantalla y todos sus botones contestan', () => {
  const m = en(1885);
  const g = ante(m);
  mia(m);
  assert.equal(botonesRazas(m, g.quien)[0]!.id, 'razas-toros');
  const r = desdeCharlaRazas(m, g.quien, 'razas-toros');
  assert.ok(r?.a === 'panel');
  const e = r.estado as Extract<typeof r.estado, { tipo: 'campana' }>;
  for (const mensaje of ['', '«El peón le lleva el toro. En nueve meses me cuenta.»']) entra(armar(m, { ...e, mensaje }));
  assert.equal(armar(m, e).lista.length, FINAS.length * 2);
  contesta(m, e);
  assert.ok(eligeRazas(m, e, 'volver'));
});
