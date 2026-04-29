import path from 'path';
import { writeFileSync } from 'fs';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function versionPlugin(): Plugin {
  return {
    name: 'version-json',
    writeBundle(options) {
      const outDir = options.dir || 'dist';
      const version = {
        buildTime: Date.now(),
        hash: Math.random().toString(36).substring(2, 10),
      };
      writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(version));
    },
  };
}

const MOCK_API_URL = process.env.VITE_API_URL || 'http://localhost:8008';

export default defineConfig(() => ({
  plugins: [react(), versionPlugin()],
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
  server: {
    port: 8007,
    proxy: {
      '/api': { target: MOCK_API_URL, changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      input: { main: './index.html' },
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) return 'vendor-react';
            if (id.includes('lucide-react')) return 'vendor-ui';
            if (id.includes('@google/genai')) return 'vendor-ai';
            return 'vendor';
          }
          if (id.includes('components/driver') || id.includes('driver/hooks')) return 'driver-module';
          if (id.includes('components/guest')) return 'guest-module';
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
}));
