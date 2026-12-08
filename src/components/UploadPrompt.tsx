import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import { useAuth } from '../store/authContext'
import { useData } from '../store/dataContext'
import { STORAGE_KEY, loadData } from '../store/storage'
import type { AppData } from '../types'
import { checkBrowserData, hasRecords } from '../utils/backup'
import styles from './UploadPrompt.module.css'

/**
 * 이 브라우저(localStorage)에 남은 예전 기록
 * - none: 없음
 * - ok: 올릴 수 있음
 * - unreadable: 있긴 한데 깨져서 읽을 수 없음
 */
type BrowserRecords = { kind: 'none' } | { kind: 'ok'; data: AppData } | { kind: 'unreadable' }

function hasStoredValue(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}

function readBrowserRecords(): BrowserRecords {
  const stored = loadData()
  if (stored.status !== 'ok') return hasStoredValue() ? { kind: 'unreadable' } : { kind: 'none' }
  const checked = checkBrowserData(stored.data)
  if (!checked) return { kind: 'unreadable' }
  return hasRecords(checked) ? { kind: 'ok', data: checked } : { kind: 'none' }
}

/**
 * "나중에"를 누른 계정. 화면을 다시 그려도(다시 불러오기 등) 묻지 않도록 바깥에 둔다.
 * 새로고침하거나 브라우저를 다시 열면 비워져서 다시 묻는다.
 */
const askedLater = new Set<string>()

// 처음 로그인했을 때, 계정이 비어 있고 이 브라우저에 예전 기록이 있으면
// 계정으로 올릴지 묻는다 (PRD US-16). 브라우저 기록은 올린 뒤에도 지우지 않는다.
function UploadPrompt() {
  const { user } = useAuth()
  const { data, loadStatus, replaceAll } = useData()
  // 앱을 열 때 한 번만 읽는다
  const [browser] = useState(readBrowserRecords)
  const userId = user?.id ?? null
  const [later, setLater] = useState(() => userId !== null && askedLater.has(userId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const accountEmpty = userId !== null && loadStatus === 'ok' && !hasRecords(data)
  const shouldAsk = browser.kind === 'ok' && accountEmpty && !later && !done
  const showUnreadable = browser.kind === 'unreadable' && accountEmpty && !later

  function rememberLater() {
    if (userId) askedLater.add(userId)
    setLater(true)
  }

  async function handleUpload() {
    if (browser.kind !== 'ok') return
    setBusy(true)
    setError('')
    const result = await replaceAll(browser.data, true)
    setBusy(false)
    if (result.status === 'ok') {
      setDone(
        `이 브라우저의 기록(책 ${result.books}권, 문장 ${result.quotes}개)을 계정으로 올렸어요.`,
      )
    } else if (result.status === 'notEmpty') {
      // 그사이 다른 기기에서 기록이 생겼다 → 계정 기록을 다시 불러왔으니 더 묻지 않는다
      rememberLater()
    } else {
      setError(
        '올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요. 브라우저의 기록은 그대로예요.',
      )
    }
  }

  function handleLater() {
    rememberLater()
    setError('')
  }

  return (
    <>
      {done && (
        <div className={styles.done} role="status">
          <p className={styles.text}>{done}</p>
          <button type="button" className={styles.close} onClick={() => setDone('')}>
            닫기
          </button>
        </div>
      )}
      {showUnreadable && (
        <div className={styles.warning} role="alert">
          <p className={styles.text}>
            이 브라우저에 예전 기록이 있지만 읽을 수 없어서 계정으로 올리지 못해요. 백업 파일이
            있다면 설정의 가져오기로 옮겨 주세요.
          </p>
          <button type="button" className={styles.close} onClick={rememberLater}>
            닫기
          </button>
        </div>
      )}
      {browser.kind === 'ok' && (
        <ConfirmDialog
          open={shouldAsk}
          title="예전 기록을 계정으로 옮길까요?"
          confirmLabel={busy ? '올리는 중…' : '올리기'}
          cancelLabel="나중에"
          tone="primary"
          busy={busy}
          onConfirm={handleUpload}
          onCancel={handleLater}
        >
          <p>
            이 브라우저의 기록(책 {browser.data.books.length}권, 문장 {browser.data.quotes.length}
            개)을 계정으로 올릴까요?
          </p>
          <p>올린 뒤에도 브라우저의 기록은 지우지 않아요.</p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  )
}

export default UploadPrompt
