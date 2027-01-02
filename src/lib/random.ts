/**
 * A number from 0 to 1 that looks random but is always the same for the same input.
 * It lets playback vary from loop to loop while exports and tests stay repeatable.
 */
export const noise = (...parts: (string | number)[]): number => {
  let hash = 0x811c9dc5;
  for (const char of parts.join('|')) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  // Mix the bits, so that neighbouring steps don't get similar numbers.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
};
