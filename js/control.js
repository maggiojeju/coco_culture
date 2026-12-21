// 수업 진행(슬라이드 넘기기, 정답 공개). 강사 화면과 보드가 함께 씁니다.
import { setDoc, sessRef } from "./fb.js";
import { stepsOf } from "./deck.js";

export const START = { current: "cover", steps: {}, closed: {}, boardView: { mode: "auto" }, joined: 0, survOpen: true };
export const stepOf = (sess, slide) => Math.min(sess.steps?.[slide.id] || 0, stepsOf(slide));
export const put = (data) => setDoc(sessRef(), data, { merge: true });
export const indexOf = (slides, id) => Math.max(0, slides.findIndex((s) => s.id === id));

export function next(slides, sess) {
  const i = indexOf(slides, sess.current), s = slides[i], st = stepOf(sess, s);
  if (st < stepsOf(s)) return put({ steps: { [s.id]: st + 1 } });
  if (i < slides.length - 1) return put({ current: slides[i + 1].id });
}
export function prev(slides, sess) {
  const i = indexOf(slides, sess.current);
  if (i > 0) return put({ current: slides[i - 1].id });
}
export function bindKeys(on) {
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input,textarea,select,dialog") || e.ctrlKey || e.metaKey || e.altKey) return;
    const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); on(d); }
  });
}
