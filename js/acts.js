// 학생 활동 화면. mountAct가 돌려주는 update()로 정답 공개와 마감만 바꾸어, 쓰던 글이 지워지지 않게 합니다.
import { el, copyText, toast, errMsg, maskName, nameKey, norm } from "./ui.js";
import { ACT, responds, revealed, correct, answerText } from "./deck.js";
import { AIX_URL, AIX_PREFIX, AIX_MAX, SURVEY_URL } from "./config.js";
import { getDoc, codeRef } from "./fb.js";
import { ledEditor, BLANK } from "./led.js";
import { fileCard } from "./files.js";

const link = (t, u, cls = "btn primary") => el("a", { class: cls, href: u, target: "_blank", rel: "noopener" }, t);
const codeBox = (code) => el("div", { class: "code" }, el("strong", {}, code), el("button", { class: "btn", type: "button", onclick: () => copyText(code) }, "복사"));
const note = (out, t, bad = true) => out.replaceChildren(el("p", { class: "note" + (bad ? " bad" : "") }, t));

// 이름으로 사전 설문 학생코드 찾기. 코드는 이 화면에만 보이고 따로 저장하지 않습니다.
export function surveyBox(ctx) {
  const out = el("div", { "aria-live": "polite" });
  const inp = el("input", { type: "text", value: ctx.name || "", placeholder: "성과 이름", maxlength: 10, autocomplete: "off", "aria-label": "이름" });
  const btn = el("button", { class: "btn primary" }, "내 코드 찾기");
  const form = el("form", { class: "line", onsubmit: async (e) => {
    e.preventDefault();
    if (norm(inp.value).length < 2) return toast("성과 이름을 모두 써요");
    btn.disabled = true;
    try {
      const d = (await getDoc(codeRef(await nameKey(inp.value)))).data();
      if (!d) note(out, "명단에서 찾지 못했어요. 이름을 다시 확인하고, 그래도 없으면 선생님께 말해요.");
      else if (d.dup) note(out, "선생님께 확인하세요. 코드를 직접 알려 주실 거예요.", false);
      else out.replaceChildren(el("p", { class: "muted" }, `${maskName(inp.value)} 학생코드`), codeBox(d.code));
    } catch (x) { note(out, x?.code === "permission-denied" ? "지금은 코드를 찾을 수 없어요. 선생님께 말해요." : errMsg(x)); }
    btn.disabled = false;
  } }, inp, btn);
  return el("div", { class: "stack" }, el("p", { class: "step" }, "1. 이름을 쓰고 학생코드를 찾아요."), form, out,
    el("p", { class: "step" }, "2. 코드를 복사해서 설문에 붙여 넣어요."), el("div", {}, link("사전 설문 열기", SURVEY_URL)));
}

export function aixBox() {
  const out = el("div", { "aria-live": "polite" });
  const inp = el("input", { type: "number", inputmode: "numeric", min: 1, max: AIX_MAX, value: localStorage.getItem("coco_aix") || "", placeholder: "번호", "aria-label": "내 번호" });
  const show = () => {
    const n = Number(inp.value);
    if (!inp.value) return out.replaceChildren();
    if (!Number.isInteger(n) || n < 1 || n > AIX_MAX) return note(out, `1부터 ${AIX_MAX}까지의 번호를 써요.`);
    localStorage.setItem("coco_aix", n);
    out.replaceChildren(codeBox(AIX_PREFIX + n));
  };
  inp.addEventListener("input", show); show();
  return el("div", { class: "stack" }, el("p", { class: "step" }, "1. 내 번호를 쓰면 접속 코드가 나와요."), el("div", { class: "line short" }, inp), out,
    el("p", { class: "step" }, "2. 코드를 복사해서 AIX MATE에 들어가요."), el("div", {}, link("AIX MATE 열기", AIX_URL)));
}

export async function mountAct(host, slide, ctx) {
  const a = ACT[slide.id];
  if (!a) {
    host.replaceChildren(el("div", { class: "rest" }, el("h2", {}, slide.title), el("p", { class: "muted" }, "선생님 설명을 들으며 화면을 함께 봐요.")));
    return { update() {} };
  }
  const saved = responds(slide.id) ? await ctx.load(slide.id) : null;
  if (!ctx.alive()) return null;
  const state = el("span", { class: "state", "aria-live": "polite" });
  const body = el("div", { class: "stack" });
  host.replaceChildren(el("div", { class: "act-h" }, el("h2", {}, a.title), state), body);
  let closed = false, last = saved;
  const status = () => { state.textContent = closed ? "마감" : last ? "제출했어요" : ""; state.className = "state" + (closed ? " closed" : last ? " ok" : ""); };
  const save = async (data) => {
    state.textContent = "보내는 중"; state.className = "state";
    try { await ctx.save(slide.id, data); last = data; status(); return true; }
    catch (e) { status(); toast(errMsg(e), 3500); return false; }
  };
  const upd = { info, survey, aix, files, links, quiz, check, say, led, form }[a.type]() || (() => {});
  return { update(st) { closed = !!st.closed; upd(st); status(); } };

  function info() { body.append(el("p", { class: "lead" }, a.text)); }
  function survey() { body.append(surveyBox(ctx)); }
  function aix() { body.append(aixBox()); }
  function files() { if (a.text) body.append(el("p", {}, a.text)); body.append(...a.files.map(fileCard)); }
  function links() { body.append(el("div", { class: "row" }, a.links.map(([t, u]) => link(t, u)))); }

  function quiz() {
    const ans = { ...(saved?.a || {}) };
    let timer;
    const later = () => { clearTimeout(timer); timer = setTimeout(() => save({ a: { ...ans } }), 500); };
    if (a.hint) body.append(el("p", { class: "note" }, a.hint));
    if (a.links) body.append(el("div", { class: "row" }, a.links.map(([t, u]) => link(t, u, "btn sm"))));
    const items = a.items.map((it, i) => {
      const res = el("p", { class: "res", "aria-live": "polite" });
      let field, lock, mark = () => {};
      if (it.opts) {
        const bs = it.opts.map((o, k) => el("button", { type: "button", class: "choice", onclick: () => { ans[i] = k; paint(); later(); } }, o));
        const paint = () => bs.forEach((b, k) => { b.classList.toggle("on", ans[i] === k); b.setAttribute("aria-pressed", ans[i] === k); });
        paint();
        field = el("div", { class: "choices" }, bs);
        lock = (v) => bs.forEach((b) => { b.disabled = v; });
        mark = (open) => bs.forEach((b, k) => b.classList.toggle("right", open && k === it.a));
      } else {
        field = el("input", { type: "text", value: ans[i] || "", maxlength: 20, placeholder: "답을 써요", autocomplete: "off", "aria-label": it.q, oninput: () => { ans[i] = field.value.trim(); if (!ans[i]) delete ans[i]; later(); } });
        lock = (v) => { field.disabled = v; };
      }
      const box = el("div", { class: "item" }, it.img && el("img", { class: "qimg", src: it.img, alt: "국기" }), el("p", { class: "q" }, it.q), field, res);
      return { box, upd(open) {
        lock(open || closed); mark(open);
        const ok = correct(it, ans[i]);
        res.className = "res" + (ok ? " ok" : "");
        res.textContent = !open ? "" : ok ? "맞았어요!" : `정답은 ${answerText(it)}`;
      } };
    });
    body.append(el("div", { class: "items" + (a.compact ? " compact" : "") + (a.big ? " big" : "") + (a.items[0].img ? " pics" : "") }, items.map((x) => x.box)));
    return (st) => items.forEach((x, i) => x.upd(revealed(slide, i, st.step)));
  }
  function check() {
    let v = saved?.v;
    const vals = [1, 0];
    const bs = [a.yes, "도와주세요"].map((t, i) => el("button", { type: "button", class: "choice huge", onclick: async () => {
      const old = v; v = vals[i]; paint();
      if (await save({ v })) ctx.help(v === 0); else { v = old; paint(); }
    } }, t));
    const paint = () => bs.forEach((b, i) => b.classList.toggle("on", v === vals[i]));
    paint(); body.append(el("div", { class: "choices two" }, bs));
    return () => bs.forEach((b) => { b.disabled = closed; });
  }
  function say() {
    const t = el("textarea", { rows: 4, maxlength: 100, placeholder: a.ph, "aria-label": a.title }, saved?.text || "");
    const b = el("button", { type: "button", class: "btn primary", onclick: async () => {
      if (!t.value.trim()) return toast("생각을 먼저 써요");
      if (await save({ text: t.value.trim() })) toast("보드로 보냈어요");
    } }, "보드에 보내기");
    body.append(t, el("div", { class: "row" }, b, el("span", { class: "muted" }, "별명으로 보여요. 고쳐서 다시 보낼 수 있어요.")));
    return () => { t.disabled = b.disabled = closed; };
  }
  function form() {
    const ins = a.fields.map((_, i) => el("input", { type: "text", maxlength: 20, value: saved?.f?.[i] || "", placeholder: "센서 값" }));
    const b = el("button", { type: "button", class: "btn primary", onclick: () => {
      const f = ins.map((x) => x.value.trim());
      if (!f.some(Boolean)) return toast("값을 먼저 써요");
      save({ f });
    } }, "제출하기");
    body.append(...a.fields.map((f, i) => el("label", { class: "field" }, f, ins[i])), el("div", {}, b));
    return () => { ins.forEach((x) => { x.disabled = closed; }); b.disabled = closed; };
  }
  function led() {
    let frames = saved?.frames?.length === a.frames ? [...saved.frames] : Array(a.frames).fill(BLANK), text = saved?.text || "";
    const ed = ledEditor(frames, (f) => { frames = f; });
    let lockAsk = () => {};
    if (a.opts) {
      const mark = () => bs.forEach((b) => b.classList.toggle("on", b.textContent === text));
      const bs = a.opts.map((o) => el("button", { type: "button", class: "choice", onclick: () => { text = o; mark(); } }, o));
      mark(); body.append(el("p", { class: "q" }, a.ask), el("div", { class: "choices" }, bs));
      lockAsk = (v) => bs.forEach((b) => { b.disabled = v; });
    } else if (a.ask) {
      const inp = el("input", { type: "text", value: text, maxlength: 30, placeholder: a.ph, oninput: () => { text = inp.value.trim(); } });
      body.append(el("label", { class: "field" }, a.ask, inp));
      lockAsk = (v) => { inp.disabled = v; };
    }
    const b = el("button", { type: "button", class: "btn primary", onclick: async () => {
      if (frames.every((f) => f === BLANK)) return toast("LED를 먼저 켜 봐요");
      if (await save({ frames, text })) toast("보드로 보냈어요");
    } }, "보드에 보내기");
    body.append(ed.box, el("div", { class: "row" }, b, a.frames > 1 && el("span", { class: "muted" }, "장면을 다르게 그리면 번갈아 보여요.")));
    return () => { ed.lock(closed); b.disabled = closed; lockAsk(closed); };
  }
}
