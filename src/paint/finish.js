// 描いた場面の仕上げ。筆のむら、鉛筆の線、紙の目を受け持つ。
import * as THREE from "three";
import { EXACT_NOISE, createSheet } from "./noise.js";

// 筆むら。点の四方にある4×4の区画のうち、いちばんむらの少ない側の平均をとる。
// 区画どうしで重なる点を2度読まないように、7×7の点を1度ずつ読んで、入る区画すべてに足す。
const SIDES = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const BRUSH = [-3, -2, -1, 0, 1, 2, 3].flatMap((y) => [-3, -2, -1, 0, 1, 2, 3].map((x) => {
  const read = x || y ? `c = tone(texture(scene, uv + vec2(${x}, ${y}) * px).rgb);` : "c = center;";
  const sums = SIDES.map(([sx, sy], q) => (x * sx >= 0 && y * sy >= 0 ? `s${q} += c; v${q} += c * c;` : "")).join(" ");
  return `${read} ${sums}`;
})).join("\n");

/** 描いた場面を水彩画に仕上げて画面へ出す。 */
export function createFinish(renderer, camera) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  target.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
  // 紙の側の模様は動かないので、画面の大きさが変わったときだけ描く
  const paper = new THREE.WebGLRenderTarget(4, 4, { count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const size = { value: new THREE.Vector2() }, unit = { value: 1 }, veil = { value: 0 };
  const drawPaper = createSheet(renderer, { unit }, /* glsl */ `
    layout(location = 0) out vec4 first; layout(location = 1) out vec4 second;
    uniform float unit;
    ${EXACT_NOISE}
    void main() {
      vec2 p = gl_FragCoord.xy / unit;
      vec2 shake = (vec2(noise(p / 46.0), noise(p / 46.0 + 70.0)) - 0.5) * 3.0 + (vec2(noise(p / 9.0), noise(p / 9.0 + 40.0)) - 0.5) * 1.1;
      float grain = noise(p * 0.55) * 0.5 + noise(p * 1.15 + 9.0) * 0.5;
      first = vec4(shake / 4.2 + 0.5, grain, fbm(p / 150.0));
      second = vec4(noise(p / 30.0), noise(p / 22.0 + 5.0), fbm(p / 90.0), 1.0);
    }`);
  const uniforms = {
    scene: { value: target.texture }, depth: { value: target.depthTexture }, first: { value: paper.textures[0] }, second: { value: paper.textures[1] },
    size, unit, veil, range: { value: new THREE.Vector2(camera.near, camera.far) },
  };
  const drawScreen = createSheet(renderer, uniforms, /* glsl */ `
    out vec4 color;
    uniform sampler2D scene, first, second; uniform highp sampler2D depth; uniform vec2 size, range; uniform float unit, veil;
    // 1/距離 は平面の上で直線的に変わる。その曲がりを見れば、輪郭と折れ目だけが線になる
    float nearness(vec2 uv) { float d = texture(depth, uv).r; return (range.y - d * (range.y - range.x)) / (range.x * range.y); }
    float ink(vec2 uv, vec2 px) {
      float c = nearness(uv);
      float a = abs(nearness(uv + vec2(px.x, 0.0)) + nearness(uv - vec2(px.x, 0.0)) - 2.0 * c);
      float b = abs(nearness(uv + vec2(0.0, px.y)) + nearness(uv - vec2(0.0, px.y)) - 2.0 * c);
      float z = 1.0 / c;
      return smoothstep(0.006, 0.03, max(a, b) / c) * mix(1.0, 0.25, smoothstep(40.0, 320.0, z)) * step(z, 850.0);
    }
    vec3 tone(vec3 c) { return 1.0 - exp(-max(c, 0.0) * 2.35); }
    vec3 brush(vec2 uv, vec2 px, vec3 center) {
      vec3 c, s0 = vec3(0.0), s1 = s0, s2 = s0, s3 = s0, v0 = s0, v1 = s0, v2 = s0, v3 = s0;
      ${BRUSH}
      vec3 best = s0; float least = 1e9, s;
      ${SIDES.map((_, q) => `v${q} = v${q} / 16.0 - s${q} * s${q} / 256.0; s = v${q}.r + v${q}.g + v${q}.b; if (s < least) { least = s; best = s${q}; }`).join("\n")}
      return best / 16.0;
    }
    void main() {
      vec2 px = unit / size;
      vec4 one = texelFetch(first, ivec2(gl_FragCoord.xy), 0), two = texelFetch(second, ivec2(gl_FragCoord.xy), 0);
      float grain = one.b, dry = one.a;
      vec2 uv = gl_FragCoord.xy / size + (one.rg - 0.5) * 4.2 * px;
      vec4 center = texture(scene, uv);
      vec3 c = brush(uv, px, tone(center.rgb));
      // 色の境目に絵の具がたまる
      vec3 l = tone(texture(scene, uv - vec2(px.x * 2.5, 0.0)).rgb), r = tone(texture(scene, uv + vec2(px.x * 2.5, 0.0)).rgb);
      vec3 u = tone(texture(scene, uv + vec2(0.0, px.y * 2.5)).rgb), d = tone(texture(scene, uv - vec2(0.0, px.y * 2.5)).rgb);
      float pool = smoothstep(0.08, 0.5, length(l - r) + length(u - d));
      c = pow(c, vec3(1.0 + pool * 0.38));
      // 乾きむらと顔料の粒
      c = 1.0 - (1.0 - c) * mix(0.72, 1.12, dry);
      c = 1.0 - (1.0 - c) * (1.0 + (grain - 0.5) * 0.2);
      float g = dot(c, vec3(0.3, 0.59, 0.11));
      c = mix(vec3(g), c, 1.2);
      float line = max(ink(uv, px * 0.9), 0.6 * ink(uv + (two.r - 0.5) * px * 4.0, px * 0.7));
      line *= center.a * mix(0.45, 1.0, smoothstep(0.25, 0.6, two.g)) * mix(0.75, 1.0, grain);
      c = mix(c, c * 0.25 + vec3(0.035, 0.026, 0.03), line * 0.72);
      vec3 paper = vec3(0.965, 0.925, 0.845) * (0.97 + 0.05 * grain);
      c *= vec3(1.0, 0.988, 0.96);
      c = mix(c, paper, smoothstep(0.0, 0.45, veil * 1.1 - two.b * 0.5 - grain * 0.1));
      c = clamp(c, 0.0, 1.0);
      color = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0);
    }`);
  return {
    veil,
    resize() {
      renderer.getDrawingBufferSize(size.value);
      target.setSize(size.value.x, size.value.y);
      paper.setSize(size.value.x, size.value.y);
      // 線の太さを画面の高さに合わせる
      unit.value = Math.max(0.7, size.value.y / 900);
      drawPaper(paper);
    },
    render(scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      drawScreen(null);
    },
  };
}
