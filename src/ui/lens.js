// 画角（縦方向、度）の規則。大きいほど広く見え、小さいほど大きく見える。
export const MIN_FOV = 30, MAX_FOV = 95;

/** 縦長の画面では、横の視野が狭くなりすぎないように広めにする。 */
export const defaultFov = (aspect) => (aspect < 1 ? 78 : 64);
export const zoom = (fov, amount) => Math.min(MAX_FOV, Math.max(MIN_FOV, fov * 1.08 ** amount));

export function parseFov(text) {
  const fov = text ? Number(text) : NaN;
  return fov >= MIN_FOV && fov <= MAX_FOV ? fov : undefined;
}
