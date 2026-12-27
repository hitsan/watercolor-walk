// にじみの模様と、画面いっぱいに描く道具。材質、空、海、仕上げが共に使う。
import * as THREE from "three";

// にじみの模様は、格子ごとの乱数を起動時に1枚の画像へ焼き、それを読んで作る。画素ごとに計算するより軽い。
// 格子は LATTICE ごとに繰り返す。
const LATTICE = 1024;
const HASH = /* glsl */ `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const FBM = /* glsl */ `float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.9375; }`;
export const NOISE = /* glsl */ `
  uniform highp sampler2D uNoise;
  ${HASH}
  float noise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${LATTICE}.0, 0.0).r;
  }
  ${FBM}
`;

export const shared = { uTime: { value: 0 }, uGlow: { value: 0 }, uNoise: { value: null } };

// 画像を読まずに同じ模様を計算する。繰り返しが出ないので、1度だけ描く紙の模様に使う
export const EXACT_NOISE = /* glsl */ `
  ${HASH}
  float noise(vec2 p) {
    vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  ${FBM}
`;

const FLAT = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** 画面いっぱいに1枚描く。 */
export function createSheet(renderer, uniforms, fragmentShader) {
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: FLAT, fragmentShader, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false });
  const scene = new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return (target) => {
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
  };
}

/** 模様のもとになる乱数の画像を用意する。返す関数で焼く。 */
export function createNoise(renderer) {
  const target = new THREE.WebGLRenderTarget(LATTICE, LATTICE, {
    format: THREE.RedFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false,
  });
  shared.uNoise.value = target.texture;
  const draw = createSheet(renderer, {}, /* glsl */ `
    out vec4 color;
    ${HASH}
    void main() {
      vec2 i = floor(gl_FragCoord.xy); i -= step(${LATTICE / 2}.0, i) * ${LATTICE}.0;
      color = vec4(hash(i));
    }`);
  return () => draw(target);
}
