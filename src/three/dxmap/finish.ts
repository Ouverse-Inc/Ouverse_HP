/* 仕上げ: 強い光だけを少しにじませ、色を整え、画面の端を暗くして、細かい粒を足す */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const LENS = {
  uniforms: { tDiffuse: { value: null }, uC: { value: new THREE.Vector2(0.56, 0.5) } },
  vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uC; varying vec2 u;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
    void main() {
      vec3 c = texture2D(tDiffuse, u).rgb;
      c *= mix(.55, 1., smoothstep(1.15, .35, length((u - uC) * vec2(1.15, 1.))));
      gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) * .018, 1.);
    }`,
};

export interface Finish {
  /** 描く前にシェーダーを用意する。最初の 1 コマの引っかかりを防ぐ */
  compile(what: THREE.Object3D): Promise<unknown>;
  setSize(width: number, height: number, pixelRatio: number): void;
  /** 画面の端を暗くするときの、明るい所の中心（左上が 0,0・右下が 1,1） */
  focus(x: number, y: number): void;
  render(): void;
  dispose(): void;
}

export function createFinish(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): Finish {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const lens = new ShaderPass(LENS);
  const passes = [new RenderPass(scene, camera), new UnrealBloomPass(new THREE.Vector2(1, 1), 0.17, 0.55, 1), new OutputPass(), lens];
  for (const p of passes) composer.addPass(p);
  return {
    compile(what) {
      // 描く先に合わせたシェーダーになるように、合成用の画像を描く先にしてから作る
      renderer.setRenderTarget(composer.renderTarget1);
      const done = renderer.compileAsync(what, camera, scene);
      renderer.setRenderTarget(null);
      return done;
    },
    setSize(width, height, pixelRatio) { composer.setPixelRatio(pixelRatio); composer.setSize(width, height); },
    focus(x, y) { lens.uniforms.uC.value.set(x, 1 - y); },
    render() { composer.render(); },
    dispose() { for (const p of passes) p.dispose(); composer.dispose(); },
  };
}
