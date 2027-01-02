/** A fill takes over the kick and snares for the last half of a bar. */
export const FILL_STEPS = 8;

interface Fill {
  kick: string;
  snare: string;
  /** Plays on the second snare track, if there is one */
  alt: string;
}

/** Same notation as presets: x = hit, o = ghost, r = roll, . = off. */
export const FILLS: Fill[] = [
  { kick: 'x... ....', snare: '..x. x.rr', alt: '.... .x..' },
  { kick: 'x..x ....', snare: '..x. .x.r', alt: '.... x.x.' },
  { kick: 'x.x. ....', snare: '...x ..x.', alt: '.... x..r' },
  { kick: 'x... ..x.', snare: '.xo. x..x', alt: '...x .o..' },
  { kick: '.... ....', snare: 'x.x. rrrr', alt: '.... ....' },
  { kick: 'x... ....', snare: '.... ....', alt: '..oo xxrr' },
];
