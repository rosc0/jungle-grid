import { noise } from '../../lib/random';
import { BUTTERFLY, BUTTERFLY_CLOSED, CROC, CROC_SNAP, FROG, FROG_HOP, JAGUAR, MACAW, MACAW_FLAP, MONKEY, MONKEY_CHEER, drawSprite } from './sprites';

/** How strongly each part of the scene is reacting, from 0 (still) to 1 (just hit). */
export interface Energy {
  kick: number;
  snare: number;
  hat: number;
  crash: number;
  bass: number;
  keys: number;
}

/** The animals that come and go */
export type Visitor = 'croc' | 'butterfly' | 'monkey' | 'jaguar';

export const VISITORS: Visitor[] = ['croc', 'butterfly', 'monkey', 'jaguar'];

export interface Frame {
  energy: Energy;
  litGroup: number;
  rain: number;
  /** How far into view each visitor is, from 0 to 1 */
  visitors: Record<Visitor, number>;
  /** In milliseconds. Only moves while the beat plays. */
  time: number;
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
  isNight: boolean;
  backdrop: HTMLCanvasElement;
  foliage: HTMLCanvasElement;
  fireflies: Firefly[];
}

export const FIREFLY_GROUPS = 3;

const DAY = {
  sky: ['#1d5f66', '#2f8077', '#6ba27a', '#c7b56b', '#ffb02e', '#ff8a4c'],
  sun: '#fff0b8',
  farTrees: '#2c7560',
  midTrees: '#1d5c4c',
};
const NIGHT = {
  sky: ['#10152e', '#171f42', '#232e5c', '#374078', '#5b4f8c', '#7d5f96'],
  sun: '#e9edff',
  farTrees: '#1f4a58',
  midTrees: '#163d44',
};
const RAIN = '#b5dbe6';
const MAX_RAIN = 3;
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

const drawSky = (context: CanvasRenderingContext2D, width: number, height: number, sky: string[]) => {
  const bandHeight = height / sky.length;
  for (let y = 0; y < height; y++) {
    const position = y / bandHeight;
    const band = Math.min(sky.length - 1, Math.floor(position));
    context.fillStyle = sky[band];
    context.fillRect(0, y, width, 1);

    // Blend into the next band with a checkerboard.
    const next = sky[band + 1];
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

/** A circle with another one bitten out of its left side */
const drawCrescent = (
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number
) => {
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const isInside = Math.hypot(x, y) <= radius;
      const isBitten = Math.hypot(x + radius * 0.5, y + radius * 0.25) < radius * 0.85;
      if (isInside && !isBitten) context.fillRect(centerX + x, centerY + y, 1, 1);
    }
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
export const createJungle = (width: number, height: number, isNight: boolean): Jungle => {
  const { sky, sun, farTrees, midTrees } = isNight ? NIGHT : DAY;
  const random = createRandom(1994);

  const { canvas: backdrop, context } = createLayer(width, height);
  drawSky(context, width, height, sky);
  context.fillStyle = sun;
  if (isNight) {
    // Its own numbers, so the trees stay put when night falls.
    const starRandom = createRandom(174);
    for (let i = 0; i < width / 6; i++) {
      context.fillRect(Math.round(starRandom() * width), Math.round(starRandom() * height * 0.5), 1, 1);
    }
  }
  const [sunX, sunY, sunRadius] = [width * 0.62, height * 0.52, height * 0.24].map(Math.round);
  if (isNight) drawCrescent(context, sunX, sunY, sunRadius);
  else drawCircle(context, sunX, sunY, sunRadius);
  context.fillStyle = farTrees;
  context.fillRect(0, Math.round(height * 0.58), width, height);
  drawTrees(context, random, { width, height, top: height * 0.55, size: 7, color: farTrees });
  drawTrees(context, random, { width, height, top: height * 0.68, size: 9, color: midTrees });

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

  return { width, height, isNight, backdrop, foliage, fireflies };
};

/** Draw one frame. */
export const drawJungle = (
  context: CanvasRenderingContext2D,
  { width, height, isNight, backdrop, foliage, fireflies }: Jungle,
  { energy, litGroup, rain, visitors, time }: Frame
) => {
  context.drawImage(backdrop, 0, 0);

  // Crash: a ring spreads out from the sun.
  if (energy.crash > 0.02) {
    const radius = Math.round(height * (0.28 + (1 - energy.crash) * 0.5));
    context.fillStyle = (isNight ? NIGHT : DAY).sun;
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

  // The monkey hangs from above and cheers with the macaw.
  if (visitors.monkey > 0) {
    const sprite = energy.snare > 0.35 ? MONKEY_CHEER : MONKEY;
    const y = Math.round((visitors.monkey - 1) * sprite.length);
    drawSprite(context, sprite, Math.round(width * 0.735), y);
  }

  // The jaguar peeks over the undergrowth, and ducks a little on each kick.
  if (visitors.jaguar > 0) {
    const y = height - Math.round(visitors.jaguar * 15) + Math.round(energy.kick * 2);
    drawSprite(context, JAGUAR, Math.round(width * 0.31), y);
  }

  // Kick: the frog hops and the undergrowth bounces.
  const hop = energy.kick > 0.3;
  const frogX = Math.round(width * 0.47);
  context.drawImage(foliage, 0, Math.round(energy.kick * -BOUNCE));
  drawSprite(context, hop ? FROG_HOP : FROG, frogX, height - 12 - Math.round(energy.kick * 7));

  // Bass: the croc opens wide for as long as a note lasts.
  if (visitors.croc > 0) {
    const sprite = energy.bass > 0.4 ? CROC_SNAP : CROC;
    const y = height - Math.round(visitors.croc * (sprite.length + 2));
    drawSprite(context, sprite, Math.round(width * 0.06), y);
  }

  // Keys: the butterfly beats its wings on each note, and drifts while they ring.
  if (visitors.butterfly > 0) {
    const wander = visitors.butterfly * 2 - 1;
    const x = width * 0.53 + Math.sin(time / 900) * 5 - (1 - visitors.butterfly) * 40;
    const y = height * 0.2 + Math.sin(time / 520) * 3 * wander;
    const isShut = energy.keys > 0.1 && energy.keys < 0.7 && Math.floor(time / 90) % 2 === 0;
    drawSprite(context, isShut ? BUTTERFLY_CLOSED : BUTTERFLY, Math.round(x), Math.round(y));
  }

  // Slanted streaks. Each one falls at its own speed.
  context.fillStyle = RAIN;
  const drops = Math.round((rain / MAX_RAIN) * width * 0.35);
  for (let i = 0; i < drops; i++) {
    const fall = (noise('fall', i) * height + time * (0.06 + (i % 5) * 0.012)) % (height + 6);
    const x = (Math.round(noise('drop', i) * width) + width * 2 - Math.round(fall / 3)) % width;
    context.fillRect(x, Math.round(fall) - 6, 1, 2);
    context.fillRect(x - 1, Math.round(fall) - 4, 1, 2);
  }

  // Hats: fireflies light up.
  for (const { x, y, group } of fireflies) {
    const isLit = group === litGroup && energy.hat > 0.15;
    context.fillStyle = isLit ? '#fdff9e' : '#a9cdb4';
    const size = isLit ? 2 : 1;
    context.fillRect(x, y, size, size);
  }
};
