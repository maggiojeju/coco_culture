import { auth, anon, signOut, getDoc, setDoc, deleteDoc, onSnapshot, serverTimestamp, sessRef, respRef, memberRef, scoreRef, nickRef } from "./fb.js";
import { el, fill, $, toast, errMsg, maskName, norm, randomNick, dialog } from "./ui.js";
import { loadDeck, SlideView } from "./slide-view.js";
import { FILES } from "./deck.js";
import { indexOf, stepOf } from "./control.js";
import { mountAct, surveyBox, aixBox } from "./acts.js";
import { fileCard } from "./files.js";

const app = $("#app");
let user, deck, sess, me, view, act, shown = null, back = null, token = 0;

start().catch((e) => { console.error(e); app.replaceChildren(el("div", { class: "gate" }, el("div", { class: "gate-card" }, el("h1", {}, "연결하지 못했어요"), el("p", {}, errMsg(e)), el("button", { class: "btn primary", onclick: () => location.reload() }, "다시 열기")))); });

async function start() {
  [user, deck] = await Promise.all([anon(), loadDeck()]);
  onSnapshot(sessRef(), (s) => { sess = s.data(); draw(); }, fail);
  onSnapshot(memberRef(user.uid), (s) => {
    if (!s.exists() && s.metadata.fromCache) return;
    const had = !!me; me = s.data();
    if (!me) { gate(); return; }
    if (!had) layout();
    head(); draw();
  }, fail);
  onSnapshot(scoreRef(user.uid), (s) => { const c = $("#score"); score = s.data()?.total ?? null; if (c) head(); }, () => {});
}
let score = null;
function fail(e) { console.error(e); toast(errMsg(e), 5000); if (!me) gate(); }

// 별명을 하나 골라 내 것으로 찜합니다. 이미 쓰는 별명이면 다시 뽑습니다.
async function claimNick() {
  for (let i = 0; i < 12; i++) {
    const n = randomNick(), ref = nickRef(n);
    if ((await getDoc(ref)).exists()) continue;
    try { await setDoc(ref, { uid: user.uid }); return n; } catch (e) { if (i > 3) throw e; }
  }
  throw new Error("nick");
}

function gate() {
  if ($("#gate")) return;
  view = null; shown = null;
  const inp = el("input", { type: "text", maxlength: 10, autocomplete: "off", placeholder: "성과 이름", id: "nm", value: localStorage.getItem("coco_name") || "" });
  const btn = el("button", { class: "btn primary big" }, "들어가기");
  app.replaceChildren(el("div", { class: "gate", id: "gate" }, el("div", { class: "gate-card" },
    el("p", { class: "eyebrow" }, "서귀포여중 인공지능 수업"), el("h1", {}, "코드 in AI 컬처로드"),
    el("form", { onsubmit: async (e) => {
      e.preventDefault();
      const name = inp.value.trim();
      if (norm(name).length < 2) return toast("성과 이름을 모두 써요");
      btn.disabled = true;
      try {
        localStorage.setItem("coco_name", name);
        const nick = await claimNick();
        await setDoc(memberRef(user.uid), { name: maskName(name), nick, help: false, at: serverTimestamp() });
      } catch (x) { console.error(x); toast(errMsg(x), 4000); btn.disabled = false; }
    } }, el("label", { for: "nm" }, "내 이름"), inp, btn),
    el("p", { class: "muted small" }, "이름은 가운데 글자를 가린 채로만 저장해요. 보드에는 자동으로 정해진 별명만 보여요."))));
}

function layout() {
  const slideBox = el("div", { id: "slide" });
  app.replaceChildren(el("header", { class: "bar-top", id: "head" }), el("p", { class: "behind", id: "behind", hidden: true }),
    el("main", { class: "split" }, el("div", { class: "left" }, slideBox, el("nav", { class: "nav", id: "nav" })), el("section", { class: "panel", id: "act" })));
  view = new SlideView(slideBox, deck.css);
}

function head() {
  $("#head").replaceChildren(el("b", { class: "brand" }, "코드 in AI 컬처로드"),
    el("div", { class: "tools" },
      el("button", { class: "btn", onclick: () => dialog("내 코드", el("h3", {}, "사전 설문"), surveyBox(ctx()), el("h3", {}, "AIX MATE"), aixBox()) }, "🎫 내 코드"),
      el("button", { class: "btn", onclick: () => dialog("파일 내려받기", el("div", { class: "stack" }, Object.keys(FILES).map(fileCard))) }, "📁 파일"),
      el("button", { class: "btn" + (me.help ? " on" : ""), "aria-pressed": !!me.help, onclick: () => help(!me.help, true) }, me.help ? "✋ 불렀어요" : "✋ 도와주세요"),
      el("button", { class: "chip", onclick: nickDialog, title: "내 별명" }, me.nick),
      el("span", { class: "chip gold", id: "score", hidden: score == null }, `${score}점`)));
}
async function help(v, say) {
  if (!!me.help === v) return;
  try { await setDoc(memberRef(user.uid), { help: v }, { merge: true }); if (say) toast(v ? "선생님께 알렸어요" : "도움 요청을 껐어요"); } catch (e) { toast(errMsg(e)); }
}
function nickDialog() {
  const d = dialog("내 별명", el("p", { class: "lead" }, me.nick), el("div", { class: "row" },
    el("button", { class: "btn primary", onclick: async (e) => {
      e.target.disabled = true;
      try { const old = me.nick, n = await claimNick(); await setDoc(memberRef(user.uid), { nick: n }, { merge: true }); deleteDoc(nickRef(old)).catch(() => {}); d.close(); toast(`이제 '${n}'예요`); }
      catch (x) { toast(errMsg(x)); e.target.disabled = false; }
    } }, "다른 별명 뽑기"),
    el("button", { class: "btn", onclick: async () => { ["coco_name", "coco_aix"].forEach((k) => localStorage.removeItem(k)); if (auth.currentUser?.isAnonymous) await signOut(auth); location.reload(); } }, "다른 사람이에요 (처음으로)")));
}

function ctx() {
  const my = token;
  return {
    name: localStorage.getItem("coco_name") || "", alive: () => my === token,
    load: async (id) => { try { return (await getDoc(respRef(id, user.uid))).data()?.data || null; } catch { return null; } },
    save: (id, data) => setDoc(respRef(id, user.uid), { data, nick: me.nick, at: serverTimestamp() }),
    help: (v) => help(v)
  };
}

async function draw() {
  if (!me || !view) return;
  if (!sess) { $("#act").replaceChildren(el("p", { class: "lead" }, "선생님이 곧 수업을 시작해요. 잠깐 기다려요.")); return; }
  const slides = deck.slides, ci = indexOf(slides, sess.current);
  if (back != null && back >= ci) back = null;
  const i = back ?? ci, s = slides[i], st = { step: stepOf(sess, s), closed: !!sess.closed?.[s.id] };
  view.show(s, st.step);
  const b = $("#behind"); b.hidden = back == null; b.textContent = "앞 화면을 보고 있어요. 선생님은 다음 화면으로 넘어갔어요.";
  fill($("#nav"), el("button", { class: "btn", disabled: i === 0, onclick: () => { back = i - 1; draw(); } }, "← 앞 화면"), el("span", { class: "muted" }, `${i + 1} / ${slides.length}`),
    el("button", { class: "btn", disabled: i >= ci, onclick: () => { back = i + 1; draw(); } }, "뒤 화면 →"), back != null && el("button", { class: "btn primary", onclick: () => { back = null; draw(); } }, "선생님 화면으로"));
  if (shown !== s.id) {
    shown = s.id; act = null; token++;
    $("#act").replaceChildren(el("p", { class: "muted" }, "여는 중"));
    const a = await mountAct($("#act"), s, ctx());
    if (!a) return;
    act = a; draw();
    if (innerWidth < 1000) scrollTo({ top: 0 });
  } else act?.update(st);
}
