import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        dinero: 'ciclos-dinero-prosperidad-abundancia.html',
        control: 'control-vida-exito-ciclos.html',
        periodos: 'periodos-ciclo-anual.html',
      },
    },
  },
});
