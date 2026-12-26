import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// La versione che gira: numero del pacchetto, commit e data della compilazione.
const numero = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
let commit = 'locale';
try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* fuori da un repository */ }
const versione = { numero, commit, data: new Date().toISOString() };
// versione.json, accanto all'app: è ciò che l'app installata confronta con la propria per sapere se è rimasta indietro.
const fileVersione = (): Plugin => ({ name: 'versione', generateBundle() { this.emitFile({ type: 'asset', fileName: 'versione.json', source: JSON.stringify(versione) }); } });

export default defineConfig(({ mode }) => ({
  base: './',
  define: { __VERSIONE__: JSON.stringify(versione) },
  plugins: mode === 'anteprima' ? [viteSingleFile()] : [fileVersione()],
  build: { outDir: mode === 'anteprima' ? 'anteprima' : 'dist', target: 'es2022' },
}));
