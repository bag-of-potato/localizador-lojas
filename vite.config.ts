import { defineConfig, type Plugin } from 'vite';
import { cpSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';

function copyLegacyPublicFiles(): Plugin {
  return {
    name: 'copy-localizador-public-files',
    closeBundle() {
      const output = 'dist';
      mkdirSync(output, { recursive: true });

      // Mantém os arquivos e caminhos públicos já utilizados pela versão atual.
      for (const file of ['lojas.json', 'coordenadas-temporarias.json', 'manifest.json', 'SW.js']) {
        if (existsSync(file)) copyFileSync(file, `${output}/${file}`);
      }
      if (existsSync('assets')) {
        cpSync('assets', `${output}/assets`, { recursive: true });
      }
    }
  };
}

export default defineConfig({
  // O caminho é intencional: este repositório é um Project Site do GitHub Pages.
  base: '/localizador-lojas/',
  publicDir: false,
  plugins: [copyLegacyPublicFiles()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true
  }
});
