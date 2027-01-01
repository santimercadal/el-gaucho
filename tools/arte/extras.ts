/** Cuadros planos del atlas: ropa colgada, artículos, íconos, signos y efectos. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { ARTICULOS, type Articulo } from '../../src/sim/tipos.ts';
import { COSAS } from './cosas.ts';
import { DEL_PAIS } from './pais.ts';
import { ETAPA5, ITEMS5 } from './etapa5.ts';
import { ITEMS9 } from './etapa9.ts';
import { itemTenaza } from './tenaza.ts';
import { parte, type Pt } from './objetos.ts';

export type Extra = { nombre: string; dibujar: () => Lienzo };

function lienzo(an: number, al: number, fn: (l: Lienzo) => void): () => Lienzo {
  return () => {
    const l = new Lienzo(an, al);
    fn(l);
    return l;
  };
}

/** Dibujo chico escrito fila por fila, con su contorno. Los patrones dejan 1 px libre alrededor. */
function patron(filas: string[], col: Record<string, number>, linea: number | null = P.linea): () => Lienzo {
  return lienzo(filas[0]!.length, filas.length, (l) => {
    filas.forEach((f, y) => {
      for (let x = 0; x < f.length; x++) {
        const k = f[x]!;
        if (k === '.') continue;
        const q = col[k];
        if (q === undefined) throw new Error(`Letra sin color: ${k}`);
        l.punto(x, y, q);
      }
    });
    if (linea !== null) l.contorno(linea);
  });
}

// ───────────────────────── Ropa colgada, en grises para teñir ─────────────────────────

const GRIS = { G: P.gris, L: P.grisLuz, S: P.grisSombra };
const COLGADA: Record<string, string[]> = {
  sombrero: [
    '................', '................', '.......SS.......', '.......SS.......', '.....LLGGGG.....', '....LLGGGGGG....', '....LGGGGGGG....', '....LGGGGGGS....',
    '....SSSSSSSS....', '..LLGGGGGGGGGG..', '.LLGGGGGGGGGGGS.', '.GGGGGGGGGGGGSS.', '..SSSSSSSSSSSS..', '................', '................', '................',
    '................', '................', '................', '................',
  ],
  torso: [
    '................', '.......SS.......', '.....LLSSGG.....', '....LLGGGGGG....', '...LLGGGGGGSG...', '...LGGGSGGGSG...', '..LLGGSGGGGGSG..', '..LGGGSGGGSGSG..',
    '..LGGSGGGGSGSS..', '.LLGGSGGSGGSGSG.', '.LGGGSGGSGGGSSG.', '.SSSSSSSSSSSSSS.', '.LGGSGGGSGGSGSS.', '.GGGSGGGSGGSGSS.', '.GGSSGGSSGGSSSS.', '..S.S..S.S..S.S.',
    '..S.S..S.S..S.S.', '................', '................', '................',
  ],
  panuelo: [
    '................', '................', '.SSSSSSSSSSSSSS.', '.LLLGGGGGGGGGGS.', '..LLGGSGGSGGGS..', '..LGGGSGGSGGSS..', '...LGGSGGGGGS...', '...LGGGSGGGSS...',
    '....LGGSGGGS....', '....LGGGGGSS....', '.....LGGSGS.....', '......LGGS......', '......LGSS......', '.......GS.......', '................', '................',
    '................', '................', '................', '................',
  ],
  chiripa: [
    '................', '..SSSSSSSSSSSS..', '.LLLLGGGGGGGGGS.', '.LLGGGGGGGGGGSS.', '..LGGSGGGGSGGS..', '..LGGSGGGGSGGS..', '..LGGSGGGGSGGS..', '..LGSGGGGGGSGS..',
    '..LGSGGGSGGSGS..', '..LGSGGGSGGSGS..', '..LSSGGGSGGSSS..', '..LSGGGGSGGGSS..', '..LSGGGSSSGGSS..', '..LGGGGS.SGGGS..', '..LGGGS..SGGSS..', '..SSSSS..SSSSS..',
    '..S.S.S..S.S.S..', '................', '................', '................',
  ],
  botas: [
    '................', '.....SSSSSS.....', '.....S....S.....', '..LLGGS.LLGGS...', '..LGGGS.LGGGS...', '..SSSSS.SSSSS...', '..LGGGS.LGGGS...', '..LGGGS.LGGGS...',
    '..LGGGS.LGGGS...', '..LGGSS.LGGSS...', '..LGGS..LGGS....', '..LGGS..LGGS....', '..LGGS..LGGS....', '..LGGGS.LGGGS...', '..LGGGGSLGGGGS..', '..LGGGGSLGGGGS..',
    '...SSSS..SSSS...', '................', '................', '................',
  ],
};

// ───────────────────────── Bolsa: íconos de 16×16 ─────────────────────────

const COL = {
  W: P.hueso, w: P.calSombra, k: P.calHonda, M: P.madera, m: P.maderaSombra, n: P.maderaHonda, l: P.maderaLuz,
  P: P.piedraLuz, p: P.piedra, q: P.piedraSombra, J: P.paja, j: P.pajaSombra, K: P.pajaLuz, h: P.pajaHonda,
  R: P.rojo, r: P.rojoSombra, s: P.rosado, b: P.brasa, T: P.tierra, t: P.tierraSombra, U: P.tierraLuz, u: P.tierraHonda,
  G: P.hoja, g: P.hojaSombra, H: P.hojaLuz, Y: P.flor, V: P.florVioleta, A: P.agua, a: P.aguaHonda, C: P.aguaLuz, E: P.espuma,
  F: P.fuego, f: P.fuegoLuz, i: P.fuegoBlanco, O: P.linea,
};
const CARNE = [
  '................', '................', '.....XXXXXX.....', '...XXXxxxXXXX...', '..XXxZZXXXxXXX..', '..XxZZXXXXXXXX..', '.XXXXXXxZZXXXy..', '.XXXXxZZXXXXyy..',
  '.XXxZZXXXXXyyWW.', '.XXXXXXXXXyyWWW.', '..yXXXXXyyyWWw..', '..yyXXyyyy.ww...', '...yyyyy........', '................', '................', '................',
];
const CUERO = [
  '................', '..MM.......MM...', '..lMM.lMM.MMm...', '...llllMMMMMm...', '...llMMMMMMMm...', '..llMMMMMMMMMm..', '..lMMMMMMMMMMm..', '..lMMMMMMMMMMm..',
  '...lMMMMMMMMm...', '...lMMMMMMMMm...', '..lMMMMMMMMMMm..', '.lMMMMMMMMMMMMm.', '.lMMm.MMMm.mMMm.', '.MM....Mm....mm.', '.......m........', '................',
];
/** La marca de la estancia, quemada en el anca. */
function marcar(cuero: string[]): string[] {
  return cuero.map((f, y) => {
    const marca = ['.WWW.', 'W.W.W', '.WWW.', '..W..', '..WW.'][y - 5];
    return marca ? f.split('').map((k, x) => (marca[x - 6] === 'W' ? 'W' : k)).join('') : f;
  });
}
/** Estaqueado y seco: tieso, claro y con los agujeros de las estacas. */
const CUERO_SECO = [
  '................', '.TT.........TT..', '.TmT.TTT...TmT..', '..TUUUUUTTTTT...', '...UUUUTTTTTt...', '...UUTTTTTTTt...', '..UUTTTTTTTTTt..', '..UTTTTTTTTTtt..',
  '...UTTTTTTTTt...', '...UTTTTTTTTt...', '..UTTTTTTTTTTt..', '.UTTtttTtttTTtt.', '.TmT...tt...TmT.', '.tt..........tt.', '................', '................',
];
const ITEMS: Record<Articulo | 'carnePasada', () => Lienzo> = {
  ...ITEMS5, ...ITEMS9, tenaza: itemTenaza,
  // Pluma de ñandú: ancha, caída y con el cañón claro.
  pluma: patron([
    '................', '..........PpP...', '........PpPwPp..', '.......PpPwPPpq.', '......PpPwPPpqq.', '.....PpPWPPpqpq.', '.....pPwPPpqpq..', '....PpPwPpqpq...',
    '....pPWPPpqq....', '....PPwPpqp.....', '....pWPpqq......', '....pwPqq.......', '....WPq.........', '...Ww...........', '..Ww............', '................',
  ], COL),
  // La grasa en rama, atada con un tiento.
  grasa: patron([
    '................', '................', '......kww.......', '....wwWWcwk.....', '...wWWcWWWcwk...', '..wWWWWccWWcwk..', '..wWcWWWWWcWwk..', '.TTTtTTTtTTTtTt.',
    '..wWWWcWWWWcwk..', '..wcWWWWccWWwk..', '..kwWWcWWWcwkk..', '...kwwWWWcwwk...', '....kkwwwwkk....', '......kkkk......', '................', '................',
  ], { ...COL, W: P.fuegoBlanco, c: P.hueso, w: P.calSombra, k: P.calHonda }),
  // Un cuero de los chicos, estirado, con el pelo para arriba.
  cueroChico: patron([
    '................', '................', '...U.......U....', '...UT.....TU....', '....UTTTTTTt....', '...UTTlTTTTt....', '...UTlTTTlTt....', '...TTTTlTTTtt...',
    '...UTTTTTTlTt...', '...UTlTTlTTTt...', '....TTTTTTTt....', '...UTTTttTTtt...', '...Tt......tt...', '..tt........t...', '................', '................',
  ], COL),
  // Vela de baño, gorda y despareja, con el sebo chorreado.
  vela: patron([
    '................', '.......F........', '......FF........', '......FcF.......', '.....FccF.......', '......FFf.......', '.......n........', '.....WWnWk......',
    '.....WcWWk......', '.....WcWwk......', '.....WcWwkk.....', '....WWcWwWk.....', '....WWcWwWk.....', '....wWWWwwk.....', '.....kkkkk......', '................',
  ], { ...COL, W: P.hueso, c: P.fuegoBlanco, w: P.calSombra, k: P.calHonda, F: P.flor, f: P.fuego }),
  // La bolsita de cuero abierta, con la yerba asomando.
  yerba: patron([
    '................', '......GHG.......', '....GHHGHGg.....', '...GHGHHGHGgg...', '...UGgGHGgGgt...', '..UUUTTgTTTttt..', '...UUTTTTTttt...', '....UTTTTttt....',
    '...UUTTTTTttt...', '..UUTTTTTTTttt..', '..UTTTTTTTTttt..', '..UTTTTTTTtttu..', '..TTTTTTTttttu..', '...tttttttuuu...', '................', '................',
  ], COL),
  // La calabaza con su boca de plata y la bombilla.
  mate: patron([
    '................', '............PP..', '...........Pp...', '..........Pp....', '..........Pp....', '....WPgGHPpp....', '....pWPPPPpq....', '....MlMMMMmm....',
    '...MllMMMMMmm...', '..MllMMMMMMmmn..', '..MlMMMMMMMmmn..', '..MMMMMMMMmmmn..', '...MMMMMMmmmn...', '....mmmmmmnn....', '................', '................',
  ], COL),
  // De cobre, con el asa de hierro arriba y el pico para verter.
  caldera: patron([
    '................', '....qqqqqq......', '...q......q.....', '...q..PP..q.....', '...q.PPpp.q..Pp.', '....PPPPppq..pq.', '...PPWPppppqppq.', '..PPWPpppppqpq..',
    '..PWPppppppqq...', '..PPpppppppqq...', '..Ppppppppqqq...', '..ppppppppqqq...', '...pppppqqqq....', '....qqqqqqq.....', '................', '................',
  ], { ...COL, P: P.tejaLuz, p: P.teja, q: P.tejaSombra }),
  // Cuchillo grande: hoja ancha, gavilán corto y cabo de plata.
  facon: patron([
    '................', '............WWP.', '...........WPPp.', '..........WPPpq.', '.........WPPpq..', '........WPPpq...', '.......WPPpq....', '......WPPpq.....',
    '.....WPPpq......', '...YYPPpq.......', '....YYpq........', '...MmYY.........', '..Mmm..Y........', '.PMm............', '.pP.............', '................',
  ], COL),
  // Trenzado de tiento en tres vueltas, con la argolla colgando.
  lazo: lienzo(16, 16, (l) => {
    for (const [x, y] of [[1, 1], [3, 3], [5, 4]] as Pt[])
      parte(l, (t) => {
        t.elipse(x, y, 10, 9, P.tierra);
        t.elipse(x + 2, y + 2, 6, 5, 0);
        t.rect(x + 2, y + 1, 4, 1, P.tierraLuz);
        t.rect(x + 2, y + 8, 6, 1, P.tierraSombra);
      });
    parte(l, (t) => { t.rect(12, 12, 3, 3, P.piedraLuz); t.punto(13, 13, 0); });
  }),
  // Cuerno vacuno con tapa y tiento para colgarlo.
  chifle: patron([
    '................', '.mm.............', '.mmt............', '..WWmtttt.......', '...WWW....tt....', '...WWWw.....t...', '...WWWWw.....t..', '....WWWWw....t..',
    '....wWWWWww..t..', '.....wWWWWWwwt..', '......wkWWWWWk..', '........kkwWmm..', '...........kmmM.', '.............mm.', '................', '................',
  ], COL),
  carneCruda: patron(CARNE, { X: P.rojo, x: P.rosado, y: P.rojoSombra, Z: P.hueso, W: P.hueso, w: P.calSombra }),
  carneAsada: patron(CARNE, { X: P.madera, x: P.maderaLuz, y: P.maderaHonda, Z: P.fuegoLuz, W: P.hueso, w: P.calSombra }),
  // Pasada: verdosa, apagada y con moscas.
  carnePasada: patron([
    '..O..........O..', '.POP........POP.', '.....XXXXXX.....', '...XXXxxxXXXX...', '..XXxZZXXXxXXX..', '..XxZZXXXXXXXX..', '.XXXXXXxZZXXXy..', '.XXXXxZZXXXXyy..',
    '.XXxZZXXXXXyyWW.', '.XXXXXXXXXyyWWW.', '..yXXXXXyyyWWw..', '..yyXXyyyy.ww...', '...yyyyy.....O..', '............POP.', '................', '................',
  ], { X: P.secoSombra, x: P.florVioleta, y: P.pastoHondo, Z: P.seco, W: P.cal, w: P.calHonda, O: P.linea, P: P.piedraLuz }, P.linea),
  galleta: patron([
    '................', '................', '.....KKKKKK.....', '...KKKJJJJJJJ...', '..KKJJJJJJJJJJ..', '..KJJhJJJJhJJj..', '.KKJJJJJJJJJJJj.', '.KJJJJJhJJJJJJj.',
    '.KJJJJJJJJJJJjj.', '.JJJhJJJJJhJJjj.', '..JJJJJJJJJJjj..', '..jJJJJJJJjjjj..', '...jjjjjjjjjj...', '.....jjjjjj.....', '................', '................',
  ], COL),
  cuero: patron(CUERO, COL),
  cueroMarcado: patron(marcar(CUERO), { ...COL, W: P.hueso }),
  yuyos: patron([
    '................', '...H....Y...H...', '..HG..YHY..HG...', '..GH...G..HGg...', '...GH..G..GG....', '.H..G..G.HG..H..', '.GH.gG.G.Gg.HG..', '..GG.GgGgG.GG...',
    '....GggGggGg....', '......gGgg......', '.....TUUUTt.....', '......gGg.......', '.....GgGgg......', '....Gg.g.gG.....', '....g..g..g.....', '................',
  ], COL),
  hacha: patron([
    '................', '................', '..........PP....', '.........PPPp...', '........MPPPPp..', '.......lMmPPPq..', '......lMm.pPqq..', '.....lMm...qq...',
    '....lMm.........', '...lMm..........', '..lMm...........', '..lm............', '..m.............', '................', '................', '................',
  ], COL),
  // Canto de campo, partido de un lado: el filo queda claro.
  piedra: patron([
    '................', '................', '................', '......PPPP......', '....PPWWPPPp....', '...PWWPPPPPpp...', '..PWPPPPPPppp...', '..PPPPPPpppppq..',
    '..PPPpPPPppppq..', '..pPPPPppppqqq..', '..ppPPppppqqqk..', '...ppppppqqqk...', '....qqqqqqqk....', '................', '................', '................',
  ], COL),
  // Un rollo de cuerda retorcida, con la punta suelta.
  cuerda: patron([
    '................', '................', '.....KJKJKJ.....', '...KJjhjjhjJj...', '..KJjJKJKJJjhj..', '..JjJj....jJjh..', '..KjJ......Jjh..', '..JhKj....jKjh..',
    '..jKjJKJKJJjJh..', '..KhJjJjJjJhKj..', '..JjKJjhjhjKjh..', '...jhJKJKJjhK...', '....jjhjhjhjJK..', '.............jK.', '................', '................',
  ], COL),
  // Piedra encajada en la punta de un palo y atada en cruz.
  hachaPiedra: patron([
    '................', '................', '.......PPP......', '......PWPPp.....', '......PPPJpp....', '......pPJjJpp...', '.......KjMJjpq..', '......lMJjJppq..',
    '.....lMm.JpppqW.', '....lMm...ppqW..', '...lMm.....qW...', '..lMm...........', '.lMm............', '.mm.............', '................', '................',
  ], COL),
  // Palo grueso, con un nudo.
  palo: patron([
    '................', '................', '...........llm..', '..........lMMTm.', '.........lMMmm..', '........lMMm....', '.......lMMm.....', '....mmlMMm......',
    '.....mMMm.......', '....lMMm........', '...lMMm.........', '..lMMm..........', '.TUMm...........', '.tTm............', '................', '................',
  ], COL),
  // Varas finas y largas, atadas.
  vara: patron([
    '................', '.............lm.', '..........l.lm..', '.........lmlm...', '........lmlm..l.', '.......lmlm..lm.', '......lmlm..lm..', '.....UUUm..lm...',
    '.....tUUUtlm....', '....lm.tlm......', '...lm..lm.......', '..lm..lm........', '.lm..lm.........', '....lm..........', '................', '................',
  ], COL),
  lena: patron([
    '................', '................', '......lllllll...', '.....UUMMMMMMm..', '.....UtUmmmmmm..', '.....tUUnnnnnn..', '..lllhhllll.....', '.UUMMjjMMMMm....',
    '.UtUmjjmmmmm....', '.tUUlhhlllllll..', '....UUMMMMMMMMm.', '....UtUmmmmmmmm.', '....tUUnnnnnnnn.', '................', '................', '................',
  ], COL),
  paja: patron([
    '................', '................', '..K..K.K..K..K..', '...K.J.K.KJ.K...', '...JKJKJKJKJj...', '....JKJKJKJj....', '.....JKJKJj.....', '.....uUUUtu.....',
    '.....utttuu.....', '.....JKJKJj.....', '....JKJKJKJj....', '...JKJjKJjKJj...', '...JjKjJjKjJj...', '..Jj.Jj.Jj.Jj...', '................', '................',
  ], COL),
  corteza: patron([
    '................', '................', '....mMMMm.......', '...mMllMMm......', '..mMlTTMMm......', '..mMTTmMm.mMm...', '..mMTm.mm.mllMm.', '..mMTm...mMTTMm.',
    '..mMTm...mMTmMm.', '..mMTTm..mMTm...', '...mMTTm.mMTm...', '....mMMm.mMTTm..', '.....mm...mMMm..', '................', '................', '................',
  ], COL),
  cueroSeco: patron(CUERO_SECO, COL),
  cueroSecoMarcado: patron(marcar(CUERO_SECO), { ...COL, W: P.maderaHonda }),
  // Suela doblada: gruesa, con el canto a la vista.
  suela: patron([
    '................', '................', '................', '...llllllllll...', '..llMMMMMMMMMl..', '..lMMMMMMMMMMm..', '..lMMTMMMMMTMm..', '..lMMMMMMMMMMm..',
    '..mUUUUUUUUUUm..', '..mtttttttttttm.', '...lMMMMMMMMMMm.', '...lMMMMMMMMMMm.', '...mUUUUUUUUUm..', '....mmmmmmmmm...', '................', '................',
  ], COL),
  sarmiento: patron([
    '................', '.....H..........', '....HG.....M....', '.....M....Mm....', '.....mM..Mm..H..', '..M...mM.Mm.HG..', '..mM...mMm.Mm...', '...mM..uUu.m....',
    '....mM.uUMm.....', '.....mMMm.mM....', '.....Mm.mM.mM...', '....Mm...mM.m...', '...Mm.....mM....', '..Mm.......m....', '................', '................',
  ], COL),
  damajuana: patron([
    '................', '.......ll.......', '.......Gg.......', '.......Gg.......', '......HGGg......', '....GHHGGGGg....', '...GHHGGGGGGg...', '...GHGGGGGGGg...',
    '...hhhhhhhhhh...', '...KJjJJjJJjj...', '...JjJJjJJjJj...', '...KJjJJjJJjh...', '....JjJJjJjh....', '.....hhhhhh.....', '................', '................',
  ], COL),
  // La montura criolla: cojinillo de oveja sobre los bastos, mandil colorado, cincha y estribo.
  recado: patron([
    '................', '................', '...ll...........', '..lMMm......ll..', '..lMMWWWWWWlMMm.', '..WWWWWwWWWWMMm.', '.WWwWWWWWWwWWWw.', '.wWWWwWWwWWWWww.',
    '.RRwwkRRwwkwwRr.', '.RRRRRtmRRRRRRr.', '..rrrrtmrrrrrr..', '..MMm.tm...MMm..', '......Pp........', '.....P..q.......', '.....PPPq.......', '................',
  ], COL),
  // La maleta: un saco de cuero con la tapa cosida, la hebilla y el tiento para cruzársela.
  maleta: patron([
    '................', '......mmmm......', '....mm....mm....', '...m........m...', '..m..........m..', '..llllllllllll..', '.lMMMMMMMMMMMMm.', '.lMMMMMMMMMMMMm.',
    '.lmMMMMMMMMMMmm.', '.lMmmMMMMMMmmMm.', '.lMMMmmmmmmMMMm.', '.lMMMMMYYMMMMMm.', '.mMMMMMMMMMMMMm.', '..mmmmmmmmmmmm..', '................', '................',
  ], COL),
  // Las alforjas: dos bolsas de cuero unidas por la faja que va sobre el recado.
  alforjas: patron([
    '................', '................', '.....llllll.....', '....lMMMMMMm....', '...lMm....mMm...', '..llMm....mMll..', '.llllll..llllll.', '.lMMMMm..lMMMMm.',
    '.mmmmmm..mmmmmm.', '.lMMYMm..lMYMMm.', '.lMMMMm..lMMMMm.', '.lTTTTm..lTTTTm.', '.mMMMMm..mMMMMm.', '..mmmm....mmmm..', '................', '................',
  ], COL),
  // Collar de oro con una piedra colorada.
  alhaja: patron([
    '................', '................', '....YY....YY....', '...Y..Y..Y..f...', '...f...YY...f...', '...Y........f...', '....f......f....', '.....Y....f.....',
    '......fYYf......', '......YRRf......', '.....YRsRRf.....', '......RRRr......', '.......Rr.......', '................', '................', '................',
  ], COL),
};

// ───────────────────────── Estado: íconos de 9×9, sobre fondo oscuro ─────────────────────────

const CHICOS: Record<string, () => Lienzo> = {
  // Un real de plata, con su cruz.
  plata: patron(['.........', '..WPPPp..', '.WPPqPPp.', '.PPPqPpp.', '.PqqqqqP.', '.PPPqPpp.', '.PPpqppq.', '..ppppq..', '.........'], COL),
  comida: patron(['.........', '..lll....', '.llMMM...', '.lMMMM...', '.MMMMm...', '..Mmmm...', '.....WW..', '......WW.', '.........'], COL),
  agua: patron(['.........', '....C....', '...CCA...', '..CEAAA..', '..CEAAA..', '..CAAAA..', '..AAAAa..', '...Aaa...', '.........'], COL),
  sueno: patron(['.........', '...iii...', '..ii.....', '.iif.....', '.iif.....', '.iiff..f.', '..iffffi.', '...ffff..', '.........'], COL),
  calor: patron(['.........', '....F....', '...FF....', '...FFF.F.', '.F.FfFFF.', '.FFffiFF.', '.FFfiifF.', '..Ffiff..', '.........'], COL),
  salud: patron(['.........', '..RR.RR..', '.RsRRRRR.', '.RsRRRRr.', '.RRRRRrr.', '..RRRrr..', '...Rrr...', '....r....', '.........'], COL),
  veneno: patron(['.........', '..VVVVV..', '.VVVVVVV.', '.V..V..V.', '.V..V..V.', '.VVV.VVV.', '..VVVVV..', '..V.V.V..', '.........'], COL),
  sangrado: patron(['.........', '..R......', '.RR......', '.RsR..R..', '.RRR..R..', '..r..RsR.', '.....RRR.', '......r..', '.........'], COL),
  empacho: patron(['.........', '..HHHHH..', '.HHHHHHH.', '.HOHHHOH.', '.HHHHHHH.', '.HHOHOHH.', '.HOHOHOH.', '..HHHHH..', '.........'], COL),
  enfriado: patron(['.........', '.E..E..E.', '..E.E.E..', '...CCC...', '.EECECEE.', '...CCC...', '..E.E.E..', '.E..E..E.', '.........'], COL),
  borracho: patron(['.........', '..Y...Y..', '.........', '....gG...', '...VVVV..', '..VsVVVV.', '..VVVVVa.', '...aaaa..', '.........'], COL),
  bolsa: patron([
    '................', '......uuuu......', '.....u....u.....', '.....u....u.....', '....tTTTTTTt....', '...UTTTTTTTTt...', '..UUTTTTTTTTTt..', '..UttttttttttT..',
    '..UTTTTYYTTTTt..', '.UUTTTTYYTTTTTt.', '.UTTTTTTTTTTTTt.', '.UTTTTTTTTTTTtt.', '.TTTTTTTTTTTttt.', '..tTTTTTTTTttt..', '...tttttttttt...', '................',
  ], COL),
  // Mano abierta para agarrar.
  mano: patron([
    '................', '.......WW.......', '....WW.Ww.WW....', '....Ww.Ww.Ww....', '....Ww.Ww.Ww.WW.', '....Ww.Ww.Ww.Ww.', '....Ww.Ww.Ww.Ww.', '....WWWWWWWWWWw.',
    '.WW.WWWWWWWWWWw.', '.WWWWWWWWWWWWww.', '..wWWWWWWWWWWw..', '...wWWWWWWWWww..', '....wWWWWWWww...', '.....wWWWWWw....', '.....wwwwwww....', '................',
  ], COL),
  // Alguien en cuclillas, de costado.
  agachado: patron([
    '................', '................', '.........WWW....', '........WWWWW...', '........WWWWW...', '.........WWw....', '......WWWWw.....', '.....WWWWWWWWW..',
    '....WWWWWw..ww..', '....WWWWw.......', '....WWWWWWWW....', '....wWWwwWWw....', '.....WWw.WWw....', '...wwWWw.WWWW...', '................', '................',
  ], COL),
};

// ───────────────────────── Signos y efectos ─────────────────────────

const EFECTOS: Record<string, () => Lienzo> = {
  'signo-duda': patron(['...........', '...iiiii...', '..iiffffi..', '..ff...ff..', '.......ff..', '......ff...', '.....ff....', '....ff.....', '....ff.....', '...........', '....ff.....', '....ff.....', '...........'], COL),
  'signo-alerta': patron(['...........', '....sRR....', '...sRRRr...', '...sRRRr...', '...sRRRr...', '....RRr....', '....RRr....', '....RRr....', '...........', '....sR.....', '...sRRr....', '....Rr.....', '...........'].map((f, y) => (y > 8 ? '.' + f.slice(0, -1) : f)), COL),
  'signo-mira': patron(['.............', '......R......', '......R......', '...RRRRRRR...', '...R.....R...', '...R.....R...', '.RRR..R..RRR.', '...R.....R...', '...R.....R...', '...RRRRRRR...', '......R......', '......R......', '.............'], COL),
  'signo-nota': patron(['.........', '....ii...', '....iffi.', '....i..f.', '....i....', '..iii....', '.ifff....', '..ff.....', '.........'], COL),
  gota: patron(['...', '.E.', '.E.', '.C.', '.C.', '.A.', '.A.', '...'], COL, null),
  salpica: patron(['.........', '.E.....E.', '...E.E...', '.C.....C.', '..CCCCC..', '.........'], COL, null),
  humo: patron(['............', '.....PPP....', '....PPPPp...', '.PP.PPPpp...', '.PPPpPPp.PP.', '.PPppppPPPPp', '..ppPPPPppp.', '..PPPPPpppq.', '.PPPPppqpq..', '.pPppq..qq..', '..qqq.......', '............'].map((f) => f.slice(0, 11) + '.'), COL, P.piedraSombra),
  fogonazo: patron([
    '................', '.......f........', '..F....f...F....', '...f..ff..f.....', '....ffffffff....', '....ffiiiiff.f..', '..fffiiWWiiffff.', '.ffiiiWWWWiiiF..',
    '...ffiiWWiifff..', '....ffiiiifff...', '...fffffffff....', '..ff..ff...ff...', '..F...f.....F...', '......F.........', '................', '................',
  ], COL, P.brasa),
};

// ───────────────────────── Monedas ─────────────────────────

/** Acostada sobre la mesa: la cara, un punto de luz y el canto abajo. Se apilan de a dos píxeles. */
const moneda = (luz: string, cara: string, media: string, canto: string) => patron([
  '.............', `...${luz.repeat(5)}${cara.repeat(2)}...`, `..${luz}${cara.repeat(2)}${media.repeat(3)}${cara.repeat(3)}..`, `.${luz}${cara.repeat(2)}${media}${luz}${media.repeat(2)}${cara.repeat(3)}${media}.`,
  `.${cara.repeat(3)}${media.repeat(4)}${cara.repeat(2)}${media.repeat(2)}.`, `.${canto}${cara.repeat(7)}${media}${canto.repeat(2)}.`, `..${canto.repeat(2)}${media.repeat(5)}${canto.repeat(2)}..`, `....${canto.repeat(5)}....`, '.............',
], COL);
/** Lo que se hace en el telar y con la suela: en la bolsa va como ropa, y acá se ve qué es. */
const PRENDAS_HECHAS: Record<string, () => Lienzo> = {
  'item-panuelo': patron([
    '................', '................', '................', '.RR..........Rr.', '.sRRRRRRRRRRRRr.', '..sRRRRRRRRRRr..', '..RRWRRRWRRRWr..', '...RRRRRRRRRr...',
    '....RRWRRRWr....', '....sRRRRRRr....', '.....RRWRRr.....', '......RRRr......', '.......Rr.......', '................', '................', '................',
  ], COL),
  'item-poncho': patron([
    '................', '................', '..R.R.R.R.R.r...', '..sRWRRRRRRWRr..', '..sRWRRRRRRWRr..', '..RRWRRRRRRWRr..', '..RRWRROORRWRr..', '..RRWRROORRWRr..',
    '..RRWRROORRWRr..', '..RRWRRRRRRWRr..', '..RRWRRRRRrWrr..', '..RRWRRRRrrWrr..', '..RRwRRRrrrwrr..', '..R.R.R.R.r.r...', '................', '................',
  ], COL),
  'item-botas': patron([
    '................', '................', '..lMMMm.lMMMm...', '..lMMMm.lMMMm...', '..lMMmm.lMMmm...', '...lMMm..lMMm...', '...lMMm..lMMm...', '...lMMm..lMMm...',
    '...lMMm..lMMm...', '...lMMMm.lMMMm..', '...lMMMMmlMMMMm.', '...MMMMmmMMMMmm.', '...tttttttttttt.', '................', '................', '................',
  ], COL),
};
// ───────────────────────── La plata y la deuda de la pantalla ─────────────────────────

/** Un montoncito de monedas: cada pila es [moneda, x, y de la de abajo, cuántas]. Las de atrás se escriben primero. */
const pila = (pilas: [string, number, number, number][]): () => Lienzo => lienzo(21, 18, (l) => {
  for (const [cual, x, y, n] of pilas) {
    const m = MONEDAS[cual]!();
    for (let i = 0; i < n; i++) l.pegar(m, x, y - i * 2);
  }
});
/** El montón según la plata: nada, unos reales, pesos fuertes, muchos pesos, una onza y onzas apiladas. */
const MONTONES: Record<string, () => Lienzo> = {
  // La bolsita de cuero, aplastada y con el tiento flojo.
  'plata-0': patron([
    '.....................', '.....................', '.....................', '.....................', '.....................',
    '........l.MM.........', '.........lMm.........', '........TTTTT........', '.........lMm.........', '......lllMMMMm.......', '....llMMMMMMMMMMm....', '...lMMMMMmmMMMMMMm...', '...mMMMMMMMMMMMMMm...',
    '....mmmmmmmmmmmmm....', '.....................', '.....................', '.....................', '.....................',
  ], COL),
  'plata-1': pila([['moneda-real', 2, 8, 2], ['moneda-real', 10, 11, 1]]),
  'plata-2': pila([['moneda-peso', 1, 8, 2], ['moneda-real', 11, 11, 1]]),
  'plata-3': pila([['moneda-peso', 0, 8, 4], ['moneda-peso', 8, 9, 2]]),
  'plata-4': pila([['moneda-onza', 0, 8, 3], ['moneda-peso', 8, 9, 3]]),
  'plata-5': pila([['moneda-onza', 0, 8, 5], ['moneda-onza', 8, 7, 4], ['moneda-peso', 4, 9, 1]]),
};
/** La libreta del pulpero: tapa de cuero, hoja con palitos y la cinta colorada. */
const DEUDA = patron([
  '.............', '..mMMMMMMMm..', '..mWWWWWWWm..', '..mOWOWOWRm..', '..mOWOWORWm..', '..mOWORROWm..', '..mORRWOWOm..', '..mRWOWOWOm..',
  '..mWWWWWWWm..', '..mWOOOOwWm..', '..mmmRRmmmm..', '......Rr.....', '.............',
], COL);
const MONEDAS: Record<string, () => Lienzo> = {
  'moneda-onza': moneda('i', 'Y', 'J', 'j'), 'moneda-peso': moneda('W', 'P', 'p', 'q'),
  'moneda-real': patron(['.........', '..WWPPP..', '.WPPpPPp.', '.PPppPpp.', '.qPPPppq.', '..qqqqq..', '.........'], COL),
  // El montoncito de la bolsa: plata, y una onza que asoma.
  'item-plata': patron([
    '................', '................', '......WPPPp.....', '.....WPPpPPp....', '.....qPPPPpq....', '.....WqqqqqP....', '.....qPPPPpq....', '.....WqqqqqPii..',
    '..WPPqPPPPpqYJ..', '.WPPpPqqqqqYJYj.', '.qPPPPpqYYYYYJj.', '.Wqqqqqqjjjjjj..', '.qPPPPpq........', '..qqqqq.........', '................', '................',
  ], COL),
};

export const EXTRAS: Extra[] = [
  ...Object.entries({ ...MONEDAS, ...PRENDAS_HECHAS, ...MONTONES, 'icono-deuda': DEUDA }).map(([nombre, dibujar]) => ({ nombre, dibujar })),
  ...DEL_PAIS,
  ...ETAPA5,
  ...COSAS,
  ...Object.entries(COLGADA).map(([k, f]) => ({ nombre: `cuelga-${k}`, dibujar: patron(f, GRIS) })),
  ...[...ARTICULOS, 'carnePasada' as const].map((a) => ({ nombre: `item-${a}`, dibujar: ITEMS[a] })),
  ...Object.entries(CHICOS).map(([k, dibujar]) => ({ nombre: `icono-${k}`, dibujar })),
  ...Object.entries(EFECTOS).map(([nombre, dibujar]) => ({ nombre, dibujar })),
];
