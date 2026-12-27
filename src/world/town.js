// 街の配置。乱数の種を固定しているので、毎回同じ街になる。描画はしない。
import { lerp, random, toLocal, toWorld } from "../math.js";
import { PLAZA, ROUTE, coastX, ground, inlandAt, routeEdge, sandAt, segment, terrain } from "./terrain.js";

const WHITE = ["#fbf5ea", "#f7efe0", "#fdf9f1", "#f3ead9"];
const OCHRE = ["#e79a5c", "#dd8350", "#f0bd74", "#eacb94", "#d97757", "#f3dcb2"];
const CREAM = ["#f6e7cc", "#f1d9b4", "#fbf3e3", "#eec9a0", "#f3e2c8"];
const BLUE = ["#2f5f9f", "#3a76b0", "#28528a"];
const SHUTTER = ["#4f7f8c", "#5b8a6b", "#3a6a94", "#a0563c", "#6a7f9a"];
const STYLES = {
  cottage: { walls: WHITE, shutters: SHUTTER, width: [6, 8], depth: [5, 6.5], floors: [1, 1], flat: 0 },
  alley: { walls: WHITE, shutters: BLUE, width: [4.6, 7], depth: [4.5, 6.5], floors: [1, 2], flat: 0.6 },
  plaza: { walls: WHITE.concat(CREAM), shutters: SHUTTER, width: [6.5, 9], depth: [6, 7.5], floors: [2, 2], flat: 0, balcony: 0.6, arch: 0.4 },
  market: { walls: OCHRE, shutters: SHUTTER, width: [5.5, 7.5], depth: [6, 7.5], floors: [2, 3], flat: 0, balcony: 0.6, arch: 0.5 },
  harbor: { walls: CREAM, shutters: SHUTTER, width: [5.5, 8], depth: [5.5, 7], floors: [2, 2], flat: 0, balcony: 0.3, arch: 0.6 },
  slope: { walls: WHITE.concat(CREAM), shutters: SHUTTER, width: [5.5, 8.5], depth: [5, 7], floors: [1, 2], flat: 0.15 },
};

const corners = (h, grow = 0) => [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => toWorld(h, u * (h.w / 2 + grow), v * (h.d / 2 + grow)));

function overlaps(p, q) {
  const a = corners(p, 0.15), b = corners(q, 0.15);
  for (const yaw of [p.yaw, p.yaw + Math.PI / 2, q.yaw, q.yaw + Math.PI / 2]) {
    const project = (pts) => pts.map(([x, z]) => x * Math.cos(yaw) - z * Math.sin(yaw));
    const s = project(a), t = project(b);
    if (Math.max(...s) < Math.min(...t) || Math.max(...t) < Math.min(...s)) return false;
  }
  return true;
}

/** 置くための道具。乱数は呼ぶ順に使うので、置く順番を変えると街の形が変わる。 */
function createSite() {
  const rnd = random(20);
  const between = (a, b) => lerp(a, b, rnd());
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const houses = [], solids = [], props = [];
  // 置くだけの物、円でぶつかる物、箱でぶつかる物
  const prop = (type, x, z, more) => props.push({ type, x, z, y: ground(x, z), yaw: 0, ...more });
  const solid = (type, x, z, r, more) => { solids.push({ x, z, r }); prop(type, x, z, more); };
  const boxed = (type, x, z, hw, hd, more) => { solids.push({ x, z, yaw: more.yaw, hw, hd }); prop(type, x, z, more); };

  function draft(style) {
    const s = STYLES[style];
    return {
      style, w: between(...s.width), d: between(...s.depth), floors: Math.round(between(...s.floors)),
      wall: pick(s.walls), shutter: pick(s.shutters), flat: rnd() < s.flat, balcony: rnd() < (s.balcony ?? 0), arch: rnd() < (s.arch ?? 0.15),
      seed: rnd(),
    };
  }
  function clear(h, margin) {
    for (let u = -1; u <= 1; u += 0.25) {
      for (let v = -1; v <= 1; v += 0.25) {
        const [x, z] = toWorld(h, (u * h.w) / 2, (v * h.d) / 2);
        if (routeEdge(x, z) < margin || inlandAt(x, z) < 3) return false;
      }
    }
    return !houses.some((other) => Math.hypot(other.x - h.x, other.z - h.z) < 14 && overlaps(h, other));
  }
  function place(h, margin) {
    if (!clear(h, margin)) return false;
    // 床は正面の地面に合わせ、斜面の下側は基礎で埋める
    const front = [0, -0.35, 0.35].map((u) => ground(...toWorld(h, u * h.w, h.d / 2 + 0.4)));
    h.y = front[0];
    h.base = Math.min(...corners(h).map(([x, z]) => terrain(x, z)), ...front) - 1;
    h.height = h.floors * 2.9 + 0.3 + h.seed * 0.5;
    houses.push(h);
    solids.push({ x: h.x, z: h.z, yaw: h.yaw, hw: h.w / 2, hd: h.d / 2 });
    return true;
  }

  // 道の両側に、正面を道へ向けて並べる
  function line(from, to, style, { gap, space, chance = 1 }) {
    for (const side of [-1, 1]) {
      const start = between(0, 1.5);
      for (let i = from; i < to; i++) {
        const { len, dx, dz, half, on } = segment(i), yaw = Math.atan2(dz * side, -dx * side);
        for (let s = i === from ? start : 0; s < len; s += 0.5) {
          if (rnd() > chance) { s += 4; continue; }
          const h = draft(style);
          for (let tries = 0; tries < 5; tries++) {
            const [x, z] = on(s, side * (half(s) + gap + tries * 0.4 + h.d / 2));
            if (place(Object.assign(h, { x, z, yaw }), gap * 0.8)) { s += h.w / 2 + between(...space); break; }
          }
        }
      }
    }
  }

  const blocked = (x, z, r) => solids.some((s) => {
    if (s.r) return Math.hypot(x - s.x, z - s.z) < s.r + r;
    const [u, v] = toLocal(s, x, z);
    return Math.abs(u) < s.hw + r && Math.abs(v) < s.hd + r;
  });
  return { rnd, between, pick, houses, solids, prop, solid, boxed, blocked, draft, place, line, props };
}

function placeHouses({ rnd, between, draft, place, line }) {
  line(4, 8, "alley", { gap: 0.3, space: [0, 0.4] });
  for (let a = 0; a < Math.PI * 2; a += 0.06) {
    const h = draft("plaza"), r = PLAZA.r + 0.6 + h.d / 2;
    Object.assign(h, { x: PLAZA.x + Math.cos(a) * r, z: PLAZA.z + Math.sin(a) * r, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) });
    place(h, 0.4);
  }
  line(11, 15, "market", { gap: 0.4, space: [0, 0.3] });
  line(15, 18, "harbor", { gap: 0.4, space: [0.1, 0.8] });
  for (const z of [29, 36, 43, 50]) {
    const h = draft("harbor");
    place(Object.assign(h, { x: -19 + h.d / 2 + 0.9, z: z + between(-0.5, 0.5), yaw: -Math.PI / 2 }), 0.4);
  }
  line(0, 4, "cottage", { gap: 2.5, space: [5, 12], chance: 0.1 });
  for (let i = 0; i < 1500; i++) {
    const x = between(-30, 135), z = between(-48, 84);
    if (inlandAt(x, z) < 9 || routeEdge(x, z) < 3.5 || Math.hypot(x - 92, z + 64) < 42) continue;
    const slope = Math.hypot(terrain(x + 2, z) - terrain(x - 2, z), terrain(x, z + 2) - terrain(x, z - 2)) / 4;
    if (slope > 0.6 || rnd() < z / 110) continue;
    // 斜面の家は海のほうを向く
    place(Object.assign(draft("slope"), { x, z, yaw: -Math.PI / 2 + between(-0.45, 0.45) }), 2);
  }
}

// 灯台
function placeLighthouse({ rnd, solid, boxed, blocked }) {
  solid("lighthouse", 95, -67, 3.6);
  for (const [x, z, s] of [[70, -60.5, 1.1], [83, -51.5, 1], [86, -71, 1.2], [101, -60, 1.3], [60, -57, 0.9], [57, -42, 1]]) solid("cypress", x, z, 0.4, { scale: s, seed: 0.4 });
  // 灯台の道の海側の低い石垣
  for (const i of [1, 2, 3]) {
    const { a, len, dx, dz, on } = segment(i);
    for (let s = 0.8; s < len - 0.5; s += 1.5) {
      const [x, z] = on(s, -a.half - 0.9);
      if (routeEdge(x, z) < 0.35 || blocked(x, z, 0.7)) continue;
      boxed("wall", x, z, 0.8, 0.25, { yaw: Math.atan2(-dz, dx), seed: rnd() });
    }
  }
}

// 広場
function placePlaza({ rnd, solid }) {
  for (const [x, z, s] of [[79, -3.5, 1.25], [65, 11.5, 1.15], [81.5, 11, 1]]) solid("plane", x, z, 1.25, { scale: s, seed: rnd() });
  solid("fountain", 75.5, 4.5, 2.1);
  for (const [x, z, c] of [[72.5, -6, "#d9793f"], [81.5, 3.6, "#e2a24c"], [73, 13, "#cf5a3c"]]) {
    solid("cafe", x, z, 1.25, { color: c, yaw: rnd() * 3 });
  }
}

// 市場の屋台。道の真ん中はあける
function placeMarket({ rnd, pick, boxed }) {
  for (const i of [12, 13]) {
    const { len, dx, dz, half, on } = segment(i);
    for (const side of [-1, 1]) {
      for (let s = side > 0 ? 2 : 3.4; s < len - 1; s += 4.3) {
        const [x, z] = on(s, side * (half(s) - 0.75));
        boxed("stall", x, z, 1.35, 0.65, { yaw: Math.atan2(dz * side, -dx * side), color: pick(["#c8402f", "#d9603a", "#e8b45a", "#b8352c"]), seed: rnd() });
      }
    }
  }
}

// 港
function placeHarbor({ rnd, pick, prop, solid, boxed }) {
  for (const [x, z, yaw, c] of [[-35, 31.5, 0.5, "#f2efe6"], [-38.5, 47, 1.3, "#e9e2d2"], [-24, 47, -0.3, "#dfe9ea"]]) {
    boxed("boat", x, z, 0.95, 2.4, { yaw, color: c, y: ground(x, z) + 0.1, stripe: pick(["#3a76b0", "#c8402f", "#5b8a6b"]) });
  }
  for (const [x, z, yaw, c] of [[-46.5, 35, 0.2, "#f4f0e6"], [-49, 48, 1.4, "#3a76b0"], [-58, 39, 1.2, "#f0e6d0"], [-63, 49, 2.2, "#c8533a"], [-75, 34, 0.7, "#f4f0e6"], [-88, 47, 1.9, "#eadfca"]]) {
    prop("boat", x, z, { yaw, color: c, y: 0.12, afloat: true, stripe: pick(["#3a76b0", "#c8402f", "#f4f0e6"]) });
  }
  for (const [x, z] of [[-42, 30], [-42, 36], [-42, 47.5], [-36, 27.7], [-30, 27.7]]) solid("bollard", x, z, 0.2);
  solid("beacon", -62.6, 43, 0.5);
  for (const [x, z] of [[-26.5, 29.5], [-25.2, 29.3], [-25.8, 30.6], [-33.5, 48.6]]) solid("crate", x, z, 0.45, { yaw: rnd(), seed: rnd() });
}

// 浜
function placeBeach({ rnd, between, prop, solid, boxed, blocked }) {
  for (let i = 0; i < 60; i++) {
    const z = between(58, 110), x = coastX(z) + between(1, 42), r = between(0.15, 1) ** 2 * 1.3 + 0.15;
    if (routeEdge(x, z) < r + 0.3 || blocked(x, z, r)) continue;
    const at = { scale: r, seed: rnd() };
    if (r > 0.45) solid("rock", x, z, r * 0.85, at); else prop("rock", x, z, at);
  }
  boxed("boat", -62, 77, 0.95, 2.4, { yaw: 2.3, color: "#f2efe6", stripe: "#3a76b0" });
}

// 家の前の植木鉢と、路地や市場に渡した洗濯物
function placeHouseDetails({ rnd, between, pick, houses, prop, solid, blocked }) {
  for (const h of houses) {
    if (routeEdge(h.x, h.z) > 8) continue;
    for (const u of [-0.42, 0.42]) {
      if (rnd() < (h.style === "alley" ? 0.15 : 0.5)) continue;
      const [x, z] = toWorld(h, u * h.w, h.d / 2 + 0.32), r = between(0.2, 0.3);
      if (blocked(x, z, 0) || routeEdge(x, z) < -0.35) continue;
      solid("pot", x, z, r, { scale: r, seed: rnd(), color: pick(["#e8863a", "#e5573f", "#f3c04b", "#d95f8c", "#f6f0f0"]) });
    }
  }
  const ropes = [[4, 0.5], [5, 0.3], [6, 0.35], [6, 0.8], [7, 0.3], [11, 0.5], [12, 0.15], [13, 0.2], [13, 0.7], [14, 0.6], [15, 0.4], [16, 0.5]];
  for (const [i, t] of ropes) {
    const { len, half, on } = segment(i), s = t * len, [x, z] = on(s), y = ground(x, z) + 4.3;
    // ロープより背の高い家の壁に当たるまで伸ばす。両側に届いたときだけ渡す
    const ends = [-1, 1].map((side) => {
      for (let off = half(s); off < 8; off += 0.1) {
        const end = on(s, side * off);
        const tall = houses.some((h) => {
          const [u, v] = toLocal(h, ...end);
          return h.y + h.height > y + 0.1 && Math.abs(u) < h.w / 2 && Math.abs(v) < h.d / 2;
        });
        if (tall) return end;
      }
    });
    if (ends[0] && ends[1]) prop("laundry", x, z, { ends, y, seed: rnd() });
  }
}

// 猫
function placeCats({ prop, blocked }) {
  for (const [x, z, yaw, c] of [[40.6, -24.3, 1.4, "#d98a45"], [69, -4, 0.4, "#5a5048"], [11, 22.2, -0.6, "#efe6da"], [-38, 41, -1.9, "#d98a45"], [80.5, -59.5, -2, "#8d8278"], [-65, 79, -1.6, "#5a5048"]]) {
    if (!blocked(x, z, 0.1)) prop("cat", x, z, { yaw, color: c });
  }
}

// 道しるべ
function placeSignposts({ solids, prop }) {
  for (const [x, z, name, to] of [[68.5, -57.2, "階段の路地", 4], [46.6, -24.2, "広場", 8], [60.8, 7.8, "市場通り", 11], [2.5, 22.6, "港", 16], [-27.6, 46, "入り江の浜", 20]]) {
    const target = ROUTE[to];
    prop("signpost", x, z, { name, yaw: Math.atan2(-(target.z - z), target.x - x) });
    solids.push({ x, z, r: 0.12 });
  }
}

// 草木
function placePlants({ rnd, between, prop, solid, blocked }) {
  for (let i = 0; i < 5200; i++) {
    const x = between(-95, 155), z = between(-115, 115);
    if (inlandAt(x, z) < 5) continue;
    const edge = routeEdge(x, z), y = terrain(x, z), kind = rnd(), sandy = sandAt(x, z) > 0.4;
    const nearLight = Math.hypot(x - 72, z + 58) < 34;
    if (edge < 0.7 || (edge > 45 && rnd() < 0.6) || sandy) continue;
    const near = edge < 7;
    if (kind < 0.05 && edge > 2.2 && !blocked(x, z, 1)) solid("cypress", x, z, 0.35, { scale: between(0.7, 1.4), seed: rnd(), y });
    else if (kind < 0.14 && edge > 3 && !blocked(x, z, 2)) solid("olive", x, z, 0.4, { scale: between(0.8, 1.3), seed: rnd(), y });
    else if (kind < 0.5 && (nearLight || near) && !blocked(x, z, 0.4)) prop("lavender", x, z, { scale: between(0.7, 1.2), seed: rnd(), y });
    else if (kind < (near ? 0.95 : 0.5) && !blocked(x, z, 0.5)) prop("shrub", x, z, { scale: between(0.4, 1.1), seed: rnd(), y });
  }
  for (let i = 0; i < 14000; i++) {
    const x = between(-70, 115), z = between(-80, 82), edge = routeEdge(x, z);
    if (edge < 0.15 || edge > 11 || inlandAt(x, z) < 3 || sandAt(x, z) > 0.5 || blocked(x, z, 0)) continue;
    prop("grass", x, z, { seed: rnd(), y: terrain(x, z), scale: between(0.8, 1.5) });
  }
}

export function createTown() {
  const site = createSite();
  placeHouses(site);
  placeLighthouse(site);
  placePlaza(site);
  placeMarket(site);
  placeHarbor(site);
  placeBeach(site);
  placeHouseDetails(site);
  placeCats(site);
  placeSignposts(site);
  placePlants(site);
  const { houses, solids, props } = site;
  return { houses, solids, props };
}
