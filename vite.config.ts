import { defineConfig, loadEnv } from 'vite'
import path from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Backend origin the dev server proxies /api to. Defaults to the local HTTPS API; override via
  // VITE_API_PROXY_TARGET in .env if the backend runs on a different port.
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'https://localhost:44319'

  return {
    plugins: [
      react(),
      // React Compiler 1.0 (stable) — automatic memoization of components/hooks at build time.
      // plugin-react 6 (rolldown/Vite 8) wires it via the reactCompilerPreset helper run through
      // @rolldown/plugin-babel. React 19 needs no runtime polyfill. ESLint already enforces
      // compiler compatibility; components that break the Rules of React are skipped (bailed out)
      // by the compiler rather than miscompiled.
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@app': path.resolve(__dirname, './src/app'),
        '@domain': path.resolve(__dirname, './src/domain'),
        '@application': path.resolve(__dirname, './src/application'),
        '@infrastructure': path.resolve(__dirname, './src/infrastructure'),
        '@features': path.resolve(__dirname, './src/features'),
        '@shared': path.resolve(__dirname, './src/shared'),
        '@stores': path.resolve(__dirname, './src/stores'),
      },
    },
    server: {
      // Same-origin dev: the SPA calls /api/v1/* (relative) and Vite forwards them to the backend.
      // This keeps the httpOnly refresh + antiforgery cookies first-party — a cross-site http→https
      // call would get them blocked by the browser, which breaks /auth/refresh (403) on reload.
      // secure:false accepts the backend's self-signed dev certificate.
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
      // Every page is React.lazy'd, so on a cold dev start the first visit to each route pays for an
      // on-demand transform (the React Compiler Babel pass runs per file) plus first-time dep
      // pre-bundling. Warm the route graph in the background at server start so navigation is snappy.
      warmup: {
        clientFiles: [
          './src/app/router/routes.tsx',
          './src/app/router/layouts/*.tsx',
          './src/features/**/pages/*.tsx',
        ],
      },
    },
    optimizeDeps: {
      // Heavy libs that live only inside lazy pages — without this Vite discovers them mid-session
      // on first navigation and triggers a "new dependencies optimized, reloading" full-page stall.
      include: [
        'leaflet',
        'react-leaflet',
        'react-leaflet-cluster',
        'leaflet.heat',
        'recharts',
        '@microsoft/signalr',
      ],
    },
  }
})
