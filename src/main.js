import { createControls } from "./ui/controls.js";
import { defaultFov, parseFov, zoom } from "./ui/lens.js";
import { createMap } from "./ui/map.js";
import { shared } from "./paint/noise.js";
import { SPOTS } from "./world/spots.js";
import { clamp } from "./math.js";
import { createPace } from "./paint/pace.js";
import { createStage } from "./paint/stage.js";
import { storage } from "./ui/storage.js";
import { ground, timeAt } from "./world/terrain.js";
import { canFly, isComplete, parseVisited, visit } from "./world/tour.js";
import { createTown } from "./world/town.js";
import { createSolids, move } from "./world/walker.js";

const STORAGE_KEY = "watercolor-walk:walked", FOV_KEY = "watercolor-walk:fov";
const EYE = 1.62, WALK = 3, RUN = 7, ARRIVE = 8;
const $ = (selector) => document.querySelector(selector);
const spotOf = (id) => SPOTS.find((spot) => spot.id === id);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const coarse = matchMedia("(pointer: coarse)").matches;

// 説明文は、出してから12秒たち、歩き始めていれば消す
const HINT_TIME = 12;
let hintAge = 0;
function showHint(text) {
  $("#hint").textContent = text;
  $("#hint").hidden = !text;
  hintAge = 0;
}

function start() {
  const town = createTown(), solids = createSolids(town.solids);
  const { renderer, scene, camera, sky, sea, boats, finish, applyLight, restore } = createStage($("#view"), town, getComputedStyle(document.body).fontFamily);
  // 利用者が変えた画角。変えていなければ画面の形に合わせる
  let fov = parseFov(storage.load(FOV_KEY));
  const wantedFov = () => fov ?? defaultFov(camera.aspect);
  const pace = createPace(Math.min(devicePixelRatio, 1.5));
  function resize() {
    renderer.setPixelRatio(pace.quality);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = wantedFov();
    camera.updateProjectionMatrix();
    finish.resize();
  }
  addEventListener("resize", resize);
  resize();
  // 描画の環境が作り直されると、描きためた絵は消える
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    restore();
    resize();
  });

  let visited = parseVisited(storage.load(STORAGE_KEY));
  let at, height, yaw, pitch, hour, speed, stride = 0, flight, here;
  const map = createMap($("#map"), town.houses, fly);

  function stand(x, z, toward, up) {
    at = { x, z }; height = ground(x, z); hour = timeAt(x, z);
    yaw = toward; pitch = up;
    speed = { forward: 0, side: 0 };
  }
  function fly(id) {
    if (flight || !canFly(visited, id)) return;
    showHint("");
    flight = { spot: spotOf(id), t: 0 };
  }
  function arrive(spot) {
    const finishing = !isComplete(visited);
    visited = visit(visited, spot.id);
    storage.save(STORAGE_KEY, JSON.stringify(visited));
    $("#title h1").textContent = spot.name;
    $("#title p").textContent = spot.time;
    map.update(visited);
    here = spot;
    if (finishing && isComplete(visited)) showHint("街をひとまわりしました。地図からどこへでも飛べます");
  }

  function goTo(spot) {
    const { position: [x, z], look } = spot;
    stand(x, z, Math.atan2(x - look[0], z - look[1]), 0.04);
    arrive(spot);
  }

  const controls = createControls($("#view"), $("#stick"));
  function advance(dt) {
    const input = controls.read();
    const amount = input.lens + input.hold * dt * 8;
    if (input.reset) { fov = undefined; storage.clear(FOV_KEY); }
    else if (amount) { fov = zoom(wantedFov(), amount); storage.save(FOV_KEY, fov.toFixed(1)); }
    if (Math.abs(camera.fov - wantedFov()) > 0.01) {
      camera.fov += (wantedFov() - camera.fov) * (still.matches ? 1 : Math.min(1, dt * 12));
      camera.updateProjectionMatrix();
    }
    // 大きく見えているときほど、ゆっくり見回す
    const drag = (coarse ? 0.0052 : 0.0034) * (camera.fov / defaultFov(camera.aspect));
    yaw += input.look.x * drag - input.turn * 1.9 * dt;
    pitch = clamp(pitch + input.look.y * drag, -1.2, 1.2);
    if (flight) {
      flight.t += dt / (still.matches ? 0.2 : 0.8);
      if (flight.t >= 1 && !flight.landed) { goTo(flight.spot); flight.landed = true; }
      finish.veil.value = flight.t < 1 ? flight.t : 2 - flight.t;
      if (flight.t >= 2) { flight = undefined; finish.veil.value = 0; }
      return;
    }
    const size = Math.max(1, Math.hypot(input.forward, input.side)), top = input.run ? RUN : WALK;
    const ease = Math.min(1, dt * 9);
    speed.forward += ((input.forward / size) * top - speed.forward) * ease;
    speed.side += ((input.side / size) * top - speed.side) * ease;
    const before = at, s = Math.sin(yaw), c = Math.cos(yaw);
    at = move(at, (-s * speed.forward + c * speed.side) * dt, (-c * speed.forward - s * speed.side) * dt, solids);
    const gone = Math.hypot(at.x - before.x, at.z - before.z);
    stride += gone;
    height += (ground(at.x, at.z) - height) * Math.min(1, dt * 12);

    const spot = SPOTS.find(({ position: [x, z] }) => Math.hypot(at.x - x, at.z - z) < ARRIVE);
    if (spot && spot !== here) arrive(spot);
  }

  function frame(dt) {
    advance(dt);
    hour += (timeAt(at.x, at.z) - hour) * Math.min(1, dt * 1.2);
    applyLight(hour, at, height, yaw);
    shared.uTime.value += still.matches ? 0 : dt;
    const bob = still.matches ? 0 : Math.sin(stride * 4.2) * 0.022;
    camera.position.set(at.x, height + EYE + bob, at.z);
    camera.rotation.set(pitch, yaw, 0);
    // 空と海の端が見えないように、歩く人を中心に置く
    sky.position.copy(camera.position);
    sea.position.set(at.x, 0, at.z);
    boats.forEach((boat, i) => {
      const t = shared.uTime.value * 0.8 + i * 1.9;
      boat.position.y = 0.1 + Math.sin(t) * 0.05;
      boat.rotation.z = Math.sin(t * 0.8) * 0.04;
    });
    map.track(at.x, at.z, yaw);
    hintAge += dt;
    if (stride && hintAge > HINT_TIME && !$("#hint").hidden) showHint("");
    finish.render(scene);
  }

  goTo(spotOf(visited.at(-1) ?? SPOTS[0].id));
  showHint(coarse ? "左下の丸で歩き、画面をなぞって見回します。2本の指で画角を変えられます" : "W・A・S・Dか矢印キーで歩き、ドラッグで見回します。Shiftで走り、ホイールで画角を変えます");

  let last;
  renderer.setAnimationLoop((now) => {
    const passed = (now - (last ?? now)) / 1000;
    last = now;
    if (pace.tick(passed)) resize();
    frame(Math.min(passed, 0.1));
  });
  $("#loading").hidden = true;

  // 自動の確認に使う。開発用サーバーでだけ有効
  if (import.meta.env.DEV) {
    window.walk = {
      frame, renderer, scene,
      state: () => ({ at, yaw, pitch, hour, visited, quality: pace.quality, height, fov: camera.fov }),
      go: (x, z, toward, up = 0) => stand(x, z, toward, up),
    };
  }
}

function showMap(open) {
  $("#map").hidden = !open;
  $("#map-toggle").setAttribute("aria-expanded", String(open));
}
$("#map-toggle").addEventListener("click", () => showMap($("#map").hidden));
// 狭い画面やタッチ操作の端末では、景色や説明文に重なるので閉じて始める
showMap(!coarse && !matchMedia("(max-width: 600px)").matches);
$("#stick").hidden = !coarse;

// 「準備中」を先に描かせてから、街を組み立てる
requestAnimationFrame(() => setTimeout(() => {
  try {
    start();
  } catch (error) {
    console.error(error);
    $("#loading").textContent = "この環境では3Dを表示できませんでした。ブラウザのハードウェアアクセラレーションを有効にして、開き直してください";
  }
}));
