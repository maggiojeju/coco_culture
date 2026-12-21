// 응답 결과 그리기. 강사 화면(모두 보임)과 보드(공개한 만큼만 보임)가 함께 씁니다.
import { el } from "./ui.js";
import { ACT, correct, answerText, revealed } from "./deck.js";
import { ledView } from "./led.js";

export const byTime = (docs) => [...docs].sort((a, b) => (b.at?.seconds || 9e12) - (a.at?.seconds || 9e12));
const bar = (label, n, max, right) => el("div", { class: "bar" + (right ? " right" : "") }, el("span", { class: "bl" }, (right ? "✓ " : "") + label), el("span", { class: "bt" }, el("i", { class: "bf", style: `width:${max ? (n / max) * 100 : 0}%` })), el("b", {}, n));

function itemBars(it, i, docs) {
  const vs = docs.map((d) => d.data?.a?.[i]).filter((v) => v != null && v !== "");
  let rows;
  if (it.opts) rows = it.opts.map((o, k) => [o, vs.filter((v) => Number(v) === k).length, k === it.a]);
  else {
    const m = new Map([[answerText(it), 0]]);
    vs.forEach((v) => { const k = correct(it, v) ? answerText(it) : String(v).slice(0, 20); m.set(k, (m.get(k) || 0) + 1); });
    rows = [...m].map(([t, n]) => [t, n, t === answerText(it)]).sort((a, b) => b[2] - a[2] || b[1] - a[1]).slice(0, 6);
  }
  return el("div", { class: "ritem" }, el("h4", {}, it.q, it.img && el("img", { src: it.img, alt: "" })), el("div", { class: "bars" }, rows.map((r) => bar(r[0], r[1], vs.length, r[2]))));
}
// 이번 단계에서 새로 공개한 문항 번호들
export function latest(slide, step) {
  const all = ACT[slide.id].items.map((_, i) => i).filter((i) => revealed(slide, i, step));
  return step > 0 ? all.filter((i) => !revealed(slide, i, step - 1)) : [];
}
const card = (d, onDelete, body) => el("div", { class: "wcard" }, body, el("small", {}, d.nick), onDelete && el("button", { class: "x", title: "지우기", "aria-label": `${d.nick} 응답 지우기`, onclick: () => onDelete(d) }, "×"));

/** opt: {step, all: 강사용으로 모두 보기, focus: 방금 공개한 문항만, onDelete} */
export function results(slide, docs, opt = {}) {
  const a = ACT[slide.id], list = byTime(docs);
  if (!a) return el("p", { class: "muted" }, "응답을 받지 않는 슬라이드예요.");
  if (a.type === "quiz") {
    const show = a.items.map((_, i) => i).filter((i) => opt.all || revealed(slide, i, opt.step));
    const use = opt.focus ? latest(slide, opt.step).filter((i) => show.includes(i)) : show;
    if (!use.length) return el("p", { class: "muted wait" }, "정답을 공개하면 결과가 보여요.");
    // 옆 칸은 좁으므로 여러 문항을 한꺼번에 공개하면 맞힌 사람 수만 보여 줍니다.
    if (opt.focus && use.length > 2) return el("div", { class: "bars" }, use.map((i) => bar(`${a.items[i].q}: ${answerText(a.items[i])}`, docs.filter((d) => correct(a.items[i], d.data?.a?.[i])).length, docs.length, true)));
    return el("div", { class: "ritems n" + Math.min(use.length, 10) }, use.map((i) => itemBars(a.items[i], i, docs)));
  }
  if (a.type === "check") {
    const y = docs.filter((d) => d.data?.v === 1).length, h = docs.filter((d) => d.data?.v === 0);
    return el("div", { class: "bars" }, bar(a.yes, y, docs.length, true), bar("도와주세요", h.length, docs.length), opt.all && h.length > 0 && el("p", { class: "note" }, "도움이 필요한 학생: " + h.map((d) => d.nick).join(", ")));
  }
  if (!list.length) return el("p", { class: "muted wait" }, "아직 올라온 것이 없어요.");
  if (a.type === "say") return el("div", { class: "wall" }, list.map((d) => card(d, opt.onDelete, el("p", {}, d.data?.text || ""))));
  if (a.type === "led") return el("div", { class: "wall led-wall" }, list.map((d) => card(d, opt.onDelete, [ledView(d.data?.frames), d.data?.text && el("p", {}, d.data.text)])));
  if (a.type === "form") return el("div", { class: "ritems" }, a.fields.map((f, i) => {
    const m = new Map(); docs.forEach((d) => { const v = d.data?.f?.[i]; if (v) m.set(v, (m.get(v) || 0) + 1); });
    return el("div", { class: "ritem" }, el("h4", {}, f), el("div", { class: "bars" }, [...m].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([t, n]) => bar(t, n, docs.length))));
  }));
  return el("p", { class: "muted" }, "응답을 받지 않는 슬라이드예요.");
}

// 점수: 맞힌 문항마다 10점, 그 밖의 활동은 참여하면 5점
export function pointsOf(slideId, data) {
  const a = ACT[slideId];
  if (!a || !data) return 0;
  if (a.type === "quiz") return a.items.filter((it, i) => correct(it, data.a?.[i])).length * 10;
  return 5;
}
export function scoreBoard(scores) {
  const s = [...scores].sort((a, b) => b.total - a.total).slice(0, 10);
  if (!s.length) return el("p", { class: "muted wait" }, "아직 점수가 없어요.");
  const ranks = s.map((x) => s.findIndex((y) => y.total === x.total) + 1);
  return el("ol", { class: "rank" }, s.map((x, i) => el("li", { class: ranks[i] <= 3 ? "top" : "" }, el("b", {}, ranks[i]), el("span", {}, x.nick), el("strong", {}, `${x.total}점`))));
}
export function csvText(slideId, data) {
  const a = ACT[slideId];
  if (a.type === "quiz") return a.items.map((it, i) => { const v = data.a?.[i]; return `${i + 1}) ${v == null ? "-" : it.opts ? it.opts[v] ?? v : v}${correct(it, v) ? " (정답)" : ""}`; }).join(" / ");
  if (a.type === "check") return data.v === 1 ? a.yes : "도와주세요";
  if (a.type === "form") return a.fields.map((f, i) => `${f}: ${data.f?.[i] || "-"}`).join(" / ");
  return data.text || "그림 제출";
}
