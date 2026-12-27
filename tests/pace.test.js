import assert from "node:assert/strict";
import { test } from "node:test";

import { createPace } from "../src/paint/pace.js";

/** 画質から1コマの秒数を返す関数を渡し、seconds 秒ぶん動かす。 */
function run(pace, cost, seconds) {
  for (let t = 0; t < seconds;) { const dt = cost(pace.quality); pace.tick(dt); t += dt; }
  return pace.quality;
}

test("30fpsに制限された端末では画質を下げない", () => {
  assert.equal(run(createPace(1.5), () => 1 / 30, 120), 1.5);
});

test("重い環境では、動きがなめらかになるまで画質を下げる", () => {
  const quality = run(createPace(1.5), (q) => 0.06 * q, 60);
  assert.ok(quality < 1.5 && quality >= 0.5);
  assert.ok(0.06 * quality < 1 / 24);
});

test("画質を下げても速くならないなら、元の画質に戻す", () => {
  assert.equal(run(createPace(1.5), () => 1 / 15, 120), 1.5);
});

test("一時的に重かっただけなら、画質を元に戻す", () => {
  const pace = createPace(1.5);
  assert.ok(run(pace, (q) => 0.06 * q, 30) < 1.5);
  assert.equal(run(pace, () => 1 / 60, 120), 1.5);
});

test("画質の上げ下げを繰り返し続けない", () => {
  const pace = createPace(1.5), cost = (q) => 0.04 * q;
  run(pace, cost, 120);
  const seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(run(pace, cost, 5));
  assert.equal(seen.size, 1);
});

test("タブを離れて戻ったときの長い1コマでは下げない", () => {
  const pace = createPace(1.5);
  run(pace, () => 1 / 60, 5);
  pace.tick(40);
  assert.equal(run(pace, () => 1 / 60, 5), 1.5);
});
