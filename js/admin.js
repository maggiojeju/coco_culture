import { auth, db, onAuthStateChanged, signOut, isTeacher, googleLogin, setDoc, deleteDoc, onSnapshot, getDocs, writeBatch, deleteField, sessRef, respCol, respRef, memberCol, memberRef, scoreCol, codeCol, codeRef, nickCol, nickRef } from "./fb.js";
import { el, fill, $, toast, errMsg, maskName, nameKey, dialog } from "./ui.js";
import { loadDeck, SlideView } from "./slide-view.js";
import { ACT, responds, stepsOf } from "./deck.js";
import { START, stepOf, put, indexOf, next, prev, bindKeys } from "./control.js";
import { results, scoreBoard, csvText } from "./results.js";
import { calcScores, readAll } from "./score.js";

const app = $("#app");
let deck, notes, sess, view, members = [], docs = [], scores = [], tab = "응답", respId = null, offResp, subs = [], codes = null;
const TABS = ["응답", "학생", "명단", "도구"];
const run = (p, ok) => Promise.resolve(p).then(() => ok && toast(ok)).catch((e) => { console.error(e); toast(errMsg(e), 4000); });

onAuthStateChanged(auth, async (u) => {
  subs.forEach((f) => f()); subs = []; offResp?.(); offResp = null; respId = null; view = null; sess = null;
  if (await isTeacher(u)) open(u); else login(u);
});

function login(u) {
  const known = u && !u.isAnonymous;
  app.replaceChildren(el("div", { class: "gate" }, el("div", { class: "gate-card" }, el("p", { class: "eyebrow" }, "강사용"), el("h1", {}, "코드 in AI 컬처로드"),
    known && el("p", { class: "note bad" }, `${u.email} 계정은 강사로 등록되어 있지 않아요. Firestore의 admins 컬렉션과 보안 규칙을 확인해 주세요.`),
    el("button", { class: "btn primary big", onclick: () => googleLogin().catch((e) => { console.error(e); toast(e.code === "auth/unauthorized-domain" ? "Firebase 승인된 도메인에 이 주소를 추가해 주세요." : errMsg(e), 5000); }) }, known ? "다른 계정으로 로그인" : "Google 계정으로 로그인"))));
}

async function open(u) {
  app.replaceChildren(el("p", { class: "loading" }, "여는 중"));
  try { [deck, notes] = await Promise.all([loadDeck(), fetch("slides/notes.json").then((r) => r.json())]); }
  catch { app.replaceChildren(el("p", { class: "loading" }, "슬라이드를 불러오지 못했어요. 새로고침해 주세요.")); return; }
  layout(u);
  const bad = (e) => { console.error(e); toast(errMsg(e), 5000); };
  subs = [
    onSnapshot(sessRef(), (s) => {
      if (!s.exists()) { if (!s.metadata.fromCache) run(setDoc(sessRef(), START)); return; }
      const moved = s.data().current !== sess?.current; sess = s.data(); draw(moved);
    }, bad),
    onSnapshot(memberCol(), (q) => {
      members = q.docs.map((d) => ({ uid: d.id, ...d.data() })).sort((a, b) => a.name.localeCompare(b.name, "ko"));
      if (sess && sess.joined !== members.length) run(put({ joined: members.length }));
      top(); panel();
    }, bad),
    onSnapshot(scoreCol(), (q) => { scores = q.docs.map((d) => ({ uid: d.id, ...d.data() })); if (tab === "학생") panel(); }, bad),
    onSnapshot(codeCol(), (q) => { codes = q.docs.map((d) => d.data()); if (tab === "명단") panel(); }, bad)
  ];
}

function layout(u) {
  const slide = el("div", { id: "slide" });
  let sec = "";
  const list = el("nav", { class: "slist", id: "slist", "aria-label": "슬라이드 목록" }, deck.slides.map((s, i) => {
    const head = s.sec && s.sec !== sec ? el("h3", {}, (sec = s.sec).split(":")[0]) : null;
    return [head, el("button", { class: "sitem", "data-id": s.id, onclick: () => run(put({ current: s.id })) }, el("span", {}, i + 1), el("span", { class: "st" }, s.title), responds(s.id) && el("i", { title: "학생이 응답하는 슬라이드" }))];
  }));
  app.replaceChildren(
    el("header", { class: "bar-top" }, el("b", { class: "brand" }, "강사용"), el("div", { id: "top", class: "row" }),
      el("div", { class: "tools" }, el("a", { class: "btn", href: "board.html" + location.search, target: "board" }, "보드 열기"), el("a", { class: "btn", href: "./" + location.search, target: "_blank" }, "학생 화면"), el("button", { class: "btn", title: u.email, onclick: () => signOut(auth) }, "로그아웃"))),
    el("main", { class: "adm" }, list,
      el("section", { class: "mid" }, slide, el("div", { class: "ctrl", id: "ctrl" }), el("div", { class: "ctrl", id: "bv" }), el("div", { class: "notes", id: "notes" })),
      el("aside", { class: "side" }, el("div", { class: "tabs", id: "tabs", role: "tablist" }), el("div", { id: "panel", class: "stack" }))));
  view = new SlideView(slide, deck.css);
}
const cur = () => deck.slides[indexOf(deck.slides, sess.current)];

function top() {
  const h = members.filter((m) => m.help).length;
  $("#top")?.replaceChildren(el("span", { class: "chip" }, `접속 ${members.length}명`), h ? el("button", { class: "chip red", onclick: () => { tab = "학생"; panel(); } }, `✋ 도움 ${h}명`) : "");
}
function draw(moved) {
  const s = cur(), st = stepOf(sess, s), n = stepsOf(s), closed = !!sess.closed?.[s.id], i = indexOf(deck.slides, s.id);
  view.show(s, st);
  fill($("#ctrl"),
    el("button", { class: "btn big", disabled: !i, onclick: () => run(prev(deck.slides, sess)) }, "← 이전"),
    el("button", { class: "btn primary big", disabled: i === deck.slides.length - 1 && st >= n, onclick: () => run(next(deck.slides, sess)) }, st < n ? (n > 1 ? `정답 공개 ${st + 1}/${n}` : "정답 공개") : "다음 →"),
    el("span", { class: "muted" }, `${i + 1} / ${deck.slides.length}`),
    n > 1 && st < n && el("button", { class: "btn", onclick: () => run(put({ steps: { [s.id]: n } })) }, "정답 모두 공개"),
    n > 0 && st > 0 && el("button", { class: "btn", onclick: () => run(put({ steps: { [s.id]: 0 } })) }, "정답 숨기기"),
    responds(s.id) && el("button", { class: "btn" + (closed ? " on" : ""), onclick: () => run(put({ closed: { [s.id]: closed ? deleteField() : true } })) }, closed ? "마감됨 (다시 열기)" : "제출 마감"));
  const mode = sess.boardView?.mode || "auto";
  $("#bv").replaceChildren(el("b", {}, "보드"), ...[["auto", "자동"], ["slide", "슬라이드만"], ["big", "결과 크게"], ["score", "점수판"]].map(([m, t]) => el("button", { class: "btn sm" + (m === mode ? " on" : ""), "aria-pressed": m === mode, onclick: () => run((async () => { if (m === "score") await calcScores(deck.slides, sess, members); await put({ boardView: { mode: m } }); })()) }, t)));
  if (moved) {
    fill($("#notes"), (notes[s.id] || "").split("**").map((t, k) => (k % 2 ? el("b", {}, t) : t)));
    document.querySelectorAll(".sitem").forEach((b) => b.classList.toggle("on", b.dataset.id === s.id));
    const on = $(".sitem.on"), box = $("#slist"); if (on) box.scrollTop = on.offsetTop - box.clientHeight / 2;
  }
  if (respId !== s.id) {
    respId = s.id; docs = []; offResp?.(); offResp = null;
    if (responds(s.id)) offResp = onSnapshot(respCol(s.id), (q) => { docs = q.docs.map((d) => ({ uid: d.id, ...d.data() })); if (tab === "응답") panel(); }, () => {});
  }
  panel();
}
bindKeys((d) => { if (sess && view) run(d > 0 ? next(deck.slides, sess) : prev(deck.slides, sess)); });

let keep = "";
function panel() {
  const p = $("#panel"); if (!p || !sess) return;
  $("#tabs").replaceChildren(...TABS.map((t) => el("button", { role: "tab", class: t === tab ? "on" : "", "aria-selected": t === tab, onclick: () => { tab = t; panel(); } }, t)));
  if (tab === "명단" && $("#paste")) keep = $("#paste").value;
  p.replaceChildren(...{ 응답: pResp, 학생: pMem, 명단: pList, 도구: pTool }[tab]().filter(Boolean));
}
function pResp() {
  const s = cur();
  if (!responds(s.id)) return [el("p", { class: "muted" }, "학생이 응답하지 않는 슬라이드예요. 왼쪽 목록에서 초록 점이 있는 슬라이드에서 응답을 받아요.")];
  const left = members.filter((m) => !docs.some((d) => d.uid === m.uid));
  return [el("div", { class: "row" }, el("b", {}, ACT[s.id].title), el("span", { class: "chip" }, `${docs.length} / ${members.length}명`)),
    results(s, docs, { all: true, onDelete: (d) => { if (confirm(`${d.nick}의 응답을 지울까요?`)) run(deleteDoc(respRef(s.id, d.uid)), "지웠어요"); } }),
    left.length > 0 && el("details", {}, el("summary", {}, `아직 안 낸 학생 ${left.length}명`), el("p", {}, left.map((m) => `${m.name} (${m.nick})`).join(", ")))];
}
function pMem() {
  if (!members.length) return [el("p", { class: "muted" }, "아직 들어온 학생이 없어요.")];
  const sc = new Map(scores.map((x) => [x.uid, x.total]));
  return [el("table", { class: "tb" }, el("tr", {}, ["이름", "별명", "점수", ""].map((t) => el("th", {}, t))),
    [...members].sort((a, b) => b.help - a.help).map((m) => el("tr", { class: m.help ? "help" : "" }, el("td", {}, m.name), el("td", {}, m.nick), el("td", {}, sc.get(m.uid) ?? "-"),
      el("td", {}, m.help && el("button", { class: "btn sm on", onclick: () => run(setDoc(memberRef(m.uid), { help: false }, { merge: true })) }, "✋ 해결"), " ",
        el("button", { class: "btn sm", onclick: () => { if (confirm(`${m.name} (${m.nick}) 학생을 내보낼까요? 이름을 다시 쓰면 들어올 수 있어요.`)) run(Promise.all([deleteDoc(memberRef(m.uid)), deleteDoc(nickRef(m.nick))])); } }, "내보내기")))))];
}
// 엑셀에서 복사한 줄에서 이름과 학생코드를 찾습니다. (마지막 칸이 코드, 바로 앞 칸이 이름)
export function parseList(text) {
  return text.split(/\r?\n/).map((l) => l.trim().split(/[\t,]+|\s+/).filter(Boolean)).filter((c) => c.length >= 2 && !/코드/.test(c.at(-1)) && /^[A-Za-z0-9-]{4,}$/.test(c.at(-1)))
    .map((c) => ({ name: c.at(-2), code: c.at(-1) }));
}
async function saveList(text) {
  const rows = parseList(text);
  if (!rows.length) return toast("이름과 학생코드를 찾지 못했어요. 엑셀의 두 열을 함께 복사해 주세요.", 4000);
  const m = new Map(), dup = new Set();
  for (const r of rows) { const k = await nameKey(r.name); if (m.has(k)) { m.set(k, { dup: true }); dup.add(maskName(r.name)); } else m.set(k, { code: r.code }); }
  const b = writeBatch(db);
  (await getDocs(codeCol())).forEach((d) => { if (!m.has(d.id)) b.delete(d.ref); });
  m.forEach((v, k) => b.set(codeRef(k), v));
  await b.commit(); await put({ survOpen: true }); keep = ""; if ($("#paste")) $("#paste").value = "";
  const d = dialog("명단을 저장했어요", el("p", { class: "lead" }, `학생 ${rows.length}명을 읽었어요.`), dup.size ? el("p", { class: "note" }, `가린 이름이 같은 학생이 있어요: ${[...dup].join(", ")}. 이 학생들에게는 코드 대신 '선생님께 확인하세요'가 보여요.`) : null);
  return d;
}
function pList() {
  const n = codes?.filter((c) => c.code).length || 0, dup = codes?.filter((c) => c.dup).length || 0;
  return [el("p", {}, "명단 엑셀에서 이름과 학생코드 두 열을 복사해서 아래에 붙여 넣어요."),
    el("textarea", { id: "paste", rows: 8, placeholder: "이름\t학생코드" }, keep),
    el("div", { class: "row" }, el("button", { class: "btn primary", onclick: () => run(saveList($("#paste").value)) }, "명단 저장"),
      codes?.length ? el("button", { class: "btn", onclick: () => { if (confirm("서버에 저장한 명단을 모두 지울까요?")) run((async () => { const b = writeBatch(db); (await getDocs(codeCol())).forEach((d) => b.delete(d.ref)); await b.commit(); })(), "명단을 지웠어요"); } }, "명단 지우기") : null),
    el("p", { class: "note" }, codes?.length ? `저장됨: 코드 ${n}개${dup ? `, 직접 안내할 이름 ${dup}개` : ""}` : "아직 저장한 명단이 없어요."),
    el("div", { class: "row" }, el("button", { class: "btn" + (sess.survOpen ? " on" : ""), "aria-pressed": !!sess.survOpen, onclick: () => run(put({ survOpen: !sess.survOpen })) }, sess.survOpen ? "코드 찾기 열림" : "코드 찾기 닫힘"), el("span", { class: "muted" }, "설문이 끝나면 닫아 두면 안전해요."))];
}
function pTool() {
  return [
    el("h3", {}, "점수"), el("p", { class: "muted" }, "공개한 문제를 맞히면 10점, 실습과 의견에 참여하면 5점이에요."),
    el("div", {}, el("button", { class: "btn", onclick: () => run(calcScores(deck.slides, sess, members), "점수를 계산했어요") }, "지금 점수 계산")), scoreBoard(scores),
    el("h3", {}, "응답 저장"), el("div", {}, el("button", { class: "btn", onclick: () => run(csv()) }, "응답 엑셀(CSV)로 받기")),
    el("h3", {}, "새로 시작"), el("p", { class: "muted" }, "학생, 응답, 점수를 모두 지우고 첫 슬라이드로 돌아가요. 명단은 남아요."),
    el("div", {}, el("button", { class: "btn danger", onclick: () => { if (confirm("학생, 응답, 점수를 모두 지울까요? 되돌릴 수 없어요.") && prompt("지우려면 '지우기'라고 써 주세요.") === "지우기") run(reset(), "모두 지웠어요"); } }, "모두 지우고 새로 시작"))];
}
async function csv() {
  const who = new Map(members.map((m) => [m.uid, m.name])), t = new Map(deck.slides.map((s, i) => [s.id, `${i + 1}. ${s.title}`]));
  const q = (v) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [["슬라이드", "이름", "별명", "응답", "시각"]];
  for (const { id, docs } of await readAll(deck.slides)) for (const d of docs) rows.push([t.get(id), who.get(d.uid) || "", d.nick, csvText(id, d.data), d.at?.toDate().toLocaleString("ko-KR")]);
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(q).join(",")).join("\r\n")], { type: "text/csv" }));
  const a = el("a", { href: url, download: "컬처로드_응답.csv" }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function reset() {
  const refs = [];
  for (const { id, docs } of await readAll(deck.slides)) docs.forEach((d) => refs.push(respRef(id, d.uid)));
  for (const c of [scoreCol(), nickCol(), memberCol()]) (await getDocs(c)).forEach((d) => refs.push(d.ref));
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
  await setDoc(sessRef(), START);
}
