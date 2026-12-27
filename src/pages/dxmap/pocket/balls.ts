/* 球の絵の並び。どちらの絵も 6 列で、1 マスの中の球の置き方も同じ（design-proposals/_tools/dxmap-pocket.mjs が撮る） */

/** jobs.webp の並び。模型（job-<名前>）の名前で書く */
export const JOB_BALLS = ['board', 'payables', 'capture', 'stock', 'inspect', 'forecast', 'map', 'ledger', 'talk', 'sheet', 'sensor', 'timeline', 'cost', 'site', 'sales', 'billing'] as const;
/** 仕組みの種類の名前が、模型の名前と違うもの（loadEngine.ts の ALIAS と同じ） */
const ALIAS: Record<string, string> = { match: 'payables', margin: 'cost' };
export const jobBall = (kind: string) => Math.max(0, (JOB_BALLS as readonly string[]).indexOf(ALIAS[kind] ?? kind));
