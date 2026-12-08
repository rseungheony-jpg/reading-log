import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import button from './Button.module.css'
import styles from './ConfirmDialog.module.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  /** 취소 버튼 글자 (기본: 취소) */
  cancelLabel?: string
  /** 확인 버튼 색: danger(지우기처럼 되돌릴 수 없는 일, 기본) / primary(일반) */
  tone?: 'danger' | 'primary'
  /** 처리하는 동안 두 버튼을 잠근다 (Esc로도 닫히지 않는다) */
  busy?: boolean
}

// "정말 할까요?"를 묻는 확인 창. 브라우저 기본 <dialog>를 써서
// 창이 떠 있는 동안 뒤 화면은 누를 수 없고, Esc 키로 닫을 수 있다.
function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
  cancelLabel = '취소',
  tone = 'danger',
  busy = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="confirm-dialog-title"
      // Esc 키로 닫을 때: 브라우저가 알아서 닫지 않게 막고 '취소'로 처리한다
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
    >
      <h2 id="confirm-dialog-title" className={styles.title}>
        {title}
      </h2>
      <div className={styles.message}>{children}</div>
      <div className={`${button.row} ${styles.actions}`}>
        <button
          type="button"
          className={button.secondary}
          onClick={onCancel}
          disabled={busy}
          autoFocus
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={tone === 'primary' ? button.primary : button.dangerSolid}
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
