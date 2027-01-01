import type { NextConfig } from 'next';

/**
 * The app is exported as plain files (into out/), so any static host can serve it.
 *
 * GitHub Pages serves it from /jungle-grid/ rather than the root of the domain. The deploy
 * workflow sets this variable to match. Leave it unset for local development.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
};

export default nextConfig;
