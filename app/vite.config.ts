import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

process.env.VITE_SITE_NAME ??= `${process.env.VITE_FAMILY_NAME ?? 'Bridewell'} Family Recipes`;

export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: true },
});
