// Supabase 연결 확인 도구 (DB 단계 D1)
// 실행: npm run check:supabase   (.env.local 의 접속 정보를 읽는다)
// --use-system-ca: 회사 네트워크처럼 보안 장비가 자체 인증서를 쓰는 곳에서도 Windows가 믿는 인증서로 확인한다
// (인증서 검사를 끄는 것이 아니다. 브라우저는 원래 Windows 인증서를 쓰므로 앱 화면에는 영향 없음)
// 앱 화면은 바꾸지 않고, 내 컴퓨터에서 Supabase 프로젝트에 닿는지만 확인한다.
// 키 값은 화면에 출력하지 않는다.
import { checkSupabaseConfig } from '../src/api/supabase.ts'

const url = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

const problem = checkSupabaseConfig(url, key)
if (problem) {
  console.error(`❌ ${problem}`)
  process.exit(1)
}

console.log(`프로젝트 주소: ${url}`)
console.log(`공개 키: ${key.slice(0, 15)}… (${key.length}자, 나머지는 숨김)`)

try {
  // 로그인 서비스의 상태 확인 주소. 공개 키가 맞으면 200, 틀리면 401이 온다.
  const response = await fetch(`${url}/auth/v1/health`, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(10_000),
  })
  if (response.ok) {
    console.log('✅ Supabase에 연결됐어요. 공개 키도 맞아요.')
  } else if (response.status === 401 || response.status === 403) {
    console.error(
      `❌ Supabase에는 닿았지만 공개 키가 맞지 않아요 (응답 ${response.status}). 키를 다시 복사해 주세요.`,
    )
    process.exit(1)
  } else {
    console.error(
      `❌ Supabase가 예상과 다른 응답을 했어요 (응답 ${response.status}). 대시보드에서 프로젝트 상태를 확인해 주세요.`,
    )
    process.exit(1)
  }
} catch (error) {
  console.error(
    '❌ Supabase에 닿지 못했어요. 인터넷 연결, 회사 네트워크 차단, 프로젝트 주소를 확인해 주세요.',
  )
  console.error(`   (${error instanceof Error ? error.message : String(error)})`)
  process.exit(1)
}
