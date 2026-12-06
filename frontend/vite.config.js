import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the built files load correctly on the deployed site.
// Port 5173 is the only origin your PHP CORS allows, so fail loudly if it is taken.
export default defineConfig({ base: './', plugins: [react()], server: { port: 5173, strictPort: true } });