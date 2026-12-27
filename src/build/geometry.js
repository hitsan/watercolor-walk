// 部品を1つの頂点配列にまとめる。aux は (u, v, 材質の種類, 補助) で、模様はシェーダーが描く。
import * as THREE from "three";
import { toLinear } from "../world/light.js";
import { random } from "../math.js";

export const KIND = { plaster: 0, tile: 1, leaf: 2, stone: 3, cloth: 4, land: 5, glass: 6, hill: 7, wood: 8, plain: 9 };

// 頂点を共有した球。[頂点, 三角形の番号]
const SPHERES = [0, 1, 2, 3].map((detail) => {
  const g = new THREE.IcosahedronGeometry(1, detail).getAttribute("position");
  const points = [], seen = new Map(), index = [];
  for (let i = 0; i < g.count; i++) {
    const p = [g.getX(i), g.getY(i), g.getZ(i)], key = p.map((v) => Math.round(v * 1e4)).join();
    if (!seen.has(key)) seen.set(key, points.push(p) - 1);
    index.push(seen.get(key));
  }
  return [points, index];
});
const colors = new Map();
const linear = (hex) => { if (!colors.has(hex)) colors.set(hex, toLinear(hex)); return colors.get(hex); };

// 球をいびつにする倍率。葉も同じ形に沿わせる
const bump = (x, y, z, seed, rough) => 1 + rough * (Math.sin(x * 2.1 + seed * 37) * Math.sin(y * 2.1 * 1.3 + seed * 91) + Math.sin(z * 2.1 * 1.7 + seed * 53) * 0.7);

export class Builder {
  position = []; normal = []; color = []; aux = []; index = [];
  #stack = [{ x: 0, y: 0, z: 0, c: 1, s: 0, k: 1 }];

  /** 局所座標を動かして部品を作る。yaw は y 軸まわりの向き。 */
  at(x, y, z, yaw, draw, scale = 1) {
    const t = this.#stack.at(-1);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.#stack.push({
      x: t.x + (x * t.c + z * t.s) * t.k, y: t.y + y * t.k, z: t.z + (-x * t.s + z * t.c) * t.k,
      c: t.c * c - t.s * s, s: t.s * c + t.c * s, k: t.k * scale,
    });
    draw();
    this.#stack.pop();
  }
  get count() { return this.position.length / 3; }
  /** 直前に加えた頂点を、最初の頂点からの番号で三角形に結ぶ。 */
  join(first, order) { for (const i of order) this.index.push(first + i); }
  vertex([x, y, z], [nx, ny, nz], rgb, u, v, kind, extra = 0) {
    const t = this.#stack.at(-1);
    this.position.push(t.x + (x * t.c + z * t.s) * t.k, t.y + y * t.k, t.z + (-x * t.s + z * t.c) * t.k);
    this.normal.push(nx * t.c + nz * t.s, ny, -nx * t.s + nz * t.c);
    this.color.push(...rgb);
    this.aux.push(u, v, kind, extra);
  }
  #face(points, hex, kind, uv, extra) {
    const [a, b, c] = points, first = this.count;
    const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const len = Math.hypot(...n) || 1, unit = n.map((v) => v / len), rgb = linear(hex);
    points.forEach((v, i) => this.vertex(v, unit, rgb, uv[i][0], uv[i][1], kind, extra));
    this.join(first, points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]);
  }
  tri(a, b, c, hex, kind, uv = [[0, 0], [1, 0], [0, 1]], extra = 0) { this.#face([a, b, c], hex, kind, uv, extra); }
  /** a→b→c→d は表から見て反時計回り。u は a→b、v は a→d の長さ。 */
  quad(a, b, c, d, hex, kind, v0 = 0, extra = 0) {
    const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), v = v0 + Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    this.#face([a, b, c, d], hex, kind, [[0, v0], [u, v0], [u, v], [0, v]], extra);
  }
  box(x0, x1, y0, y1, z0, z1, hex, kind, v0 = 0, extra = 0) {
    const q = (a, b, c, d, v) => this.quad(a, b, c, d, hex, kind, v, extra);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], v0);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], v0);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], v0);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], v0);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 1);
  }
  /** 正面を向いた長方形。 */
  panel(x0, x1, y0, y1, z, hex, kind, extra = 0) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex, kind, 0, extra); }
  /** [半径, 高さ] を下から並べた回転体。 */
  lathe(profile, hex, kind, sides = 14) {
    const rgb = linear(hex);
    for (let i = 1; i < profile.length; i++) {
      const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
      const len = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / len, ny = (r0 - r1) / len;
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2, b = ((k + 1) / sides) * Math.PI * 2;
        const put = (r, y, t) => this.vertex([Math.cos(t) * r, y, Math.sin(t) * r], [Math.cos(t) * nr, ny, Math.sin(t) * nr], rgb, t * Math.max(r0, r1), y, kind);
        const first = this.count;
        put(r0, y0, a); put(r1, y1, a); put(r1, y1, b); put(r0, y0, b);
        this.join(first, [0, 2, 3, 0, 1, 2]);
      }
    }
  }
  blob(x, y, z, rx, ry, rz, hex, kind, { seed = 0, rough = 0.22, detail = 2 } = {}) {
    const rgb = linear(hex), [points, index] = SPHERES[detail], first = this.count;
    for (const [px, py, pz] of points) {
      const k = bump(px, py, pz, seed, rough);
      const nl = Math.hypot(px / rx, py / ry, pz / rz);
      this.vertex([x + px * rx * k, y + py * ry * k, z + pz * rz * k], [px / rx / nl, py / ry / nl, pz / rz / nl], rgb, px, py, kind, seed);
    }
    this.join(first, index);
  }
  /** 葉の茂み。塊のまわりに小さな葉を散らして、輪郭を筆の跡のように崩す。 */
  foliage(x, y, z, rx, ry, rz, hex, { seed = 0, rough = 0.22, detail = 2, leaves = 60, size = 0.2 } = {}) {
    const rgb = linear(hex), rnd = random(Math.floor((seed + 1) * 99991)), first = this.color.length;
    this.blob(x, y, z, rx * 0.88, ry * 0.88, rz * 0.88, hex, KIND.leaf, { seed, rough, detail });
    // 奥は少し沈めて、手前の葉を浮かせる
    for (let i = first; i < this.color.length; i++) this.color[i] *= 0.78;
    for (let i = 0; i < leaves; i++) {
      const py = rnd() * 2 - 1, a = rnd() * 6.283, q = Math.sqrt(1 - py * py), px = Math.cos(a) * q, pz = Math.sin(a) * q;
      const k = bump(px, py, pz, seed, rough) * (0.86 + rnd() * 0.16), c = [x + px * rx * k, y + py * ry * k, z + pz * rz * k];
      const t = size * (0.6 + rnd() * 0.8), b = rnd() * 6.283, e = rnd() * 2 - 1, g = Math.sqrt(1 - e * e);
      const u = [Math.cos(b) * g * t, e * t, Math.sin(b) * g * t], w = [-Math.sin(b) * t * 0.5, (rnd() - 0.5) * t * 0.6, Math.cos(b) * t * 0.5];
      const tone = 0.75 + rnd() * 0.6, shade = rgb.map((v) => v * tone);
      const off = (d, s) => c.map((v, i) => v + d[i] * s);
      const corner = this.count;
      for (const v of [off(u, -1), off(w, -1), off(u, 1), off(w, 1)]) this.vertex(v, [px, py, pz], shade, 0, 0, KIND.leaf, seed);
      this.join(corner, [0, 1, 2, 0, 2, 3]);
    }
  }
  build() { return createGeometry(this); }
}

/** 頂点の配列をGPUへ渡す形にする。位置のほかは小さな型に詰めて、メモリを節約する。 */
export function createGeometry({ position, normal, color, aux, index }) {
  const count = position.length / 3, g = new THREE.BufferGeometry();
  // GPUが4バイト単位で読めるように、法線と色は4つ組にする
  const normals = new Int8Array(count * 4), colors = new Uint16Array(count * 4).fill(65535), halves = new Uint16Array(count * 4);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      normals[i * 4 + k] = Math.round(normal[i * 3 + k] * 127);
      colors[i * 4 + k] = Math.round(Math.min(1, color[i * 3 + k]) * 65535);
    }
  }
  for (let i = 0; i < count * 4; i++) halves[i] = THREE.DataUtils.toHalfFloat(aux[i]);
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normals, 4, true));
  g.setAttribute("color", new THREE.BufferAttribute(colors, 4, true));
  g.setAttribute("aux", new THREE.Float16BufferAttribute(halves, 4));
  g.setIndex(index);
  return g;
}
