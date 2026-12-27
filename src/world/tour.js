import { SPOTS } from "./spots.js";

const ORDER = SPOTS.map((spot) => spot.id);

export const isComplete = (visited) => visited.length === ORDER.length;
export const nextSpot = (visited) => ORDER.find((id) => !visited.includes(id));
/** 歩く範囲は制限しない。地図で飛べるのは、訪れた名所と次の名所だけ。 */
export const canFly = (visited, id) => visited.includes(id) || id === nextSpot(visited);
export const visit = (visited, id) => (visited.includes(id) ? visited : [...visited, id]);

export function parseVisited(text) {
  try {
    const saved = JSON.parse(text);
    const valid = Array.isArray(saved) && saved.every((id) => ORDER.includes(id)) && new Set(saved).size === saved.length;
    return valid ? saved : [];
  } catch {
    return [];
  }
}
