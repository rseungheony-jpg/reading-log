import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../store/authContext'
import { useData } from '../store/dataContext'
import type { AppData } from '../types'
import {
  BACKUP_FORMAT_ERROR,
  BACKUP_MAX_BYTES,
  backupFileName,
  createBackup,
  downloadJson,
  parseBackup,
  toLocalDate,
} from '../utils/backup'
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

/** 가져오기를 확인받는 동안 잠시 들고 있는 백업 내용 */
interface PendingImport {
  data: AppData
  exportedAt: string
}

// 설정: 연도별 독서 목표 (PRD US-09) + 백업 내보내기·가져오기 (PRD US-12) + 계정·로그아웃 (PRD US-14)
function SettingsPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    const problem = await signOut()
    setSigningOut(false)
    if (problem) setSignOutError(problem)
    // 로그아웃하면 로그인 화면으로 (다시 로그인하면 홈부터)
    else navigate('/login', { replace: true })
  }

  const { data, loadStatus, saveFailed, updateSettings, replaceData } = useData()
  const goals = data.settings.yearlyGoals

  // 입력칸은 화면이 열릴 때, 연도를 바꿀 때, 백업을 가져왔을 때만 저장된 목표로 채운다.
  const [year, setYear] = useState(currentYear)
  const savedGoal = goals[year]
  const [text, setText] = useState(savedGoal === undefined ? '' : String(savedGoal))
  // 저장 버튼을 누른 뒤에만 오류를 보여 준다 (쓰는 도중에 빨간 글씨가 뜨지 않게)
  const [submitted, setSubmitted] = useState(false)
  const [message, setMessage] = useState('')

  const goal = Number(text)
  const error = text === '' || goal < GOAL_MIN || goal > GOAL_MAX ? GOAL_ERROR : ''
  const showError = submitted && error !== ''

  // 백업·복원
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<PendingImport | null>(null)
  const [backupError, setBackupError] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const lastBackup = toLocalDate(data.settings.lastBackupAt)
  const canSave = loadStatus === 'ok' && !saveFailed

  function changeYear(nextYear: string, nextGoals = goals) {
    setYear(nextYear)
    const saved = nextGoals[nextYear]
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
    setBackupError('')
    setBackupMessage('백업 파일을 내려받았어요. 안전한 곳에 보관해 주세요.')
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    // 같은 파일을 다시 골라도 알아챌 수 있게 비워 둔다
    input.value = ''
    if (!file) return
    setBackupMessage('')

    if (file.size > BACKUP_MAX_BYTES) {
      setBackupError(BACKUP_FORMAT_ERROR)
      return
    }
    let content: string
    try {
      content = await file.text()
    } catch {
      setBackupError('파일을 읽지 못했어요. 다시 골라 주세요. 기존 기록은 그대로예요.')
      return
    }
    const result = parseBackup(content)
    if (!result.ok) {
      setBackupError(result.error)
      return
    }
    setBackupError('')
    setPending({ data: result.data, exportedAt: result.exportedAt })
  }

  function handleRestore() {
    if (!pending) return
    const saved = replaceData(pending.data)
    // 목표 입력칸도 가져온 데이터로 다시 채운다
    changeYear(year, pending.data.settings.yearlyGoals)
    setPending(null)
    setBackupMessage(
      saved
        ? `백업을 가져왔어요. 책 ${pending.data.books.length}권, 문장 ${pending.data.quotes.length}개예요.`
        : '백업 내용을 화면에는 불러왔지만 브라우저에 저장하지 못했어요. 새로고침하면 사라질 수 있어요.',
    )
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
          {canSave ? message : ''}
        </p>
      </section>

      <section className={`${styles.section} ${styles.backup}`} aria-labelledby="backup-heading">
        <h2 id="backup-heading" className={styles.sectionTitle}>
          백업·복원
        </h2>
        <p className={styles.lead}>
          기록은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우면 사라지니, 가끔 파일로 내보내
          두세요. 다른 기기로 옮길 때도 이 파일을 가져오면 돼요.
        </p>

        <p className={styles.lastBackup}>
          {lastBackup ? `마지막 백업: ${lastBackup}` : '아직 백업하지 않았어요.'}
        </p>

        <div className={button.row}>
          <button
            type="button"
            className={button.primary}
            onClick={handleExport}
            disabled={loadStatus !== 'ok'}
          >
            내보내기
          </button>
          <button
            type="button"
            className={button.secondary}
            onClick={() => fileInput.current?.click()}
          >
            가져오기
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            className={styles.fileInput}
            onChange={handleFileChange}
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        {loadStatus !== 'ok' && (
          <p className={styles.hint}>
            저장된 기록을 읽지 못해서 지금은 내보낼 수 없어요. 가져오기로 백업을 복원할 수 있어요.
          </p>
        )}

        {backupError && (
          <p className={styles.error} role="alert">
            {backupError}
          </p>
        )}
        <p className={styles.message} role="status">
          {/* 파일 내려받기는 저장 실패와 상관없이 됐으므로 안내는 늘 보여 준다 */}
          {backupMessage}
          {backupMessage && saveFailed && ' 다만 브라우저에 저장하지 못해서, 새로고침하면 마지막 백업 날짜가 예전으로 돌아갈 수 있어요.'}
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
          disabled={signingOut}
        >
          {signingOut ? '로그아웃하는 중…' : '로그아웃'}
        </button>
        {signOutError && (
          <p className={`${styles.error} ${styles.accountError}`} role="alert">
            {signOutError}
          </p>
        )}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title="백업으로 바꿀까요?"
        confirmLabel="복원하기"
        onConfirm={handleRestore}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <>
            <p>
              {/* 저장된 값이 깨져 있으면 화면에는 0권이지만, 실제로는 읽지 못한 원래 데이터가 지워진다 */}
              {loadStatus === 'corrupt'
                ? '읽지 못한 기존 저장 데이터를 지우고'
                : `지금 기록(책 ${data.books.length}권, 문장 ${data.quotes.length}개)을 지우고`}
              , 백업
              파일의 기록(책 {pending.data.books.length}권, 문장 {pending.data.quotes.length}개
              {toLocalDate(pending.exportedAt) ? `, ${toLocalDate(pending.exportedAt)} 백업` : ''})으로
              바꿔요.
            </p>
            <p>바꾼 뒤에는 지금 기록을 되돌릴 수 없어요.</p>
          </>
        )}
      </ConfirmDialog>
    </>
  )
}

export default SettingsPage
