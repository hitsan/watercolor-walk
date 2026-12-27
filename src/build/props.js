// 灯台、木、屋台、舟などの小物。PROPS の名前は town.js の type と対応する。
import { KIND as K } from "./geometry.js";
import { IRON, arch, flowers, part, pick } from "./parts.js";

const GREENS = ["#93a862", "#a2b06d", "#83a062", "#b0b878"];
export const PROPS = {
  lighthouse(b) {
    const railing = (n, r, y0, y1, t) => {
      for (let i = 0; i < n; i++) { const x = Math.cos((i / n) * 6.283) * r, z = Math.sin((i / n) * 6.283) * r; b.box(x - t, x + t, y0, y1, z - t, z + t, IRON, K.plain); }
    };
    b.lathe([[4.3, -1.5], [4.3, 0.5], [4, 0.6], [3.5, 0.6], [3.5, 3], [3.7, 3.1], [3.7, 3.3], [2.3, 3.3]], "#d8cab2", K.stone, 20);
    b.lathe([[2.3, 3.3], [1.75, 13], [2.35, 13.4], [2.35, 13.7], [1.35, 13.7]], "#fbf5ea", K.plaster, 20);
    b.lathe([[2.06, 7], [1.9, 9.6]], "#d0674c", K.plaster, 20);
    b.lathe([[1.2, 13.7], [1.2, 14.2]], "#fbf5ea", K.plain, 12);
    b.lathe([[1.1, 14.2], [1.1, 15.8]], "#ffd98a", K.glass, 10);
    railing(10, 1.14, 14.1, 15.9, 0.04);
    b.lathe([[1.45, 15.8], [1.3, 16.1], [0.5, 16.9], [0.16, 17], [0.16, 17.5], [0, 17.7]], "#b8503a", K.plain, 14);
    railing(18, 2.25, 13.7, 14.6, 0.025);
    b.lathe([[2.27, 14.55], [2.27, 14.63]], IRON, K.plain, 20);
    b.at(0, 0, 0, -2.2, () => {
      b.at(0, 0.6, 3.5, 0, () => { arch(b, 0, 0, 1.4, 1.6, "#e3d3bb", K.plain, 0.1); arch(b, 0, 0, 1.1, 1.6, "#3a76b0", K.wood, 0.16); });
      for (const [y, r] of [[5, 2.18], [10.8, 1.87]]) b.box(-0.3, 0.3, y, y + 1, r - 0.3, r + 0.06, "#4c6482", K.glass);
    });
  },
  cypress(b, p) {
    const s = p.seed;
    b.lathe([[0.14, -0.8], [0.12, 0.8]], "#7a6150", K.wood, 6);
    b.foliage(0, 2.6, 0, 0.75, 2.4, 0.75, "#5f7d50", { seed: s, rough: 0.1, leaves: 110, size: 0.24 });
    b.foliage(0.05, 4.4, 0, 0.42, 1.9, 0.42, "#698757", { seed: s + 0.3, rough: 0.12, leaves: 70, size: 0.22 });
  },
  olive(b, p) {
    b.lathe([[0.24, -0.8], [0.15, 1], [0.1, 1.9]], "#8a715d", K.wood, 7);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + p.seed * 6; b.foliage(Math.cos(a) * 0.75, 2.2 + part(p.seed, i) * 0.8, Math.sin(a) * 0.75, 0.95, 0.75, 0.95, i % 2 ? "#a9b78c" : "#93a679", { seed: part(p.seed, i + 4), leaves: 90, size: 0.2 }); }
  },
  plane(b, p) {
    b.lathe([[1.25, -0.5], [1.25, 0.45], [1.05, 0.45], [1.05, 0.35], [0, 0.35]], "#cdbda4", K.stone, 16);
    b.lathe([[0.42, 0.2], [0.27, 1.4], [0.22, 2.9]], "#8f7563", K.wood, 9);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + p.seed * 5, n = 9;
      for (let k = 0; k < n; k++) { const t = k / n; b.blob(Math.cos(a) * t * 1.7, 2.5 + t * 1.5, Math.sin(a) * t * 1.7, 0.17 - t * 0.09, 0.22, 0.17 - t * 0.09, "#8f7563", K.wood, { detail: 0, rough: 0 }); }
      for (let k = 0; k < 3; k++) {
        const n = i * 3 + k, r = 1.2 + k * 0.6, t = a + (k - 1) * 0.45;
        b.foliage(Math.cos(t) * r, 3.9 + part(p.seed, n) * 1.3, Math.sin(t) * r, 1.15, 0.75, 1.15, pick(["#b5b467", "#cf9f58", "#a1ab62", "#c4b45f"], part(p.seed, n + 7)), { seed: part(p.seed, n), leaves: 260, size: 0.2 });
      }
    }
    b.foliage(0, 5.2, 0, 1.5, 0.9, 1.5, "#b9b86c", { seed: p.seed, leaves: 260, size: 0.2 });
  },
  shrub(b, p) {
    b.foliage(0, 0.3, 0, 0.9, 0.7, 0.9, pick(GREENS, p.seed), { seed: p.seed, detail: 1, leaves: 240, size: 0.12 });
    if (p.seed > 0.5) b.foliage(0.6, 0.2, 0.3, 0.6, 0.5, 0.6, pick(GREENS, p.seed * 0.7), { seed: p.seed + 0.2, detail: 1, leaves: 100, size: 0.1 });
  },
  lavender(b, p) {
    b.foliage(0, 0.15, 0, 0.6, 0.35, 0.6, "#a3b088", { seed: p.seed, detail: 1, leaves: 60, size: 0.1 });
    for (let i = 0; i < 16; i++) {
      const a = part(p.seed, i) * 6.28, r = 0.15 + part(p.seed, i + 30) * 0.5, lean = r * 0.5;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.75 + part(p.seed, i + 60) * 0.25, t = 0.055;
      const tip = [x + Math.cos(a) * lean, y, z + Math.sin(a) * lean], mid = [x + Math.cos(a) * lean * 0.5, y * 0.5, z + Math.sin(a) * lean * 0.5];
      const u = [-Math.sin(a) * t, 0, Math.cos(a) * t];
      b.tri([mid[0] - u[0], mid[1], mid[2] - u[2]], [mid[0] + u[0], mid[1], mid[2] + u[2]], tip, i % 3 ? "#8f6fb8" : "#a98bcb", K.plain);
    }
  },
  grass(b, p) {
    for (let i = 0; i < 9; i++) {
      const a = part(p.seed, i) * 6.28, r = part(p.seed, i + 20) * 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r, t = 0.035, y = 0.22 + part(p.seed, i + 40) * 0.3;
      b.tri([x - Math.sin(a) * t, -0.05, z + Math.cos(a) * t], [x + Math.sin(a) * t, -0.05, z - Math.cos(a) * t], [x + Math.cos(a) * 0.16, y, z + Math.sin(a) * 0.16], pick(["#a9ad62", "#c2b56d", "#8b9c55"], part(p.seed, i + 60)), K.leaf);
    }
    if (p.seed > 0.8) for (let i = 0; i < 4; i++) b.blob((part(p.seed, i + 5) - 0.5) * 0.7, 0.3 + part(p.seed, i) * 0.12, (part(p.seed, i + 9) - 0.5) * 0.7, 0.045, 0.045, 0.045, p.seed > 0.9 ? "#e0533a" : "#f6f0e0", K.plain, { detail: 0, rough: 0 });
  },
  wall(b, p) { b.box(-0.8, 0.8, -1.2, 0.62 + p.seed * 0.1, -0.22, 0.22, "#cfc0a8", K.stone); },
  fountain(b) {
    b.lathe([[2.1, -0.4], [2.1, 0.55], [1.8, 0.55], [1.8, 0.4], [0.3, 0.4]], "#dccdb5", K.stone, 24);
    b.lathe([[1.8, 0.42], [0, 0.42]], "#8fc3cf", K.plain, 24);
    b.lathe([[0.4, 0.3], [0.22, 0.8], [0.2, 1.4], [0.9, 1.75], [0.9, 1.85], [0.15, 1.8], [0.12, 2.3], [0, 2.4]], "#e6d8c2", K.stone, 16);
    b.lathe([[0.86, 1.87], [0, 1.87]], "#a9d4dc", K.plain, 16);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; for (let k = 0; k < 6; k++) { const t = k / 5; b.blob(Math.cos(a) * (0.9 + t * 0.35), 1.85 - t * t * 1.4, Math.sin(a) * (0.9 + t * 0.35), 0.035, 0.15, 0.035, "#dff1f3", K.plain, { detail: 0, rough: 0 }); } }
  },
  cafe(b, p) {
    b.lathe([[0.3, 0], [0.05, 0.06], [0.04, 2.55]], "#8f7563", K.wood, 8);
    b.lathe([[0.55, 0.74], [0.55, 0.78], [0, 0.78]], "#efe6d6", K.plain, 16);
    for (let i = 0; i < 8; i++) {
      const q = (k, r, y) => [Math.cos((k / 8) * 6.283) * r, y, Math.sin((k / 8) * 6.283) * r];
      b.tri(q(i + 1, 1.7, 2.15), q(i, 1.7, 2.15), [0, 2.75, 0], i % 2 ? p.color : "#f6e7cc", K.cloth);
      b.quad(q(i + 1, 1.7, 1.98), q(i, 1.7, 1.98), q(i, 1.7, 2.15), q(i + 1, 1.7, 2.15), i % 2 ? p.color : "#f6e7cc", K.cloth);
    }
    for (let i = 0; i < 3; i++) b.at(Math.cos(i * 2.1) * 0.95, 0, Math.sin(i * 2.1) * 0.95, -i * 2.1 - Math.PI / 2, () => {
      const c = "#6e5a52";
      for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.box(x - 0.02, x + 0.02, 0, z > 0 ? 0.45 : 0.9, z - 0.02, z + 0.02, c, K.wood);
      b.box(-0.21, 0.21, 0.43, 0.47, -0.21, 0.21, "#c98f5a", K.wood);
      b.box(-0.21, 0.21, 0.72, 0.9, -0.21, -0.18, c, K.wood);
    });
  },
  stall(b, p) {
    const wood = "#b58a62";
    for (const [x, z, y] of [[-1.25, -0.55, 2.5], [1.25, -0.55, 2.5], [-1.25, 0.6, 2.1], [1.25, 0.6, 2.1]]) b.box(x - 0.04, x + 0.04, -0.6, y, z - 0.04, z + 0.04, wood, K.wood);
    b.box(-1.25, 1.25, 0.62, 0.7, -0.5, 0.55, wood, K.wood);
    b.box(-1.22, 1.22, -0.4, 0.62, 0.42, 0.46, "#caa27a", K.wood);
    for (let i = 0; i < 7; i++) {
      const x0 = -1.45 + i * (2.9 / 7), x1 = x0 + 2.9 / 7, c = i % 2 ? "#f6e7cc" : p.color;
      b.quad([x0, 2.05, 1], [x1, 2.05, 1], [x1, 2.6, -0.65], [x0, 2.6, -0.65], c, K.cloth);
      b.quad([x0, 1.85, 1.02], [x1, 1.85, 1.02], [x1, 2.05, 1], [x0, 2.05, 1], c, K.cloth, 0, 0.3);
    }
    const fruit = ["#d9412f", "#f0a030", "#b9c13f", "#f3d04a", "#7f3f6a", "#e8742f"];
    for (let i = 0; i < 3; i++) {
      const cx = -0.82 + i * 0.82, c = pick(fruit, part(p.seed, i)), tilt = 0.25;
      b.box(cx - 0.36, cx + 0.36, 0.7, 0.86, -0.4, 0.5, "#c49a6c", K.wood);
      for (let k = 0; k < 30; k++) {
        const u = (k % 5) / 4 - 0.5, v = Math.floor(k / 5) / 5 - 0.5;
        b.blob(cx + u * 0.58 + (part(p.seed, k) - 0.5) * 0.05, 0.9 - v * tilt + part(p.seed, k + i * 40) * 0.06, 0.05 + v * 0.76, 0.085, 0.08, 0.085, c, K.plain, { detail: 1, rough: 0 });
      }
    }
  },
  boat(b, p) {
    // 断面を船首から船尾へつなぐ
    const ribs = [[-2.4, 0.03, 0.95, 0.35], [-1.7, 0.5, 0.8, 0.1], [-0.6, 0.82, 0.68, 0], [0.8, 0.85, 0.66, 0], [1.9, 0.68, 0.72, 0.06], [2.3, 0.6, 0.75, 0.12]];
    const side = ([z, w, top, low], s, f) => [s * w * (0.45 + 0.55 * f), low + (top - low) * f, z];
    for (let i = 1; i < ribs.length; i++) {
      const a = ribs[i - 1], c = ribs[i];
      for (const s of [-1, 1]) {
        for (const [f0, f1, hex] of [[0, 0.55, p.color], [0.55, 0.78, p.stripe], [0.78, 1, p.color]]) b.quad(side(a, s, f0), side(c, s, f0), side(c, s, f1), side(a, s, f1), hex, K.wood);
        const rim = (r, o) => [s * (r[1] + o), r[2] + 0.02, r[0]];
        b.quad(rim(a, -0.07), rim(c, -0.07), rim(c, 0.05), rim(a, 0.05), "#a8794f", K.wood);
      }
      b.quad(side(a, -1, 0.15), side(a, 1, 0.15), side(c, 1, 0.15), side(c, -1, 0.15), "#c9a57c", K.wood);
    }
    const e = ribs.at(-1);
    b.quad(side(e, -1, 0), side(e, 1, 0), side(e, 1, 1), side(e, -1, 1), p.color, K.wood);
    for (const z of [-0.9, 0.4, 1.5]) b.box(-0.72, 0.72, 0.46, 0.51, z - 0.14, z + 0.14, "#b58a62", K.wood);
    if (p.afloat && p.x < -52) { b.box(-0.05, 0.05, 0.2, 3.6, -0.6, -0.5, "#9c7a5a", K.wood); b.tri([0, 0.9, -0.5], [0, 0.9, 1.5], [0, 3.4, -0.5], "#f4ead6", K.cloth, undefined, 0.4); }
  },
  bollard(b) { b.lathe([[0.16, -0.1], [0.13, 0.45], [0.2, 0.5], [0.2, 0.6], [0, 0.65]], "#5c5558", K.plain, 10); },
  beacon(b) {
    b.lathe([[0.55, -0.2], [0.45, 0.4], [0.3, 0.5], [0.22, 2.6], [0.42, 2.7], [0.42, 2.8], [0.24, 2.8]], "#f3e2b8", K.plaster, 12);
    b.lathe([[0.22, 2.8], [0.22, 3.3]], "#ffd98a", K.glass, 8);
    b.lathe([[0.36, 3.3], [0, 3.65]], "#c8533a", K.plain, 10);
  },
  crate(b, p) { b.box(-0.35, 0.35, 0, 0.45, -0.28, 0.28, "#bb9166", K.wood); if (p.seed > 0.4) b.box(-0.3, 0.36, 0.46, 0.85, -0.25, 0.27, "#a97f55", K.wood); },
  rock(b, p) { b.blob(0, 0.15, 0, 1, 0.62, 0.85, pick(["#9c8a7a", "#b09a84", "#8a7c76"], p.seed), K.stone, { seed: p.seed, rough: 0.2 }); },
  pot(b, p) {
    b.lathe([[0.7, -0.3], [1, 1.2], [1.12, 1.2], [1.12, 1.45], [0.95, 1.45], [0.9, 1.3], [0, 1.3]], "#c4673f", K.plain, 10);
    if (p.seed > 0.75) for (let i = 0; i < 9; i++) { const a = i * 0.7; b.tri([Math.cos(a + 0.6) * 0.3, 1.3, Math.sin(a + 0.6) * 0.3], [Math.cos(a - 0.6) * 0.3, 1.3, Math.sin(a - 0.6) * 0.3], [Math.cos(a) * 1.5, 2.6 + (i % 3) * 0.5, Math.sin(a) * 1.5], "#7f9a66", K.plain); }
    else flowers(b, 0, 2.1, 0, 1.15, p.color, p.seed);
  },
  cat(b, p) {
    b.blob(0, 0.17, 0, 0.12, 0.17, 0.16, p.color, K.plain, { rough: 0, detail: 2 });
    b.blob(0, 0.3, 0.06, 0.085, 0.14, 0.09, p.color, K.plain, { rough: 0, detail: 2 });
    b.blob(0, 0.45, 0.1, 0.09, 0.08, 0.085, p.color, K.plain, { rough: 0, detail: 2 });
    for (const s of [-1, 1]) {
      b.tri([s * 0.085, 0.49, 0.09], [s * 0.02, 0.51, 0.09], [s * 0.065, 0.6, 0.09], p.color, K.plain);
      b.blob(s * 0.05, 0.05, 0.16, 0.03, 0.12, 0.035, p.color, K.plain, { rough: 0, detail: 1 });
    }
    for (let i = 0; i < 8; i++) { const a = 2.6 + i * 0.22; b.blob(Math.cos(a) * -0.2 - 0.02, 0.04, Math.sin(a) * 0.2 - 0.08, 0.032, 0.032, 0.032, p.color, K.plain, { rough: 0, detail: 0 }); }
  },
  signpost(b) {
    b.box(-0.05, 0.05, -0.4, 2.25, -0.05, 0.05, "#8f6f52", K.wood);
    b.panel(-0.25, 1.3, 1.62, 2.08, 0.07, "#f3e6cc", K.plain);
    b.quad([1.3, 1.62, -0.07], [-0.25, 1.62, -0.07], [-0.25, 2.08, -0.07], [1.3, 2.08, -0.07], "#f3e6cc", K.plain);
    for (const z of [0.07, -0.07]) b.tri([1.3, 1.62, z], [1.58, 1.85, z], [1.3, 2.08, z], "#f3e6cc", K.plain);
  },
};

export function laundry(b, p) {
  const [[ax, az], [bx, bz]] = p.ends, len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
  b.at(ax, p.y, az, yaw, () => {
    const sag = (x) => -0.35 * (1 - (2 * x / len - 1) ** 2);
    for (let i = 0; i < 12; i++) { const x0 = (i / 12) * len, x1 = ((i + 1) / 12) * len; b.quad([x0, sag(x0) - 0.015, 0], [x1, sag(x1) - 0.015, 0], [x1, sag(x1) + 0.015, 0], [x0, sag(x0) + 0.015, 0], "#6e6258", K.plain); }
    for (let x = len * 0.2, i = 0; x < len * 0.82; i++) {
      const w = 0.45 + part(p.seed, i) * 0.4, h = 0.6 + part(p.seed, i + 5) * 0.5, y = sag(x + w / 2), c = pick(["#fbf6ec", "#f6efe4", "#9fc0d8", "#e8a08a", "#f3d68f"], part(p.seed, i + 11));
      const start = b.aux.length;
      b.quad([x, y - h, 0], [x + w, y - h, 0], [x + w, y, 0], [x, y, 0], c, K.cloth);
      // 裾だけ揺らす
      for (let v = start; v < b.aux.length; v += 4) b.aux[v + 3] = b.aux[v + 1] < 0.01 ? 1 : 0;
      x += w + 0.12;
    }
  });
}
