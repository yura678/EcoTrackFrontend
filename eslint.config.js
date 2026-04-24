import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const RESTRICTED = {
  domain: [
    { group: ['react', 'react-dom', 'react/*', 'react-dom/*'], message: 'domain/ must remain pure — no React.' },
    { group: ['axios', 'axios/*'], message: 'domain/ must not depend on HTTP.' },
    { group: ['@tanstack/*'], message: 'domain/ must not depend on TanStack Query.' },
    { group: ['react-router-dom', 'react-router-dom/*'], message: 'domain/ must not depend on the router.' },
    { group: ['zustand', 'zustand/*'], message: 'domain/ must not depend on stores.' },
    { group: ['leaflet', 'leaflet/*', 'react-leaflet', 'react-leaflet/*', 'leaflet.heat'], message: 'domain/ must not depend on Leaflet.' },
    { group: ['@microsoft/signalr'], message: 'domain/ must not depend on SignalR.' },
    { group: ['jwt-decode'], message: 'domain/ must not depend on JWT decoding.' },
    { group: ['@infrastructure/*', '@features/*', '@app/*', '@stores/*', '@shared/*'], message: 'domain/ may only import from itself.' },
  ],
  application: [
    { group: ['react', 'react-dom', 'react/*', 'react-dom/*'], message: 'application/ must remain UI-free.' },
    { group: ['axios', 'axios/*'], message: 'application/ must not depend on Axios — use ports.' },
    { group: ['@tanstack/*'], message: 'application/ must not depend on TanStack Query.' },
    { group: ['react-router-dom'], message: 'application/ must not depend on the router.' },
    { group: ['leaflet', 'react-leaflet', 'leaflet.heat'], message: 'application/ must not depend on Leaflet.' },
    { group: ['@microsoft/signalr'], message: 'application/ must not depend on SignalR.' },
    { group: ['jwt-decode'], message: 'application/ must not import jwt-decode — use the PermissionsReader port.' },
    { group: ['@infrastructure/*', '@features/*', '@app/*', '@stores/*', '@shared/*'], message: 'application/ may only import domain and itself.' },
  ],
  infrastructure: [
    { group: ['react', 'react-dom', 'react/*', 'react-dom/*'], message: 'infrastructure/ adapters must be UI-free.' },
    { group: ['@tanstack/*'], message: 'infrastructure/ does not know about TanStack Query.' },
    { group: ['react-router-dom'], message: 'infrastructure/ does not know about the router.' },
    { group: ['leaflet', 'react-leaflet', 'leaflet.heat'], message: 'Leaflet is a presentation concern.' },
    { group: ['@features/*', '@app/*', '@shared/*'], message: 'infrastructure/ must not depend on presentation.' },
  ],
  features: [
    { group: ['@infrastructure/*'], message: 'features/ must depend on application ports, not infrastructure adapters directly. Use the DI container.' },
    { group: ['axios', 'axios/*'], message: 'features/ must not call Axios directly — use a use case.' },
    { group: ['@microsoft/signalr'], message: 'features/ must not depend on SignalR directly.' },
    { group: ['jwt-decode'], message: 'features/ must not decode JWTs — use permissionsStore.' },
  ],
  shared: [
    { group: ['@application/*', '@infrastructure/*', '@features/*', '@stores/*', '@app/*'], message: 'shared/ must remain a generic primitives layer.' },
    { group: ['axios', '@microsoft/signalr', 'jwt-decode'], message: 'shared/ must not perform I/O.' },
  ],
  stores: [
    { group: ['axios', '@tanstack/*', '@microsoft/signalr', 'jwt-decode'], message: 'stores/ holds client state only.' },
    { group: ['@infrastructure/*', '@features/*', '@app/*'], message: 'stores/ must not depend on outer layers.' },
  ],
}

const restrict = (paths) => ({
  rules: {
    'no-restricted-imports': ['error', { patterns: paths }],
  },
})

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  { files: ['src/domain/**/*.{ts,tsx}'], ...restrict(RESTRICTED.domain) },
  { files: ['src/application/**/*.{ts,tsx}'], ...restrict(RESTRICTED.application) },
  { files: ['src/infrastructure/**/*.{ts,tsx}'], ...restrict(RESTRICTED.infrastructure) },
  { files: ['src/features/**/*.{ts,tsx}'], ...restrict(RESTRICTED.features) },
  { files: ['src/shared/**/*.{ts,tsx}'], ...restrict(RESTRICTED.shared) },
  { files: ['src/stores/**/*.{ts,tsx}'], ...restrict(RESTRICTED.stores) },
])
