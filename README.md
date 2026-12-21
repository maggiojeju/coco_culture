# 코드 in AI 컬처로드 수업 웹앱

서귀포여중 1학년 4교시(45분×4) 수업용 웹앱입니다.

| 화면 | 주소 | 쓰는 곳 |
|---|---|---|
| 학생 | https://maggiojeju.github.io/coco_culture/ | 학생 노트북, 태블릿 |
| 강사 | https://maggiojeju.github.io/coco_culture/admin.html | 선생님 노트북 |
| 보드 | https://maggiojeju.github.io/coco_culture/board.html | 교실 큰 화면 |

## 처음 한 번 설정

1. Firebase 콘솔 Authentication에서 **익명**과 **Google** 로그인을 켜고, 승인된 도메인에 `maggiojeju.github.io`를 추가합니다.
2. Firestore에 `admins` 컬렉션을 만들고, 문서 ID를 강사의 Google 이메일로 합니다.
3. Firestore **규칙** 탭의 내용을 모두 지우고 [`firestore.rules`](firestore.rules) 내용을 붙여 넣어 게시합니다.
4. 강사 화면에 로그인해서 **명단** 탭에 이름과 학생코드 두 열을 붙여 넣고 저장합니다. 명단은 이 저장소에 올리지 않습니다.
5. 이 저장소의 Releases에 태그 `files`로 릴리스를 만들고 `BitblockAI_Setup_3.5.1.exe.zip`을 올립니다. 학생 화면의 내려받기 버튼이 이 파일을 받습니다.

## 수업할 때

- 강사 화면에서 **보드 열기**를 눌러 큰 화면에 띄웁니다.
- 오른쪽 방향키나 **다음**을 누르면 정답이 하나씩 나오고, 모두 나오면 다음 슬라이드로 갑니다. 학생 화면도 같이 넘어갑니다.
- 사전 설문이 끝나면 **명단** 탭에서 **코드 찾기**를 닫습니다.
- 점수: 공개한 문제를 맞히면 10점, 실습과 의견 참여는 5점입니다.

## 수업이 끝나면

**도구** 탭에서 응답을 받아 두고 **모두 지우고 새로 시작**을 누릅니다. **명단** 탭에서 **명단 지우기**도 누릅니다.

## 저장하는 정보

이름은 가운데를 가린 형태로만 저장합니다. 보드에는 별명만 보입니다. 학생코드는 Firestore에만 있고, 한 학생이 한 건씩만 찾을 수 있습니다. 가린 이름이 같은 학생의 코드는 저장하지 않습니다.
가린 이름은 추측할 수 있으므로, 설문이 끝나면 코드 찾기를 꼭 닫아 주세요.

## 고치기

- 활동과 정답: `js/deck.js`
- 슬라이드: 원본 폴더를 고친 뒤 `python3 tools/export.py <원본 폴더>`
- 다른 반에서 응답을 따로 받으려면 `js/config.js`의 `SESSION_ID`와 `firestore.rules`의 `seogwipo`를 같은 이름으로 바꿉니다.
- 로컬 시험: Firebase 에뮬레이터(auth 9099, firestore 8080)를 켜고 `http://localhost:<포트>/?emu`로 엽니다.
