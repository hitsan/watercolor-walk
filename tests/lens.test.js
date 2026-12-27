import assert from "node:assert/strict";
import { test } from "node:test";

import { MAX_FOV, MIN_FOV, defaultFov, parseFov, zoom } from "../src/ui/lens.js";

test("正の量で広がり、負の量で狭まる", () => {
  assert.ok(zoom(64, 1) > 64);
  assert.ok(zoom(64, -1) < 64);
});

test("画角は決めた範囲に収まる", () => {
  assert.equal(zoom(64, 100), MAX_FOV);
  assert.equal(zoom(64, -100), MIN_FOV);
});

test("同じ量を戻すと元の画角になる", () => {
  assert.ok(Math.abs(zoom(zoom(64, 1), -1) - 64) < 1e-9);
});

test("縦長の画面では広めから始まる", () => {
  assert.ok(defaultFov(0.5) > defaultFov(1.8));
});

test("保存された画角が壊れていたら使わない", () => {
  assert.equal(parseFov("72.5"), 72.5);
  for (const broken of [null, "", "abc", "5", "500", "NaN"]) assert.equal(parseFov(broken), undefined, String(broken));
});
