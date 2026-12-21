// Firebase 웹 앱 설정입니다. 공개되어도 괜찮은 식별자이고, 접근 제어는 firestore.rules가 맡습니다.
export const firebaseConfig = {
  apiKey: "AIzaSyCRmEKR915V6PbfWpOnkj15bLSs0UPcLyw",
  authDomain: "coco-culture.firebaseapp.com",
  projectId: "coco-culture",
  storageBucket: "coco-culture.firebasestorage.app",
  messagingSenderId: "836826844745",
  appId: "1:836826844745:web:5a2ed3d081066efd253998"
};

// 한 반(하루) 수업이 한 세션입니다. 다른 반에서 다시 쓸 때 바꾸면 응답이 따로 저장됩니다.
export const SESSION_ID = "seogwipo";

export const AIX_URL = "https://aixmate.aixstudio.kr/login";
export const AIX_PREFIX = "서귀포E";
export const AIX_MAX = 30;
export const SURVEY_URL = "https://newsac.kosac.re.kr/public/survey";
