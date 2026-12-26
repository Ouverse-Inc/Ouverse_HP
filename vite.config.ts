
  import { defineConfig, type Plugin } from 'vite';
  import react from '@vitejs/plugin-react-swc';

  /** /dx-map の 3D だけ、three.js を別に組む。共用にすると、マップで使う部品の分だけ、ほかのページの JS が重くなる */
  const threeForMap = (): Plugin => ({
    name: 'three-for-dxmap',
    apply: 'build',
    enforce: 'pre',
    async resolveId(source, importer) {
      const inside = importer?.endsWith('?dxmap');
      if (!inside && !(/^three($|\/)/.test(source) && importer?.includes('/src/three/dxmap/'))) return null;
      const found = await this.resolve(source, importer, { skipSelf: true });
      return found && { ...found, id: `${found.id}?dxmap` };
    },
  });

  export default defineConfig({
    plugins: [react(), threeForMap()],
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
    },
    build: {
      target: 'esnext',
      outDir: 'build',
      // three.js を含む 3D の chunk（stage-*.js は gzip 約 160KB、/dx-map の engine-*.js は約 210KB）は、WebGL を確かめてから dynamic import で読む。
      // 最初の JS には入らないので、この大きさは想定どおり（警告の上限だけ上げる）
      chunkSizeWarningLimit: 800,
    },
    server: {
      port: 3000,
      open: true,
    },
  });
