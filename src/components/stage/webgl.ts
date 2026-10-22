/* WebGL が使えるか。index.html の <head> の検査が html.no-webgl を付けていれば、それに従う。
   three.js はこれが true のときだけ読む（使えない端末では 3D の部分を一切読まない） */

let cached: boolean | null = null;

export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  const root = document.documentElement;
  if (root.classList.contains('no-webgl')) return (cached = false);
  // <head> の検査が済んでいれば（.js が付いている）、もう一度 WebGL の文脈を作らない
  if (root.classList.contains('js')) return (cached = true);
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return (cached = false);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return (cached = true);
  } catch {
    return (cached = false);
  }
}
