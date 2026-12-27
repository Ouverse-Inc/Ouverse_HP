import { useSyncExternalStore } from 'react';

/** 手のひらの版の形。tall: 縦（スマホ・縦のタブレット） / wide: 横（横のタブレット・低い窓） / flat: 横向きのスマホ */
export type Form = 'tall' | 'wide' | 'flat';
/** 窓の大きさから決める。shell.tsx は、この関数を文字にして HTML に書き込む（外の値を使わない） */
export function formOf(w: number, h: number): Form { return h < 480 && w > h ? 'flat' : w >= 900 && w / h >= 1.1 ? 'wide' : 'tall'; }

const watch = (f: () => void) => { addEventListener('resize', f); return () => removeEventListener('resize', f); };
export const useForm = () => useSyncExternalStore(watch, () => formOf(innerWidth, innerHeight), (): Form => 'tall');
