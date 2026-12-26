/* 模型の支度（形を GPU へ送る・写しを作って球に入れる）を、コマごとに少しずつ済ませる。
   使うコマにまとめて行うと、そのコマだけ遅れる */

import * as THREE from 'three';

/** 1 コマの中で、支度に使ってよい時間（ms） */
const BUDGET = 3;

export class Ferry {
  private readonly sent = new WeakSet<THREE.Object3D>();
  private line: (() => void)[] = [];
  private readonly tray = new THREE.Scene();
  private readonly speck = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly paint = new THREE.MeshBasicMaterial();
  /** どの模型も、はみ出さずに入る広さ */
  private readonly camera = new THREE.OrthographicCamera(-99, 99, 99, -99, -99, 99);
  constructor(private readonly renderer: THREE.WebGLRenderer) { this.tray.overrideMaterial = this.paint; }
  /** 順番が来たら、形を送ってから then を行う。root は、場面に置いていない元の物 */
  add(root: THREE.Object3D, then?: () => void) { this.line.push(() => { this.send(root); then?.(); }); }
  /** 1 画素の面に描くと、three.js が形を GPU へ送る */
  private send(root: THREE.Object3D) {
    if (this.sent.has(root)) return;
    this.sent.add(root);
    this.tray.add(root);
    this.renderer.setRenderTarget(this.speck);
    this.renderer.render(this.tray, this.camera);
    this.renderer.setRenderTarget(null);
    this.tray.remove(root);
  }
  /** 毎コマ呼ぶ */
  work() {
    const from = performance.now();
    while (this.line.length && performance.now() - from < BUDGET) this.line.shift()!();
  }
  dispose() { this.line = []; this.speck.dispose(); this.paint.dispose(); }
}
