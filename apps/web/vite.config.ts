import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  server: {
    port: 5174,
    // The API only answers this port, so fail instead of quietly picking another one.
    strictPort: true,
    // By default, Vite lets every other app on localhost read its responses, including the API's.
    cors: false,
    proxy: {
      // Keep changeOrigin off. The API has to see the address that the browser used.
      '/api': { target: 'http://127.0.0.1:7000', changeOrigin: false },
    },
  },
  test: { environment: 'jsdom' },
});
