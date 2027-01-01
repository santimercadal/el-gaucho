/** Recorre todo lo que dice la gente, tal como está escrito, sin depender de qué partida lo saque. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { medirCharla } from '../src/escenas/charla-medidas.ts';
import { medirMesa } from '../src/escenas/mesa-medidas.ts';
import { disponer, envolver, envolverParejo } from '../src/escenas/logica.ts';
import type { Habla } from '../src/escenas/habla.ts';
import { ajustes, ponerAjustes } from '../src/plataforma/ajustes.ts';

type Texto = { archivo: string; linea: number; texto: string };

/** Los literales de un archivo, con su línea. Los huecos de una plantilla se llenan con una palabra larga. */
function literales(codigo: string): { linea: number; texto: string }[] {
  const salida: { linea: number; texto: string }[] = [];
  // Comentarios, cadenas, plantillas (con un nivel de comillas adentro) y expresiones regulares, en el orden en que aparecen.
  const re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|\$\{(?:[^{}`]|\{[^{}]*\}|`[^`]*`)*\}|[^`\\])*)`|(?<=[(=,:]\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\\n])+\//g;
  for (const q of codigo.matchAll(re)) {
    const crudo = q[1] ?? q[2] ?? q[3];
    if (crudo === undefined) continue;
    salida.push({ linea: codigo.slice(0, q.index).split('\n').length, texto: crudo.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, 'Montevideo').replace(/\\(.)/g, '$1') });
  }
  return salida;
}

const palabras = (s: string): number => s.trim().split(/\s+/).length;
const todosLos = (esta: (archivo: string) => boolean): Texto[] => readdirSync('src/sim').filter((f) => f.endsWith('.ts') && esta(f)).sort().flatMap((archivo) =>
  literales(readFileSync(`src/sim/${archivo}`, 'utf8').replace(/^import .*$/gm, '')).map((l) => ({ archivo, ...l })));

/** Archivos donde todo lo escrito lo dice alguien. */
const DE_VOCES = /^(charla.*|voces|truco-rival|conga-rival|parroquia)\.ts$/;
/** Todo literal de al menos tres palabras: frases, preguntas y avisos. */
const TODOS = todosLos((f) => DE_VOCES.test(f)).filter((l) => palabras(l.texto) >= 3);
/** En el resto de las reglas, lo que llega a la pantalla: empieza como una oración, o trae lo que alguien dijo entre comillas. */
const SUELTOS = todosLos((f) => !DE_VOCES.test(f)).filter((l) => palabras(l.texto) >= 3 && /^[«¡¿A-ZÁÉÍÓÚÑ]|«/.test(l.texto.trim()) && !/^[\w-]+:/.test(l.texto));
/** De esos, lo que se dice en voz alta. */
const DICHOS = SUELTOS.flatMap((t) => [...t.texto.matchAll(/«([^«»]+)»/g)].map((q) => ({ ...t, texto: q[1]! }))).filter((t) => palabras(t.texto) >= 3);
const donde = (t: Texto): string => `${t.archivo}:${t.linea} «${t.texto}»`;

function medidor(archivo: string): (s: string) => number {
  const anchos = new Map([...readFileSync(`public/arte/${archivo}`, 'utf8').matchAll(/<char id="(\d+)"[^>]*xadvance="(\d+)"/g)].map((q) => [Number(q[1]), Number(q[2])]));
  return (s) => [...s].reduce((n, ch) => {
    const a = anchos.get(ch.codePointAt(0)!);
    assert.ok(a !== undefined, `la fuente no tiene «${ch}» (en «${s}»)`);
    return n + a;
  }, 0);
}

test('hay textos para recorrer, ninguno vacío ni con espacios de más', () => {
  assert.ok(TODOS.length > 1000, `solo ${TODOS.length}`);
  assert.ok(SUELTOS.length > 900 && DICHOS.length > 250, `solo ${SUELTOS.length} y ${DICHOS.length}`);
  for (const t of [...TODOS, ...SUELTOS]) assert.ok(t.texto.trim() && !t.texto.trim().includes('  '), donde(t));
  for (const t of SUELTOS) assert.doesNotMatch(t.texto, /«\s*»/, donde(t));
});

test('ninguna frase la dicen dos', () => {
  const vistos = new Map<string, Texto>();
  const repetidos: string[] = [];
  // Quedan afuera las preguntas, que las hace quien juega, y las noticias, que son las mismas para cualquiera que las cuente.
  for (const t of [...TODOS, ...DICHOS].filter((q) => q.archivo !== 'charla-hechos.ts' && palabras(q.texto) >= 4 && !(/^¿[^?]*\?$/.test(q.texto) && q.texto.length <= 40))) {
    const clave = t.texto.replace(/[«»]/g, '').trim().toLowerCase();
    const antes = vistos.get(clave);
    // Dos variantes de la misma persona están escritas juntas.
    if (antes && !(antes.archivo === t.archivo && t.linea - antes.linea <= 12)) repetidos.push(`${donde(t)} = ${antes.archivo}:${antes.linea}`);
    else vistos.set(clave, t);
  }
  assert.deepEqual(repetidos, []);
});

test('todo entra en el cuadro en la pantalla más angosta con letra grande, sin cortarse', () => {
  ponerAjustes({ ...ajustes(), letra: 'grande' });
  const medir = medidor('fuente-grande.xml');
  // Un teléfono de 360 px de ancho, a la mitad; y el mismo acostado.
  for (const [an, al] of [[180, 390], [390, 180]] as const) {
    for (const t of [...TODOS, ...DICHOS]) {
      const h: Habla = { clave: 'a', nombre: 'Doña María del Carmen Rodríguez', oficio: 'Lavandera', vinculo: 'No te conoce', cara: {} as Habla['cara'], edad: 'mozo', voz: 'voz1' as Habla['voz'], gesto: 'normal' as Habla['gesto'], dicho: t.texto, avisos: [], respuestas: [], acciones: [], salida: { id: 'chau', rotulo: 'Chau' }, pos: null };
      const pedida = { an, al, fila: 22, medir, pagina: 0, parte: 0, minimo: 0, pista: '', cerrar: true };
      const primera = medirCharla(h, pedida);
      const visto: string[] = [];
      for (let parte = 0; parte < primera.partes; parte++) {
        const m = medirCharla(h, { ...pedida, parte });
        assert.ok(m.base.caja.y >= 0 && m.retrato.y >= 0, donde(t));
        for (const r of m.dicho) {
          assert.ok(r.x + medir(r.texto) <= m.base.caja.x + m.base.caja.an, `se sale de la caja: ${donde(t)}`);
          assert.ok(r.y + 10 <= m.base.caja.y + m.base.caja.al, `se corta abajo: ${donde(t)}`);
          visto.push(r.texto);
        }
      }
      assert.equal(visto.join(' ').replace(/\s+/g, ''), t.texto.replace(/\s+/g, ''), `se pierde texto: ${donde(t)}`);
    }
    // Las preguntas, en dos renglones como mucho.
    for (const t of TODOS.filter((q) => /^¿[^.!]*\?$/.test(q.texto) && q.texto.length <= 40)) assert.ok(envolver(t.texto, an / (an < 360 ? 1 : 2) - 30, medir).length <= 2, donde(t));
  }
  ponerAjustes({ ...ajustes(), letra: 'normal' });
});

test('los carteles entran en la pantalla más angosta con letra grande, y la fuente tiene todas las letras', () => {
  ponerAjustes({ ...ajustes(), letra: 'grande' });
  const medir = medidor('fuente-grande.xml');
  for (const [an, al] of [[180, 390], [390, 180]] as const) {
    const ancho = disponer(an, al, 2, true).carteles.an - 12;
    for (const t of SUELTOS) {
      const r = envolverParejo(t.texto, ancho, medir);
      for (const q of r) assert.ok(medir(q) <= ancho, `se sale: ${donde(t)}`);
      // Al lado del juego, no encima: con un cartel solo, menos de la mitad del alto.
      assert.ok(r.length * 14 + 8 <= al / 2, `${r.length} renglones: ${donde(t)}`);
    }
  }
  ponerAjustes({ ...ajustes(), letra: 'normal' });
});

test('en la mesa, lo que se canta entra entero en los tres renglones del globo', () => {
  ponerAjustes({ ...ajustes(), letra: 'grande' });
  const medir = medidor('fuente-grande.xml');
  for (const [archivo, juego] of [['truco-rival.ts', 'truco'], ['conga-rival.ts', 'conga'], ['taba.ts', 'taba']] as const) {
    const dicen = todosLos((f) => f === archivo).filter((l) => /[.!?]$/.test(l.texto));
    assert.ok(dicen.length >= 15, archivo);
    for (const [an, al] of [[180, 390], [390, 180]] as const) {
      const ancho = Math.min(170, medirMesa(an, al, juego, 2).globo.an - 12);
      for (const t of dicen) assert.ok(envolver(t.texto, ancho, medir).length <= 3, donde(t));
    }
  }
  ponerAjustes({ ...ajustes(), letra: 'normal' });
});
