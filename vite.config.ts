import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and prepares static GitHub Pages fallback bundles
      // so root index.html works both in Vite/Express and on GitHub Pages.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Copy public/assets/aistudio to root assets/aistudio for raw branch GitHub Pages
          const pubAistudio = path.resolve(__dirname, 'public/assets/aistudio');
          const rootAistudio = path.resolve(__dirname, 'assets/aistudio');
          if (fs.existsSync(pubAistudio)) {
            fs.mkdirSync(rootAistudio, {recursive: true});
            fs.cpSync(pubAistudio, rootAistudio, {recursive: true, force: true});
          }

          // Copy compiled entry JS & CSS to assets/gh-pages/app.js & app.css
          // so root /index.html works directly on GitHub Pages branch deployment
          const builtAssetsDir = path.resolve(distDir, 'assets');
          if (fs.existsSync(builtAssetsDir)) {
            const files = fs.readdirSync(builtAssetsDir);
            const jsFile = files.find((f) => f.startsWith('index-') && f.endsWith('.js'));
            const cssFile = files.find((f) => f.startsWith('index-') && f.endsWith('.css'));
            const ghPagesDirs = [
              path.resolve(__dirname, 'assets/gh-pages'),
              path.resolve(__dirname, 'public/assets/gh-pages'),
              path.resolve(distDir, 'assets/gh-pages'),
            ];
            for (const targetDir of ghPagesDirs) {
              fs.mkdirSync(targetDir, {recursive: true});
              if (jsFile) {
                fs.copyFileSync(
                  path.resolve(builtAssetsDir, jsFile),
                  path.resolve(targetDir, 'app.js')
                );
              }
              if (cssFile) {
                fs.copyFileSync(
                  path.resolve(builtAssetsDir, cssFile),
                  path.resolve(targetDir, 'app.css')
                );
              }
            }
          }

          // Create dist/404.html for GitHub Pages SPA routing
          const distIndex = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distIndex)) {
            fs.copyFileSync(distIndex, path.resolve(distDir, '404.html'));
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
