-- =====================================================================
-- 내 기록 통째로 바꾸기 (PRD US-16, DB 단계 D5)
--
-- 사용법: schema.sql을 실행한 뒤, Supabase 대시보드 → SQL Editor → 이 파일 내용을 전부 붙여 넣고 Run.
-- 여러 번 실행해도 괜찮고, 표와 기록은 건드리지 않는다 (기능만 새로 만든다).
--
-- 쓰는 곳
-- - 처음 로그인할 때 "이 브라우저의 기록을 계정으로 올리기" (only_if_empty = true)
-- - 설정의 "백업 가져오기" (only_if_empty = false)
--
-- 한 번에 처리한다: 중간에 하나라도 실패하면 아무것도 바뀌지 않는다
-- (기존 기록만 지워지고 새 기록은 안 들어가는 일이 생기지 않게).
-- 부른 사람의 권한으로 실행되므로(security invoker) 보안 규칙(RLS)이 그대로 적용된다 → 자기 기록만 바뀐다.
-- =====================================================================

create or replace function public.replace_my_data(
  new_books     jsonb,
  new_quotes    jsonb,
  new_settings  jsonb,
  only_if_empty boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception '로그인이 필요해요.' using errcode = '42501';
  end if;

  -- 같은 계정이 두 기기에서 동시에 실행해도 하나씩 차례로 처리한다
  perform pg_advisory_xact_lock(hashtext('replace_my_data:' || uid::text));

  -- 브라우저 기록 올리기는 계정이 비어 있을 때만 한다 (이미 있는 기록을 덮어쓰지 않게)
  if only_if_empty and (
    exists (select 1 from public.books where user_id = uid)
    or exists (select 1 from public.quotes where user_id = uid)
    or exists (select 1 from public.settings where user_id = uid and yearly_goals <> '{}'::jsonb)
  ) then
    raise exception 'account_not_empty' using errcode = 'P0001', hint = 'account_not_empty';
  end if;

  -- 기존 기록 지우기 (책을 지우면 문장도 함께 지워진다)
  delete from public.quotes where user_id = uid;
  delete from public.books where user_id = uid;

  insert into public.books (
    id, user_id, title, authors, publisher, cover_url, isbn, page_count, source,
    google_books_id, status, rating, review, genre, tags, started_at, finished_at,
    created_at, updated_at
  )
  select
    b.id, uid, b.title, coalesce(b.authors, '{}'), b.publisher, b.cover_url, b.isbn, b.page_count,
    b.source, b.google_books_id, b.status, b.rating, b.review, b.genre, coalesce(b.tags, '{}'),
    b.started_at, b.finished_at, coalesce(b.created_at, now()), coalesce(b.updated_at, now())
  from jsonb_to_recordset(coalesce(new_books, '[]'::jsonb)) as b(
    id uuid, title text, authors text[], publisher text, cover_url text, isbn text,
    page_count integer, source text, google_books_id text, status text, rating smallint,
    review text, genre text, tags text[], started_at date, finished_at date,
    created_at timestamptz, updated_at timestamptz
  );

  insert into public.quotes (id, user_id, book_id, text, page, memo, created_at, updated_at)
  select
    q.id, uid, q.book_id, q.text, q.page, q.memo,
    coalesce(q.created_at, now()), coalesce(q.updated_at, now())
  from jsonb_to_recordset(coalesce(new_quotes, '[]'::jsonb)) as q(
    id uuid, book_id uuid, text text, page integer, memo text,
    created_at timestamptz, updated_at timestamptz
  );

  insert into public.settings (user_id, yearly_goals, last_backup_at, updated_at)
  values (
    uid,
    coalesce(new_settings -> 'yearly_goals', '{}'::jsonb),
    (new_settings ->> 'last_backup_at')::timestamptz,
    now()
  )
  on conflict (user_id) do update
    set yearly_goals   = excluded.yearly_goals,
        last_backup_at = excluded.last_backup_at,
        updated_at     = excluded.updated_at;

  -- 실제로 들어간 수를 돌려준다 (화면에서 "책 N권, 문장 M개" 확인용)
  return jsonb_build_object(
    'books',  (select count(*) from public.books  where user_id = uid),
    'quotes', (select count(*) from public.quotes where user_id = uid)
  );
end;
$$;

-- 로그인한 사람만 쓸 수 있다
revoke all on function public.replace_my_data(jsonb, jsonb, jsonb, boolean) from public, anon;
grant execute on function public.replace_my_data(jsonb, jsonb, jsonb, boolean) to authenticated;
