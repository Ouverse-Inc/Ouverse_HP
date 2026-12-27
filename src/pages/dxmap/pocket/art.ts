/* 手のひらの版の絵と模型の置き場所。絵は design-proposals/_tools/dxmap-pocket.mjs が撮る */
import type { CSSProperties } from 'react';
import { INDUSTRIES } from '../data';
import { jobBall } from './balls';

const models = import.meta.glob<string>('../../../assets/dxmap/pocket/*.glbz', { query: '?url', import: 'default', eager: true });
const heroes = import.meta.glob<string>('../../../assets/dxmap/pocket/h/*.webp', { query: '?url', import: 'default', eager: true });
const idOf = (i: number) => INDUSTRIES[i].id;

export const modelOf = (i: number) => models[`../../../assets/dxmap/pocket/${idOf(i)}.glbz`];
/** 手前の球の絵。3D が来るまでと、3D の使えない端末で出す。-1 は、模型の入っていないガラスと台 */
export const heroOf = (i: number) => heroes[`../../../assets/dxmap/pocket/h/${i < 0 ? 'empty' : idOf(i)}.webp`];

const cell = (i: number) => ({ '--c': i % 6, '--r': Math.floor(i / 6) }) as CSSProperties;
/** 小さな球 1 つの、絵の中の場所 */
export const industryCell = (i: number) => cell(i);
export const jobCell = (kind: string) => cell(jobBall(kind));
