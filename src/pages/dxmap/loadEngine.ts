/* three.js と星系を dynamic import で読む（ページの JS にも入れない。一覧の版では読まない） */

export const loadEngine = () => import('../../three/dxmap/engine');

const lite = import.meta.glob<string>('../../assets/dxmap/*.lite.glb', { query: '?url', import: 'default', eager: true });
const full = import.meta.glob<string>('../../assets/dxmap/*.full.glb', { query: '?url', import: 'default', eager: true });

/** 入口で読む軽い版 */
export const liteModel = (id: string): string => lite[`../../assets/dxmap/${id}.lite.glb`] ?? '';
/** 業種に入ったときに読む細かい版。無い業種は undefined */
export const fullModel = (id: string): string | undefined => full[`../../assets/dxmap/${id}.full.glb`];
