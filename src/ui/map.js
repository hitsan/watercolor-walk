// 街の地図。実際の地形と建物から描くので、歩いている街とずれない。
import { SPOTS } from "../world/spots.js";
import { ROUTE, sandAt, terrain } from "../world/terrain.js";
import { canFly } from "../world/tour.js";

export const VIEW = { x: -95, z: -92, w: 225, h: 190 };
const SCALE = 3;
const left = (x) => `${((x - VIEW.x) / VIEW.w) * 100}%`;
const top = (z) => `${((z - VIEW.z) / VIEW.h) * 100}%`;

function draw(canvas, houses) {
  canvas.width = VIEW.w * SCALE; canvas.height = VIEW.h * SCALE;
  const g = canvas.getContext("2d");
  const image = g.createImageData(VIEW.w, VIEW.h);
  // 斜面の陰は右下の隣との高さの差でつけるので、1つ広く調べておく
  const row = VIEW.w + 1, heights = Array.from({ length: row * (VIEW.h + 1) }, (_, i) => terrain(VIEW.x + (i % row), VIEW.z + Math.floor(i / row)));
  for (let j = 0, i = 0; j < VIEW.h; j++) {
    for (let k = 0; k < VIEW.w; k++, i += 4) {
      const n = j * row + k, y = heights[n];
      const slope = (heights[n + row + 1] - y) * 14, s = sandAt(VIEW.x + k, VIEW.z + j);
      const c = y < 0.2 ? [196 + y * 4, 218 + y * 3, 223 + y * 2] : [243 - slope, 236 - slope - s * 8, 216 - slope - s * 34];
      image.data.set([...c, 255], i);
    }
  }
  const small = document.createElement("canvas");
  small.width = VIEW.w; small.height = VIEW.h;
  small.getContext("2d").putImageData(image, 0, 0);
  g.drawImage(small, 0, 0, canvas.width, canvas.height);

  g.setTransform(SCALE, 0, 0, SCALE, -VIEW.x * SCALE, -VIEW.z * SCALE);
  g.lineCap = g.lineJoin = "round";
  for (const [width, color] of [[4.6, "#b3a48c"], [3.4, "#fffaf0"]]) {
    g.lineWidth = width; g.strokeStyle = color;
    g.beginPath();
    for (const { x, z } of ROUTE) g.lineTo(x, z);
    g.stroke();
  }
  g.fillStyle = "rgb(196 116 84 / .55)";
  for (const h of houses) {
    g.save();
    g.translate(h.x, h.z); g.rotate(-h.yaw);
    g.fillRect(-h.w / 2, -h.d / 2, h.w, h.d);
    g.restore();
  }
}

export function createMap(element, houses, onSelect) {
  const canvas = document.createElement("canvas");
  draw(canvas, houses);
  element.append(canvas);
  const spots = SPOTS.map(({ id, name, color, position: [x, z] }) => {
    const wash = document.createElement("i"), button = document.createElement("button");
    wash.style.setProperty("--wash", color);
    button.textContent = name;
    for (const part of [wash, button]) { part.style.left = left(x); part.style.top = top(z); }
    button.addEventListener("click", () => onSelect(id));
    element.append(wash);
    return { id, wash, button };
  });
  const me = document.createElement("span");
  me.innerHTML = `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0 -9 L6 7 L0 3.5 L-6 7 Z"/></svg>`;
  element.append(...spots.map((s) => s.button), me);

  return {
    update(visited) {
      for (const { id, wash, button } of spots) {
        button.disabled = !canFly(visited, id);
        wash.classList.toggle("visited", visited.includes(id));
      }
    },
    /** yaw は左回りが正で、0が北。 */
    track(x, z, yaw) {
      me.style.left = left(x); me.style.top = top(z);
      me.style.rotate = `${-yaw}rad`;
    },
  };
}
