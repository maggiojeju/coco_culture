// 지금까지 지나온 활동의 응답을 읽어 점수를 계산하고 저장합니다. 강사만 쓸 수 있습니다.
import { db, getDocs, writeBatch, respCol, scoreRef } from "./fb.js";
import { responds, revealed, ACT } from "./deck.js";
import { indexOf, stepOf } from "./control.js";
import { pointsOf } from "./results.js";

export async function readAll(slides, upto = slides.length - 1) {
  const ids = slides.slice(0, upto + 1).map((s) => s.id).filter(responds);
  const snaps = await Promise.all(ids.map((id) => getDocs(respCol(id))));
  return ids.map((id, i) => ({ id, docs: snaps[i].docs.map((d) => ({ uid: d.id, ...d.data() })) }));
}
export async function calcScores(slides, sess, members) {
  const total = new Map(members.map((m) => [m.uid, 0]));
  const by = new Map(slides.map((s) => [s.id, s]));
  for (const { id, docs } of await readAll(slides, indexOf(slides, sess.current))) {
    const s = by.get(id);
    // 아직 공개하지 않은 문항은 점수에서 뺍니다. 점수로 정답을 미리 알 수 없게 하기 위해서입니다.
    const open = ACT[id].type === "quiz" ? (i) => revealed(s, i, stepOf(sess, s)) : null;
    for (const d of docs) if (total.has(d.uid)) {
      const data = open ? { a: Object.fromEntries(Object.entries(d.data?.a || {}).filter(([i]) => open(Number(i)))) } : d.data;
      total.set(d.uid, total.get(d.uid) + pointsOf(id, data));
    }
  }
  const b = writeBatch(db);
  members.forEach((m) => b.set(scoreRef(m.uid), { nick: m.nick, total: total.get(m.uid) }));
  await b.commit();
}
