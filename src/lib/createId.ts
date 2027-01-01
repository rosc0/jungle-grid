let count = 0;

/** A short ID that won't clash with tracks saved in earlier visits. */
export const createId = () => `track-${Date.now().toString(36)}-${count++}`;
