// 街の地形。x は東、z は南、y は高さ（メートル）。海は西にある。
// 描画と歩行の両方がここの高さを使うので、見た目と足元がずれない。
import { clamp, lerp, smooth } from "../math.js";

export const BOUNDS = { minX: -130, maxX: 170, minZ: -130, maxZ: 130 };
// 歩ける範囲。地図に載っている範囲より少し内側に置く
export const LIMITS = { minX: -92, maxX: 127, minZ: -89, maxZ: 95 };

// 灯台から浜まで下る道。half は道幅の半分、time は時刻（0=灯台の夜明け … 5=浜の夕暮れ）、
// steps はその点から次の点までが階段であることを表す。
const node = (x, z, y, half, time, steps = false) => ({ x, z, y, half, time, steps });
export const ROUTE = [
  node(87, -62, 42.5, 2.6, 0),
  node(77, -56, 40, 2.4, 0),
  node(64, -52, 37, 2.1, 0.25),
  node(53, -45, 32.8, 2, 0.5),
  node(44, -38, 30, 1.9, 0.8, true),
  node(42, -26, 25, 1.9, 1),
  node(45, -21, 25, 1.9, 1.05, true),
  node(54, -9, 20.4, 2.4, 1.5),
  node(61, -3, 20, 3, 1.8),
  node(70, 3, 20, 4, 2),
  node(59, 13, 19.4, 3, 2.3),
  node(46, 18, 16.8, 2.8, 2.55),
  node(34, 21, 14, 4, 2.8),
  node(20, 22, 12, 4.6, 3),
  node(6, 25, 10.4, 4, 3.2),
  node(-6, 29, 7.4, 2.6, 3.5),
  node(-14, 32, 5, 2.6, 3.75, true),
  node(-22.5, 35.2, 1.6, 3, 3.9),
  node(-29, 37, 1.6, 4, 4),
  node(-30, 47, 1.7, 2.6, 4.2),
  node(-36, 55, 3, 2, 4.4),
  node(-47, 62, 3.6, 2, 4.6),
  node(-58, 68, 2.2, 2.4, 4.8),
  node(-70, 74, 1.3, 5, 5),
];

/** 道の i 番目の区間。dx, dz は進む向き、on は始点から s 進んで左右へ off ずれた位置を返す。 */
export function segment(i) {
  const a = ROUTE[i], b = ROUTE[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
  const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
  return { a, b, len, dx, dz, half: (s) => lerp(a.half, b.half, s / len), on: (s, off = 0) => [a.x + dx * s - dz * off, a.z + dz * s + dx * off] };
}

// 道より広い平らな場所
export const PLAZA = { x: 72, z: 4, r: 14.5 };
const PADS = [
  { ...PLAZA, y: 20, time: 2 },
  { x: 93, z: -66, r: 8, y: 42.5, time: 0 },
  { x: -32, z: 38.5, hx: 9, hz: 11, y: 1.6, time: 4 },
];

// 水面に切り立つ石積み。上面を歩ける
export const PLATFORMS = [
  { x: -32.5, z: 38.5, hx: 10.5, hz: 11.5, y: 1.68 },
  { x: -53, z: 43, hx: 11, hz: 1.5, y: 1.45 },
];

// 海岸線の [z, x]。地形の端（BOUNDS）より外まで用意する
const COAST = [
  [-190, 92], [-130, 66], [-100, 55], [-78, 50], [-56, 42], [-30, 14], [0, -12], [20, -28], [32, -36], [49, -37],
  [58, -52], [66, -68], [76, -86], [95, -108], [130, -135], [190, -170],
];

/** 海岸線の点をなめらかな曲線で結ぶ。 */
export function coastX(z) {
  let i = 1;
  while (i < COAST.length - 3 && COAST[i + 1][0] < z) i++;
  const [z1, x1] = COAST[i], [z2, x2] = COAST[i + 1];
  const tangent = ([za, xa], [zb, xb]) => ((xb - xa) / (zb - za)) * (z2 - z1);
  const t = clamp((z - z1) / (z2 - z1)), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x1 + (t3 - 2 * t2 + t) * tangent(COAST[i - 1], COAST[i + 1]) + (3 * t2 - 2 * t3) * x2 + (t3 - t2) * tangent(COAST[i], COAST[i + 2]);
}
/** 海岸からの距離。海の中は負。 */
export const inlandAt = (x, z) => (x - coastX(z)) * 0.75;

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const u = smooth(0, 1, x - ix), v = smooth(0, 1, z - iz);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}

// 道の区間。近さを何十万回も調べるので、割り算の分母まで先に計算しておく
const SPANS = ROUTE.slice(1).map((b, i) => {
  const a = ROUTE[i], dx = b.x - a.x, dz = b.z - a.z;
  return { a, b, dx, dz, squared: dx * dx + dz * dz };
});

/** 道と広場への近さ。edge は縁までの距離（内側は負）で、y と time は近いものほど強く混ぜる。 */
function nearRoute(x, z) {
  let edge = Infinity, sum = 0, ySum = 0, timeTotal = 0, timeSum = 0;
  const add = (e, y, time) => {
    edge = Math.min(edge, e);
    const out = Math.max(0, e), cubed = out * out * out;
    const w = 1 / (0.02 + cubed * out);
    sum += w; ySum += w * y;
    const tw = 1 / (1 + cubed);
    timeTotal += tw; timeSum += tw * time;
  };
  // Math.hypot は遅いので、ここでは使わない
  const length = (dx, dz) => Math.sqrt(dx * dx + dz * dz);
  for (const { a, b, dx, dz, squared } of SPANS) {
    const px = x - a.x, pz = z - a.z, t = clamp((px * dx + pz * dz) / squared);
    add(length(px - dx * t, pz - dz * t) - lerp(a.half, b.half, t), lerp(a.y, b.y, t), lerp(a.time, b.time, t));
  }
  for (const p of PADS) {
    const e = p.r ? length(x - p.x, z - p.z) - p.r : Math.max(Math.abs(x - p.x) - p.hx, Math.abs(z - p.z) - p.hz);
    add(e, p.y, p.time);
  }
  return { edge, y: ySum / sum, time: timeSum / timeTotal };
}

export const routeEdge = (x, z) => nearRoute(x, z).edge;
export const timeAt = (x, z) => nearRoute(x, z).time;
/** 0 は草地、1 は砂浜。 */
export const sandAt = (x, z) => smooth(52, 64, z) * (1 - smooth(14, 26, inlandAt(x, z)));

function wild(x, z, inland) {
  const hill = 30 * Math.exp(-((x - 92) ** 2 + (z + 64) ** 2) / 3600);
  const slope = smooth(0, 9, inland) * (hill + 0.24 * inland);
  const sand = Math.max(0, inland) * 0.07 + smooth(16, 55, inland) * 15 + smooth(60, 160, inland) * 14;
  const bumps = (noise(x * 0.07, z * 0.07) - 0.5) * 3 + (noise(x * 0.3, z * 0.3) - 0.5) * 0.5;
  return lerp(slope, sand, smooth(48, 66, z)) + bumps * smooth(6, 24, inland);
}

/** 地形の高さ、道の縁までの距離、時刻をまとめて調べる。 */
export function survey(x, z) {
  const inland = inlandAt(x, z), { edge, y, time } = nearRoute(x, z);
  const land = lerp(y, wild(x, z, inland), smooth(0.8, 11, edge));
  if (inland >= 0) return { y: land, edge, time };
  const drop = smooth(0, 4, -inland);
  return { y: lerp(land, -Math.min(8, 1.5 + 0.25 * -inland), drop), edge, time };
}
export const terrain = (x, z) => survey(x, z).y;

export function ground(x, z) {
  let y = terrain(x, z);
  for (const p of PLATFORMS) {
    if (Math.abs(x - p.x) <= p.hx && Math.abs(z - p.z) <= p.hz) y = Math.max(y, p.y);
  }
  return y;
}
