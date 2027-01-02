export const MIN_BPM = 40;
export const MAX_BPM = 300;

export const MIN_STEPS = 4;
export const MAX_STEPS = 64;

export const STEPS_PER_BEAT = 4;
/** One bar, and also how many steps the grid shows at once. */
export const STEPS_PER_BAR = 16;

export const PITCH_RANGE = { min: -18, max: 18 } as const;
export const LEVEL_RANGE = { min: -24, max: 6 } as const;

export const MAX_TRACKS = 16;

export const MAX_PARTS = 8;
/** Blocks in the running order */
export const MAX_ENTRIES = 32;
/** How often one block can repeat */
export const MAX_TIMES = 16;
export const MAX_NAME_LENGTH = 24;
