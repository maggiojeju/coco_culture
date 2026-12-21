// 작은 DOM 도우미. 학생이 쓴 글은 항상 글자(textNode)로만 넣습니다.
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}
// 내용을 새로 채웁니다. null과 false는 건너뜁니다.
export const fill = (node, ...kids) => node.replaceChildren(...el("div", {}, kids).childNodes);
export const $ = (s, r = document) => r.querySelector(s);

export function toast(msg, ms = 2200) {
  let t = $("#toast");
  if (!t) { t = el("div", { id: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg; t.classList.add("on");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), ms);
}
export function errMsg(e) {
  const c = e?.code || "";
  if (c.includes("permission-denied")) return "저장할 수 없어요. 마감되었거나 설정이 덜 끝났어요.";
  if (c.includes("unavailable") || c.includes("network")) return "인터넷 연결을 확인해 주세요.";
  if (c.includes("operation-not-allowed") || c.includes("configuration-not-found")) return "로그인 설정이 아직 끝나지 않았어요. 선생님께 알려 주세요.";
  return "잘 안 됐어요. 다시 해 주세요. " + c;
}
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); }
  catch { const a = el("textarea", {}, t); document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
  toast("복사했어요");
}
export const norm = (s) => String(s || "").toLowerCase().normalize("NFC").replace(/[\s\p{P}\p{S}]/gu, "");

// 이름의 가운데를 가립니다. 서버에는 가린 이름만 보냅니다. (홍길동 → 홍*동)
export function maskName(name) {
  const n = [...String(name || "").normalize("NFC").replace(/\s/g, "")];
  if (n.includes("*")) return n.join("").replace(/\*+/g, "*");
  if (n.length < 2) return n.join("");
  return n.length === 2 ? n[0] + "*" : n[0] + "*" + n[n.length - 1];
}
// 가린 이름으로 만든 열쇠. 사전 설문 학생코드를 찾을 때 씁니다.
export async function nameKey(name) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("coco-culture-v1:" + maskName(name)));
  return "N" + [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const ADJ = "반짝이는 씩씩한 재빠른 느긋한 노래하는 춤추는 용감한 다정한 꿈꾸는 졸린 배고픈 신나는 똑똑한 엉뚱한 부지런한 수줍은 든든한 포근한 상냥한 날쌘 웃는 호기심많은 여행하는 빛나는".split(" ");
const NOUN = "낙타 사막여우 오아시스 별똥별 나침반 비단 돌고래 한라봉 감귤 돌하르방 고래 갈매기 도마뱀 거북이 펭귄 다람쥐 올빼미 수달 해달 고슴도치 미어캣 앵무새 판다 두루미".split(" ");
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const randomNick = () => `${pick(ADJ)} ${pick(NOUN)}`;

export function dialog(title, ...body) {
  const d = el("dialog", { class: "dlg" }, el("div", { class: "dlg-h" }, el("h2", {}, title), el("button", { class: "btn", onclick: () => d.close() }, "닫기")), ...body);
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
