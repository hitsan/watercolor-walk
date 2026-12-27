// 空と海。
import * as THREE from "three";
import { NOISE, shared } from "./noise.js";

export function createSky() {
  const uniforms = { uTime: shared.uTime, uNoise: shared.uNoise, clouds: { value: 0 }, sunDirection: { value: new THREE.Vector3(0, 1, 0) } };
  const colors = ["top", "mid", "low", "cloud", "sun", "deep", "shallow"];
  for (const name of colors) uniforms[name] = { value: new THREE.Color() };
  const vertexShader = /* glsl */ `varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    uniforms, vertexShader, side: THREE.BackSide, depthWrite: false,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld; uniform vec3 top, mid, low, cloud, sun, sunDirection; uniform float clouds, uTime;
      ${NOISE}
      void main() {
        vec3 d = normalize(vWorld - cameraPosition);
        float h = max(d.y, 0.0);
        vec2 p = d.xz / (h + 0.22) * 0.9 + uTime * 0.004;
        float bleed = fbm(p * 1.3 + fbm(p * 2.1) * 1.4);
        float y = h + (bleed - 0.5) * 0.22 * smoothstep(0.0, 0.25, h);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.24, y));
        c = mix(c, top, smoothstep(0.2, 0.75, y));
        // 乾ききる前に置いた絵の具のように、縁だけ濃い雲
        float m = fbm(p * vec2(0.8, 1.7) + bleed * 0.9 + 9.0);
        float body = smoothstep(0.66 - clouds * 0.3, 0.8 - clouds * 0.2, m) * smoothstep(0.02, 0.2, h);
        c = mix(c, cloud, body * 0.7);
        float rim = body * (1.0 - body) * 4.0;
        c = mix(c, c * 0.86, rim * 0.5);
        float s = max(dot(d, sunDirection), 0.0);
        c = mix(c, sun * 1.25, pow(s, 14.0) * 0.42 + pow(s, 120.0) * 0.35);
        c = mix(c, vec3(1.35, 1.25, 1.05), smoothstep(0.9988, 0.9993, s));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  // 街に隠れる所を塗らないように、最後に描く
  sky.renderOrder = 3;
  sky.frustumCulled = false;
  const paint = (light) => {
    for (const name of colors) uniforms[name].value.setRGB(...light[name]);
    uniforms.clouds.value = light.clouds;
    uniforms.sunDirection.value.set(...light.sunDirection);
  };
  return { sky, uniforms, vertexShader, paint };
}

/** depths は海底の高さを入れたテクスチャ。region は [minX, minZ, 幅, 奥行き]。 */
export function createSea({ uniforms, vertexShader }, depths, region) {
  const sea = new THREE.Mesh(new THREE.CircleGeometry(880, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader,
    uniforms: { ...uniforms, depths: { value: depths }, region: { value: new THREE.Vector4(...region) } },
    fragmentShader: /* glsl */ `
      varying vec3 vWorld; uniform vec3 deep, shallow, low, mid, sun, sunDirection; uniform float uTime; uniform sampler2D depths; uniform vec4 region;
      ${NOISE}
      void main() {
        vec2 uv = (vWorld.xz - region.xy) / region.zw;
        vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
        float bed = mix(-9.0, texture2D(depths, uv).r, inside.x * inside.y);
        vec3 v = vWorld - cameraPosition; float far = length(v.xz); v /= length(v);
        float t = uTime * 0.12;
        float wash = fbm(vWorld.xz * vec2(0.035, 0.09) + t * 0.3);
        vec3 c = mix(deep, shallow, smoothstep(-4.5, -0.1, bed + (wash - 0.5) * 2.0));
        c *= mix(0.8, 1.2, wash);
        c = mix(c, mix(low, mid, 0.6), 0.18 + 0.45 * smoothstep(60.0, 700.0, far));
        // 筆を寝かせて引いたような波
        float near = 1.0 - smoothstep(30.0, 220.0, far);
        float stroke = noise(vec2(vWorld.x * 0.5 + sin(vWorld.z * 0.4 + t * 4.0), vWorld.z * 2.0 - t * 5.0));
        c *= 1.0 - 0.22 * near * smoothstep(0.62, 0.8, stroke);
        vec2 toSun = normalize(sunDirection.xz), dir = normalize(v.xz);
        float lane = pow(max(dot(toSun, dir), 0.0), 60.0) * smoothstep(0.75, 0.1, sunDirection.y);
        float glint = smoothstep(0.45, 0.7, noise(vec2(vWorld.x * 0.12, vWorld.z * 0.9) * mix(1.6, 0.35, smoothstep(20.0, 300.0, far)) + t * 2.0));
        c = mix(c, sun * 1.3, lane * glint * 0.8);
        // 波打ち際は紙の白を残す
        float swell = sin(uTime * 0.6 + vWorld.x * 0.12 + vWorld.z * 0.09) * 0.14;
        float foam = smoothstep(0.17, 0.02, abs(bed + 0.28 + swell + (noise(vWorld.xz * 1.4) - 0.5) * 0.3));
        c = mix(c, vec3(1.0, 0.97, 0.92), foam * 0.85 * (1.0 - smoothstep(100.0, 260.0, far)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sea.renderOrder = 2;
  sea.frustumCulled = false;
  return sea;
}
