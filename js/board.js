// 교실 화면. 학생 이름은 보이지 않고 별명만 보입니다. 같은 브라우저에 강사로 로그인되어 있으면 방향키로 넘길 수 있습니다.
import { auth, anon, isTeacher, onAuthStateChanged, onSnapshot, sessRef, respCol, scoreCol } from "./fb.js";
import { el, $, toast, errMsg } from "./ui.js";
import { loadDeck, SlideView } from "./slide-view.js";
import { ACT, responds, isWall } from "./deck.js";
import { indexOf, stepOf, next, prev, bindKeys } from "./control.js";
import { results, latest, scoreBoard } from "./results.js";

const app = $("#app");
let deck, sess, view, docs = [], scores = [], respId, offResp, offScore, teacher = false;

start().catch((e) => { console.error(e); app.replaceChildren(el("p", { class: "loading" }, errMsg(e))); });
async function start() {
  [, deck] = await Promise.all([anon(), loadDeck()]);
  const slide = el("div", { id: "slide" });
  app.replaceChildren(el("header", { class: "bbar" }, el("b", {}, "코드 in AI 컬처로드"), el("span", { id: "info" }), el("button", { class: "btn sm", onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) }, "전체 화면")),
    el("main", { class: "bmain", id: "main" }, slide, el("aside", { id: "res" })));
  view = new SlideView(slide, deck.css);
  onAuthStateChanged(auth, async (u) => { teacher = await isTeacher(u); });
  onSnapshot(sessRef(), (s) => { sess = s.data(); draw(); }, (e) => toast(errMsg(e), 6000));
}
bindKeys((d) => { if (teacher && sess) Promise.resolve(d > 0 ? next(deck.slides, sess) : prev(deck.slides, sess)).catch((e) => toast(errMsg(e))); });

function draw() {
  const slides = deck.slides, s = sess ? slides[indexOf(slides, sess.current)] : slides[0], step = sess ? stepOf(sess, s) : 0, mode = sess?.boardView?.mode || "auto";
  view.show(s, step);
  if (respId !== s.id) {
    respId = s.id; docs = []; offResp?.(); offResp = null;
    if (sess && responds(s.id)) offResp = onSnapshot(respCol(s.id), (q) => { docs = q.docs.map((d) => ({ uid: d.id, ...d.data() })); draw(); }, () => {});
  }
  if (mode === "score" && !offScore) offScore = onSnapshot(scoreCol(), (q) => { scores = q.docs.map((d) => d.data()); draw(); }, () => {});
  if (mode !== "score" && offScore) { offScore(); offScore = null; }
  const closed = !!sess?.closed?.[s.id];
  $("#info").replaceChildren(responds(s.id) ? el("span", { class: "chip gold" }, `${closed ? "마감 · " : ""}제출 ${docs.length}${sess?.joined ? ` / ${sess.joined}` : ""}명`) : "");
  let body = null, cls = "";
  if (mode === "score") { cls = "full"; body = [el("h2", {}, "점수판"), scoreBoard(scores)]; }
  else if (mode === "big" && responds(s.id)) { cls = "full"; body = [el("h2", {}, ACT[s.id].title), results(s, docs, { step, total: sess.joined })]; }
  else if (mode === "auto" && isWall(s.id) && docs.length) { cls = "side-on"; body = [results(s, docs, { step })]; }
  else if (mode === "auto" && ACT[s.id]?.type === "quiz" && latest(s, step).length) { cls = "side-on"; body = [results(s, docs, { step, focus: true })]; }
  $("#main").className = "bmain " + cls;
  $("#res").replaceChildren(...(body || []));
}
