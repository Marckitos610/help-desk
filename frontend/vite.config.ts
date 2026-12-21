// Configuración de Vite para el cliente web de Help Desk.
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  // Plugins habilitados para compilar React con Fast Refresh.
  plugins: [react()],

  // Alias "@" apuntando al directorio src para importaciones limpias.
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  // Proxy de desarrollo hacia la API local para conservar una sola URL de origen.
  server: {

    host: true,

    port: 5173,

    allowedHosts: ['eraser-saddled-setup.ngrok-free.dev'],

    proxy: {

      '/api': {

        target: 'http://localhost:8080',

        changeOrigin: true,

      },

    },

  },

  // Desactiva sourcemaps en compilación y elimina console y debugger en producción con Rolldown/Oxc (equivalente a esbuild.drop en Vite 8).
  build: {
    sourcemap: false,
    rolldownOptions:
      mode === 'production'
        ? {
          output: {
            codeSplitting: {
              groups: [
                {
                  name: 'react',
                  test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
                },
                {
                  name: 'react-router',
                  test: /[\\/]node_modules[\\/]react-router[\\/]/,
                },
                {
                  name: 'tanstack',
                  test: /[\\/]node_modules[\\/]@tanstack[\\/]/,
                },
                {
                  name: 'radix-ui',
                  test: /[\\/]node_modules[\\/]@radix-ui[\\/]/,
                },
                {
                  name: 'zod',
                  test: /[\\/]node_modules[\\/]zod[\\/]/,
                },
                {
                  name: 'axios',
                  test: /[\\/]node_modules[\\/]axios[\\/]/,
                },
              ],
            },
            minify: {
              compress: {
                dropConsole: true,
                dropDebugger: true,
              },
            },
          },
        }
        : undefined,
  },
}));
