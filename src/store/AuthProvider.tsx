import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { isAuthError } from '@supabase/supabase-js'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { SupabaseConfigError, getSupabase } from '../api/supabase'
import { AuthContext } from './authContext'
import type { AuthContextValue, AuthStatus, SignUpResult } from './authContext'

/** 접속 정보가 맞으면 Supabase 연결을, 틀리면 무엇이 문제인지 돌려준다 */
function connect(): { client: SupabaseClient | null; configError: string | null } {
  try {
    return { client: getSupabase(), configError: null }
  } catch (error) {
    if (error instanceof SupabaseConfigError) return { client: null, configError: error.message }
    throw error
  }
}

/** Supabase가 돌려준 오류를 쉬운 안내 문구로 바꾼다 */
function errorMessage(error: unknown, fallback: string): string {
  if (!isAuthError(error)) return fallback
  switch (error.code) {
    case 'invalid_credentials':
      return '이메일 또는 비밀번호가 맞지 않아요.'
    case 'user_already_exists':
    case 'email_exists':
      return '이미 가입된 이메일이에요. 로그인해 주세요.'
    case 'weak_password':
      return '비밀번호가 너무 쉬워요. 8자 이상으로 더 길고 복잡하게 만들어 주세요.'
    case 'email_address_invalid':
      return '이메일 주소를 다시 확인해 주세요.'
    case 'email_not_confirmed':
      return '아직 이메일 확인이 끝나지 않았어요. 받은 메일의 확인 링크를 눌러 주세요.'
    case 'signup_disabled':
      return '지금은 새로 가입할 수 없어요.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return '시도가 너무 많았어요. 잠시 후 다시 해 주세요.'
  }
  // 응답 코드가 없으면 Supabase에 닿지 못한 것 (인터넷 끊김, 회사 네트워크 차단 등)
  if (!error.status) return '인터넷 연결을 확인하고 다시 시도해 주세요.'
  return fallback
}

// 앱 전체를 감싸서 로그인 상태를 나눠 준다 (PRD US-14)
// 로그인 정보는 Supabase 연결 도구가 브라우저에 보관해서, 새로고침하거나 브라우저를 다시 열어도 유지된다.
function AuthProvider({ children }: { children: ReactNode }) {
  const [{ client, configError }] = useState(connect)
  const [status, setStatus] = useState<AuthStatus>(client ? 'checking' : 'unavailable')
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    if (!client) return
    // 처음 한 번(저장된 로그인 확인)과, 로그인·로그아웃할 때마다 불린다
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setStatus(session ? 'signedIn' : 'signedOut')
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!client) return configError
      try {
        const { error } = await client.auth.signInWithPassword({ email, password })
        return error ? errorMessage(error, '로그인하지 못했어요. 잠시 후 다시 해 주세요.') : null
      } catch (error) {
        return errorMessage(error, '로그인하지 못했어요. 잠시 후 다시 해 주세요.')
      }
    },
    [client, configError],
  )

  const signUp = useCallback(
    async (email: string, password: string): Promise<SignUpResult> => {
      if (!client) return { error: configError ?? '' }
      const fallback = '가입하지 못했어요. 잠시 후 다시 해 주세요.'
      try {
        const { data, error } = await client.auth.signUp({ email, password })
        if (error) return { error: errorMessage(error, fallback) }
        if (data.session) return null
        // 여기부터는 대시보드에서 '가입 확인 메일'을 켜 두었을 때만 생긴다.
        // 이미 가입된 이메일이면 Supabase가 오류 대신 빈 계정 정보(identities가 빈 목록)를 돌려준다
        if (data.user?.identities?.length === 0) {
          return { error: '이미 가입된 이메일이에요. 로그인해 주세요.' }
        }
        return { notice: '가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.' }
      } catch (error) {
        return { error: errorMessage(error, fallback) }
      }
    },
    [client, configError],
  )

  const signOut = useCallback(async () => {
    if (!client) return null
    try {
      // 'local': 이 기기에서만 로그아웃한다 (다른 기기의 로그인은 그대로)
      const { error } = await client.auth.signOut({ scope: 'local' })
      return error ? errorMessage(error, '로그아웃하지 못했어요. 잠시 후 다시 해 주세요.') : null
    } catch (error) {
      return errorMessage(error, '로그아웃하지 못했어요. 잠시 후 다시 해 주세요.')
    }
  }, [client])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, configError, signIn, signUp, signOut }),
    [status, user, configError, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
