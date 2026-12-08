import { createContext, useContext } from 'react'
import type { User } from '@supabase/supabase-js'

// "지금 누가 로그인했는지"를 여러 화면이 함께 쓰기 위한 통로(Context)와 꺼내 쓰는 함수 (PRD US-14)

/**
 * checking: 로그인 상태를 확인하는 중 (앱을 막 열었을 때 아주 잠깐)
 * signedIn / signedOut: 로그인함 / 안 함
 * unavailable: 접속 정보(.env.local, Netlify 환경 변수)가 없거나 잘못돼서 로그인할 수 없음
 */
export type AuthStatus = 'checking' | 'signedIn' | 'signedOut' | 'unavailable'

/**
 * 가입 결과
 * - null: 가입하고 바로 로그인됨
 * - { error }: 가입하지 못함 (빨간 글씨로 보여 준다)
 * - { notice }: 가입은 됐지만 확인 메일을 기다려야 함 (일반 안내로 보여 준다)
 */
export type SignUpResult = { error: string } | { notice: string } | null

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  /** status가 'unavailable'일 때 무엇이 문제인지 */
  configError: string | null

  /** 성공하면 null, 실패하면 화면에 보여 줄 안내 문구 */
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<SignUpResult>
  signOut: () => Promise<string | null>
}

/** 비밀번호 최소 길이 (PRD US-14). Supabase 대시보드의 최소 길이도 같게 맞춘다 */
export const PASSWORD_MIN_LENGTH = 8

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (value === null) {
    throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있어요.')
  }
  return value
}
