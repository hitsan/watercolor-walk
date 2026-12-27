// town.js の配置から、街全体の立体を組み立てる。
import * as THREE from "three";
import { Builder, KIND as K } from "./geometry.js";
import { buildHouse } from "./house.js";
import { buildHills, buildLand, stairs } from "./land.js";
import { PLANTS, buildPlants } from "./plants.js";
import { PROPS, laundry } from "./props.js";
import { PLATFORMS } from "../world/terrain.js";

const TILE_SIZE = 30;

function signText(p, font) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 144;
  const g = canvas.getContext("2d");
  g.fillStyle = "#f3e6cc"; g.fillRect(0, 0, 512, 144);
  g.fillStyle = "#4a4038"; g.font = `84px ${font}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(p.name, 256, 76, 480);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshLambertMaterial({ map }), group = new THREE.Group();
  for (const s of [1, -1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), material);
    face.position.set(0.53, 1.85, s * 0.085);
    if (s < 0) face.rotation.y = Math.PI;
    group.add(face);
  }
  group.position.set(p.x, p.y, p.z);
  group.rotation.y = p.yaw;
  return group;
}

export function buildTown(town, material, font) {
  const group = new THREE.Group(), boats = [];
  const addMesh = (mesh, shadow = true) => {
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const add = (geometry, shadow) => addMesh(new THREE.Mesh(geometry, material), shadow);
  // 区画ごとに分けて、視野の外は描かせない
  const tiles = new Map();
  const tile = (x, z) => {
    const key = `${Math.floor(x / TILE_SIZE)},${Math.floor(z / TILE_SIZE)}`;
    if (!tiles.has(key)) tiles.set(key, new Builder());
    return tiles.get(key);
  };
  const base = new Builder(), far = new Builder();
  for (const h of town.houses) buildHouse(tile(h.x, h.z), h);
  stairs(base);
  for (const p of PLATFORMS) base.box(p.x - p.hx, p.x + p.hx, -5, p.y, p.z - p.hz, p.z + p.hz, "#dccbb2", K.stone);
  for (const p of town.props) {
    if (PLANTS[p.type]) continue;
    if (p.type === "laundry") { laundry(tile(p.x, p.z), p); continue; }
    if (p.type === "signpost") group.add(signText(p, font));
    if (p.afloat) {
      const b = new Builder();
      PROPS.boat(b, p);
      const mesh = add(b.build());
      mesh.position.set(p.x, p.y, p.z); mesh.rotation.y = p.yaw;
      boats.push(mesh);
      continue;
    }
    const b = tile(p.x, p.z);
    b.at(p.x, p.y, p.z, p.yaw, () => PROPS[p.type](b, p), p.scale ?? 1);
  }
  for (const { mesh, shadow } of buildPlants(town.props, material)) addMesh(mesh, shadow);
  buildHills(far);
  for (const b of [base, ...tiles.values()]) add(b.build());
  add(far.build(), false);
  const land = buildLand();
  // 地面の模様は重いので、家や草木に隠れる所を塗らないように後から描く
  add(land.geometry).renderOrder = 1;
  add(land.far, false).renderOrder = 1;
  return { group, boats, land };
}
