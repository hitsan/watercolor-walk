// 保存できない環境（プライベートブラウズなど）でも、その場では巡れるようにする
export const storage = {
  load(key) { try { return localStorage.getItem(key); } catch { return null; } },
  save(key, text) { try { localStorage.setItem(key, text); } catch {} },
  clear(key) { try { localStorage.removeItem(key); } catch {} },
};
