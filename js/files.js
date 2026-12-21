// 파일 내려받기 카드
import { el } from "./ui.js";
import { FILES } from "./deck.js";

export function fileCard(key) {
  const f = FILES[key];
  return el("div", { class: "file" },
    el("div", {}, el("b", {}, f.t), el("small", {}, f.d), f.page && el("a", { class: "sub", href: f.page, target: "_blank", rel: "noopener" }, "잘 안 되면 공식 내려받기 페이지로")),
    el("a", { class: "btn primary", href: f.url, download: f.save || true }, "내려받기"));
}
