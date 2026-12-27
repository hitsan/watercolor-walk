import assert from "node:assert/strict";
import { test } from "node:test";

import { SPOTS } from "../src/world/spots.js";
import { canFly, isComplete, nextSpot, parseVisited, visit } from "../src/world/tour.js";

const ids = SPOTS.map((s) => s.id);

test("名所は灯台から入り江の浜へ下る順に並ぶ", () => {
  assert.deepEqual(ids, ["lighthouse", "stairs", "plaza", "market", "harbor", "cove"]);
});

test("地図からは、訪れた名所と次の名所にだけ飛べる", () => {
  const visited = ["lighthouse", "stairs"];
  assert.deepEqual(ids.filter((id) => canFly(visited, id)), ["lighthouse", "stairs", "plaza"]);
});

test("歩いて順番を飛ばしても、次はまだ訪れていない最初の名所になる", () => {
  const visited = visit(visit([], "lighthouse"), "plaza");
  assert.equal(nextSpot(visited), "stairs");
  assert.deepEqual(ids.filter((id) => canFly(visited, id)), ["lighthouse", "stairs", "plaza"]);
});

test("ひとまわりするとどこへでも飛べる", () => {
  assert.ok(isComplete(ids));
  assert.equal(nextSpot(ids), undefined);
  assert.ok(ids.every((id) => canFly(ids, id)));
  assert.ok(!isComplete(ids.slice(0, 5)));
});

test("同じ名所を何度訪れても記録は増えない", () => {
  assert.deepEqual(visit(visit([], "lighthouse"), "lighthouse"), ["lighthouse"]);
});

test("保存された記録が壊れていたら最初から始める", () => {
  assert.deepEqual(parseVisited('["lighthouse","plaza"]'), ["lighthouse", "plaza"]);
  for (const broken of [null, "", "{", "3", '["nowhere"]', '["cove","cove"]']) {
    assert.deepEqual(parseVisited(broken), [], String(broken));
  }
});
