/* 紙の種類。画面ごとにデータの stock の欄で決める（文からは判定しない） */

/** wb: 白板 / magnet: 磁石の札を貼った白板 / note: ノート・台帳 / clip: 用箋ばさみ / carbon: 複写の伝票 / cal: 暦 / file: つづり
    docs: 机の上の 2 枚の書類 / memo: 机の上の付せん / slip: 机の上の受付用紙 / map: 地図 / pair: 元の紙と記入用紙 / form: 用紙 */
export type Stock = 'wb' | 'magnet' | 'note' | 'clip' | 'carbon' | 'cal' | 'file' | 'docs' | 'memo' | 'slip' | 'map' | 'pair' | 'form';

/** 欄の名前まで手で書いた紙。ほかは、欄の名前と題が刷ってある */
const BLANK: readonly Stock[] = ['wb', 'magnet', 'note', 'memo', 'slip', 'map'];
export const isPrinted = (stock: Stock) => !BLANK.includes(stock);
export const isBoard = (stock: Stock) => stock === 'wb' || stock === 'magnet';
/** 机の上に、紙を並べて置いたもの */
export const isDesk = (stock: Stock) => stock === 'docs' || stock === 'memo' || stock === 'slip';

/** 画面ごとに決まる数。紙の向きや付せんの色を、いつも同じにする */
export const markOf = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const NOTES = ['#f7e27c', '#f9c8d0', '#bfe0f2', '#cfe8b4', null] as const;
/** 気づきを書いた細長い付せんの色。null は、赤いペンで紙に直に書く（机には書けないので、机の上は必ず付せん） */
export const noteOf = (id: string, stock: Stock) => NOTES[markOf(id) % 5] ?? (isDesk(stock) ? NOTES[0] : null);
