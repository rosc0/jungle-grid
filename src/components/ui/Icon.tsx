/** Pixel icons on a 12 x 12 grid. Use multiples of 12 for the size to keep them crisp. */
const PATHS = {
  play: 'M3 1h1v1h2v1h2v1h1v1h2v2H9v1H8v1H6v1H4v1H3z',
  stop: 'M2 2h8v8H2z',
  undo: 'M4 1h1v2h4v1h1v1h1v4h-1v1H9v1H4V9h4V8h1V6H8V5H5v2H4V6H3V5H2V4H1V3h1V2h2z',
  redo: 'M8 1H7v2H3v1H2v1H1v4h1v1h1v1h5V9H4V8H3V6h1V5h3v2h1V6h1V5h1V4h1V3h-1V2H8z',
  tune: 'M2 1h2v3h1v2H4v5H2V6H1V4h1zM8 1h2v5h1v2h-1v3H8V8H7V6h1z',
  close: 'M1 2h1V1h1v1h1v1h1v1h2V3h1V2h1V1h1v1h1v1h-1v1H9v1H8v2h1v1h1v1h1v1h-1v1H9v-1H8V9H7V8H5v1H4v1H3v1H2v-1H1V9h1V8h1V7h1V5H3V4H2V3H1z',
  plus: 'M5 1h2v4h4v2H7v4H5V7H1V5h4z',
  minus: 'M1 5h10v2H1z',
} as const;

export type IconName = keyof typeof PATHS;

const Icon = ({ name, size = 24 }: { name: IconName; size?: number }) => (
  <svg width={size} height={size} viewBox='0 0 12 12' shapeRendering='crispEdges' aria-hidden>
    <path d={PATHS[name]} fill='currentColor' fillRule='evenodd' />
  </svg>
);

export default Icon;
