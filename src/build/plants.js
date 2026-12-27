// 草木をまとめて置く。
import * as THREE from "three";
import { Builder } from "./geometry.js";
import { PROPS } from "./props.js";

// 草木は形を数種類だけ作り、向きと大きさを変えて使い回す。値は種類の数
export const PLANTS = { shrub: 6, grass: 10, lavender: 3, olive: 4, cypress: 3 };
const PLANT_TILE = 60;

export function buildPlants(props, material) {
  const groups = new Map();
  for (const p of props) {
    if (!PLANTS[p.type]) continue;
    const key = [p.type, Math.floor(p.seed * PLANTS[p.type]), Math.floor(p.x / PLANT_TILE), Math.floor(p.z / PLANT_TILE)].join();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  const shapes = new Map(), matrix = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
  return [...groups].map(([key, list]) => {
    const [type, variant] = key.split(","), shape = `${type},${variant}`;
    if (!shapes.has(shape)) {
      const b = new Builder();
      PROPS[type](b, { seed: (Number(variant) + 0.5) / PLANTS[type] });
      shapes.set(shape, b.build());
    }
    const mesh = new THREE.InstancedMesh(shapes.get(shape), material, list.length);
    list.forEach(({ x, y, z, seed, scale }, i) => {
      turn.setFromAxisAngle(up, seed * 997);
      mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(x, y, z), turn, new THREE.Vector3(scale, scale, scale)));
    });
    // 草花の影は小さくて目立たないので省く
    return { mesh, shadow: type !== "grass" && type !== "lavender" };
  });
}
