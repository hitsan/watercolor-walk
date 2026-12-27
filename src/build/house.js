// 家を1軒ずつ組み立てる。
import { KIND as K } from "./geometry.js";
import { IRON, arch, flowers, part, pick } from "./parts.js";

const TILE = ["#c8643f", "#d4764a", "#bb5638", "#cf8256"];

function windowAt(b, x, y, w, h, house, n) {
  b.box(x - w / 2 - 0.09, x + w / 2 + 0.09, y - 0.09, y + h + 0.09, -0.05, 0.05, "#efe3cf", K.plain);
  b.panel(x - w / 2, x + w / 2, y, y + h, 0.07, "#4c6482", K.glass, part(house.seed, n));
  b.box(x - 0.025, x + 0.025, y, y + h, 0.06, 0.09, "#efe3cf", K.plain);
  for (const s of [-1, 1]) {
    const c = x + s * (w * 0.75 + 0.1);
    b.box(c - w / 4, c + w / 4, y - 0.03, y + h + 0.03, 0, 0.09, house.shutter, K.wood);
  }
  b.box(x - w / 2 - 0.15, x + w / 2 + 0.15, y - 0.18, y - 0.09, 0, 0.2, "#e3d3bb", K.plain);
  if (part(house.seed, n + 50) < 0.28) {
    b.box(x - w / 2, x + w / 2, y - 0.09, y + 0.12, 0.1, 0.34, "#b5623d", K.plain);
    for (const s of [-0.3, 0, 0.3]) flowers(b, x + s * w, y + 0.22, 0.22, 0.16, pick(["#e5573f", "#f3c04b", "#d95f8c", "#e8863a"], part(house.seed, n + s)), part(house.seed, n + s + 3));
  }
}

function door(b, x, h) {
  b.box(x - 0.62, x + 0.62, 0, 2.3, -0.05, 0.06, "#e3d3bb", K.plain);
  if (h.arch) { arch(b, x, 0, 1.24, 2.2, "#e3d3bb", K.plain, 0.05); arch(b, x, 0.05, 1, 2.15, h.shutter, K.wood, 0.09); }
  else b.panel(x - 0.5, x + 0.5, 0.05, 2.18, 0.09, h.shutter, K.wood);
  b.blob(x + 0.36, 1.05, 0.12, 0.04, 0.04, 0.04, "#d9b25a", K.plain, { detail: 0 });
  b.at(x, 0, 0, 0, () => b.lathe([[0.85, -0.6], [0.85, 0.1], [0, 0.1]], "#cdbda4", K.stone, 12));
}

function balcony(b, x, y) {
  b.box(x - 0.95, x + 0.95, y - 0.02, y + 0.1, 0, 0.75, "#d8c6aa", K.plain);
  for (let k = 0; k <= 8; k++) { const rx = x - 0.9 + k * 0.225; b.box(rx - 0.015, rx + 0.015, y + 0.1, y + 0.95, 0.69, 0.72, IRON, K.plain); }
  b.box(x - 0.93, x + 0.93, y + 0.93, y + 0.98, 0.67, 0.74, IRON, K.plain);
  for (const s of [-1, 1]) b.box(x + s * 0.92 - 0.02, x + s * 0.92 + 0.02, y + 0.93, y + 0.98, 0, 0.72, IRON, K.plain);
}

function flatRoof(b, { height, wall, seed }, x, z) {
  for (const [x0, x1, z0, z1] of [[-x - 0.06, x + 0.06, z - 0.2, z + 0.06], [-x - 0.06, x + 0.06, -z - 0.06, -z + 0.2], [-x - 0.06, -x + 0.2, -z, z], [x - 0.2, x + 0.06, -z, z]]) {
    b.box(x0, x1, height, height + 0.55, z0, z1, wall, K.plaster, 3);
  }
  if (seed > 0.5) b.box(-x * 0.7, x * 0.1, height, height + 2, -z * 0.8, z * 0.1, wall, K.plaster, 3);
}

function tiledRoof(b, { w, d, height, wall, seed }, x, z) {
  const top = height + d * 0.24, ox = x + 0.35, oz = z + 0.45, low = height - 0.45 * 0.48, tile = pick(TILE, seed), t = 0.16;
  for (const s of [1, -1]) {
    b.tri([s * x, height, s * z], [s * x, height, -s * z], [s * x, top, 0], wall, K.plaster, [[0, 3], [d, 3], [z, 4]]);
    b.quad([-s * ox, low + t, s * oz], [s * ox, low + t, s * oz], [s * ox, top + t, 0], [-s * ox, top + t, 0], tile, K.tile);
    b.quad([-s * ox, low, s * oz], [s * ox, low, s * oz], [s * ox, low + t, s * oz], [-s * ox, low + t, s * oz], "#a34a30", K.tile);
    b.quad([s * ox, low, s * oz], [-s * ox, low, s * oz], [-s * ox, top, 0], [s * ox, top, 0], "#b08a66", K.wood);
    for (const e of [1, -1]) b.quad([e * ox, low, s * oz], [e * ox, top, 0], [e * ox, top + t, 0], [e * ox, low + t, s * oz], "#a34a30", K.plain);
  }
  const cx = (seed - 0.5) * w * 0.6;
  b.box(cx - 0.3, cx + 0.3, height, top + 0.7, -z * 0.5 - 0.3, -z * 0.5 + 0.3, wall, K.plaster, 3);
  b.box(cx - 0.38, cx + 0.38, top + 0.7, top + 0.82, -z * 0.5 - 0.38, -z * 0.5 + 0.38, tile, K.plain);
}

export function buildHouse(b, h) {
  const { w, d, height, seed } = h, x = w / 2, z = d / 2;
  b.at(h.x, h.y, h.z, h.yaw, () => {
    b.box(-x, x, h.base - h.y, height, -z, z, h.wall, K.plaster, h.base - h.y);
    b.box(-x - 0.05, x + 0.05, h.base - h.y, 0.35, -z - 0.05, z + 0.05, "#cdbda4", K.stone);
    (h.flat ? flatRoof : tiledRoof)(b, h, x, z);
    // 4つの面の戸口と窓
    const faces = [[0, z, w], [Math.PI / 2, x, d], [-Math.PI / 2, x, d], [Math.PI, z, w]];
    faces.forEach(([yaw, out, wide], f) => b.at(Math.sin(yaw) * out, 0, Math.cos(yaw) * out, yaw, () => {
      const n = Math.max(1, Math.floor(wide / 2.3)), front = f === 0, doorway = Math.floor(part(seed, 1) * n);
      for (let floor = 0; floor < h.floors; floor++) {
        for (let i = 0; i < n; i++) {
          const cx = ((i + 0.5) * wide) / n - wide / 2, y = floor * 2.9;
          if (front && floor === 0 && i === doorway) { door(b, cx, h); continue; }
          if (part(seed, f * 31 + floor * 7 + i) < (front ? 0.08 : 0.35)) continue;
          if (front && floor === 0 && h.arch && h.style !== "alley") { arch(b, cx, 0.02, 1.3, 1.7, "#e8dac2", K.plain, 0.04); arch(b, cx, 0.02, 1.06, 1.7, "#4a3f45", K.plain, 0.06); continue; }
          const tall = front && floor > 0 && h.balcony && part(seed, i + 70) < 0.6;
          windowAt(b, cx, y + (tall ? 0.25 : 0.95), 0.8, tall ? 1.9 : 1.15, h, f * 13 + floor * 5 + i);
          if (tall) balcony(b, cx, y);
        }
      }
    }));
    // 白い壁をつたう花
    if (h.style === "alley" && seed > 0.45) {
      for (let i = 0; i < 9; i++) b.foliage(x * 0.78 + (part(seed, i) - 0.5) * 1.2, 1.2 + i * 0.28, z + 0.1, 0.4, 0.34, 0.2, i % 3 ? "#d9689a" : "#7f9c50", { seed: part(seed, i + 20), detail: 1, leaves: 70, size: 0.12 });
    }
  });
}
