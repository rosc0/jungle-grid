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
