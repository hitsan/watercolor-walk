// 歩く向きと視線と画角の入力。キー、ドラッグ、タッチの丸をまとめる。
const KEYS = {
  KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back", KeyA: "left", KeyD: "right",
  ArrowLeft: "turnLeft", ArrowRight: "turnRight", ShiftLeft: "run", ShiftRight: "run",
  Minus: "wide", NumpadSubtract: "wide", Equal: "narrow", Semicolon: "narrow", NumpadAdd: "narrow",
};

export function createControls(view, stick) {
  const held = new Set(), look = { x: 0, y: 0 }, push = { x: 0, y: 0 };
  let lens = 0, reset = false;

  addEventListener("keydown", (e) => {
    // Macでは、Cmdを押している間に離したキーの知らせが届かない
    if (e.metaKey) held.clear();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Digit0") reset = true;
    if (!KEYS[e.code]) return;
    held.add(e.code);
    if (e.code.startsWith("Arrow")) e.preventDefault();
  });
  addEventListener("keyup", (e) => held.delete(e.code));

  // 1本指で見回し、2本指で画角を変える
  const touches = new Map();
  const spread = () => { const [a, b] = [...touches.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); };
  view.addEventListener("pointerdown", (e) => {
    if (touches.size >= 2 || e.button !== 0) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener("pointermove", (e) => {
    const at = touches.get(e.pointerId);
    if (!at) return;
    // メニューが開くなどして、離した知らせが届かなかったとき
    if (!e.buttons) { touches.delete(e.pointerId); return; }
    const before = touches.size === 2 && spread(), dx = e.clientX - at.x, dy = e.clientY - at.y;
    at.x = e.clientX; at.y = e.clientY;
    if (before) lens += Math.log(before / spread()) * 11;
    else { look.x += dx; look.y += dy; }
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) view.addEventListener(type, (e) => touches.delete(e.pointerId));
  view.addEventListener("wheel", (e) => {
    e.preventDefault();
    // 単位が行やページのときは画素に直す。トラックパッドの細かい動きもそのまま効く
    lens += Math.min(3, Math.max(-3, (e.deltaY * [1, 33, 400][e.deltaMode]) / 100));
  }, { passive: false });

  const knob = stick.firstElementChild;
  const steer = (e) => {
    const box = stick.getBoundingClientRect(), r = box.width / 2;
    const x = (e.clientX - box.left - r) / r, y = (e.clientY - box.top - r) / r, k = 1 / Math.max(1, Math.hypot(x, y));
    push.x = x * k; push.y = y * k;
    knob.style.translate = `${push.x * r * 0.6}px ${push.y * r * 0.6}px`;
  };
  const letGo = () => { push.x = push.y = 0; knob.style.translate = ""; };
  stick.addEventListener("pointerdown", (e) => { stick.setPointerCapture(e.pointerId); steer(e); });
  stick.addEventListener("pointermove", (e) => { if (stick.hasPointerCapture(e.pointerId)) steer(e); });
  stick.addEventListener("pointerup", letGo);
  stick.addEventListener("pointercancel", letGo);
  addEventListener("blur", () => { held.clear(); letGo(); });

  const on = (name) => [...held].some((code) => KEYS[code] === name);
  return {
    /** この1コマの入力。look は前回から動かした画素数、lens は画角の変化量で、正が広角。 */
    read() {
      const far = Math.hypot(push.x, push.y);
      const input = {
        forward: on("forward") - on("back") - push.y, side: on("right") - on("left") + push.x,
        turn: on("turnRight") - on("turnLeft"), run: on("run") || far > 0.95, look: { ...look },
        lens, hold: on("wide") - on("narrow"), reset,
      };
      look.x = look.y = lens = 0;
      reset = false;
      return input;
    },
  };
}
