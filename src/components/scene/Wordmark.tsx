/** "Jungle Grid", drawn in pixels so it's built from the same blocks as everything else. */
const LETTERS: Record<string, string[]> = {
  J: ['...##', '...##', '...##', '##.##', '#####', '.###.'],
  U: ['##.##', '##.##', '##.##', '##.##', '#####', '.###.'],
  N: ['##..##', '###.##', '######', '##.###', '##..##', '##..##'],
  G: ['.####', '##...', '##.##', '##.##', '#####', '.####'],
  L: ['##...', '##...', '##...', '##...', '#####', '#####'],
  E: ['#####', '##...', '####.', '##...', '#####', '#####'],
  R: ['####.', '##.##', '##.##', '####.', '##.##', '##.##'],
  I: ['##', '##', '##', '##', '##', '##'],
  D: ['####.', '##.##', '##.##', '##.##', '##.##', '####.'],
};
const ROWS = 6;
const SPACE_WIDTH = 3;

const buildPath = (text: string) => {
  let x = 0;
  let path = '';
  for (const char of text) {
    const letter = LETTERS[char];
    letter?.forEach((row, y) => {
      for (const run of row.matchAll(/#+/g)) {
        path += `M${x + run.index} ${y}h${run[0].length}v1h-${run[0].length}z`;
      }
    });
    x += letter ? letter[0].length + 1 : SPACE_WIDTH;
  }
  return { path, width: x - 1 };
};

const { path, width } = buildPath('JUNGLE GRID');

const Wordmark = ({ className }: { className?: string }) => (
  <h1 className={className} aria-label='Jungle Grid'>
    <svg viewBox={`0 0 ${width + 1} ${ROWS + 1}`} shapeRendering='crispEdges' aria-hidden>
      <path d={path} transform='translate(1 1)' fill='#0a2620' />
      <path d={path} fill='#f6f3d7' />
    </svg>
  </h1>
);

export default Wordmark;
