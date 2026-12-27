# 잇터뷰 (Itterview) — IT 기술면접 데일리 AI 코칭 서비스 (MVP)

> 취업 준비생이 매일 접속해 AI가 출제하는 기술 면접 질문에 답하고, 실무 개발자 페르소나의 피드백을 받으며, 정답률에 따라 난이도가 자동 조절되고 스트릭이 쌓이는 웹 서비스입니다.

배포: https://itterview.vercel.app/

## 화면

| 직무·분야 고르기 | 오늘의 질문 | 채점과 피드백 |
|---|---|---|
| ![목표 직무와 이번 주 분야를 고르는 화면](docs/screenshots/01-onboarding.png) | ![AI가 낸 기술 면접 질문에 답을 쓰는 화면](docs/screenshots/02-question.png) | ![채점 결과와 해설, 참여 기록이 나오는 화면](docs/screenshots/03-feedback.png) |

## 프로젝트 개요

- **대상**: IT 개발 직군 취업 준비생
- **핵심 가치**: 마찰 없는 데일리 체크인, 실전 면접 수준의 피드백, 스트릭 보호를 위한 난이도 자동 조절
- **MVP 원칙**: 회원가입/로그인/실제 DB 없이 브라우저 Local Storage만으로 상태를 관리하고, AI 호출은 OpenRouter 무료 모델을 Vercel Serverless Function으로만 프록시합니다 (자세한 배경은 [`CLAUDE.md`](./CLAUDE.md) 참고).

## 어떻게 작동하나요

1. 최초 접속 시 온보딩에서 목표 직무 / 이번 주 집중 카테고리를 선택하면 Local Storage에 프로필이 생성됩니다 (난이도는 `보통`으로 시작).
2. 오늘 아직 답변하지 않았다면 접속 즉시 `POST /api/generate-question`으로 직무·주제·현재 난이도와 최근 질문 10개(반복 출제 방지용)를 서버에 전달하고, 서버는 OpenRouter(무료 모델)에 질문 생성을 요청해 화면에 보여줍니다.
3. 사용자가 답변을 입력하면 `POST /api/submit-answer`로 질문+답변을 전송합니다. 서버는 "시니어 개발자 면접관" 페르소나 프롬프트로 채점과 피드백을 **한 번의 LLM 호출**로 요청하고, 구조화된 JSON(`isCorrect`, `feedback`, `followUpQuestion`, `encouragement`, `modelAnswer`)으로 응답받습니다. JSON 파싱에 실패하면 1회 자동 재시도합니다.
4. 정답이면 피드백 + 모범답안 + 심화 꼬리질문을, 오답/모르겠어요면 정답 해설 + 격려 메시지를 구분된 영역에 표시합니다.
5. 답변 결과는 `history`에 기록되고, `lastCheckIn`과 오늘 날짜 차이로 스트릭을 재계산하며, 최근 2회 정답/오답 결과로 난이도를 자동 조정합니다 — 모두 Local Storage에 즉시 저장됩니다.
6. 다음날 다시 접속하면 갱신된 난이도로 새 질문이 출제되고, 4주 기록에 전날 결과가 표시됩니다. 매주 첫 접속 때는 질문 전에 이번 주 분야를 고릅니다.

## 주요 기능

### 1. 온보딩과 매주 분야 고르기
- 최초 접속 시 목표 직무(프론트엔드/백엔드/iOS/Android)와 이번 주 집중 카테고리(OS·네트워크·자료구조·DB·알고리즘)를 선택합니다 (난이도 기본값 `보통`).
- 매주(월요일 시작) 첫 접속 때 이번 주 분야를 다시 묻습니다. 지난주 분야가 미리 선택되어 있고, 고른 분야는 일요일까지 유지됩니다.
- 직무는 설정 메뉴에서 바꿀 수 있고, 다음에 받는 질문부터 적용됩니다.

### 2. 참여 기록
- 오늘 날짜와 함께 연속 참여 일수, 난이도, 이번 주 분야를 보여줍니다.
- 최근 4주를 달력으로 표시합니다 — 정답 / 오답 / 쉰 날 / 아직. 데스크톱은 오른쪽에 항상 보이고, 모바일은 "연속 N일" 버튼으로 엽니다.
- 달력에서 답변한 날을 누르면 그날의 질문, 답변, 해설을 다시 볼 수 있고, 이전/다음 버튼으로 4주보다 오래된 기록까지 볼 수 있습니다.

### 3. 질문/답변/피드백
- 여러 줄 답변을 쓰거나 "모르겠어요"로 제출할 수 있습니다. 질문과 작성 중인 답변은 저장되어 새로고침해도 남습니다.
- 문제가 이상하면 "문제가 이상해요"로 하루 한 번 다른 문제를 받을 수 있습니다.
- 채점 중에는 지난 시간을 보여주고, 60초가 지나면 멈추고 재시도를 안내합니다.
- 결과 화면은 정답/오답, 피드백(해설), 꼬리질문 또는 격려, 난이도 안내를 나눠 보여줍니다.
- 답변을 마친 날 다시 접속하면 오늘의 질문과 피드백을 다시 볼 수 있습니다.

### 4. 오류 / 한도 초과 UX
- 질문 생성에 실패하면 오류 문구와 "다시 시도" 버튼을 보여줍니다.
- 채점에 실패하면 작성한 답변을 그대로 두고 "다시 보내기"를 보여줍니다.
- 요청 한도 초과(429)는 그대로 알리고, 그 밖의 AI 오류는 안내 문구만 보여주며 자세한 원인은 서버 로그에 남깁니다 — 실패를 조용히 삼키거나 무한 재시도하지 않습니다.

### 5. 데이터 백업/복원
- Local Storage 상태를 JSON 파일로 내보낼 수 있습니다 (`ai-coaching-backup-YYYY-MM-DD.json`).
- 온보딩 화면 / 손상 데이터 복구 화면 / 메인 화면(설정 메뉴) 어디서든 백업 파일을 가져올 수 있습니다.
- 저장된 데이터가 손상되어 파싱할 수 없으면 자동으로 감지해 초기화 또는 백업 복원 화면을 보여줍니다.

## 서비스에 필요한 추가 설명

- **Groq API 키 발급 (주력 AI)**: https://console.groq.com/keys 에서 발급해 `GROQ_API_KEY`에, 쓸 모델을 `GROQ_MODEL`에 쉼표로 등록합니다. 무료 플랜은 모델마다 하루 100회이고, 모두 실패하면 OpenRouter로 넘어갑니다. 키가 없으면 OpenRouter만 씁니다.
- **OpenRouter API 키 발급 (예비 AI)**: https://openrouter.ai 가입 후 Keys 메뉴에서 키를 발급받아 `OPENROUTER_API_KEY`에 등록해야 실제 질문 생성/채점이 동작합니다. 키가 없으면 서버가 즉시 명확한 에러를 반환합니다(크래시가 아닙니다).
- **무료 모델 이름은 자주 바뀝니다**: `OPENROUTER_MODEL`은 하드코딩하지 않고 환경변수로만 관리합니다. 특정 모델이 단종되거나 특정 제공사(provider) 라우팅이 막히면 https://openrouter.ai/models?max_price=0 에서 다른 `:free` 모델로 교체하세요. 교체 이력은 [`PRD.md`](./PRD.md)의 "정책 결정 사항" 표에서 확인할 수 있습니다.
- **무료 모델의 일일/분당 한도**: OpenRouter는 계정에 크레딧을 한 번도 구매하지 않았다면 무료 모델 요청이 하루 50회(분당 20회)로 제한되고, 크레딧을 10달러 이상 구매하면 하루 1000회로 늘어납니다. 테스트를 반복하다 429가 계속 뜨면 이 한도 때문일 수 있습니다 — https://openrouter.ai/settings/credits 에서 잔여 크레딧/구매 이력을 확인하세요.
- **Vercel 환경변수는 재배포해야 반영됩니다**: Vercel 프로젝트 Settings → Environment Variables에서 `OPENROUTER_API_KEY`/`OPENROUTER_MODEL`을 바꾼 뒤에는 반드시 Redeploy를 눌러야 새 값이 적용됩니다.
- **로컬 개발 시 `/api`는 실제로 호출되지 않습니다**: `npm run dev`(Vite)는 `api/` 폴더의 Serverless Function을 서빙하지 않습니다. `/api`를 포함한 전체 플로우를 로컬에서 테스트하려면 `vercel dev`를 사용하세요.

## 시작하기

1. `npm install`
2. `.env.example`을 `.env.local`로 복사하고 값 채우기
   - `GROQ_API_KEY`, `GROQ_MODEL`: Groq API 키와 모델 ID (선택)
   - `VITE_POSTHOG_KEY`: 익명 사용 기록용 PostHog 키 (선택, 없으면 기록하지 않음)
   - `OPENROUTER_API_KEY`: OpenRouter API 키
   - `OPENROUTER_MODEL`: 사용할 무료(`:free`) 모델 ID. 쉼표로 여러 개를 적으면 앞 모델이 실패할 때 다음 모델을 씁니다 (최대 3개)
3. `npm run dev` — 프론트엔드만 확인 (UI/로직 개발용)
   또는 `vercel dev` — `/api` 라우트를 포함한 전체 플로우 테스트
4. `npm run build` — 타입체크 + 프로덕션 빌드
5. `npm test` — 단위 테스트 실행 (Vitest)

## 배포

Vercel에 GitHub 저장소를 연결하고 `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` 환경변수를 프로젝트 설정에 등록하면 `api/` 폴더가 자동으로 Serverless Function 2개로 배포됩니다. `master` 브랜치에 푸시할 때마다 자동으로 재배포됩니다.

## 프로젝트 구조

```
itterview/
├── src/
│   ├── itterview/                # 화면과 부품 (데이터를 props로만 받음)
│   │   ├── screens.tsx           # 온보딩/분야 고르기/질문/답변/채점/결과/완료/복구 화면
│   │   ├── layout.tsx            # 공통 틀, 참여 기록, 설정 메뉴
│   │   ├── marks.tsx             # 4주 달력, 이번 주 기록, 난이도 막대
│   │   ├── Mug.tsx               # 머그 캐릭터 (SVG)
│   │   ├── record.tsx            # 지난 기록 창, 다시 보기 본문
│   │   ├── ui.tsx                # 버튼, 안내, 선택지, 대화상자
│   │   └── calendar.ts           # 주 시작/분야 고르기/4주 기록 규칙
│   ├── hooks/
│   │   ├── useLocalStorage.ts    # 상태 로드/저장, 온보딩, 분야, 답변 기록, 백업 가져오기
│   │   ├── useDailyQuestion.ts   # /api/generate-question 호출, 오늘의 질문과 작성 중인 답변 보관
│   │   ├── useSubmitAnswer.ts    # /api/submit-answer 호출, 60초 제한
│   │   └── useToday.ts           # 화면에 돌아올 때 날짜 재확인
│   ├── lib/                      # React와 분리된 로직 (단위 테스트 있음)
│   │   ├── storage.ts            # Local Storage 직렬화/검증, 백업 파일 저장
│   │   ├── pending.ts            # 작성 중인 답변 저장
│   │   ├── view.ts               # 저장 데이터 → 화면 데이터 변환, 난이도 안내 문구
│   │   ├── streak.ts             # 스트릭 유예/리셋 계산
│   │   ├── difficulty.ts         # 난이도 자동 조절 계산
│   │   ├── analytics.ts          # 익명 사용 기록 (정해진 이벤트만)
│   │   └── date.ts               # 로컬 날짜 포맷
│   ├── theme.css                 # 디자인 토큰과 글꼴 (Tailwind CSS v4, Pretendard)
│   ├── App.tsx                   # 화면 전환(온보딩/복구/메인) 및 데이터 배선
│   └── main.tsx
├── api/                          # Vercel Serverless Function (AI 프록시)
│   ├── generate-question.ts      # 질문 생성
│   ├── submit-answer.ts          # 채점 + 피드백 (LLM 1회 호출)
│   └── _shared/
│       ├── ai.ts                 # Groq → OpenRouter 순서로 호출
│       ├── guard.ts, limits.ts   # 출처 확인, 길이 제한
│       ├── openrouter.ts         # OpenRouter 호출 공통 헬퍼 + 에러 처리
│       └── aiResponseSchema.ts   # 구조화 JSON 응답 파싱/검증
├── public/                       # 파비콘, 홈 화면 아이콘, 웹 매니페스트
├── types/index.ts                # 공용 타입 (AppState, HistoryEntry, API 요청/응답 등)
├── PRD.md                        # 기능 명세 및 정책 결정 사항
├── CLAUDE.md                     # 이 프로젝트에서 AI가 따라야 할 작업 규칙
└── docs/superpowers/             # 초기 설계/구현 계획 문서
```

## 기술 스택

| 영역 | 스택 |
|---|---|
| Frontend | React 18 + TypeScript (SPA), Tailwind CSS v4, Vite |
| Backend | Node.js — Vercel Serverless Function 2개 (`api/generate-question.ts`, `api/submit-answer.ts`). OpenRouter API 키를 숨기는 프록시 역할만 수행 |
| Database | 없음 — 브라우저 Local Storage로 상태 관리 (MVP) |
| AI | Groq API 무료 플랜(주력), OpenRouter 무료(`:free`) 모델(예비) — 모델명은 하드코딩하지 않고 환경변수(`GROQ_MODEL`, `OPENROUTER_MODEL`)로 관리 |
| Test | Vitest (`src/lib`, `api/_shared`, API 라우트 핸들러) |

## 문서

- 기능 명세: [`PRD.md`](./PRD.md)
- 작업 규칙: [`CLAUDE.md`](./CLAUDE.md)
- 설계: [`docs/superpowers/specs/2026-08-24-mvp-scaffold-design.md`](./docs/superpowers/specs/2026-08-24-mvp-scaffold-design.md)
