// 地面、階段、遠くの丘を組み立てる。
import * as THREE from "three";
import { KIND as K, createGeometry } from "./geometry.js";
import { toLinear } from "../world/light.js";
import { lerp, smooth } from "../math.js";
import { BOUNDS, ROUTE, sandAt, segment, survey } from "../world/terrain.js";

export function stairs(b) {
  for (let i = 0; i < ROUTE.length - 1; i++) {
    if (!ROUTE[i].steps) continue;
    const { a, b: end, len, dx, dz, half } = segment(i), drop = a.y - end.y, n = Math.round(drop / 0.19), run = len / n;
    b.at(a.x, 0, a.z, Math.atan2(dx, dz), () => {
      for (let k = 0; k < n; k++) {
        const w = half(k * run) + 0.25, y = a.y - (k / n) * drop + 0.02;
        b.box(-w, w, y - 0.6, y, k * run, (k + 1) * run + 0.04, k % 2 ? "#d9cab2" : "#e0d2bb", K.stone);
      }
    });
  }
}

/** 地形の網目。hidden が真を返すマスと、深い海の底は張らない。lower は高さを下げる量。 */
function landMesh({ minX, maxX, minZ, maxZ }, step, { hidden = () => false, lower = 0 } = {}) {
  const nx = (maxX - minX) / step + 1, nz = (maxZ - minZ) / step + 1;
  const position = [], color = [], aux = [], index = [], heights = [];
  const [dirt, cobble, market, sand] = ["#ecd9b2", "#dccbb4", "#e9cfa4", "#e8cda0"].map(toLinear);
  for (let j = 0; j < nz; j++) {
    for (let k = 0; k < nx; k++) {
      const x = minX + k * step, z = minZ + j * step, { y, edge, time: t } = survey(x, z);
      const paved = smooth(0.6, 0.85, t) * (1 - smooth(4.15, 4.4, t)), hot = smooth(2.4, 2.8, t) * (1 - smooth(3.2, 3.8, t)), late = smooth(4.1, 4.5, t);
      heights.push(y);
      position.push(x, y - lower, z);
      for (let n = 0; n < 3; n++) color.push(lerp(lerp(lerp(dirt[n], cobble[n], paved), market[n], hot), sand[n], late));
      aux.push(edge, sandAt(x, z), K.land, paved);
    }
  }
  for (let j = 0; j < nz - 1; j++) {
    for (let k = 0; k < nx - 1; k++) {
      const a = j * nx + k, corners = [a, a + nx, a + 1, a + nx + 1];
      if (corners.every((i) => heights[i] < -2.5) || hidden(minX + k * step, minZ + j * step)) continue;
      index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
  }
  const smoothed = new THREE.BufferGeometry();
  smoothed.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  smoothed.setIndex(index);
  smoothed.computeVertexNormals();
  return { geometry: createGeometry({ position, normal: smoothed.attributes.normal.array, color, aux, index }), heights, nx, nz };
}

export function buildLand() {
  const near = landMesh(BOUNDS, 1);
  // 街の外は粗い網目で遠くまで続ける。内側の端は重ねて、少し下げて隠す
  const far = landMesh({ minX: -230, maxX: 470, minZ: -430, maxZ: 430 }, 10, {
    hidden: (x, z) => x >= BOUNDS.minX + 10 && x < BOUNDS.maxX - 10 && z >= BOUNDS.minZ + 10 && z < BOUNDS.maxZ - 10, lower: 0.6,
  });
  const { heights, nx, nz } = near;
  const depths = new THREE.DataTexture(Uint16Array.from(heights, (y) => THREE.DataUtils.toHalfFloat(y)), nx, nz, THREE.RedFormat, THREE.HalfFloatType);
  depths.minFilter = depths.magFilter = THREE.LinearFilter;
  depths.needsUpdate = true;
  return { geometry: near.geometry, far: far.geometry, depths, region: [BOUNDS.minX, BOUNDS.minZ, nx, nz] };
}

export function buildHills(b) {
  for (const [x, z, rx, ry, rz, c] of [[255, -60, 110, 62, 120, "#8d9a6b"], [270, 80, 120, 48, 110, "#97a072"], [175, 190, 130, 34, 80, "#a09a70"], [150, -200, 90, 40, 80, "#7f8f69"],
    [-190, -330, 170, 46, 60, "#8b86a8"], [-40, -390, 130, 60, 60, "#8089a0"], [10, 260, 160, 30, 70, "#a8926e"], [-330, 330, 140, 34, 60, "#8f83a0"]]) {
    b.blob(x, -4, z, rx, ry, rz, c, K.hill, { seed: x * 0.013 + z * 0.007, rough: 0.16, detail: 3 });
  }
}
