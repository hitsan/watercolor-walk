// 時刻ごとの光と空の色。色は images/ の6枚の絵（Gitには補正後の絵を reference/ に置く）から取った。
// azimuth は東が0度、南が90度、西が180度。
const KEYS = [
  { azimuth: -8, elevation: 9, sun: "#ffb98a", sunPower: 2.3, sky: "#d2b6e2", soil: "#b99a94", skyPower: 2.0,
    top: "#b59cc4", mid: "#f0b3a4", low: "#ffd9a6", cloud: "#9d88b4", clouds: 0.55, deep: "#a77f9f", shallow: "#dba6a6", fog: "#e9bfb4" },
  { azimuth: 28, elevation: 34, sun: "#ffedcf", sunPower: 2.5, sky: "#bcd2fa", soil: "#d8c8b0", skyPower: 2.0,
    top: "#83b4e0", mid: "#c4def0", low: "#fdf5e6", cloud: "#fffdf8", clouds: 0.6, deep: "#5f9cc0", shallow: "#a5d3d6", fog: "#dfeaf0" },
  { azimuth: 58, elevation: 50, sun: "#fff2d8", sunPower: 2.5, sky: "#c0d4fa", soil: "#dcccb4", skyPower: 2.0,
    top: "#79ace0", mid: "#c9dff2", low: "#faf4ea", cloud: "#ffffff", clouds: 0.7, deep: "#4f93bd", shallow: "#9bd0d2", fog: "#e2eaee" },
  { azimuth: 95, elevation: 62, sun: "#fff0cc", sunPower: 2.8, sky: "#b4cbf6", soil: "#e0c8a4", skyPower: 1.9,
    top: "#4a86cc", mid: "#97c3e8", low: "#eaf2ee", cloud: "#ffffff", clouds: 0.4, deep: "#3a83b5", shallow: "#84c8cc", fog: "#d9e6ec" },
  { azimuth: 150, elevation: 24, sun: "#ffcf92", sunPower: 2.7, sky: "#b8c8e6", soil: "#d6b893", skyPower: 1.9,
    top: "#5f96b4", mid: "#c9d6c4", low: "#f9bd80", cloud: "#eea268", clouds: 0.6, deep: "#417f95", shallow: "#8fb9b4", fog: "#e8cfae" },
  { azimuth: 183, elevation: 7, sun: "#ff9f62", sunPower: 2.6, sky: "#bda2dc", soil: "#b98f86", skyPower: 1.9,
    top: "#75589a", mid: "#cf8198", low: "#ffb968", cloud: "#6c4f8c", clouds: 0.75, deep: "#75628f", shallow: "#d39a90", fog: "#d99c94" },
];

export function toLinear(hex) {
  return [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
}

const LINEAR = KEYS.map((key) => Object.fromEntries(Object.entries(key).map(([k, v]) => [k, typeof v === "string" ? toLinear(v) : v])));

export function lightAt(time) {
  const t = Math.min(KEYS.length - 1, Math.max(0, time));
  const i = Math.min(KEYS.length - 2, Math.floor(t));
  const f = t - i, a = LINEAR[i], b = LINEAR[i + 1];
  const mix = (p, q) => (Array.isArray(p) ? p.map((v, n) => v + (q[n] - v) * f) : p + (q - p) * f);
  const light = Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k])]));
  const az = (light.azimuth * Math.PI) / 180, el = (light.elevation * Math.PI) / 180;
  light.sunDirection = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
  return light;
}
