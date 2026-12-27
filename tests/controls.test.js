import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createControls } from "../src/ui/controls.js";

const page = new EventTarget();
globalThis.addEventListener = page.addEventListener.bind(page);
const element = (more) => Object.assign(new EventTarget(), { setPointerCapture() {} }, more);
const send = (target, type, props) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
const key = (type, code, more) => send(page, type, { code, key: code, ...more });

let view, controls;
beforeEach(() => {
  view = element();
  controls = createControls(view, element({ firstElementChild: { style: {} } }));
});
const mouse = (type, clientX, more) => send(view, type, { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, clientX, clientY: 0, ...more });

test("ドラッグで見回し、離すと止まる", () => {
  mouse("pointerdown", 0); mouse("pointermove", 30);
  assert.equal(controls.read().look.x, 30);
  mouse("pointerup", 30, { buttons: 0 }); mouse("pointermove", 90, { buttons: 0 });
  assert.equal(controls.read().look.x, 0);
});

test("右クリックでは視点が動かない", () => {
  mouse("pointerdown", 0, { button: 2, buttons: 2 }); mouse("pointermove", 50, { buttons: 0 });
  assert.equal(controls.read().look.x, 0);
});

test("離した知らせが届かなくても、ボタンを押していなければ視点は動かない", () => {
  mouse("pointerdown", 0); mouse("pointermove", 50, { buttons: 0 }); mouse("pointermove", 90, { buttons: 0 });
  assert.equal(controls.read().look.x, 0);
});

test("2本の指で画角だけを変え、1本に戻すと見回せる", () => {
  const touch = (type, pointerId, clientX) => send(view, type, { pointerId, pointerType: "touch", button: 0, buttons: 1, clientX, clientY: 0 });
  touch("pointerdown", 1, 0); touch("pointerdown", 2, 100); touch("pointermove", 2, 200);
  const input = controls.read();
  assert.ok(input.lens < 0);
  assert.equal(input.look.x, 0);
  touch("pointerup", 1, 0); touch("pointermove", 2, 210);
  assert.equal(controls.read().look.x, 10);
});

test("Cmdを押している間にキーを離しても、歩き続けない", () => {
  key("keydown", "KeyW");
  assert.equal(controls.read().forward, 1);
  key("keydown", "MetaLeft", { key: "Meta", metaKey: true });
  assert.equal(controls.read().forward, 0);
});

test("ウィンドウを離れると止まる", () => {
  key("keydown", "KeyW"); send(page, "blur");
  assert.equal(controls.read().forward, 0);
});
