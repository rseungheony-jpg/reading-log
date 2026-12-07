import { useState } from 'react'
import type { FormEvent } from 'react'
import { useData } from '../store/dataContext'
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

// 설정: 연도별 독서 목표 (PRD US-09)
// 백업·복원은 M15에서 이 화면에 더한다.
function SettingsPage() {
  const { data, loadStatus, saveFailed, updateSettings } = useData()
  const goals = data.settings.yearlyGoals

  // 입력칸은 화면이 열릴 때와 연도를 바꿀 때만 저장된 목표로 채운다.
  // (M15 백업 복원을 이 화면에 붙일 때, 복원 후 입력칸도 다시 채워야 한다)
  const [year, setYear] = useState(currentYear)
  const savedGoal = goals[year]
  const [text, setText] = useState(savedGoal === undefined ? '' : String(savedGoal))
  // 저장 버튼을 누른 뒤에만 오류를 보여 준다 (쓰는 도중에 빨간 글씨가 뜨지 않게)
  const [submitted, setSubmitted] = useState(false)
  const [message, setMessage] = useState('')

  const goal = Number(text)
  const error = text === '' || goal < GOAL_MIN || goal > GOAL_MAX ? GOAL_ERROR : ''
  const showError = submitted && error !== ''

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
          {loadStatus === 'ok' && !saveFailed ? message : ''}
        </p>
      </section>
    </>
  )
}

export default SettingsPage
