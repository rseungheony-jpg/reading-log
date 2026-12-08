# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트

다독가를 위한 웹 독서 기록장. MVP(M0~M16, 완료)는 서버 없이 브라우저 localStorage에 저장하고, 이어지는 **DB 단계(D0~D6)**에서 Supabase(DB + 이메일 로그인)로 옮긴다. 요구사항·데이터 모델·화면·마일스톤은 모두 [docs/PRD.md](docs/PRD.md)에 있으며, 기능 작업 전 해당 사용자 스토리(US-xx)의 수용 기준과 6장 데이터 모델을 먼저 확인할 것.

## 작업 규칙

- **마일스톤 순서대로, 한 번에 하나씩.** PRD 8장의 M0~M16 순서(M11 뒤에 추가된 M11.5 배포 포함), 그다음 DB 단계 D0~D6 순서를 따르고 한 번에 하나의 마일스톤만 진행한다. 다음 단계 작업(예: 아직 필요 없는 패키지 설치, 이후 화면 미리 만들기)은 하지 않는다.
- **수용 기준 점검 보고.** 마일스톤을 마치면 PRD의 해당 완료 기준·수용 기준(AC)을 하나씩 점검하고, 결과를 표로 보고한다 (항목 / 통과 여부 / 확인 방법).
- **빌드 확인.** 작업 후 `npm run build`가 에러 없이 통과하는지 확인한다.
- **커밋 메시지.** 한국어로, `M3: 직접 입력으로 책 추가`, `D3: 로그인`처럼 `마일스톤 번호: 마일스톤 이름` 형식으로 쓴다. 커밋은 사용자가 요청할 때만 한다.
- **push는 허락받고.** GitHub에 올리면 Netlify 사이트(https://reading-log-6krj.netlify.app)가 자동으로 다시 배포된다. 그래서 push는 매번 사용자에게 묻고 허락받은 뒤에만 한다.
- **쉬운 설명.** 사용자는 개발 초보자다. 무엇을, 왜 바꿨는지 전문 용어를 줄이고 쉬운 말로 설명한다.

## 명령어

```bash
npm run dev       # 개발 서버 (http://localhost:5173)
npm run build     # tsc -b 타입 검사 후 vite build
npm run lint      # oxlint (ESLint 아님, 설정: .oxlintrc.json)
npm run preview   # 빌드 결과 미리보기
```

테스트 러너는 아직 없다. 변경 검증은 `npm run build`(타입 검사 포함) + `npm run lint`로 한다.

## 기술 스택과 제약

- Vite 8 + React 19 + TypeScript 7, React Router(`react-router-dom` v7, `src/main.tsx`에서 `BrowserRouter`로 감쌈)
- PRD에서 정한 스택을 따른다: 스타일은 **CSS Modules**, 그래프는 **Recharts**(M13에서 설치), 도서 검색은 **Google Books API**(키 없이 브라우저에서 직접 호출), ID는 `crypto.randomUUID()`
- tsconfig 주의점: `verbatimModuleSyntax`(타입은 `import type`으로), `erasableSyntaxOnly`(`enum`·namespace 사용 불가 → 문자열 유니온 사용), `noUnusedLocals`/`noUnusedParameters`
- 범위 밖 기능(다크 모드, 실시간 동시 편집, 오프라인, 소셜 로그인, 공유 등)은 PRD 3.2·3.3·3.4 참고, 임의로 추가하지 않는다.
- DB 단계: **Supabase**(`@supabase/supabase-js`, D1에서 설치). 로그인은 이메일+비밀번호, **로그인 필수**, 표는 `books`·`quotes`·`settings` 3개 + RLS(PRD 6.6). 접속 정보는 환경 변수 `VITE_SUPABASE_URL`·`VITE_SUPABASE_PUBLISHABLE_KEY`(`.env.local`, Netlify 환경 변수). **관리자 키(secret/service_role)와 `.env.local`은 절대 커밋하지 않는다.** 표를 만드는 SQL은 `supabase/` 폴더에 둔다.

## 아키텍처 (PRD 기준 설계)

- **저장소 (MVP)**: localStorage 키 `reading-log:v1` 하나에 `AppData`(`schemaVersion`, `books`, `quotes`, `settings`) 전체를 JSON으로 저장. 앱 시작 시 한 번 읽고, 변경 시 전체를 다시 쓴다. 저장된 값이 깨졌으면 덮어쓰지 말고 오류 안내 + 백업 복원 유도. 데이터는 React Context로 공유(M2). DB 단계(D4)부터는 원본이 Supabase로 바뀌고, 화면은 같은 Context를 그대로 쓴다(DB 칸은 `finished_at`처럼 밑줄, 앱 타입은 `finishedAt` — `src/store`에서 변환).
- **관계**: `Quote.bookId` → `Book.id`. 책 삭제 시 해당 문장도 함께 삭제.
- **날짜 형식**: 날짜는 `YYYY-MM-DD`, 시각은 ISO 문자열.
- **통계**: `status === 'finished'`이고 `finishedAt`이 있는 책만 집계(PRD 6.5).
- **폴더 역할**: `src/pages` 화면, `src/components` 공용 UI, `src/types` 데이터 타입, `src/store` 저장소(localStorage→Supabase)·Context, `src/api` Google Books, `src/utils` 날짜·통계 계산.
- **라우트**: `/`, `/library`, `/add`, `/books/:id`, `/books/:id/edit`, `/stats`, `/settings` (PRD 5.1), DB 단계에서 `/login` 추가. 768px 미만 하단 탭바, 이상은 사이드바.
