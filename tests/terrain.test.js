import assert from "node:assert/strict";
import { test } from "node:test";

import { routeEdge, survey, terrain, timeAt } from "../src/world/terrain.js";

test("まとめて調べた高さ・道の縁・時刻は、別々に調べた値と同じ", () => {
  for (let x = -120; x <= 160; x += 13.7) {
    for (let z = -120; z <= 120; z += 11.3) {
      assert.deepEqual(survey(x, z), { y: terrain(x, z), edge: routeEdge(x, z), time: timeAt(x, z) });
    }
  }
});
