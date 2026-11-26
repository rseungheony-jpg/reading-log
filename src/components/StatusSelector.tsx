import { READING_STATUSES, STATUS_LABELS } from '../types'
import type { ReadingStatus } from '../types'
import styles from './StatusSelector.module.css'

interface StatusSelectorProps {
  value: ReadingStatus
  onChange: (status: ReadingStatus) => void
}

// 독서 상태 버튼 3개 [읽고 싶은 | 읽는 중 | 다 읽음]. 한 번 누르면 바로 바뀐다 (PRD US-03)
// 일반 버튼 + "눌린 상태" 표시(aria-pressed)라서 Tab 키로 옮겨 다니고 Enter·Space로 고를 수 있다.
function StatusSelector({ value, onChange }: StatusSelectorProps) {
  return (
    <div className={styles.group} role="group" aria-label="독서 상태">
      {READING_STATUSES.map((status) => {
        const selected = status === value
        return (
          <button
            key={status}
            type="button"
            aria-pressed={selected}
            className={`${styles.option} ${selected ? styles.selected : ''}`}
            onClick={() => {
              if (!selected) onChange(status)
            }}
          >
            {STATUS_LABELS[status]}
          </button>
        )
      })}
    </div>
  )
}

export default StatusSelector
