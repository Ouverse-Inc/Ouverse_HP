/* 計器の金属と、画面の例の無い業務の暗い球。模型の材質は models.ts、ガラスは glass.ts */

import * as THREE from 'three';

const metal = (color: number, metalness: number, roughness: number, envMapIntensity = 1) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity });

/** 中心の金の球。HP の球と同じく、下へ向かって暗く落とす。
    veil: 光のにじみ（post.ts）が無い版で、にじみの代わりに足す明るさ。[影の側, 光の側]（GLSL の色） */
function gold(veil?: readonly [string, string]) {
  const m = metal(0xffb629, 0.92, 0.24, 2.1);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix); outgoingLight *= mix(vec3(.30, .27, .16), vec3(1.), smoothstep(-.82, .12, wn.y));${veil ? ` outgoingLight = outgoingLight * 1.6 + mix(vec3(${veil[0]}), vec3(${veil[1]}), smoothstep(-.9, .7, wn.y));` : ''}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `dxmap-gold${veil ?? ''}`;
  return m;
}
export const createMetals = (veil?: readonly [string, string]) => ({
  gold: gold(veil),
  bright: metal(0xd9a03c, 1, 0.28, 1.5),
  brass: metal(0xb98a3e, 1, 0.38),
  steel: metal(0x93a4bd, 1, 0.32),
  ink: metal(0x0b1830, 0.6, 0.45),
  /** 小旗の布。影の中でも金に見えるように、自分でも少し光る */
  cloth: new THREE.MeshStandardMaterial({ color: 0xffd264, metalness: 0.2, roughness: 0.5, emissive: 0xd9962a, emissiveIntensity: 0.9 }),
  /** 小旗の縁。周りの金を映さないように、光を受けない */
  hem: new THREE.MeshBasicMaterial({ color: 0x050d1c }),
  smoke: new THREE.MeshPhysicalMaterial({ color: 0x2b3d5c, roughness: 0.24, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 1.1 }),
});
export type Metals = ReturnType<typeof createMetals>;

/** 先端が通ると光る色 */
export const GLOW = { gold: '1., .66, .22', ice: '.5, .7, 1.', rail: '.9, .5, .12', band: '.3, .4, .6' };
