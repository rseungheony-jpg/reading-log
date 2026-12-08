// 보안 규칙(RLS) 검사 도구 (DB 단계 D2, PRD 6.6)
// 실행: npm run check:rls   (.env.local 의 접속 정보와 테스트 계정 2개를 읽는다)
// 필요: Node 23.8 이상 (--use-system-ca, .ts 파일 바로 읽기)
//
// 테스트 계정 A·B로 로그인해서 "서로의 기록이 안 보이는지" 등을 확인하고,
// 끝나면 검사용으로 만든 기록을 지운다. 비밀번호·키는 화면에 출력하지 않는다.
import { createClient } from '@supabase/supabase-js'
import { checkSupabaseConfig } from '../src/api/supabase.ts'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const accounts = {
  A: { email: process.env.RLS_TEST_A_EMAIL, password: process.env.RLS_TEST_A_PASSWORD },
  B: { email: process.env.RLS_TEST_B_EMAIL, password: process.env.RLS_TEST_B_PASSWORD },
}

const configProblem = checkSupabaseConfig(url, key)
if (configProblem) fail(configProblem)
for (const [name, account] of Object.entries(accounts)) {
  if (!account.email || !account.password) {
    fail(
      `테스트 계정 ${name}의 이메일·비밀번호가 .env.local에 없어요 (RLS_TEST_${name}_EMAIL / _PASSWORD).`,
    )
  }
}
if (accounts.A.email === accounts.B.email) fail('테스트 계정 A와 B는 서로 다른 이메일이어야 해요.')

/** 검사용 기록 표시 (끝나면 이 표시가 붙은 것만 지운다) */
const MARK = '[RLS검사]'
/** 표시를 붙일 수 없는 검사용 책(예: 빈 제목)의 번호. 잘못 저장됐을 때 이 번호로 지운다 */
const strayBookIds = []
let failures = 0

function fail(message) {
  console.error(`❌ ${message}`)
  process.exit(1)
}

function check(ok, label, detail = '') {
  if (ok) console.log(`✅ ${label}`)
  else {
    failures += 1
    console.log(`❌ ${label}${detail ? ` — ${detail}` : ''}`)
  }
}

function newClient() {
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function signIn(name) {
  const client = newClient()
  const { data, error } = await client.auth.signInWithPassword(accounts[name])
  if (error) fail(`테스트 계정 ${name}로 로그인하지 못했어요: ${error.message}`)
  return { client, userId: data.user.id }
}

/** 검사용으로 만든 책(문장은 함께 지워짐)과 설정을 지운다 */
async function cleanUp(client, userId) {
  await client.from('books').delete().eq('user_id', userId).like('title', `${MARK}%`)
  if (strayBookIds.length > 0) {
    await client.from('books').delete().eq('user_id', userId).in('id', strayBookIds)
  }
  await client.from('settings').delete().eq('user_id', userId)
}

const a = await signIn('A')
const b = await signIn('B')
const anon = newClient()
check(a.userId !== b.userId, '테스트 계정 A·B로 각각 로그인했어요')

// 지난번 검사가 중간에 멈췄을 때 남은 기록 정리
await cleanUp(a.client, a.userId)
await cleanUp(b.client, b.userId)

try {
  // ---- A가 기록을 만든다 ----
  const book = {
    id: crypto.randomUUID(),
    title: `${MARK} A의 책`,
    source: 'manual',
    status: 'reading',
    tags: ['검사'],
  }
  const quote = { id: crypto.randomUUID(), book_id: book.id, text: 'A가 모은 문장', page: 12 }
  const addBook = await a.client.from('books').insert(book)
  check(!addBook.error, 'A가 자기 책을 추가할 수 있어요', addBook.error?.message)
  const addQuote = await a.client.from('quotes').insert(quote)
  check(!addQuote.error, 'A가 자기 책에 문장을 추가할 수 있어요', addQuote.error?.message)
  const addSettings = await a.client.from('settings').upsert({ yearly_goals: { 2026: 10 } })
  check(!addSettings.error, 'A가 자기 연간 목표를 저장할 수 있어요', addSettings.error?.message)

  const ownBook = await a.client.from('books').select('id, user_id').eq('id', book.id)
  check(
    ownBook.data?.length === 1 && ownBook.data[0].user_id === a.userId,
    'A는 자기 책을 볼 수 있고, 주인이 A로 자동 기록돼요',
  )

  // ---- B는 A의 기록을 못 본다 ----
  const bBooks = await b.client.from('books').select('id').eq('id', book.id)
  check(!bBooks.error && bBooks.data.length === 0, 'B에게는 A의 책이 안 보여요')
  const bQuotes = await b.client.from('quotes').select('id').eq('id', quote.id)
  check(!bQuotes.error && bQuotes.data.length === 0, 'B에게는 A의 문장이 안 보여요')
  const bSettings = await b.client.from('settings').select('user_id').eq('user_id', a.userId)
  check(!bSettings.error && bSettings.data.length === 0, 'B에게는 A의 목표가 안 보여요')

  // ---- B는 A의 기록을 못 고치고 못 지운다 ----
  const bUpdate = await b.client
    .from('books')
    .update({ title: `${MARK} B가 바꿈` })
    .eq('id', book.id)
    .select('id')
  const afterUpdate = await a.client.from('books').select('title').eq('id', book.id).single()
  check(
    (bUpdate.data?.length ?? 0) === 0 && afterUpdate.data?.title === book.title,
    'B는 A의 책을 고칠 수 없어요',
  )
  const bDelete = await b.client.from('books').delete().eq('id', book.id).select('id')
  const afterDelete = await a.client.from('books').select('id').eq('id', book.id)
  check(
    (bDelete.data?.length ?? 0) === 0 && afterDelete.data?.length === 1,
    'B는 A의 책을 지울 수 없어요',
  )
  const bGoal = await b.client
    .from('settings')
    .update({ yearly_goals: { 2026: 999 } })
    .eq('user_id', a.userId)
    .select('user_id')
  const afterGoal = await a.client
    .from('settings')
    .select('yearly_goals')
    .eq('user_id', a.userId)
    .single()
  check(
    (bGoal.data?.length ?? 0) === 0 && afterGoal.data?.yearly_goals?.['2026'] === 10,
    'B는 A의 목표를 고칠 수 없어요',
  )
  const bQuoteUpdate = await b.client
    .from('quotes')
    .update({ text: 'B가 바꾼 문장' })
    .eq('id', quote.id)
    .select('id')
  const afterQuoteUpdate = await a.client.from('quotes').select('text').eq('id', quote.id).single()
  check(
    (bQuoteUpdate.data?.length ?? 0) === 0 && afterQuoteUpdate.data?.text === quote.text,
    'B는 A의 문장을 고칠 수 없어요',
  )
  const bQuoteDelete = await b.client.from('quotes').delete().eq('id', quote.id).select('id')
  const afterQuoteDelete = await a.client.from('quotes').select('id').eq('id', quote.id)
  check(
    (bQuoteDelete.data?.length ?? 0) === 0 && afterQuoteDelete.data?.length === 1,
    'B는 A의 문장을 지울 수 없어요',
  )

  // ---- B는 A인 척하거나 A의 책에 끼어들 수 없다 ----
  const bAsA = await b.client
    .from('books')
    .insert({ title: `${MARK} 사칭`, source: 'manual', status: 'want', user_id: a.userId })
  check(
    Boolean(bAsA.error),
    'B는 주인을 A로 적어서 책을 넣을 수 없어요',
    'B가 A 이름으로 책을 넣었어요',
  )
  const bQuoteOnA = await b.client
    .from('quotes')
    .insert({ book_id: book.id, text: 'B가 끼워 넣은 문장' })
  check(
    Boolean(bQuoteOnA.error),
    'B는 A의 책에 문장을 붙일 수 없어요',
    'B의 문장이 A의 책에 붙었어요',
  )

  // ---- 로그인 안 한 사람은 아무것도 못 본다 ----
  // 권한 거부(42501)로 막히거나 빈 결과여야 통과. 인터넷 오류 같은 다른 오류는 실패로 친다
  for (const table of ['books', 'quotes', 'settings']) {
    const result = await anon.from(table).select('*').limit(1)
    check(
      result.error ? result.error.code === '42501' : result.data.length === 0,
      `로그인 안 한 사람은 ${table} 표를 볼 수 없어요`,
      result.error?.message,
    )
  }

  // ---- 잘못된 값은 DB가 거부한다 ----
  const invalid = [
    ['별점 7점', { title: `${MARK} 별점`, source: 'manual', status: 'want', rating: 7 }],
    ['빈 제목', { title: '   ', source: 'manual', status: 'want' }],
    ['없는 상태', { title: `${MARK} 상태`, source: 'manual', status: 'done' }],
    ['없는 장르', { title: `${MARK} 장르`, source: 'manual', status: 'want', genre: '만화' }],
    ['쪽수 0', { title: `${MARK} 쪽수`, source: 'manual', status: 'want', page_count: 0 }],
  ]
  for (const [label, fields] of invalid) {
    const row = { id: crypto.randomUUID(), ...fields }
    strayBookIds.push(row.id)
    const result = await a.client.from('books').insert(row)
    check(Boolean(result.error), `잘못된 값(${label})은 저장되지 않아요`, '저장돼 버렸어요')
  }
  for (const [label, goals] of [
    ['목표 0권', { 2026: 0 }],
    ['목표 1000권', { 2026: 1000 }],
    ['연도 모양', { 26: 5 }],
  ]) {
    const result = await a.client
      .from('settings')
      .update({ yearly_goals: goals })
      .eq('user_id', a.userId)
    check(Boolean(result.error), `잘못된 목표(${label})는 저장되지 않아요`, '저장돼 버렸어요')
  }

  // ---- 긴 제목·많은 태그는 받아 준다 (Google 검색·백업 가져오기로 들어올 수 있음) ----
  const longBook = {
    title: `${MARK} ${'긴'.repeat(300)}`,
    source: 'manual',
    status: 'want',
    tags: Array.from({ length: 30 }, (_, i) => `태그${i + 1}`),
  }
  const addLong = await a.client.from('books').insert(longBook)
  check(
    !addLong.error,
    '제목이 200자를 넘거나 태그가 20개를 넘어도 저장돼요',
    addLong.error?.message,
  )

  // ---- 책을 지우면 문장도 지워진다 ----
  const remove = await a.client.from('books').delete().eq('id', book.id)
  const orphan = await a.client.from('quotes').select('id').eq('id', quote.id)
  check(!remove.error && orphan.data?.length === 0, '책을 지우면 그 책의 문장도 함께 지워져요')

  // ---- 내 기록 통째로 바꾸기 (supabase/replace_data.sql, D5) ----
  // 주의: 이 기능은 계정의 기록 "전체"를 바꾼다. 그래서 검사용 계정(RLS_TEST_A/B)에는 검사용 기록만 두어야 한다.
  const rpcBook = (title) => ({
    id: crypto.randomUUID(),
    title: `${MARK} ${title}`,
    authors: ['검사'],
    source: 'manual',
    status: 'want',
    tags: [],
  })
  const replace = (client, books, quotes, onlyIfEmpty) =>
    client.rpc('replace_my_data', {
      new_books: books,
      new_quotes: quotes,
      new_settings: { yearly_goals: { 2026: 12 } },
      only_if_empty: onlyIfEmpty,
    })
  const countBooks = async (client) => (await client.from('books').select('id')).data?.length

  const anonReplace = await replace(anon, [rpcBook('익명')], [], false)
  check(
    Boolean(anonReplace.error),
    '로그인하지 않으면 기록 바꾸기를 쓸 수 없어요',
    '실행돼 버렸어요',
  )

  // B의 책 하나를 만들어 두고, A가 바꿔도 B의 책은 그대로인지 본다
  const bBook = rpcBook('B의 책')
  await b.client.from('books').insert(bBook)

  const aBook = rpcBook('바꾼 뒤 A의 책')
  const aQuote = { id: crypto.randomUUID(), book_id: aBook.id, text: `${MARK} 문장` }
  const aReplace = await replace(a.client, [aBook], [aQuote], false)
  check(
    !aReplace.error && aReplace.data?.books === 1 && aReplace.data?.quotes === 1,
    'A가 자기 기록을 백업 내용으로 바꿀 수 있어요 (책 1권, 문장 1개)',
    aReplace.error?.message ?? JSON.stringify(aReplace.data),
  )
  const bStill = await b.client.from('books').select('id').eq('id', bBook.id)
  check(bStill.data?.length === 1, 'A가 기록을 바꿔도 B의 기록은 그대로예요')

  const notEmpty = await replace(a.client, [rpcBook('올리면 안 되는 책')], [], true)
  check(
    notEmpty.error?.message === 'account_not_empty' && (await countBooks(a.client)) === 1,
    '계정에 기록이 있으면 "비어 있을 때만 올리기"는 거절돼요',
    notEmpty.error?.message ?? '올려져 버렸어요',
  )

  // 남(B)의 책에 문장을 붙이려 하면 전체가 실패하고, A의 기록은 하나도 안 바뀐다
  const badReplace = await replace(
    a.client,
    [rpcBook('실패해야 하는 책')],
    [{ id: crypto.randomUUID(), book_id: bBook.id, text: `${MARK} 남의 책 문장` }],
    false,
  )
  const aAfterBad = await a.client.from('books').select('id').eq('id', aBook.id)
  check(
    Boolean(badReplace.error) && aAfterBad.data?.length === 1 && (await countBooks(a.client)) === 1,
    '중간에 하나라도 틀리면 아무것도 바뀌지 않아요 (남의 책에 문장 붙이기 포함)',
    badReplace.error ? 'A의 기록이 바뀌었어요' : '실행돼 버렸어요',
  )
} finally {
  await cleanUp(a.client, a.userId)
  await cleanUp(b.client, b.userId)
  await a.client.auth.signOut()
  await b.client.auth.signOut()
}

console.log(
  failures === 0 ? '\n🎉 보안 규칙 검사를 모두 통과했어요.' : `\n검사 ${failures}개가 실패했어요.`,
)
process.exit(failures === 0 ? 0 : 1)
