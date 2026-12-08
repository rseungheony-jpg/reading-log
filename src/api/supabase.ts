import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

// Supabase(인터넷 데이터베이스 + 로그인)와 대화하는 연결 모듈 (PRD 6.6, 7장)
// 앱 전체가 이 연결 하나만 쓴다. 로그인(D3)·DB 저장(D4)에서 사용한다.
// 접속 정보는 .env.local(내 컴퓨터) 또는 Netlify 환경 변수에서 읽는다.

/** 접속 정보가 빠졌거나 잘못됐을 때 알려 줄 문구 */
export class SupabaseConfigError extends Error {}

/**
 * 접속 정보를 검사한다. 문제가 있으면 무엇이 문제인지 문구로 돌려주고, 괜찮으면 null.
 * check-supabase 검사 도구도 같은 규칙을 쓴다.
 */
export function checkSupabaseConfig(
  url: string | undefined,
  key: string | undefined,
): string | null {
  if (!url) return 'VITE_SUPABASE_URL(프로젝트 주소)이 비어 있어요. .env.local을 확인해 주세요.'
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) {
    return 'VITE_SUPABASE_URL은 https://프로젝트이름.supabase.co 모양이어야 해요.'
  }
  if (!key)
    return 'VITE_SUPABASE_PUBLISHABLE_KEY(공개 키)가 비어 있어요. .env.local을 확인해 주세요.'
  // 관리자 키는 모든 보안 규칙을 건너뛰므로 화면 코드에 들어가면 안 된다 (PRD 6.6)
  if (key.startsWith('sb_secret_')) {
    return '관리자 키(secret)가 들어 있어요. 공개 키(sb_publishable_…)로 바꿔 주세요.'
  }
  // 공개 키만 받는다. 예전 방식 키(eyJ…로 시작)는 겉모양으로 공개 키인지 관리자 키(service_role)인지
  // 구별할 수 없어서, 실수로 관리자 키가 들어가지 않도록 아예 받지 않는다.
  if (!key.startsWith('sb_publishable_')) {
    return '공개 키는 sb_publishable_ 로 시작해야 해요. 대시보드의 Publishable key를 복사해 주세요.'
  }
  return null
}

let client: SupabaseClient | null = null

/** Supabase 연결을 꺼낸다. 처음 부를 때 한 번만 만든다. 접속 정보가 잘못됐으면 오류를 던진다 */
export function getSupabase(): SupabaseClient {
  if (client) return client
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const problem = checkSupabaseConfig(url, key)
  if (problem) throw new SupabaseConfigError(problem)
  client = createClient(url as string, key as string)
  return client
}
