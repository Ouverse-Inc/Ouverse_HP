/** 三角形の並び（9 数ずつ）に、光線が当たるか。箱の二分木で探す */
export function caster(tri) {
  const n = tri.length / 9, order = Uint32Array.from({ length: n }, (_, i) => i), mid = new Float32Array(n * 3), boxes = [], nodes = [];
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) mid[i * 3 + a] = (tri[i * 9 + a] + tri[i * 9 + 3 + a] + tri[i * 9 + 6 + a]) / 3;
  const build = (from, to) => {
    const me = nodes.length / 3, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    nodes.push(from, to, -1);
    for (let i = from; i < to; i++) for (let v = 0; v < 9; v++) { const x = tri[order[i] * 9 + v], a = v % 3; b[a] = Math.min(b[a], x); b[a + 3] = Math.max(b[a + 3], x); }
    boxes.push(...b);
    if (to - from <= 4) return me;
    const size = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], axis = size.indexOf(Math.max(...size)), half = (from + to) >> 1;
    order.subarray(from, to).sort((p, q) => mid[p * 3 + axis] - mid[q * 3 + axis]);
    build(from, half);
    nodes[me * 3 + 2] = build(half, to);
    return me;
  };
  build(0, n);
  const stack = new Int32Array(128);
  return (o, d, far) => {
    const inv = [1 / d[0], 1 / d[1], 1 / d[2]];
    let top = 0;
    stack[top++] = 0;
    walk: while (top) {
      const k = stack[--top];
      let near = -Infinity, end = far;
      for (let a = 0; a < 3; a++) {
        const p = (boxes[k * 6 + a] - o[a]) * inv[a], q = (boxes[k * 6 + 3 + a] - o[a]) * inv[a];
        near = Math.max(near, Math.min(p, q)); end = Math.min(end, Math.max(p, q));
        if (near > end || end < 0) continue walk;
      }
      if (nodes[k * 3 + 2] >= 0) { stack[top++] = k + 1; stack[top++] = nodes[k * 3 + 2]; continue; }
      for (let i = nodes[k * 3]; i < nodes[k * 3 + 1]; i++) {
        const t = order[i] * 9, ax = tri[t], ay = tri[t + 1], az = tri[t + 2];
        const ux = tri[t + 3] - ax, uy = tri[t + 4] - ay, uz = tri[t + 5] - az, vx = tri[t + 6] - ax, vy = tri[t + 7] - ay, vz = tri[t + 8] - az;
        const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12) continue;
        const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const hit = (vx * qx + vy * qy + vz * qz) / det;
        if (hit > 1e-4 && hit < far) return true;
      }
    }
    return false;
  };
}
