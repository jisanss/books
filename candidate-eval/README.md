# 후보자 평가 수업 웹앱 (블라인드 공보물)

제1대 ○○청년의회 의장단 후보 공보물 4인을 **블라인드 처리**(얼굴·이름·개인 특정 고유명사 제거, 성별·나이·분과·경력·공약·출마의 변 유지)해 비교하고, 학생이 **대표 1명과 평가 기준·이유**를 남기는 수업용 정적 웹앱입니다. 빌드 도구 없이 GitHub Pages에서 바로 동작합니다.

## 주소

- 활동 페이지: https://jisanss.github.io/books/candidate-eval/
- 인쇄용 활동지: https://jisanss.github.io/books/candidate-eval/print.html
- 교사용 대시보드: https://jisanss.github.io/books/candidate-eval/?teacher=1

> 배포 위치: `jisanss/books` 저장소 `gh-pages` 브랜치의 `candidate-eval/` 폴더 (새 저장소 생성 권한이 없어 서재 저장소 하위 폴더로 배포).

## 화면 구성

| 탭 | 내용 |
| --- | --- |
| 후보자 공보물 | 후보 A~D 카드(기본 정보·슬로건·걸어온 길·3대 공약·출마의 변)와 **나란히 비교** 표 전환 |
| 내 생각 남기기 | 이름/번호(익명 선택) · 대표 1명 · 평가 기준(다중 선택 6개) · 이유 · 공약 한마디 → 제출 후 **내 평가 카드**(텍스트 복사 · PNG 저장) |
| 교사용 (`?teacher=1`) | 수집 방법 설정(연결 없음 / Apps Script / Google Forms / Firebase RTDB), 수업 링크·QR, 응답 집계 대시보드, CSV |

## 학생 응답 수집

1. **연결 없음(기본값)** — 설정 없이 바로 사용. 학생은 ‘내 평가 카드’를 복사/PNG 저장해 리로스쿨·패들렛·단톡방에 올립니다. (이 기기의 제출 기록은 교사용 대시보드에 ‘이 기기’로 표시)
2. **Google Apps Script 웹앱(권장)** — 구글 시트에 `apps-script/Code.gs`를 붙여넣고 웹 앱으로 배포한 뒤, `…/exec` 주소를 교사용 화면에 넣으면 실시간 취합·집계·CSV가 됩니다. 자세한 절차는 `teacher-guide.md`.
3. **Google Forms** — 이미 만든 폼이 있으면 폼 주소와 entry ID를 넣어 제출 시 폼으로 자동 전송합니다. 집계는 응답 시트 CSV를 대시보드의 ‘CSV 가져오기’로 올립니다.
4. **Firebase Realtime Database** — RTDB 주소(`https://…firebaseio.com`)를 넣으면 `candidateEval/responses/{id}.json`으로 저장·조회합니다. (기존 지선 님 서재 Firebase 프로젝트 `jisan-s-book`의 Firestore 규칙은 외부 컬렉션 쓰기를 막고 있어(403) 재사용하지 않습니다.)

수집 설정은 `?c=<압축 설정>`으로 수업 링크·QR에 담겨 학생 기기로 전달됩니다. 설정은 서버가 아니라 교사·학생 브라우저의 localStorage에만 저장됩니다.

## 파일

```
index.html            활동 페이지 (탭 1~3)
print.html            인쇄용 공보물 + 활동지
assets/candidates.js  마스킹된 후보 데이터 · 평가 기준 6개
assets/app.js         앱 로직 (탭, 폼, 카드 PNG, 수집 어댑터, 대시보드, CSV)
assets/styles.css     디자인 (반응형 · 인쇄)
assets/qrcode.js      QR 생성 (qrcode-generator, MIT)
apps-script/Code.gs   구글 시트에 붙여넣는 Apps Script 웹앱 코드
teacher-guide.md      교사용 설정·수업 진행 가이드
```

## 데이터 · 개인정보

- 공보물 원본 이미지(9장)는 저장소에 올리지 않았습니다. 얼굴 사진은 사용하지 않습니다.
- 이름·소속·지역 등 개인 특정 요소는 `[○○]` 마스킹되어 있습니다.
- 제출 응답은 익명 선택 시 ‘익명’으로만 저장됩니다. 수업 링크를 아는 사람은 교사용 화면에 접근할 수 있으므로 공개 게시판에 링크를 올리지 마세요.
