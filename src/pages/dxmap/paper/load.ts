/* 紙の一式と、手書きの書体を読む。書体は業種ごとに切り出した 1 本だけを読む */
import { useEffect } from 'react';
import type { Job, ScreenInfo } from '../content';

export type PaperKit = typeof import('./kit');

const files = import.meta.glob<string>('../../../assets/dxmap/fonts/hand/*.woff2', { query: '?url', import: 'default', eager: true });
/** 画面の字が入っている書体。common-3 → common、番号の無い専用の画面 → construction */
const faceOf = ({ id }: ScreenInfo) => id.match(/^(.+)-\d+$/)?.[1] ?? 'construction';

const kits = new Map<string, { kit: PaperKit | null; ready: Promise<PaperKit> }>();
export function loadPaper(info: ScreenInfo) {
  const name = faceOf(info);
  let entry = kits.get(name);
  if (!entry) {
    const face = new FontFace('OV Hand', `url(${files[`../../../assets/dxmap/fonts/hand/${name}.woff2`]}) format("woff2")`, { display: 'block' });
    const ready = Promise.all([import('./kit'), face.load()]).then(([kit, font]) => { document.fonts.add(font); entry!.kit = kit; return kit; });
    kits.set(name, entry = { kit: null, ready });
    ready.catch(() => kits.delete(name));
  }
  return entry.ready;
}
/** もう読めている一式。まだなら null */
export const paperKit = (info: ScreenInfo) => kits.get(faceOf(info))?.kit ?? null;
/** 使う前に、順に読んでおく。止められたら次の一式は読まない。データ節約の設定では読まない。読めなければそこでやめ、使うときにもう一度読む */
export async function readAhead(screens: readonly ScreenInfo[], stop?: AbortSignal) {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  try { for (const info of screens) { if (stop?.aborted) return; await loadPaper(info); } } catch { /* 使うときに */ }
}
/** 業種の段が落ち着くまでの時間 */
const SETTLED_MS = 1200;
/** 業種に入って落ち着いたら、手が空いたときに、その業種と業種共通の一式を読んでおく。どの業務をすぐに押しても、紙から見せられる */
export function useReadAhead(jobs: readonly Job[] | undefined) {
  useEffect(() => {
    if (!jobs) return;
    let idle = 0;
    const left = new AbortController();
    const read = () => { void readAhead(jobs.flatMap((j) => j.screens), left.signal); };
    const timer = window.setTimeout(() => { if ('requestIdleCallback' in window) idle = requestIdleCallback(read, { timeout: 2000 }); else read(); }, SETTLED_MS);
    return () => { left.abort(); clearTimeout(timer); if (idle) cancelIdleCallback(idle); };
  }, [jobs]);
}
