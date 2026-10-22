
  import { defineConfig } from 'vite';
  import react from '@vitejs/plugin-react-swc';

  export default defineConfig({
    plugins: [react()],
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
    },
    build: {
      target: 'esnext',
      outDir: 'build',
      // three.js を含む 3D の chunk（stage-*.js、gzip 約 160KB）は、WebGL を確かめてから dynamic import で読む。
      // 最初の JS には入らないので、この大きさは想定どおり（警告の上限だけ上げる）
      chunkSizeWarningLimit: 700,
    },
    server: {
      port: 3000,
      open: true,
    },
  });
