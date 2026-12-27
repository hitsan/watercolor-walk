import assert from "node:assert/strict";
import { test } from "node:test";

import { createShade } from "../src/paint/shade.js";

const at = (degrees) => { const a = (degrees * Math.PI) / 180; return [Math.cos(a), Math.sin(a), 0]; };

test("最初は必ず影を描く", () => {
  assert.equal(createShade().follow([0, 0, 0], at(30)), true);
});

test("止まっていて光も変わらなければ、描き直さない", () => {
  const shade = createShade();
  shade.follow([0, 0, 0], at(30));
  assert.equal(shade.follow([0.4, 0.3, -0.4], at(30)), false);
});

test("影の範囲は2mごとに動き、動いたら描き直す", () => {
  const shade = createShade();
  shade.follow([0, 0, 0], at(30));
  assert.equal(shade.follow([1.2, 0, 0], at(30)), true);
  assert.deepEqual(shade.center, [2, 0, 0]);
});

test("わずかな光の変化は、見てわかる大きさになるまでためる", () => {
  const shade = createShade();
  shade.follow([0, 0, 0], at(30));
  let drawn = 0;
  for (let i = 1; i <= 100; i++) if (shade.follow([0, 0, 0], at(30 + i / 100))) drawn++;
  assert.ok(drawn >= 3 && drawn <= 5, `${drawn}回`);
  // 影が実際の光から大きくずれない
  const gap = Math.hypot(...shade.direction.map((v, i) => v - at(31)[i]));
  assert.ok(gap < 0.005, `${gap}`);
});

test("光の向きの配列を使い回されても、変化に気づく", () => {
  const shade = createShade(), light = at(30);
  shade.follow([0, 0, 0], light);
  light.splice(0, 3, ...at(40));
  assert.equal(shade.follow([0, 0, 0], light), true);
});
