/* 業種の印（オウバースの開発案件がある業種）。印は DOM で、球のガラスの縁に付いて動く。惑星儀の版（engine.ts）と手のひらの版（pocket/sky.ts）で使う */
import { mix } from './time';

/** 球の中心から見た印の向き（右下）と、出るときの始めの大きさ */
const TURN = (38 * Math.PI) / 180, FROM = 0.6;
/** 球の縁の、印を置く点（px） */
export const rimOf = ({ x, y, r }: { x: number; y: number; r: number }) => ({ x: x + r * Math.cos(TURN), y: y + r * Math.sin(TURN) });
/** 出ている割合 k のときの大きさ */
export const popped = (k: number, calm: boolean) => (calm ? 1 : mix(FROM, 1, k));
