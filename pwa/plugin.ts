import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

const listFiles = (folder: string): string[] =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });

/** Writes the service worker, with a list of every file in the finished build. */
export const offline = (): Plugin => {
  let outDir = '';
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    writeBundle() {
      const template = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
      const paths = listFiles(outDir).sort();
      // Any change to any file makes a new version, which replaces the saved copy.
      const hash = createHash('sha256').update(template);
      for (const path of paths) hash.update(relative(outDir, path)).update(readFileSync(path));
      const files = paths
        .map((path) => `./${relative(outDir, path).split(sep).join('/')}`)
        .map((file) => (file === './index.html' ? './' : file));
      writeFileSync(
        join(outDir, 'sw.js'),
        template
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace("['__FILES__']", JSON.stringify(files))
      );
    },
  };
};
