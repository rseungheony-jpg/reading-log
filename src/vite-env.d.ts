/// <reference types="vite/client" />

// .env.local(내 컴퓨터) 또는 Netlify 환경 변수에서 읽는 값의 이름과 타입 (PRD 7장)
interface ImportMetaEnv {
  /** Supabase 프로젝트 주소 (예: https://abcdefgh.supabase.co) */
  readonly VITE_SUPABASE_URL?: string
  /** Supabase 공개 키 (sb_publishable_ 로 시작). 관리자 키는 절대 넣지 않는다 */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
