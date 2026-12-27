// 影を描き直すかどうかを決める。影は場面でいちばん三角形を使うので、変わったときだけ描く。
const GRID = 2;        // 影の範囲を動かす刻み（m）。細かく動かすと影の縁がちらつく
const TURN = 0.0044;   // 光の向きのずれの許容（約0.25度）。10m先の影のずれが、影の画像の1画素に収まる

export function createShade() {
  let center, direction;
  return {
    get center() { return center; },
    get direction() { return direction; },
    /** 影の中心にしたい場所と光の向きを伝える。描き直すなら true を返す。 */
    follow(place, light) {
      const next = place.map((v) => Math.round(v / GRID) * GRID);
      if (center && next.every((v, i) => v === center[i]) && Math.hypot(...light.map((v, i) => v - direction[i])) < TURN) return false;
      center = next; direction = [...light];
      return true;
    },
  };
}
