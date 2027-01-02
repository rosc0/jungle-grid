/** Pixel sprites: one character per pixel, coloured by COLORS. Dots are see-through. */
const COLORS: Record<string, string> = {
  R: '#e8384f',
  r: '#b3243f',
  Y: '#ffc53d',
  B: '#2f8fe0',
  b: '#1f62b0',
  W: '#f6f3d7',
  K: '#0a2620',
  G: '#8ed04b',
  g: '#4f9a3c',
  L: '#dff0a0',
  O: '#ff8a4c',
  N: '#96633f',
  n: '#68422c',
  T: '#ecc192',
  C: '#63a552',
  c: '#3f7a3c',
  P: '#f4ab3d',
  p: '#c67a22',
  V: '#b99bff',
  v: '#7e5fd0',
  S: '#fff0b8',
  F: '#fdff9e',
};

export type Sprite = string[];

export const MACAW: Sprite = [
  '....RRRR....',
  '..WWRRRRR...',
  '.KWKWRRRRR..',
  'KKWWWRRRRR..',
  'KK.RRRRRRRr.',
  'K..RRRRYYRr.',
  '...RRRYYYYr.',
  '...RRRYBBBr.',
  '...RRRBBBBb.',
  '....RRBBBBb.',
  '....RRRBBBb.',
  '.....RRBBBb.',
  '.....KK.RBb.',
  '........Rrb.',
  '........Rrb.',
  '.........Rr.',
  '.........Rr.',
  '..........r.',
];

/** Wings up, for the snare. */
export const MACAW_FLAP: Sprite = [
  '........bBb....',
  '.......bBBBb...',
  '......YBBBBb...',
  '....RRYYBBBb...',
  '..WWRRRYYBBb...',
  '.KWKWRRRYYBb...',
  'KKWWWRRRRYb....',
  'KK.RRRRRRr.....',
  'K..RRRRRRr.....',
  '...RRRRRRr.....',
  '....RRRRRr.....',
  '....RRRRRr.....',
  '.....RRRRr.....',
  '.....KK.Rr.....',
  '........Rrb....',
  '.........Rb....',
  '.........Rr....',
  '..........r....',
];

export const FROG: Sprite = [
  '..GGG....GGG..',
  '.GWKGG..GGKWG.',
  '.GWKGGGGGGKWG.',
  '.GGGGGGGGGGGG.',
  'GGGGGGGGGGGGGG',
  'GgggggggggggGG',
  'GGLLLLLLLLLLGG',
  '.GGLLLLLLLLGG.',
  'gGGGLLLLLLGGGg',
  'OOO.OO..OO.OOO',
];

/** Legs out, for the kick. */
export const FROG_HOP: Sprite = [
  '..GGG....GGG..',
  '.GWKGG..GGKWG.',
  '.GWKGGGGGGKWG.',
  '.GGGGGGGGGGGG.',
  'GGgKKKKKKKKgGG',
  'GGGgRRRRRRgGGG',
  '.GGLLLLLLLLGG.',
  '..GGLLLLLLGG..',
  '.gGg......gGg.',
  '.gg........gg.',
  'OO..........OO',
];

/** Hangs by its tail. */
export const MONKEY: Sprite = [
  '......n.......',
  '......n.......',
  '.....nn.......',
  '.....n........',
  '.....nNNNN....',
  '....NNNNNNN...',
  '.n.NNNTTNNN.n.',
  '.nnNNTTTTNNnn.',
  '..n.NNTTNN.n..',
  '....NNNNNN....',
  '.TTNTTTTTTNTT.',
  '.TTNTKTTKTNTT.',
  '...NTTTTTTN...',
  '...NTTKKTTN...',
  '....NTTTTN....',
  '.....NNNN.....',
];

/** Arms out and shouting, for the snare. */
export const MONKEY_CHEER: Sprite = [
  '......n.......',
  '......n.......',
  '.....nn.......',
  '.....n........',
  '.....nNNNN....',
  'T...NNNNNNN..T',
  '.n.NNNTTNNN.n.',
  '..nNNTTTTNNn..',
  '....NNTTNN....',
  '....NNNNNN....',
  '.TTNTTTTTTNTT.',
  '.TTNTKTTKTNTT.',
  '...NTKKKKTN...',
  '...NTKRRKTN...',
  '....NTKKTN....',
  '.....NNNN.....',
];

export const CROC: Sprite = [
  '..CCC...............',
  '.CWKCC........CC....',
  '.CCCCCCCCCCCCCCCCC..',
  'CCCCCCCCCCCCCCCCCCC.',
  'CCcWcWcWcWcWcWcWcWc.',
  'CCCCCCCCCCCCCCCCCC..',
  '.ccccccccccccccc....',
];

/** Jaws wide open, for the bass. */
export const CROC_SNAP: Sprite = [
  '............CCC.....',
  '.........CCCCCCCC...',
  '..CCC..CCCCCCCCCCC..',
  '.CWKCCCCCCcWcWcWcc..',
  '.CCCCCCCcWcc........',
  'CCCCCCCcRRr.........',
  'CCCCCCCRRRRRr.......',
  'CCCCCCCcWcWcWcWcWc..',
  '.CCCCCCCCCCCCCCCCC..',
  '..cccccccccccccc....',
];

export const JAGUAR: Sprite = [
  '.PP........PP.',
  '.PpP......PpP.',
  '.PPPPPPPPPPPP.',
  '..PPKPPPPKPP..',
  '.PPPPPKKPPPPP.',
  '.PLKPPPPPPLKP.',
  '.PLKPPPPPPLKP.',
  '.KPPPWWWWPPPK.',
  '.PPPWWKKWWPPP.',
  '..KPWWWWWWPK..',
  '...PPWKKWPP...',
  '....PPPPPP....',
];

/** Only on the pads. The scene draws its own. */
export const FIREFLY: Sprite = [
  '...W....W...',
  '..WWW..WWW..',
  '..WWWKKWWW..',
  '...WWKKWW...',
  '....KKKK....',
  '....FFFF....',
  '...FFFFFF...',
  '...FFFFFF...',
  '....FFFF....',
  '.....FF.....',
];

export const BUTTERFLY: Sprite = [
  '...K......K...',
  '....K....K....',
  '.VVV.K..K.VVV.',
  'VVVVV.KK.VVVVV',
  'VVWVVVKKVVVWVV',
  'VVVVVVKKVVVVVV',
  '.VVVVVKKVVVVV.',
  '..vvvvKKvvvv..',
  '.vvvvvKKvvvvv.',
  '.vvYvv..vvYvv.',
  '..vvv....vvv..',
];

/** Mid-flap, seen from the side. */
export const BUTTERFLY_CLOSED: Sprite = [
  '....K....K....',
  '.....K..K.....',
  '...VV.KK.VV...',
  '...VVVKKVVV...',
  '...VWVKKVWV...',
  '...VVVKKVVV...',
  '....VVKKVV....',
  '....vvKKvv....',
  '....vvKKvv....',
  '....vYvvYv....',
  '.....v..v.....',
];

export const SUN_FACE: Sprite = [
  '......S......',
  '..S...S...S..',
  '...S.....S...',
  '.....SSS.....',
  '...SSSSSSS...',
  '...SKSSSKS...',
  'SS.SSSSSSS.SS',
  '...SOSSSOS...',
  '...SSKKKSS...',
  '.....SSS.....',
  '...S.....S...',
  '..S...S...S..',
  '......S......',
];

/** Each colour as one SVG path, for showing a sprite outside the scene. */
export const spritePaths = (sprite: Sprite) => {
  const paths = new Map<string, string>();
  sprite.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([^.])\1*/g)) {
      const color = COLORS[run[0]];
      paths.set(color, `${paths.get(color) ?? ''}M${x} ${y}h${run.length}v1h-${run.length}z`);
    }
  });
  return [...paths];
};

export const drawSprite = (
  context: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number
) => {
  sprite.forEach((row, rowIndex) => {
    [...row].forEach((char, column) => {
      const color = COLORS[char];
      if (!color) return;
      context.fillStyle = color;
      context.fillRect(x + column, y + rowIndex, 1, 1);
    });
  });
};
