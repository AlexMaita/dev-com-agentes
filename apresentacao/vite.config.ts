import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // A tela principal serve a página nesta pasta.
  base: '/apresentacao/',
  plugins: [react(), tailwindcss()],
  // Nada embutido em "data:", que a política de conteúdo recusa.
  build: { assetsInlineLimit: 0 },
});
