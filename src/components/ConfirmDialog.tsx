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
        onCancel()
      }}
    >
      <h2 id="confirm-dialog-title" className={styles.title}>
        {title}
      </h2>
      <div className={styles.message}>{children}</div>
      <div className={`${button.row} ${styles.actions}`}>
        <button type="button" className={button.secondary} onClick={onCancel} autoFocus>
          취소
        </button>
        <button type="button" className={button.dangerSolid} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
