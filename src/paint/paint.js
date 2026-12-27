// 水彩の材質。にじみと、種類ごとの模様を受け持つ。
import * as THREE from "three";
import { NOISE, shared } from "./noise.js";

export function createPaint() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 aux; varying vec4 vAux; varying vec3 vWorld; varying vec3 vFace; uniform float uTime;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        mat4 toWorld = modelMatrix;
        #ifdef USE_INSTANCING
          toWorld = modelMatrix * instanceMatrix;
        #endif
        vec3 placed = (toWorld * vec4(position, 1.0)).xyz;
        vAux = aux; vFace = normalize(mat3(toWorld) * normal);
        if (abs(aux.z - 4.0) < 0.5) transformed.xz += sin(uTime * 1.3 + placed.x * 1.7 + placed.z) * 0.07 * aux.w;
        if (abs(aux.z - 2.0) < 0.5) transformed.xz += sin(uTime * 0.9 + placed.x * 0.8 + placed.y) * 0.02;
        vWorld = (toWorld * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec4 vAux; varying vec3 vWorld; varying vec3 vFace; uniform float uGlow;
        ${NOISE}
        // 石の境目までの距離
        float cells(vec2 p) {
          vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 31.7)) * 0.8 + 0.1;
            float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
          }
          return b - a;
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float kind = floor(vAux.z + 0.5);
        vec3 paint = diffuseColor.rgb;
        vec3 an = abs(vFace);
        vec2 face = an.y > 0.6 ? vWorld.xz : (an.x > an.z ? vWorld.zy : vWorld.xy);
        float away = length(vViewPosition);
        float fine = 1.0 - smoothstep(18.0, 60.0, away);
        // 使わない材質では計算を省く
        float wash = kind < 4.5 || kind == 8.0 ? fbm(face * 0.55 + 3.0) : 1.0;
        if (kind == 0.0) {
          paint *= mix(0.86, 1.06, wash);
          float stain = fbm(vec2(face.x * 1.6, face.y * 0.45));
          paint = mix(paint, paint * vec3(0.83, 0.77, 0.76), smoothstep(1.6, 0.0, vAux.y) * stain * 0.9);
          paint = mix(paint, paint * vec3(1.0, 0.86, 0.7), smoothstep(0.6, 0.85, stain) * 0.4);
        } else if (kind == 1.0) {
          float column = abs(fract(vAux.x / 0.32) - 0.5) * 2.0, row = fract(vAux.y / 0.45 + hash(vec2(floor(vAux.x / 0.32), 3.0)) * 0.25);
          paint *= mix(0.78, 1.2, hash(floor(vec2(vAux.x / 0.32, vAux.y / 0.45)))) * mix(0.8, 1.12, wash);
          paint *= 1.0 - fine * (0.45 * smoothstep(0.72, 1.0, column) + 0.3 * smoothstep(0.82, 1.0, row));
        } else if (kind == 2.0) {
          float dab = noise(face * 3.0) * 0.6 + noise(face * 9.0) * 0.4;
          paint *= mix(0.72, 1.3, mix(0.5, dab, 0.35 + 0.65 * fine)) * mix(0.72, 1.25, clamp(vFace.y * 0.5 + 0.5, 0.0, 1.0));
          paint = mix(paint, paint * vec3(1.4, 1.1, 0.55), smoothstep(0.5, 0.8, wash) * 0.55);
        } else if (kind == 3.0) {
          float gap = fine > 0.0 ? cells(face * 2.1) : 1.0;
          paint *= mix(0.82, 1.12, wash) * (1.0 - 0.2 * fine * smoothstep(0.08, 0.015, gap));
        } else if (kind == 4.0) {
          paint *= mix(0.88, 1.08, wash);
        } else if (kind == 5.0) {
          float edge = vAux.x + (fbm(vWorld.xz * 1.1) - 0.5) * 0.9;
          float sand = vAux.y, cobble = vAux.w;
          // 見えない側の色は計算しない
          float off = smoothstep(-0.1, 0.35, edge);
          vec3 wild = vec3(0.0), road = vec3(0.0);
          if (off > 0.0) {
            float dry = max(sand, smoothstep(1.5, 0.5, vWorld.y)), steep = smoothstep(0.83, 0.68, vFace.y);
            if (dry < 1.0) {
              wild = mix(vec3(0.21, 0.25, 0.09), vec3(0.48, 0.42, 0.17), fbm(vWorld.xz * 0.12));
              wild *= mix(0.75, 1.25, fbm(vWorld.xz * 1.7));
            }
            if (dry > 0.0) wild = mix(wild, vec3(0.79, 0.6, 0.39) * mix(0.82, 1.1, fbm(vWorld.xz * vec2(0.25, 0.8))), dry);
            if (steep > 0.0) wild = mix(wild, vec3(0.46, 0.37, 0.3) * mix(0.55, 1.35, fbm(vec2(vWorld.x + vWorld.z, vWorld.y * 2.2) * 0.45)), steep);
          }
          if (off < 1.0) {
            road = paint * mix(0.84, 1.12, fbm(vWorld.xz * 0.6));
            if (cobble * fine > 0.0) road *= 1.0 - 0.32 * cobble * fine * smoothstep(0.08, 0.01, cells(vWorld.xz * 1.9 + 7.0)) * mix(0.3, 1.0, noise(vWorld.xz * 0.9));
            road *= 1.0 + cobble * 0.16 * (noise(vWorld.xz * 1.9) - 0.5);
          }
          paint = mix(road, wild, off);
          paint *= mix(1.0, 0.72, smoothstep(0.25, 0.0, vWorld.y));
        } else if (kind == 7.0) {
          paint *= mix(0.6, 1.35, fbm(vWorld.xz * 0.035 + vWorld.y * 0.05));
        } else if (kind == 8.0) {
          paint *= mix(0.7, 1.2, noise(vec2(vAux.x * 1.2, vAux.y * 14.0))) * mix(0.85, 1.1, wash);
        }
        diffuseColor.rgb = paint;`)
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
        // 葉は裏を向いていても、茂み全体の丸みに沿って光を受ける
        if (kind == 2.0) normal = normalize(vNormal);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (kind == 6.0) totalEmissiveRadiance += vec3(1.0, 0.55, 0.18) * uGlow * step(0.55, vAux.w) * 0.9;`)
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
        // 仕上げで引く線の濃さ。葉の一枚ずつには引かない
        gl_FragColor.a = kind == 2.0 ? 0.22 : 1.0;`);
  };
  return material;
}
