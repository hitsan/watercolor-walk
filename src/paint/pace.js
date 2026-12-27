// 重い環境では解像度を下げ、余裕が戻れば上げる。
const SLOW = 1 / 24;   // 30fpsに制限された端末を重いとみなさないように、それより遅い所に置く
const LOWEST = 0.5, STEP = 0.82, PATIENCE = 5;

export function createPace(highest) {
  let quality = highest, frames = 0, time = 0, long = false;
  let change;            // 直前の変更 { from, average }。効果を次の計測で確かめる
  let settling = false;  // 変更した直後の1秒は計測に使わない
  let useless = false;   // 解像度を下げても速くならなかった
  let calm = 0, patience = PATIENCE;

  function set(next, average) {
    change = average && { from: quality, average };
    quality = next; settling = true; calm = 0;
  }
  function judge(average) {
    const slow = average > SLOW, raised = change && change.from < quality, lowered = change && !raised;
    if (raised && slow) { set(change.from); patience *= 4; return; }
    if (raised) patience = PATIENCE;
    if (lowered && average > change.average * 0.93) { set(change.from); useless = true; return; }
    change = undefined;
    if (!slow) {
      useless = false;
      if (quality < highest && ++calm >= patience) set(Math.min(highest, quality / STEP), average);
    } else if (!useless && quality > LOWEST) set(Math.max(LOWEST, quality * STEP), average);
  }

  return {
    get quality() { return quality; },
    /** 1コマの秒数を伝える。解像度を変えたら true を返す。 */
    tick(dt) {
      // タブを離れていたときの長い1コマは数えない。続くなら本当に重い
      const pause = dt > 0.25 && !long;
      long = dt > 0.25;
      if (pause) { frames = time = 0; return false; }
      frames++; time += dt;
      if (time < 1) return false;
      const average = time / frames, before = quality;
      frames = time = 0;
      if (settling) settling = false;
      else judge(average);
      return quality !== before;
    },
  };
}
