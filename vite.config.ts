import path from 'path';
import { writeFileSync } from 'fs';
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Plugin tạo version.json khi build production
function versionPlugin(): Plugin {
    return {
        name: 'version-json',
        writeBundle(options) {
            const outDir = options.dir || 'dist';
            const version = {
                buildTime: Date.now(),
                hash: Math.random().toString(36).substring(2, 10),
            };
            writeFileSync(
                path.join(outDir, 'version.json'),
                JSON.stringify(version)
            );
            console.log('📦 version.json generated:', version);
        },
    };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');

    return {
        plugins: [react(), versionPlugin()],
        resolve: {
            alias: {
                '@': path.resolve(__dirname, '.'),
            }
        },
        server: {
            allowedHosts: [
                'digital.horecfex.com', // Thêm domain của bạn vào đây
                'localhost',          // Nếu bạn muốn chấp nhận localhost
                '0.0.0.0',            // Để chấp nhận tất cả các địa chỉ IP
            ],
        },
        // SPA fallback for client-side routing
        build: {
            rollupOptions: {
                input: {
                    main: './index.html',
                },
                output: {
                    manualChunks: (id) => {
                        // Vendor chunks
                        if (id.includes('node_modules')) {
                            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
                                return 'vendor-react';
                            }
                            if (id.includes('lucide-react')) {
                                return 'vendor-ui';
                            }
                            if (id.includes('@google/genai')) {
                                return 'vendor-ai';
                            }
                            // Other node_modules
                            return 'vendor';
                        }
                        // Driver module chunk
                        if (id.includes('components/driver') || id.includes('driver/hooks')) {
                            return 'driver-module';
                        }
                        // Admin shell (layout) — tabs lazy loaded separately
                        if (id.includes('components/admin') && !id.includes('components/admin/tabs')) {
                            return 'admin-shell';
                        }
                        // Shared components
                        if (id.includes('components/') && !id.includes('driver') && !id.includes('admin')) {
                            return 'shared-components';
                        }
                    },
                },
            },
            chunkSizeWarningLimit: 1000,
        },
    };
});
