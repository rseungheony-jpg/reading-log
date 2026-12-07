import type { TagRank } from '../utils/stats'
import styles from './TagRanking.module.css'

interface TagRankingProps {
  /** 많이 쓴 순서의 태그 (상위 10개) */
  ranks: TagRank[]
}

// 많이 쓴 태그 순위 (PRD US-11). 막대 길이는 1위 태그의 권수를 기준으로 한 비율이다.
function TagRanking({ ranks }: TagRankingProps) {
  const top = Math.max(1, ...ranks.map((item) => item.count))

  return (
    <ol className={styles.list}>
      {ranks.map((item) => (
        <li key={item.tag} className={styles.item}>
          <span className={styles.rank}>{item.rank}위</span>
          <span className={styles.tag} title={`#${item.tag}`}>
            #{item.tag}
          </span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.bar} style={{ width: `${(item.count / top) * 100}%` }} />
          </span>
          <span className={styles.count}>{item.count}권</span>
        </li>
      ))}
    </ol>
  )
}

export default TagRanking
