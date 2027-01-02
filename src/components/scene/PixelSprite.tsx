import { spritePaths } from './sprites';
import type { Sprite } from './sprites';

/** A sprite as a picture that scales with its container. */
const PixelSprite = ({ sprite, className }: { sprite: Sprite; className?: string }) => (
  <svg
    className={className}
    viewBox={`0 0 ${sprite[0].length} ${sprite.length}`}
    shapeRendering='crispEdges'
    aria-hidden
  >
    {spritePaths(sprite).map(([color, path]) => (
      <path key={color} d={path} fill={color} />
    ))}
  </svg>
);

export default PixelSprite;
