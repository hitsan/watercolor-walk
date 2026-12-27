// 下る順。position は街の中の位置 [x, z]、look は着いたときに見る先。
export const SPOTS = [
  { id: "lighthouse", name: "灯台", time: "夜明け", color: "#f2a59b", position: [74, -55], look: [95, -66] },
  { id: "stairs", name: "階段の路地", time: "朝", color: "#7fb2dd", position: [42.5, -24.5], look: [44, -38] },
  { id: "plaza", name: "広場", time: "昼前", color: "#e3b65b", position: [65, -1], look: [78, 9] },
  { id: "market", name: "市場通り", time: "真昼", color: "#e0644f", position: [22, 21.8], look: [0, 27] },
  { id: "harbor", name: "港", time: "午後遅く", color: "#4f9bb0", position: [-29, 37], look: [-60, 45] },
  { id: "cove", name: "入り江の浜", time: "夕暮れ", color: "#a583c2", position: [-69, 73.5], look: [-120, 70] },
];
