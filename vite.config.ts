import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { ARTICLES } from './blog/articles.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        dinero: 'ciclos-dinero-prosperidad-abundancia.html',
        control: 'control-vida-exito-ciclos.html',
        periodos: 'periodos-ciclo-anual.html',
        blog: 'blog.html',
        ...Object.fromEntries(
          ARTICLES.map((article) => [article.slug, `blog/${article.slug}.html`]),
        ),
      },
    },
  },
});
