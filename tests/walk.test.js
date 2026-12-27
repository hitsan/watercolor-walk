import assert from "node:assert/strict";
import { test } from "node:test";

import { lightAt } from "../src/world/light.js";
import { VIEW } from "../src/ui/map.js";
import { SPOTS } from "../src/world/spots.js";
import { LIMITS, ROUTE, ground, routeEdge, timeAt } from "../src/world/terrain.js";
import { createTown } from "../src/world/town.js";
import { createSolids, move } from "../src/world/walker.js";

const town = createTown();
const solids = createSolids(town.solids);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** 目標へまっすぐ進み、ぶつかったら滑るだけの歩き方で着けるか。 */
function walk(from, to, limit = 4000) {
  let at = { ...from };
  for (let i = 0; i < limit && distance(at, to) > 0.6; i++) {
    const d = distance(at, to);
    at = move(at, ((to.x - at.x) / d) * 0.1, ((to.z - at.z) / d) * 0.1, solids);
  }
  return at;
}

test("灯台から浜まで、道に沿って歩き通せる", () => {
  let at = { x: ROUTE[0].x, z: ROUTE[0].z };
  for (const node of ROUTE) {
    at = walk(at, node);
    assert.ok(distance(at, node) <= 0.6, `(${node.x}, ${node.z}) に着けず (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) で止まる`);
  }
});

test("浜から灯台まで歩いて戻れる", () => {
  let at = { x: ROUTE.at(-1).x, z: ROUTE.at(-1).z };
  for (const node of ROUTE.toReversed()) {
    at = walk(at, node);
    assert.ok(distance(at, node) <= 0.6, `(${node.x}, ${node.z})`);
  }
});

test("名所に飛んだ直後に、建物に埋まらず四方のどこかへ動ける", () => {
  for (const { id, position: [x, z] } of SPOTS) {
    const stay = move({ x, z }, 0, 0, solids);
    assert.ok(distance(stay, { x, z }) < 0.01, id);
    const free = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => distance(move({ x, z }, dx, dz, solids), { x, z }) > 0.9);
    assert.ok(free.length >= 2, id);
  }
});

test("名所は灯台から浜へ向かって低くなる", () => {
  const heights = SPOTS.map(({ position: [x, z] }) => ground(x, z));
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] < heights[i - 1], SPOTS[i].id);
});

test("海には入れない", () => {
  for (const { x, z } of ROUTE) {
    const end = walk({ x, z }, { x: -300, z }, 6000);
    assert.ok(ground(end.x, end.z) > 0.3, `(${x}, ${z}) から西へ`);
  }
});

test("どの向きに歩き続けても、地図に載っている範囲から出ない", () => {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const end = walk({ x: 72, z: 0 }, { x: 72 + Math.cos(a) * 900, z: Math.sin(a) * 900 }, 6000);
    assert.ok(end.x > VIEW.x && end.x < VIEW.x + VIEW.w && end.z > VIEW.z && end.z < VIEW.z + VIEW.h, `(${end.x}, ${end.z})`);
  }
  assert.ok(LIMITS.minX > VIEW.x && LIMITS.maxX < VIEW.x + VIEW.w && LIMITS.minZ > VIEW.z && LIMITS.maxZ < VIEW.z + VIEW.h);
});

test("建物は通り抜けられない", () => {
  const inside = ({ x, z, yaw, hw, hd }, p) => {
    const dx = p.x - x, dz = p.z - z;
    return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < hw && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < hd;
  };
  const boxes = town.solids.filter((s) => s.hw);
  for (const { position: [x, z] } of SPOTS) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      let at = { x, z };
      for (let n = 0; n < 60; n++) {
        at = move(at, Math.cos(a), Math.sin(a), solids);
        assert.ok(!boxes.some((b) => inside(b, at)));
      }
    }
  }
});

test("建物どうしは重ならず、道をふさがない", () => {
  assert.ok(town.houses.length > 60, `${town.houses.length}軒`);
  for (const h of town.houses) {
    for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 1]]) {
      const x = h.x + (u * h.w / 2) * Math.cos(h.yaw) + (v * h.d / 2) * Math.sin(h.yaw);
      const z = h.z - (u * h.w / 2) * Math.sin(h.yaw) + (v * h.d / 2) * Math.cos(h.yaw);
      assert.ok(routeEdge(x, z) > 0, `(${h.x}, ${h.z})`);
    }
  }
});

test("街は毎回同じ形になる", () => {
  assert.deepEqual(createTown(), town);
});

test("各名所の時刻は灯台の0から浜の5まで順に進む", () => {
  SPOTS.forEach(({ position: [x, z], id }, i) => assert.ok(Math.abs(timeAt(x, z) - i) < 0.15, `${id}: ${timeAt(x, z)}`));
});

test("歩いている間に時刻が急に飛ばない", () => {
  for (let i = 1; i < ROUTE.length; i++) {
    const [a, b] = [ROUTE[i - 1], ROUTE[i]];
    for (let k = 0; k < 20; k++) {
      const at = (n) => timeAt(a.x + ((b.x - a.x) * n) / 20, a.z + ((b.z - a.z) * n) / 20);
      assert.ok(Math.abs(at(k + 1) - at(k)) < 0.12);
    }
  }
});

test("朝日は東の丘から昇り、夕日は西の海へ沈む", () => {
  const dawn = lightAt(0).sunDirection, noon = lightAt(3).sunDirection, dusk = lightAt(5).sunDirection;
  assert.ok(dawn[0] > 0.8 && dawn[1] < 0.3);
  assert.ok(dusk[0] < -0.8 && dusk[1] > 0 && dusk[1] < 0.3);
  assert.ok(noon[1] > dawn[1] && noon[1] > dusk[1]);
});
