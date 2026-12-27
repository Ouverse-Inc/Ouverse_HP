/** scripts/dxmap-index.mjs が作る（vite.config.ts が配る） */
declare module 'virtual:dxmap-index' {
  const index: import('./finder').FindIndex;
  export default index;
}
