import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync } from 'fs';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-manifest',
      closeBundle() {
        // Copy manifest.json to dist
        copyFileSync(
          resolve(__dirname, 'manifest.json'),
          resolve(__dirname, 'dist/manifest.json')
        );
        // Ensure assets directory exists
        try {
          mkdirSync(resolve(__dirname, 'dist/assets'), { recursive: true });
        } catch (e) {
          // Directory might already exist
        }
        // Copy icons
        ['icon-16.png', 'icon-48.png', 'icon-128.png'].forEach(icon => {
          try {
            copyFileSync(
              resolve(__dirname, `public/assets/${icon}`),
              resolve(__dirname, `dist/assets/${icon}`)
            );
          } catch (e) {
            console.warn(`Could not copy ${icon}`);
          }
        });
      }
    }
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'src/sidepanel/index.html'),
        background: resolve(__dirname, 'src/background.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          return chunkInfo.name === 'background' ? '[name].js' : '[name]/[name].js';
        },
        chunkFileNames: 'chunks/[name].[hash].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
  resolve: {
    alias: {
      '@hmhw/shared': resolve(__dirname, '../../packages/shared/src'),
    },
  },
});

