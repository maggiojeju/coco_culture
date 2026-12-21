import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, collection, serverTimestamp, writeBatch, deleteField } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, SESSION_ID } from "./config.js";

// 로컬 시험: http://localhost:.../?emu 로 열면 Firebase 에뮬레이터에 연결합니다.
const EMU = ["localhost", "127.0.0.1"].includes(location.hostname) && new URLSearchParams(location.search).has("emu");
const app = initializeApp(EMU ? { apiKey: "demo-key", authDomain: "localhost", projectId: "demo-coco", appId: "demo" } : firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
if (EMU) { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", 8080); }
export { doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, collection, serverTimestamp, writeBatch, deleteField, onAuthStateChanged, signOut };

export const sessRef = () => doc(db, "sessions", SESSION_ID);
export const respCol = (act) => collection(db, "resp", `${SESSION_ID}__${act}`, "u");
export const respRef = (act, uid) => doc(db, "resp", `${SESSION_ID}__${act}`, "u", uid);
export const memberCol = () => collection(db, "members");
export const memberRef = (uid) => doc(db, "members", uid);
export const scoreCol = () => collection(db, "scores", SESSION_ID, "u");
export const scoreRef = (uid) => doc(db, "scores", SESSION_ID, "u", uid);
export const codeRef = (key) => doc(db, "survcodes", key);
export const codeCol = () => collection(db, "survcodes");

// 이미 로그인되어 있으면(강사 포함) 그대로 쓰고, 아니면 익명으로 들어갑니다.
export async function anon() {
  await auth.authStateReady();
  return auth.currentUser || (await signInAnonymously(auth)).user;
}
export async function isTeacher(u) {
  if (!u || u.isAnonymous || !u.email) return false;
  try { return (await getDoc(doc(db, "admins", u.email))).exists(); } catch { return false; }
}
export async function googleLogin() {
  if (EMU) {
    const email = "teacher@example.com";
    return (await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })))).user;
  }
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  return (await signInWithPopup(auth, p)).user;
}
export const nickCol = () => collection(db, "nicks");
export const nickRef = (nick) => doc(db, "nicks", `${SESSION_ID}__${nick}`);
