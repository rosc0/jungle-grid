import { FROG, FROG_HOP, MACAW, MACAW_FLAP, drawSprite } from './sprites';

/** How strongly each part of the scene is reacting, from 0 (still) to 1 (just hit). */
export interface Energy {
  kick: number;
  snare: number;
  hat: number;
  crash: number;
}

interface Firefly {
  x: number;
  y: number;
  /** Fireflies take turns: each hat lights one group */
  group: number;
}

export interface Jungle {
  width: number;
  height: number;
  backdrop: HTMLCanvasElement;
  foliage: HTMLCanvasElement;
  fireflies: Firefly[];
}

export const FIREFLY_GROUPS = 3;

const SKY = ['#1d5f66', '#2f8077', '#6ba27a', '#c7b56b', '#ffb02e', '#ff8a4c'];
const SUN = '#fff0b8';
const FAR_TREES = '#2c7560';
const MID_TREES = '#1d5c4c';
/** Same as the page background, so the undergrowth runs straight into the app. */
const FOLIAGE = '#124138';
const FOLIAGE_EDGE = '#2a6d52';

/** How far the undergrowth can bounce; it's drawn this much deeper to hide the gap. */
const BOUNCE = 2;

/** Repeatable "random" numbers, so the jungle is the same on every visit. */
const createRandom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const createLayer = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext('2d')! };
};

const drawSky = (context: CanvasRenderingContext2D, width: number, height: number) => {
  const bandHeight = height / SKY.length;
  for (let y = 0; y < height; y++) {
    const position = y / bandHeight;
    const band = Math.min(SKY.length - 1, Math.floor(position));
    context.fillStyle = SKY[band];
    context.fillRect(0, y, width, 1);

    // Blend into the next band with a checkerboard.
    const next = SKY[band + 1];
    const progress = position - band;
    if (!next || progress < 0.5) continue;
    context.fillStyle = next;
    const spacing = progress < 0.75 ? 4 : 2;
    for (let x = (y * (spacing / 2)) % spacing; x < width; x += spacing) {
      context.fillRect(x, y, 1, 1);
    }
  }
};

const drawCircle = (
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number
) => {
  for (let y = -radius; y <= radius; y++) {
    const half = Math.round(Math.sqrt(radius * radius - y * y));
    context.fillRect(centerX - half, centerY + y, half * 2, 1);
  }
};

/** A row of round treetops with trunks, filled down to the bottom. */
const drawTrees = (
  context: CanvasRenderingContext2D,
  random: () => number,
  { width, height, top, size, color }: { width: number; height: number; top: number; size: number; color: string }
) => {
  context.fillStyle = color;
  for (let x = -size; x < width + size; x += Math.round(size * (1 + random() * 0.7))) {
    const radius = Math.round(size * (0.6 + random() * 0.5));
    const y = Math.round(top + random() * size);
    drawCircle(context, x, y, radius);
    drawCircle(context, x + Math.round(radius * 0.8), y + 3, Math.round(radius * 0.7));
    context.fillRect(x, y, 2, height);
    // A vine or two
    context.fillRect(x + radius - 2, y, 1, radius + Math.round(random() * 8));
  }
  context.fillRect(0, Math.round(top + size), width, height);
};

/** A palm leaf: a drooping stem with leaflets hanging off it. */
const drawFrond = (
  context: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  reach: number,
  direction: 1 | -1
) => {
  const lift = reach * 0.55;
  for (let i = 0; i <= reach; i++) {
    const t = i / reach;
    const x = startX + direction * i;
    const y = Math.round(startY - Math.sin(t * Math.PI * 0.75) * lift);
    const leaflet = Math.round(Math.sin(t * Math.PI) * reach * 0.3);
    context.fillStyle = FOLIAGE;
    context.fillRect(x, y, 1, i % 3 === 2 ? 1 : leaflet + 1);
    context.fillStyle = FOLIAGE_EDGE;
    context.fillRect(x, y, 1, 1);
  }
};

/** Draw the parts that don't change, once per size. */
export const createJungle = (width: number, height: number): Jungle => {
  const random = createRandom(1994);

  const { canvas: backdrop, context } = createLayer(width, height);
  drawSky(context, width, height);
  context.fillStyle = SUN;
  drawCircle(context, Math.round(width * 0.62), Math.round(height * 0.52), Math.round(height * 0.24));
  context.fillStyle = FAR_TREES;
  context.fillRect(0, Math.round(height * 0.58), width, height);
  drawTrees(context, random, { width, height, top: height * 0.55, size: 7, color: FAR_TREES });
  drawTrees(context, random, { width, height, top: height * 0.68, size: 9, color: MID_TREES });

  const { canvas: foliage, context: front } = createLayer(width, height + BOUNCE);
  for (let x = 0; x < width + 20; x += 13 + Math.round(random() * 9)) {
    const reach = 10 + Math.round(random() * 8);
    drawFrond(front, x, height - 1, reach, 1);
    drawFrond(front, x, height - 1, reach, -1);
  }
  front.fillStyle = FOLIAGE;
  front.fillRect(0, height - 3, width, 3 + BOUNCE);

  const fireflies = Array.from({ length: Math.round(width / 9) }, (_, i) => ({
    x: Math.round(random() * width),
    y: Math.round(height * (0.35 + random() * 0.45)),
    group: i % FIREFLY_GROUPS,
  }));

  return { width, height, backdrop, foliage, fireflies };
};

/** Draw one frame. */
export const drawJungle = (
  context: CanvasRenderingContext2D,
  { width, height, backdrop, foliage, fireflies }: Jungle,
  energy: Energy,
  litGroup: number
) => {
  context.drawImage(backdrop, 0, 0);

  // Crash: a ring spreads out from the sun.
  if (energy.crash > 0.02) {
    const radius = Math.round(height * (0.28 + (1 - energy.crash) * 0.5));
    context.fillStyle = SUN;
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 16) {
      const size = energy.crash > 0.5 ? 2 : 1;
      context.fillRect(
        Math.round(width * 0.62 + Math.cos(angle) * radius),
        Math.round(height * 0.52 + Math.sin(angle) * radius),
        size,
        size
      );
    }
  }

  // Snare: the macaw flaps. Its branch reaches in from the right edge.
  const branchY = Math.round(height * 0.62);
  const birdX = Math.round(width * 0.86);
  context.fillStyle = FOLIAGE;
  context.fillRect(birdX - 5, branchY, width, 2);
  context.fillRect(birdX + 14, branchY - 3, 2, 3);
  context.fillRect(birdX + 15, branchY - 5, 5, 2);
  if (energy.snare > 0.35) drawSprite(context, MACAW_FLAP, birdX, branchY - 15);
  else drawSprite(context, MACAW, birdX, branchY - 13);

  // Kick: the frog hops and the undergrowth bounces.
  const hop = energy.kick > 0.3;
  const frogX = Math.round(width * 0.47);
  context.drawImage(foliage, 0, Math.round(energy.kick * -BOUNCE));
  drawSprite(context, hop ? FROG_HOP : FROG, frogX, height - 12 - Math.round(energy.kick * 7));

  // Hats: fireflies light up.
  for (const { x, y, group } of fireflies) {
    const isLit = group === litGroup && energy.hat > 0.15;
    context.fillStyle = isLit ? '#fdff9e' : '#a9cdb4';
    const size = isLit ? 2 : 1;
    context.fillRect(x, y, size, size);
  }
};
