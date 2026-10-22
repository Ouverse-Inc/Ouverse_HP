/* 3D の型。React 側からは `import type` でだけ読む（three.js 本体を最初の JS に入れないため） */

import type { Camera, Scene } from 'three';

/** シーンの種類。<StageView scene="…" /> に渡す名前 */
export type SceneKind = 'hero' | 'data' | 'flow' | 'path' | 'terrain' | 'chat' | 'training' | 'web' | 'contact' | 'future' | 'terrainTop';

/** 各領域に毎フレーム渡す値 */
export interface StageInput {
  /** カーソルが領域の中にある */
  inside: boolean;
  /** 「視差効果を減らす」の人が動きを再生したとき。場面の中の動きだけにし、視点の回転などは止める */
  calm: boolean;
  /** カーソルの位置（-1〜1） */
  nx: number;
  ny: number;
  /** 章が画面の上へ抜けた割合（0〜1）。calm のときは 0 */
  scrollOut: number;
  /** 章の通過の割合（0〜1） */
  progress: number;
}

/** シーンから React 側へ知らせる値 */
export interface SceneApi {
  /** ヒーロー: 乗った部品の数 */
  onParts?(landed: number, total: number): void;
  /** 地形: 橋本市の印の位置（領域の左上からの px）と、画面に出してよいか */
  onPin?(x: number, y: number, visible: boolean): void;
}

/** どのシーンも返す形 */
export interface SceneHandle {
  scene: Scene;
  camera: Camera;
  /** w, h: CSS の px。dw, dh: 描画の px */
  resize(w: number, h: number, dw?: number, dh?: number): void;
  start(): void;
  /** 登場を飛ばして完成した形にする */
  settle(): void;
  isSettled(): boolean;
  update(dt: number, input: StageInput): void;
  /** ゆっくり動くだけ（30fps でよい） */
  idle?: boolean;
  /** 止まっている（描き直さなくてよい） */
  frozen?: boolean;
  /** 影を描き直す */
  shadowDirty?: boolean;
  /** 「視差効果を減らす」: カメラを正面に戻し、揺れ・分解図を止める */
  setStill?(on: boolean): void;
  /** 「動きを再生」を押したとき、はじめから組み直す */
  replay?(): void;
}

export interface ViewOptions {
  /** add() の時点で作る（ヒーロー） */
  eager?: boolean;
  /** シェーダーの準備が済んでから動き出す（ヒーロー） */
  prewarm?: boolean;
  /** このビューの組み上げが済むまで、ほかのシーンを作らない（ヒーロー） */
  primary?: boolean;
  /** devicePixelRatio の上限（地形は 1.25） */
  cap?: number;
  /** 進み具合（scrollOut / progress）を測る要素。既定は canvas */
  track?: HTMLElement | null;
}

export interface StageOptions {
  dprCap?: number;
  /** 「視差効果を減らす」（または利用者が止めた）。ループを回さず、完成形を 1 枚だけ描く */
  reducedMotion?: boolean;
  /** スマホ・タッチ端末（軽いガラス、細かさを下げる） */
  low?: boolean;
  /** スクロールに連動する動き（ヒーローの分解図、地形のカメラ）を使う */
  scrollLinked?: boolean;
  /** dpr 3 のスマホで、ヒーローだけ本物のガラスにする */
  heroTransmission?: boolean;
  /** 文脈が失われたとき */
  onContextLost?(): void;
}

export interface StageView {
  readonly kind: SceneKind;
}

export interface Stage {
  /** 共通の材料の準備（金の環境光）が済んだ。シーンを足すのはこの後にする（createStage と別のタスクにするため） */
  prepared: Promise<void>;
  add(host: HTMLElement, kind: SceneKind, api?: SceneApi, opt?: ViewOptions): StageView | null;
  remove(view: StageView): void;
  start(): void;
  stop(): void;
  setReducedMotion(on: boolean): void;
  setScrollLinked(on: boolean): void;
  dispose(): void;
}
