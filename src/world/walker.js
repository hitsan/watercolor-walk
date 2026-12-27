// 歩ける範囲の規則。壁に当たったら壁沿いに滑らせる。
import { toLocal, toWorld } from "../math.js";
import { LIMITS, ground } from "./terrain.js";

const RADIUS = 0.34;
const CELL = 8;
const SHORE = 0.35;    // これより低い所は水
const MAX_RISE = 0.62; // 0.5m先との高低差がこれを超えたら崖とみなす

/** 円 {x,z,r} と向きつきの箱 {x,z,yaw,hw,hd} を、場所で引けるようにする。 */
export function createSolids(list) {
  const cells = new Map();
  for (const solid of list) {
    const reach = (solid.r ?? Math.hypot(solid.hw, solid.hd)) + RADIUS;
    for (let i = Math.floor((solid.x - reach) / CELL); i <= Math.floor((solid.x + reach) / CELL); i++) {
      for (let j = Math.floor((solid.z - reach) / CELL); j <= Math.floor((solid.z + reach) / CELL); j++) {
        const key = `${i},${j}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(solid);
      }
    }
  }
  return (x, z) => cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
}

/** 物にめり込んでいれば外へ押し出す。箱なら最も近い面へ出す。 */
function pushOut(p, s) {
  if (s.r) {
    const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), min = s.r + RADIUS;
    if (d >= min) return p;
    return d ? { x: s.x + (dx * min) / d, z: s.z + (dz * min) / d } : { x: s.x + min, z: s.z };
  }
  let [u, v] = toLocal(s, p.x, p.z);
  const w = s.hw + RADIUS, h = s.hd + RADIUS;
  if (Math.abs(u) >= w || Math.abs(v) >= h) return p;
  if (w - Math.abs(u) < h - Math.abs(v)) u = Math.sign(u || 1) * w;
  else v = Math.sign(v || 1) * h;
  const [x, z] = toWorld(s, u, v);
  return { x, z };
}

function canStep(from, to) {
  if (to.x < LIMITS.minX || to.x > LIMITS.maxX || to.z < LIMITS.minZ || to.z > LIMITS.maxZ) return false;
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  if (d < 1e-9) return true;
  const ahead = ground(to.x + ((to.x - from.x) / d) * 0.5, to.z + ((to.z - from.z) / d) * 0.5);
  return ahead >= SHORE && Math.abs(ahead - ground(to.x, to.z)) <= MAX_RISE;
}

function stepOnce(at, dx, dz, solids) {
  for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]]) {
    let to = { x: at.x + mx, z: at.z + mz };
    for (let i = 0; i < 4; i++) {
      for (const s of solids(to.x, to.z)) to = pushOut(to, s);
    }
    const wedged = solids(to.x, to.z).some((s) => { const q = pushOut(to, s); return Math.hypot(q.x - to.x, q.z - to.z) > 0.02; });
    if (!wedged && canStep(at, to)) return to;
  }
  return at;
}

export function move(at, dx, dz, solids) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
  let p = at;
  for (let i = 0; i < n; i++) p = stepOnce(p, dx / n, dz / n, solids);
  return p;
}
