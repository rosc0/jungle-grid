import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { offline } from './pwa/plugin.ts';

export default defineConfig({
  plugins: [react(), offline()],
  /**
   * Relative addresses, so the same build works at /jungle-grid/ on GitHub Pages and at
   * the root of a local server.
   */
  base: './',
  build: {
    // Vite's default drops browsers that the app otherwise still runs in.
    target: ['chrome87', 'edge88', 'firefox78', 'safari14'],
  },
  // Browsers save patterns per address, port included. Changing this hides local ones.
  server: { port: 3000 },
  preview: { port: 3000 },
});
