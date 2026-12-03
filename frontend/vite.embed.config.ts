import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Build « embed » : un seul bundle IIFE (React inclus) + une feuille de style.
 * Le CSS de la salle est déjà scopé sous `.ukraine-2019`, donc rien à préfixer.
 */
export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'dist-embed',
    emptyOutDir: true,
    copyPublicDir: false,
    cssCodeSplit: false,
    lib: {
      entry: 'src/musee/2019/embed.tsx',
      name: 'LeMur',
      formats: ['iife'],
      fileName: () => 'le-mur.js',
      cssFileName: 'le-mur',
    },
    rollupOptions: {
      output: {
        exports: 'named',
        assetFileNames: (asset) =>
          asset.names?.some((name) => name.endsWith('.css'))
            ? 'le-mur.css'
            : '[name][extname]',
      },
    },
  },
})
