// 5×5 LED 그림. 한 장면은 색 번호 25글자입니다. (예: "0001000...")
import { el } from "./ui.js";
import { PAL } from "./deck.js";
export const BLANK = "0".repeat(25);
const clean = (f) => (/^[0-8]{25}$/.test(f) ? f : BLANK);

export function ledView(frames) {
  const fs = (Array.isArray(frames) && frames.length ? frames : [BLANK]).slice(0, 4).map(clean);
  const dots = [...fs[0]].map(() => el("i"));
  const paint = (f) => dots.forEach((d, i) => { d.style.background = PAL[f[i]]; });
  paint(fs[0]);
  const box = el("div", { class: "led", role: "img", "aria-label": "LED 그림" }, dots);
  if (new Set(fs).size > 1) {
    let k = 0;
    const h = setInterval(() => { if (k && !box.isConnected) return clearInterval(h); paint(fs[++k % fs.length]); }, 600);
  }
  return box;
}

export function ledEditor(frames, onChange) {
  const fs = frames.map(clean);
  let cur = 0, color = 1, brush = 0, down = false, off = false;
  const dots = [...BLANK].map((_, i) => el("button", { type: "button", "aria-label": `${Math.floor(i / 5) + 1}줄 ${(i % 5) + 1}칸`, "data-i": i }));
  const grid = el("div", { class: "led edit" }, dots);
  const pal = el("div", { class: "pal" }, PAL.map((c, i) => el("button", { type: "button", style: `background:${c}`, "aria-label": i ? `색 ${i}` : "끄기", onclick: () => { color = i; paint(); } }, i ? "" : "끄기")));
  const tabs = el("div", { class: "row" }), tools = el("div", { class: "row" });
  const box = el("div", { class: "led-box" }, tabs, grid, pal, tools);
  const setAll = (f) => { fs[cur] = f; paint(); onChange([...fs]); };
  const set = (i, v) => { const a = [...fs[cur]]; if (a[i] !== String(v)) { a[i] = v; setAll(a.join("")); } };
  const flip = (i) => (fs[cur][i] === String(color) ? 0 : color);
  addEventListener("pointerup", () => { down = false; });
  grid.addEventListener("pointerdown", (e) => {
    const i = e.target.dataset?.i; if (i == null || off) return;
    e.preventDefault(); down = true; brush = flip(i); set(+i, brush);
  });
  grid.addEventListener("pointermove", (e) => {
    if (!down || off || !e.buttons) return;
    const t = document.elementFromPoint(e.clientX, e.clientY);
    if (t?.parentElement === grid) set(+t.dataset.i, brush);
  });
  // 키보드로 누른 경우. 마우스와 터치는 위에서 처리합니다.
  grid.addEventListener("click", (e) => { const i = e.target.dataset?.i; if (e.detail === 0 && i != null && !off) set(+i, flip(i)); });
  function paint() {
    dots.forEach((d, i) => { d.style.background = PAL[fs[cur][i]]; d.disabled = off; });
    [...pal.children].forEach((b, i) => { b.classList.toggle("on", i === color); b.disabled = off; });
    tabs.replaceChildren(...(fs.length > 1 ? fs.map((_, i) => el("button", { type: "button", class: "btn sm" + (i === cur ? " on" : ""), onclick: () => { cur = i; paint(); } }, `장면 ${i + 1}`)) : []));
    tools.replaceChildren(el("button", { type: "button", class: "btn sm", disabled: off, onclick: () => setAll(BLANK) }, "지우기"),
      cur > 0 ? el("button", { type: "button", class: "btn sm", disabled: off, onclick: () => setAll(fs[cur - 1]) }, "앞 장면 복사") : "");
  }
  paint();
  return { box, lock(v) { if (v !== off) { off = v; paint(); } } };
}
