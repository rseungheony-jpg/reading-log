import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { LoginRedirectState } from '../components/RequireAuth'
import { PASSWORD_MIN_LENGTH, useAuth } from '../store/authContext'
import button from '../components/Button.module.css'
import styles from './LoginPage.module.css'

type Mode = 'signIn' | 'signUp'

/** 로그인 뒤 돌아갈 주소. 앱 안의 주소만 받는다 (다른 사이트로 보내지 않게) */
function returnPath(state: unknown): string {
  const from = (state as Partial<LoginRedirectState> | null)?.from
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return '/'
  if (from === '/login' || from.startsWith('/login?') || from.startsWith('/login#')) return '/'
  return from
}

// 로그인·가입 화면 (PRD US-14, 5.1). 메뉴 없이 이 화면만 보인다.
function LoginPage() {
  const { status, configError, signIn, signUp } = useAuth()
  const location = useLocation()

  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  // 오류가 아닌 안내 (예: 가입 확인 메일을 보냈어요)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  // 로그인되면 원래 가려던 화면으로 (이미 로그인한 채 /login에 와도 마찬가지)
  if (status === 'signedIn') {
    return <Navigate to={returnPath(location.state)} replace />
  }

  const isSignUp = mode === 'signUp'
  const unavailable = status === 'unavailable'

  function switchMode() {
    setMode(isSignUp ? 'signIn' : 'signUp')
    setError('')
    setNotice('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('이메일과 비밀번호를 모두 입력해 주세요.')
      return
    }
    if (isSignUp && password.length < PASSWORD_MIN_LENGTH) {
      setError(`비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 해요.`)
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    // 성공하면 로그인 상태가 바뀌면서 위의 Navigate가 원래 화면으로 보낸다
    if (isSignUp) {
      const result = await signUp(trimmedEmail, password)
      setBusy(false)
      if (result && 'error' in result) setError(result.error)
      else if (result) {
        // 확인 메일을 기다리는 동안 다시 가입하지 않도록, 로그인 모드로 바꾸고 안내만 보여 준다
        setMode('signIn')
        setPassword('')
        setNotice(result.notice)
      }
    } else {
      const problem = await signIn(trimmedEmail, password)
      setBusy(false)
      if (problem) setError(problem)
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.brand}>독서 기록장</p>
        <h1 className={styles.heading}>{isSignUp ? '가입하기' : '로그인'}</h1>
        <p className={styles.lead}>
          {isSignUp
            ? '이메일과 비밀번호만 있으면 가입할 수 있어요.'
            : '로그인하면 내 독서 기록을 볼 수 있어요.'}
        </p>

        {unavailable && (
          <p className={styles.error} role="alert">
            접속 정보가 없어서 지금은 로그인할 수 없어요. ({configError})
          </p>
        )}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              이메일
            </label>
            <input
              id="email"
              type="email"
              className={styles.input}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              disabled={unavailable}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              비밀번호
            </label>
            <input
              id="password"
              type="password"
              className={styles.input}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              aria-describedby={isSignUp ? 'password-hint' : undefined}
              disabled={unavailable}
            />
            {isSignUp && (
              <p id="password-hint" className={styles.hint}>
                {PASSWORD_MIN_LENGTH}자 이상으로 만들어 주세요.
              </p>
            )}
          </div>

          <p className={styles.error} role="alert">
            {error}
          </p>
          <p className={styles.notice} role="status">
            {notice}
          </p>

          <button
            type="submit"
            className={`${button.primary} ${styles.submit}`}
            disabled={busy || unavailable}
          >
            {busy
              ? isSignUp
                ? '가입하는 중…'
                : '로그인하는 중…'
              : isSignUp
                ? '가입하기'
                : '로그인'}
          </button>
        </form>

        <p className={styles.switch}>
          {isSignUp ? '이미 계정이 있나요?' : '아직 계정이 없나요?'}{' '}
          <button type="button" className={styles.switchButton} onClick={switchMode}>
            {isSignUp ? '로그인하기' : '가입하기'}
          </button>
        </p>
      </div>
    </main>
  )
}

export default LoginPage
