-- =====================================================================
-- 독서 기록장 데이터베이스 설계도 (PRD 6.6, DB 단계 D2)
--
-- 사용법: Supabase 대시보드 → SQL Editor → 이 파일 내용을 전부 붙여 넣고 Run.
-- 여러 번 실행해도 괜찮고, 표 안의 기록은 지우지 않는다.
-- 단, 이미 만들어진 표는 건너뛴다: 보안 규칙·함수는 새로 바뀌지만, 표의 칸·검사 규칙은 바뀌지 않는다.
-- (표의 칸·검사 규칙을 바꿀 때는 alter table 문을 따로 실행해야 한다)
-- 이 파일 다음에 replace_data.sql(내 기록 통째로 바꾸기, D5)도 실행한다.
--
-- 표 3개: books(책) · quotes(문장) · settings(설정)
-- 보안 규칙(RLS): 로그인한 사람은 자기 줄(user_id = 자기 계정)만 읽고 쓸 수 있다.
--                 로그인하지 않은 사람은 아무것도 읽을 수 없다.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 책 (books) — 책 1권 = 1줄
-- ---------------------------------------------------------------------
create table if not exists public.books (
  id              uuid primary key default gen_random_uuid(),
  -- 주인 계정. 로그인한 사람으로 자동으로 채워지고, 계정을 지우면 책도 함께 지워진다
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title           text not null check (length(btrim(title)) >= 1),
  authors         text[] not null default '{}',
  publisher       text,
  cover_url       text,
  isbn            text,
  page_count      integer check (page_count >= 1),
  source          text not null check (source in ('google', 'manual')),
  google_books_id text,
  status          text not null check (status in ('want', 'reading', 'finished')),
  rating          smallint check (rating between 1 and 5),
  review          text check (length(review) <= 10000),
  genre           text check (genre in ('소설', '에세이', '인문', '사회', '과학', '경제·경영', '자기계발', '역사', '예술', '기타')),
  tags            text[] not null default '{}',
  started_at      date,
  finished_at     date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- 문장 표가 "같은 주인의 책"만 가리킬 수 있게 하는 짝 (아래 quotes 참고)
  unique (id, user_id)
);

create index if not exists books_user_id_idx on public.books (user_id);


-- ---------------------------------------------------------------------
-- 2. 문장 (quotes) — 문장 1개 = 1줄
-- ---------------------------------------------------------------------
create table if not exists public.quotes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id    uuid not null,
  text       text not null check (length(btrim(text)) >= 1),
  page       integer check (page >= 1),
  memo       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 문장은 "같은 주인의 책"만 가리킬 수 있다 → 남의 책에 문장을 붙일 수 없다.
  -- 책을 지우면 그 책의 문장도 함께 지워진다 (PRD 6.2)
  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade
);

create index if not exists quotes_user_id_idx on public.quotes (user_id);
create index if not exists quotes_book_id_idx on public.quotes (book_id, user_id);


-- ---------------------------------------------------------------------
-- 3. 설정 (settings) — 계정 1개 = 1줄
-- ---------------------------------------------------------------------

-- 연간 목표 검사: { "2026": 50 } 모양이고, 연도는 4자리, 목표는 1~999 정수
create or replace function public.valid_yearly_goals(goals jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(goals) = 'object'
     and not exists (
       select 1
       from jsonb_each(goals) as goal(year, value)
       where goal.year !~ '^\d{4}$'
          or jsonb_typeof(goal.value) <> 'number'
          or (goal.value)::numeric <> trunc((goal.value)::numeric)
          or (goal.value)::numeric not between 1 and 999
     )
$$;

create table if not exists public.settings (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  yearly_goals   jsonb not null default '{}'::jsonb check (public.valid_yearly_goals(yearly_goals)),
  last_backup_at timestamptz,
  updated_at     timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 4. 누가 표에 손댈 수 있나 (권한)
--    로그인한 사람(authenticated)만 허용하고, 로그인 안 한 사람(anon)은 막는다.
--    실제로 "어느 줄"까지 되는지는 아래 5번 보안 규칙이 정한다.
-- ---------------------------------------------------------------------
revoke all on table public.books, public.quotes, public.settings from anon;
grant select, insert, update, delete on table public.books, public.quotes, public.settings to authenticated;


-- ---------------------------------------------------------------------
-- 5. 보안 규칙 (RLS, 행 단위 보안) — 자기 줄만
--    (select auth.uid()) 는 "지금 로그인한 사람의 계정 번호"
-- ---------------------------------------------------------------------
alter table public.books    enable row level security;
alter table public.quotes   enable row level security;
alter table public.settings enable row level security;

-- 다시 실행해도 되도록, 같은 이름의 규칙이 있으면 지우고 새로 만든다
drop policy if exists "내 책만 보기"     on public.books;
drop policy if exists "내 책만 추가"     on public.books;
drop policy if exists "내 책만 수정"     on public.books;
drop policy if exists "내 책만 삭제"     on public.books;
drop policy if exists "내 문장만 보기"   on public.quotes;
drop policy if exists "내 문장만 추가"   on public.quotes;
drop policy if exists "내 문장만 수정"   on public.quotes;
drop policy if exists "내 문장만 삭제"   on public.quotes;
drop policy if exists "내 설정만 보기"   on public.settings;
drop policy if exists "내 설정만 추가"   on public.settings;
drop policy if exists "내 설정만 수정"   on public.settings;
drop policy if exists "내 설정만 삭제"   on public.settings;

create policy "내 책만 보기" on public.books for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "내 책만 추가" on public.books for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "내 책만 수정" on public.books for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 책만 삭제" on public.books for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "내 문장만 보기" on public.quotes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "내 문장만 추가" on public.quotes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "내 문장만 수정" on public.quotes for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 문장만 삭제" on public.quotes for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "내 설정만 보기" on public.settings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "내 설정만 추가" on public.settings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "내 설정만 수정" on public.settings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 설정만 삭제" on public.settings for delete to authenticated
  using ((select auth.uid()) = user_id);
