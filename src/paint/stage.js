// 描画の準備。画面、カメラ、街、空と海、光をそろえ、時刻に合わせて光と影を変える。
import * as THREE from "three";
import { buildTown } from "../build/build.js";
import { createFinish } from "./finish.js";
import { lightAt } from "../world/light.js";
import { smooth } from "../math.js";
import { createNoise, shared } from "./noise.js";
import { createPaint } from "./paint.js";
import { createShade } from "./shade.js";
import { createSea, createSky } from "./sky.js";

export function createStage(canvas, town, font) {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const camera = new THREE.PerspectiveCamera(64, 1, 0.12, 1000);
  camera.rotation.order = "YXZ";
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xffffff, 0.0026);

  const { group, boats, land } = buildTown(town, createPaint(), font);
  const sky = createSky();
  const sea = createSea(sky, land.depths, land.region);
  scene.add(group, sky.sky, sea);
  const hemisphere = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 320 });
  scene.add(hemisphere, sun, sun.target);

  const bakeNoise = createNoise(renderer), shade = createShade();
  bakeNoise();
  const finish = createFinish(renderer, camera);

  /** 時刻に合わせて光を変える。影の範囲は、歩く人の前方を追う。 */
  function applyLight(hour, at, height, yaw) {
    const light = lightAt(hour);
    sky.paint(light);
    hemisphere.color.setRGB(...light.sky); hemisphere.groundColor.setRGB(...light.soil); hemisphere.intensity = light.skyPower;
    sun.color.setRGB(...light.sun); sun.intensity = light.sunPower;
    scene.fog.color.setRGB(...light.fog);
    shared.uGlow.value = Math.max(smooth(3.9, 5, hour), smooth(0.6, 0, hour) * 0.7);
    if (shade.follow([at.x - Math.sin(yaw) * 22, height, at.z - Math.cos(yaw) * 22], light.sunDirection)) {
      sun.target.position.set(...shade.center);
      sun.position.set(...shade.direction).multiplyScalar(150).add(sun.target.position);
      renderer.shadowMap.needsUpdate = true;
    }
  }

  /** 描きためた絵を作り直す。描画の環境が作り直されると消えるため。 */
  function restore() {
    bakeNoise();
    renderer.shadowMap.needsUpdate = true;
  }
  return { renderer, scene, camera, sky: sky.sky, sea, boats, finish, applyLight, restore };
}
