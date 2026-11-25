import { useState } from 'react'
import styles from './BookCover.module.css'

// 기본 표지 색상들. 제목에 따라 하나를 골라서, 같은 제목은 늘 같은 색이 된다.
const COLORS = ['#2f6f4f', '#3d5a80', '#8a4f7d', '#b5651d', '#5c6b2f', '#7a3e3e', '#2f6b73', '#5a4e8c']

function pickColor(title: string): string {
  let sum = 0
  for (const char of title) sum = (sum * 31 + char.charCodeAt(0)) % 100000
  return COLORS[sum % COLORS.length]
}

interface BookCoverProps {
  title: string
  coverUrl?: string
  /** 표지 너비(px). 높이는 책 비율(2:3)에 맞춰 정해진다. */
  width?: number
}

// 책 표지. 주소가 없거나 그림을 불러오지 못하면 제목이 적힌 색상 카드(기본 표지)를 보여 준다.
function BookCover({ title, coverUrl, width = 120 }: BookCoverProps) {
  // 불러오기에 실패한 주소를 기억해 둔다 (주소가 바뀌면 다시 시도)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(coverUrl) && failedUrl !== coverUrl

  if (showImage) {
    return (
      <img
        className={styles.cover}
        style={{ width }}
        src={coverUrl}
        alt={`${title} 표지`}
        onError={() => setFailedUrl(coverUrl ?? null)}
      />
    )
  }

  return (
    <div
      className={`${styles.cover} ${styles.placeholder}`}
      style={{ width, background: pickColor(title), fontSize: Math.max(12, width / 9) }}
      role="img"
      aria-label={`${title} 기본 표지`}
      data-testid="default-cover"
    >
      <span className={styles.placeholderTitle}>{title}</span>
    </div>
  )
}

export default BookCover
