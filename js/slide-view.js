// 슬라이드 한 장을 1920×1080 iframe으로 그리고 상자 크기에 맞춰 줄입니다.
const BASE = new URL("../", import.meta.url).href;
const FONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@400;700;800&display=swap" rel="stylesheet">';

export async function loadDeck() {
  const r = await fetch(new URL("slides/deck.json", BASE), { cache: "no-cache" });
  if (!r.ok) throw new Error("deck " + r.status);
  return r.json();
}
export class SlideView {
  constructor(host, css) {
    this.host = host; this.css = css; this.key = null; this.n = 0;
    host.classList.add("slide-host");
    this.frame = document.createElement("iframe");
    this.frame.className = "slide-frame";
    this.frame.title = "슬라이드";
    // 스크립트는 막고, 글자 단계(정답) 표시와 링크 열기만 허용합니다.
    this.frame.setAttribute("sandbox", "allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    this.frame.setAttribute("allow", "fullscreen");
    this.frame.addEventListener("load", () => { this.mark(); this.onload?.(this.frame.contentDocument); });
    host.append(this.frame);
    new ResizeObserver(() => this.fit()).observe(host);
  }
  show(slide, step = 0) {
    this.n = step;
    if (slide.id !== this.key) {
      this.key = slide.id;
      this.frame.srcdoc = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><base href="${BASE}" target="_blank">${FONT}<style>${this.css}
html,body{margin:0;overflow:hidden;background:#FEFEFE}section{position:relative;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden}.fragment{transition:opacity .25s}</style></head><body>${slide.body}</body></html>`;
    } else this.mark();
    this.fit();
  }
  mark() {
    const d = this.frame.contentDocument; if (!d) return;
    d.querySelectorAll(".fragment").forEach((f, i) => f.classList.toggle("visible", i < this.n));
  }
  fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight || (w * 9) / 16, s = Math.min(w / 1920, h / 1080);
    this.frame.style.transform = `translate(${(w - 1920 * s) / 2}px,${(h - 1080 * s) / 2}px) scale(${s})`;
  }
}
