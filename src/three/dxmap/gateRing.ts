/* 読み込みの輪の続き。HTML の輪と同じ所から、波と一緒に外へ広がって消える */

import * as THREE from 'three';
import { RINGS, TICKS, type Which } from './gate';

export function buildGateRing(parent: THREE.Object3D, which: Which) {
  const { x, z, in: from, out, wide } = RINGS[which], uR = { value: from }, uK = { value: 0 }, g = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1);
  g.index = plane.index;
  g.setAttribute('position', plane.getAttribute('position'));
  g.instanceCount = TICKS;
  g.setAttribute('aTurn', new THREE.InstancedBufferAttribute(Float32Array.from({ length: TICKS }, (_, i) => (i / TICKS) * Math.PI * 2), 1));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uR, uK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float aTurn; uniform float uR; void main() { vec2 d = vec2(cos(aTurn), sin(aTurn)), p = d * (uR + ${(out - from).toFixed(3)} * (position.x + .5)) + vec2(-d.y, d.x) * position.y * ${wide}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, .014, p.y, 1.); }`,
    fragmentShader: 'uniform float uK; void main() { gl_FragColor = vec4(vec3(1., .72, .3) * uK, 1.); }',
  }));
  mesh.position.set(x, 0, z);
  mesh.renderOrder = 2;
  mesh.frustumCulled = mesh.visible = false;
  parent.add(mesh);
  /** front: 波の先端の半径。輪は、先端に押されて広がりながら薄くなる */
  return (front: number) => { mesh.visible = front >= 0 && front < 9; if (!mesh.visible) return; uR.value = Math.max(from, front); uK.value = (1 - Math.max(0, front - from) / (9 - from)) ** 2; };
}
