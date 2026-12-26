/* three.js と惑星儀を dynamic import で読む（ページの JS にも入れない。一覧の版では読まない） */

export const loadEngine = () => import('../../three/dxmap/engine');

const lite = import.meta.glob<string>('../../assets/dxmap/*.lite.glbz', { query: '?url', import: 'default', eager: true });
const full = import.meta.glob<string>('../../assets/dxmap/*.full.glbz', { query: '?url', import: 'default', eager: true });
const liteOf = (id: string): string | undefined => lite[`../../assets/dxmap/${id}.lite.glbz`];
const fullOf = (id: string): string | undefined => full[`../../assets/dxmap/${id}.full.glbz`];

/** 入口で一番大きく出す業種。最初から細かい模型を読む */
const HERO = 'construction';

/** 業種の模型。model は入口で、fine は業種に入ったときに読む */
export const industryModels = (id: string) => (id === HERO ? { model: fullOf(id) ?? '' } : { model: liteOf(id) ?? '', fine: fullOf(id) });
/** 模型の名前が、ひな形の種類の名前と違うもの */
const ALIAS: Record<string, string> = { match: 'payables', margin: 'cost' };
/** 業務の球に入れる小さな模型 */
export const jobModel = (kind: string): string => liteOf(`job-${ALIAS[kind] ?? kind}`) ?? '';
