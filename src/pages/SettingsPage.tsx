import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../store/authContext'
import { useData } from '../store/dataContext'
import { backupFileName, createBackup, downloadJson, toLocalDate } from '../utils/backup'
import { GOAL_MAX, GOAL_MIN, currentYear } from '../utils/stats'
import button from '../components/Button.module.css'
import styles from './SettingsPage.module.css'

const GOAL_ERROR = `${GOAL_MIN}부터 ${GOAL_MAX} 사이의 숫자로 입력해 주세요.`

/** 고를 수 있는 연도: 작년·올해·내년 + 이미 목표를 정해 둔 연도 (오래된 해가 위) */
function yearOptions(goals: Record<string, number>): string[] {
  const year = Number(currentYear())
  const years = new Set([String(year - 1), String(year), String(year + 1), ...Object.keys(goals)])
  return [...years].sort()
}

// 설정: 연도별 독서 목표 (PRD US-09) + 백업 내보내기 (PRD US-12, 가져오기는 D5에서 다시 연다) + 계정·로그아웃 (PRD US-14)
function SettingsPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  async function handleSignOut() {
    // 저장 중에 로그아웃하면 그 변경이 계정에 저장되지 않으므로 기다린다
    if (saving) return
    setSigningOut(true)
    setSignOutError('')
    const problem = await signOut()
    setSigningOut(false)
    if (problem) setSignOutError(problem)
    // 로그아웃하면 로그인 화면으로 (다시 로그인하면 홈부터)
    else navigate('/login', { replace: true })
  }

  const { data, saveFailed, saving, updateSettings } = useData()
  const goals = data.settings.yearlyGoals

  // 입력칸은 화면이 열릴 때, 연도를 바꿀 때만 저장된 목표로 채운다.
  const [year, setYear] = useState(currentYear)
  const savedGoal = goals[year]
  const [text, setText] = useState(savedGoal === undefined ? '' : String(savedGoal))
  // 저장 버튼을 누른 뒤에만 오류를 보여 준다 (쓰는 도중에 빨간 글씨가 뜨지 않게)
  const [submitted, setSubmitted] = useState(false)
  const [message, setMessage] = useState('')

  // 저장에 실패하면 "저장했어요" 안내를 지우고, 입력칸도 실제 저장된 목표로 되돌린다 (PRD US-15)
  const [shownFailure, setShownFailure] = useState(saveFailed)
  if (shownFailure !== saveFailed) {
    setShownFailure(saveFailed)
    if (saveFailed) {
      setMessage('')
      setText(savedGoal === undefined ? '' : String(savedGoal))
      setSubmitted(false)
    }
  }

  const goal = Number(text)
  const error = text === '' || goal < GOAL_MIN || goal > GOAL_MAX ? GOAL_ERROR : ''
  const showError = submitted && error !== ''

  // 백업 (가져오기는 D5에서 DB 기준으로 다시 연다)
  const [backupMessage, setBackupMessage] = useState('')
  const lastBackup = toLocalDate(data.settings.lastBackupAt)
  const canSave = !saveFailed

  function changeYear(nextYear: string) {
    setYear(nextYear)
    const saved = goals[nextYear]
    setText(saved === undefined ? '' : String(saved))
    setSubmitted(false)
    setMessage('')
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (error) {
      setMessage('')
      return
    }
    updateSettings({ yearlyGoals: { ...goals, [year]: goal } })
    setMessage(`${year}년 목표를 ${goal}권으로 저장했어요.`)
  }

  function handleClear() {
    const rest = { ...goals }
    delete rest[year]
    updateSettings({ yearlyGoals: rest })
    setText('')
    setSubmitted(false)
    setMessage(`${year}년 목표를 지웠어요.`)
  }

  function handleExport() {
    const exportedAt = new Date().toISOString()
    downloadJson(backupFileName(), createBackup(data, exportedAt))
    updateSettings({ lastBackupAt: exportedAt })
    setBackupMessage('백업 파일을 내려받았어요. 안전한 곳에 보관해 주세요.')
  }

  return (
    <>
      <h1 className={styles.heading}>설정</h1>

      <section className={styles.section} aria-labelledby="goal-heading">
        <h2 id="goal-heading" className={styles.sectionTitle}>
          연간 독서 목표
        </h2>
        <p className={styles.lead}>
          한 해 동안 다 읽을 책 권수를 정해요. 홈 화면에서 얼마나 읽었는지 볼 수 있어요.
        </p>

        <form className={styles.goalForm} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor="goal-year" className={styles.label}>
              연도
            </label>
            <select
              id="goal-year"
              className={styles.input}
              value={year}
              onChange={(e) => changeYear(e.target.value)}
            >
              {yearOptions(goals).map((option) => (
                <option key={option} value={option}>
                  {option}년{goals[option] !== undefined ? ` (목표 ${goals[option]}권)` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="goal-count" className={styles.label}>
              목표 권수
            </label>
            <div className={styles.countRow}>
              <input
                id="goal-count"
                className={`${styles.input} ${styles.count}`}
                value={text}
                // 숫자만 남기고, 앞자리 0은 뺀다 ("050" → "50").
                // 999를 넘는 수도 그대로 두고(말없이 자르지 않고) 저장할 때 오류로 알려 준다.
                onChange={(e) => {
                  setText(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4))
                  setMessage('')
                }}
                inputMode="numeric"
                autoComplete="off"
                placeholder="예: 50"
                aria-invalid={showError}
                aria-describedby={showError ? 'goal-error' : 'goal-hint'}
              />
              <span className={styles.unit}>권</span>
            </div>
            {showError ? (
              <p id="goal-error" className={styles.error}>
                {error}
              </p>
            ) : (
              <p id="goal-hint" className={styles.hint}>
                {GOAL_MIN}~{GOAL_MAX}권
              </p>
            )}
          </div>

          <div className={button.row}>
            <button type="submit" className={button.primary}>
              저장
            </button>
            {savedGoal !== undefined && (
              <button type="button" className={button.secondary} onClick={handleClear}>
                목표 지우기
              </button>
            )}
          </div>
        </form>

        {/* 저장이 막혔거나 실패했으면 "저장했어요"를 띄우지 않는다 (화면 위쪽에 실패 안내가 따로 뜬다) */}
        <p className={styles.message} role="status">
          {canSave && message ? (saving ? '저장하는 중…' : message) : ''}
        </p>
      </section>

      <section className={`${styles.section} ${styles.backup}`} aria-labelledby="backup-heading">
        <h2 id="backup-heading" className={styles.sectionTitle}>
          백업·복원
        </h2>
        <p className={styles.lead}>
          기록은 로그인한 계정에 저장돼서 다른 기기에서도 볼 수 있어요. 혹시 모를 때를 대비해
          가끔 파일로 내보내 두세요.
        </p>

        <p className={styles.lastBackup}>
          {lastBackup ? `마지막 백업: ${lastBackup}` : '아직 백업하지 않았어요.'}
        </p>

        <div className={button.row}>
          <button type="button" className={button.primary} onClick={handleExport}>
            내보내기
          </button>
          <button
            type="button"
            className={button.secondary}
            disabled
            aria-describedby="import-hint"
          >
            가져오기
          </button>
        </div>
        <p id="import-hint" className={`${styles.hint} ${styles.importHint}`}>
          백업 파일 가져오기는 다음 업데이트에서 계정 저장 방식에 맞춰 다시 열려요.
        </p>

        <p className={styles.message} role="status">
          {/* 파일 내려받기는 저장 실패와 상관없이 됐으므로 안내는 늘 보여 준다 */}
          {backupMessage}
          {backupMessage && saveFailed && ' 다만 마지막 백업 날짜는 계정에 저장하지 못했어요.'}
        </p>
      </section>

      <section className={`${styles.section} ${styles.account}`} aria-labelledby="account-heading">
        <h2 id="account-heading" className={styles.sectionTitle}>
          계정
        </h2>
        <p className={styles.lead}>
          로그인한 이메일: <strong className={styles.email}>{user?.email}</strong>
        </p>
        <button
          type="button"
          className={button.secondary}
          onClick={handleSignOut}
          disabled={signingOut || saving}
          aria-describedby={saving ? 'signout-hint' : undefined}
        >
          {signingOut ? '로그아웃하는 중…' : '로그아웃'}
        </button>
        {saving && (
          <p id="signout-hint" className={`${styles.hint} ${styles.accountError}`}>
            저장하는 중이에요. 저장이 끝나면 로그아웃할 수 있어요.
          </p>
        )}
        {signOutError && (
          <p className={`${styles.error} ${styles.accountError}`} role="alert">
            {signOutError}
          </p>
        )}
      </section>
    </>
  )
}

export default SettingsPage
