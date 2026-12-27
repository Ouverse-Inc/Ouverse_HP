/* 模型（gzip で縮めた GLB。*.glbz）を読む */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** fit: 球の内側いっぱいに入る倍率と、床を球の中心から沈める深さ（球の半径を 1 として） */
export interface Model { root: THREE.Object3D; fit: { scale: number; sink: number } }

/** ファイルを読む。first: 順番を待っている物より先に */
export type Read = (url: string, first?: boolean) => Promise<ArrayBuffer>;

/** 模型を読む。同じ模型を何度も使えるように、読んだ物を覚えておく */
export function createLoader(fetched: Read) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map<string, Promise<Model>>();
  async function read(url: string, first?: boolean): Promise<Model> {
    let data = await fetched(url, first);
    const [a, b] = new Uint8Array(data, 0, 2);
    // 配信側がすでに戻していたら、そのまま使う
    if (a === 0x1f && b === 0x8b) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const { scene } = await loader.parseAsync(data, '');
    let fit: Model['fit'] | undefined;
    scene.traverse((o) => { fit ??= o.userData.fit as Model['fit'] | undefined; });
    return { root: scene, fit: fit ?? { scale: 0.6, sink: 0.42 } };
  }
  return {
    /** 読んだ元の物。描くのは、Holder が作る写し */
    load(url: string, first?: boolean): Promise<Model> {
      let model = cache.get(url);
      if (!model) { model = read(url, first); cache.set(url, model); model.catch(() => cache.delete(url)); }
      return model;
    },
    /** 読んだ形を捨てる */
    dispose() { for (const m of cache.values()) m.then(({ root }) => root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }), () => { /* 読めなかった物 */ }); },
  };
}
