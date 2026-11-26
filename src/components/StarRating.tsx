import styles from './StarRating.module.css'

const STARS = [1, 2, 3, 4, 5] as const

interface StarRatingProps {
  /** 지금 별점 (1~5). 없으면 undefined */
  value: number | undefined
  /** 별점을 고르거나(1~5) 지울 때(undefined) 부른다 */
  onChange: (rating: number | undefined) => void
}

// 별점 입력: 별 5개(1점 단위) + 지금 점수 + 지우기 (PRD US-04)
// 별 하나를 누르면 그 점수가 된다. 별 하나의 누르는 영역은 44×44px.
function StarRating({ value, onChange }: StarRatingProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.stars} role="group" aria-label="별점">
        {STARS.map((star) => {
          const filled = value !== undefined && star <= value
          return (
            <button
              key={star}
              type="button"
              className={`${styles.star} ${filled ? styles.filled : ''}`}
              aria-label={`${star}점`}
              aria-pressed={value === star}
              onClick={() => {
                if (value !== star) onChange(star)
              }}
            >
              <span aria-hidden="true">★</span>
            </button>
          )
        })}
      </div>
      <span className={styles.score} aria-live="polite">
        {value === undefined ? '별점 없음' : `${value}점`}
      </span>
      {value !== undefined && (
        <button type="button" className={styles.clear} onClick={() => onChange(undefined)}>
          지우기
        </button>
      )}
    </div>
  )
}

export default StarRating
