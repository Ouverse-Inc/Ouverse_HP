/* 紙の一式と、手書きの書体を読む。書体は業種ごとに切り出した 1 本だけを読む */
import type { ScreenInfo } from '../content';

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
