import { useState } from 'react'
import styles from './BookCover.module.css'

// 기본 표지 색상들: 양장본 천 색 8가지 (모두 금박 글씨가 잘 읽히는 어두운 색).
// 제목에 따라 하나를 골라서, 같은 제목은 늘 같은 색이 된다.
const COLORS = [
  '#1f4d3a',
  '#2b3f5c',
  '#5e2f4a',
  '#7a4a22',
  '#46522a',
  '#6b2e2e',
  '#1f4f57',
  '#3e3768',
]

function pickColor(title: string): string {
  let sum = 0
  for (const char of title) sum = (sum * 31 + char.charCodeAt(0)) % 100000
  return COLORS[sum % COLORS.length]
}

interface BookCoverProps {
  title: string
  coverUrl?: string
  /** 표지 너비(px). 'fill'이면 감싸는 칸의 너비를 꽉 채운다. 높이는 책 비율(2:3)에 맞춰 정해진다. */
  width?: number | 'fill'
}

// 책 표지. 주소가 없거나 그림을 불러오지 못하면 제목이 적힌 색상 카드(기본 표지)를 보여 준다.
function BookCover({ title, coverUrl, width = 120 }: BookCoverProps) {
  // 불러오기에 실패한 주소를 기억해 둔다 (주소가 바뀌면 다시 시도)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(coverUrl) && failedUrl !== coverUrl
  const cssWidth = width === 'fill' ? '100%' : width
  // 기본 표지 글자 크기: 표지 너비에 맞춰 키운다 (꽉 채우는 경우는 보통 카드 크기라 15px).
  // 목록 옆에 붙는 작은 표지는 글자를 더 작게 줄인다(최소 8px, 56px 표지 = 8px). 안쪽 여백·금박 테두리도
  // 글자 크기(em) 기준이라 함께 줄어서, 작은 표지에서도 제목이 한두 글자씩 끊기지 않는다.
  // 84px부터는 12px로 이어지고, 108px 이상은 너비에 맞춰 커진다 (표지가 커지는데 글자가 작아지는 구간 없음).
  const fontSize = width === 'fill' ? 15 : Math.max(Math.min(12, width / 7), width / 9, 8)

  if (showImage) {
    return (
      <img
        className={styles.cover}
        style={{ width: cssWidth }}
        src={coverUrl}
        alt={`${title} 표지`}
        onError={() => setFailedUrl(coverUrl ?? null)}
      />
    )
  }

  return (
    <div
      className={`${styles.cover} ${styles.placeholder}`}
      style={{ width: cssWidth, background: pickColor(title), fontSize }}
      role="img"
      aria-label={`${title} 기본 표지`}
      data-testid="default-cover"
    >
      <span className={styles.placeholderTitle}>{title}</span>
    </div>
  )
}

export default BookCover
