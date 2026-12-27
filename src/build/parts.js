// 家と小物の両方で使う、色の選び方と小さな部品。
import { KIND as K } from "./geometry.js";

export const IRON = "#4b4a50";
export const pick = (list, seed) => list[Math.floor(seed * 9973) % list.length];
export const part = (seed, n) => { const v = Math.sin(seed * 917.3 + n * 41.7) * 4375.5; return v - Math.floor(v); };

export function flowers(b, x, y, z, r, color, seed) {
  b.foliage(x, y, z, r, r * 0.8, r, "#7f9c50", { seed, detail: 1, leaves: 26, size: r * 0.5 });
  for (let i = 0; i < 5; i++) {
    const a = part(seed, i) * 6.3, d = r * 0.75;
    b.blob(x + Math.cos(a) * d, y + r * (0.2 + part(seed, i + 9) * 0.7), z + Math.sin(a) * d, r * 0.3, r * 0.3, r * 0.3, color, K.plain, { detail: 0 });
  }
}
export function arch(b, x, y, w, h, color, kind, z) {
  b.panel(x - w / 2, x + w / 2, y, y + h, z, color, kind);
  for (let i = 0; i < 8; i++) {
    const p = (k) => [x + Math.cos((k / 8) * Math.PI) * w / 2, y + h + Math.sin((k / 8) * Math.PI) * w / 2, z];
    b.tri([x, y + h, z], p(i), p(i + 1), color, kind);
  }
}
