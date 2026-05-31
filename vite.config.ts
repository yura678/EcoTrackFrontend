import { defineConfig } from 'vite'
import path from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // React Compiler 1.0 (stable) — automatic memoization of components/hooks at build time.
    // plugin-react 6 (rolldown/Vite 8) wires it via the reactCompilerPreset helper run through
    // @rolldown/plugin-babel. React 19 needs no runtime polyfill. ESLint already enforces
    // compiler compatibility; components that break the Rules of React are skipped (bailed out)
    // by the compiler rather than miscompiled.
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    // Serve the dev server over HTTPS (self-signed) so it's schemeful same-site with the HTTPS
    // API — required for the SameSite=Lax refresh cookie to be sent on the cross-origin /auth
    // calls. Accept the one-time browser cert warning for https://localhost:5173.
    basicSsl(),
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
  // Every page is React.lazy'd, so on a cold dev start the first visit to each route pays for an
  // on-demand transform (the React Compiler Babel pass runs per file) plus first-time dep
  // pre-bundling. Warm the route graph in the background at server start so navigation is snappy.
  server: {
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
})
