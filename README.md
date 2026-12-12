# 🎬 AI 영화·영상 프로젝트 대시보드

AI 영화·영상 제작 프로젝트(3기기 트랙 · 20부작 연재)를 한눈에 관리하는 정적 웹앱입니다.
서버 없이 브라우저에서만 동작하며, 수정 내용은 `localStorage`에만 저장됩니다.

- 라이브: https://ai-film-dashboard.pages.dev (Cloudflare Pages `ai-film-dashboard`)
- 저장소: https://github.com/hijun67/261202-ai-film-dashboard

## 담긴 작품 (2026-12-02 기준)

| 트랙 | 작품 | 규격 | 상태 |
| --- | --- | --- | --- |
| 📱 아이폰 | 《서울 2099: 마지막 전파》 | 총 20부작 · 1회 40초(8초 × 5장면) | 1회차 진행 중 |
| 🏢 회사컴 | 《새벽 3시, 마지막 버스》 | 총 20부작 · 1회 40초 | 1회차 준비 |
| 🏠 집컴 | 《12월 24일, 서울의 종소리》 | 총 20부작 · 1회 40초 | 1회차 준비 |
| — | 《압구정의 작은 손님》 | 단편 40초(8초 × 5장면) | 1회차 준비 · 고정 캐릭터 3명 |
| — | 《매트릭스: 코드의 귀환》 | 1회차 40초 · 20부작 연재 예정 | 1회차 준비 · 고정 캐릭터 4명 |
| — | Arrakis Prime | 8초 클립 연재 (기존) | 보류 · 3/4 완료 |

세 작품 모두 20회차 시놉시스(발단 → 전개 → 절정 → 결말/파국)와 1회차 5장면의 실제 영문 Flow 프롬프트를 담고 있습니다. 《압구정의 작은 손님》은 완결 단편 5장면, 《매트릭스: 코드의 귀환》은 1회차 5장면과 4인 캐릭터 레퍼런스 시트 프롬프트를 담았습니다(2회차 이후 시놉시스는 아직 없음).

## 기능

- **프로젝트 보드**: 상태 필터(전체 / 진행 중 / 대기 / 완료), 진행률, 회차 구성(20부작) 보드
- **스토리보드 보관함 (날짜별 · 주제별)**: 회차 스토리보드를 제작 날짜(`date`)와 주제/장르(`topic`)로 모아 보고, 보기 전환(날짜별 · 주제별 · 전체)과 날짜·주제 칩으로 원하는 편만 필터. 카드에서 날짜·주제를 바로 고쳐 저장하고, 회차 프롬프트 5개를 한 번에 복사
- **캐릭터셋 프롬프트**: 인물별 Google Flow 레퍼런스 시트 영문 프롬프트를 카드로 보여 주고, 한 명씩 또는 전체를 클립보드로 복사
- **장면 타임라인**: 회차 5장면을 8초 단위 타임라인으로 표시, 클릭하면 해당 장면으로 이동
- **프롬프트 복사**: 장면별 영문 Flow 프롬프트를 클립보드로 복사 (`navigator.clipboard` + 폴백)
- **편집·저장**: 프롬프트·메모·장면 상태·기기별 크레딧/별칭/리셋 시각을 `localStorage`에 즉시 저장
- **장면/프로젝트 추가**: 다이얼로그로 새 장면·프로젝트(제작 날짜·주제 포함) 추가, 장면 삭제
- **기획안**: 작품별 기획안 탭(제목·작성일 2026-12-02·로그라인·단계별 회차 시놉시스·제작 전략)
- **백업**: JSON 내보내기 / 가져오기, 초기 데이터로 되돌리기
- **반응형**: PC 1440px · 모바일 390px 다크 시네마틱 UI

## 실행

```bash
npm start          # http://localhost:4173 (의존성 없음, node 22)
npm test           # node:test 단위 테스트 70개
python3 scripts/verify_ui.py                      # 로컬 서버 + Playwright UI 검증·스크린샷
python3 scripts/verify_ui.py https://ai-film-dashboard.pages.dev /workspace/browser/live live   # 라이브 검증
python3 scripts/verify_classify.py                # 날짜별·주제별 분류 검증(1440×900 · 390×844)
python3 scripts/verify_classify.py https://ai-film-dashboard.pages.dev /workspace/browser/afd-live live
```

## 데이터 모양 (날짜 · 주제 분류)

```js
// 작품(project)
{ id, title, date: '2026-12-03', topic: '크리스마스 드라마', scenes: [...], storyboards: [] }

// 2회차 이후 스토리보드 (매일 10시 제작분이 여기에 쌓인다)
project.storyboards = [
  {
    id, no: 2, title: '2회차 · …', date: '2026-12-04', topic: '크리스마스 드라마', summary: '한 줄 요약',
    scenes: [ /* 1회차와 같은 장면 모양 5개 */ ],
  },
]
```

- **1회차**는 지금까지처럼 `project.scenes`(편집 중인 현재 스토리보드)이고, 보관함에서는 `project.date` / `project.topic`을 분류로 씁니다.
- **2회차 이후**는 매일 오전 10시 정기 작업이 메인 3트랙(《서울 2099》·《새벽 3시, 마지막 버스》·《12월 24일, 서울의 종소리》)의 다음 회차를 한 편씩 `storyboards`에 쌓습니다. 추가분은 `2026-12-09` 제작 2회차 3편, `2026-12-10` 제작 3회차 3편, `2026-12-11` 제작 4회차(발단 마무리) 3편, `2026-12-12` 제작 5회차(전개 시작) 3편입니다.
- 작품 1회차(6편) + 매일 추가분까지 해서 보관함 총 18편이 기본값입니다.
- **추가 회차**는 `addStoryboard(state, projectId, { no, date, topic, title, summary, scenes })`로 저장합니다(비운 날짜·주제는 작품 값을 물려받음).
- 기존 `localStorage` 저장본에는 `mergeSeed`가 비어 있는 `date`·`topic`과 시드의 `storyboards`만 채워 넣고, 사용자가 고친 값은 그대로 둡니다.
- 분류 조회용 순수 함수: `storyboardsOf` · `allStoryboards` · `filterStoryboards` · `groupStoryboards` · `facetDates` · `facetTopics` · `storyboardStats`.

## 구조

```
index.html
styles.css
js/store.js        # 순수 상태 모델·시드 데이터·직렬화 (DOM 없음)
js/app.js          # 렌더링·이벤트·클립보드·localStorage
tests/store.test.mjs
scripts/serve.mjs  # 로컬 정적 서버
scripts/verify_live.py  # Playwright 라이브 검증(스크린샷 포함)
scripts/verify_ui.py    # 로컬/라이브 UI 검증 — 새 작품 카드 · 캐릭터셋 복사 · 두 뷰포트 캡처
scripts/verify_classify.py  # 날짜별·주제별 분류(보관함) 검증·캡처
```

## 데이터·보안

- 비밀번호·전체 이메일 등 민감정보는 담지 않습니다. 계정은 `계정 A (Flow 메인)` 같은 별칭으로만 표시합니다.
- `tests`에 시드 데이터의 이메일/비밀번호 패턴을 검사하는 가드 테스트가 있습니다.
