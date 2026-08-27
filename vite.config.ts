/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));

/*
 * A versão que a barra de estado mostra sai daqui, do mesmo `package.json` que
 * o electron-builder lê para nomear o instalador e que a tag `vX.Y.Z` precisa
 * repetir. Ler o arquivo é o que garante a coincidência: uma constante escrita
 * à mão no código envelheceria calada, e o redator que abrisse um chamado
 * diria um número que não é o do programa que ele está usando.
 */
const { version: versaoDoPrograma } = JSON.parse(
  readFileSync(resolve(projectRoot, 'package.json'), 'utf-8'),
) as { version: string };

export default defineConfig({
  // Caminhos relativos: o Electron carrega o bundle via file:// (loadFile), onde
  // URLs absolutas como /fonts/rawline-400.ttf apontariam para a raiz do sistema.
  base: './',
  plugins: [react(), tailwindcss()],
  define: {
    __VERSAO_DO_PROGRAMA__: JSON.stringify(versaoDoPrograma),
  },
  resolve: {
    alias: {
      '@': resolve(projectRoot, './src'),
    },
  },
  server: {
    port: 3000,
    host: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  /*
   * O teste roda com DOM porque o leitor de arquivo depende de `DOMParser`.
   * Sem isto o vitest exercitava um segundo leitor, escrito só para o Node,
   * que não é o que o programa usa — e que perdia a epígrafe e a ementa dos
   * atos publicados de verdade. Um teste que aprova código que ninguém executa
   * é pior que teste nenhum.
   */
  test: {
    environment: 'jsdom',
  },
});
