/* 画面の番地。<業種 id>.<鍵> で 1 枚を指す（リンク・うちもこれ・探した結果で使う）。画面の番号は並びを替えると動くので使わない */
import type { MockKind } from '../result/types';

/** 業種共通の業務の鍵。業種の画面の鍵は仕組みの種類、専用に作った画面の鍵は id */
export const COMMON_KEYS: Readonly<Record<string, string>> = { 会計: 'accounting', '請求・入金': 'billing', 支払: 'payables', 勤怠: 'attendance', 給与: 'payroll', '人事・労務': 'hr', 総務: 'general', 経営管理: 'management', 情報共有: 'sharing', 文書管理: 'documents', セキュリティ: 'security' };
/** 業種を選ばずに見つけた、業種共通の画面の番地の頭 */
export const ANY = 'common';

/** 仕組みの種類の呼び名 */
export const KIND_NAMES: Readonly<Record<MockKind, string>> = { board: '割り当て表', match: '突き合わせ', capture: '読み取り', stock: '在庫と期限', inspect: '点検の記録', forecast: '予測', map: '場所と順番', ledger: '一覧と状態', talk: '返事の下書き', sheet: '書類づくり', sensor: '見守り', timeline: '記録の積み重ね', margin: 'もうけの内訳' };
