import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'anteprima' ? [viteSingleFile()] : [],
  build: { outDir: mode === 'anteprima' ? 'anteprima' : 'dist', target: 'es2022' },
}));
