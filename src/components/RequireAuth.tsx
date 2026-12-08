import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../store/authContext'
import styles from './RequireAuth.module.css'

/** 로그인 화면으로 보낼 때 함께 넘기는 "원래 가려던 주소" */
export interface LoginRedirectState {
  from: string
}

// 문지기: 로그인한 사람만 안쪽 화면을 보여 주고, 아니면 로그인 화면으로 보낸다 (PRD US-14)
function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <p role="status" className={styles.checking}>
        로그인 상태를 확인하는 중이에요…
      </p>
    )
  }

  if (status !== 'signedIn') {
    const state: LoginRedirectState = {
      from: location.pathname + location.search + location.hash,
    }
    return <Navigate to="/login" replace state={state} />
  }

  return <Outlet />
}

export default RequireAuth
