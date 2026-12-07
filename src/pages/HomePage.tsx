import { Link } from 'react-router-dom'
import BookCover from '../components/BookCover'
import { useData } from '../store/dataContext'
import type { Book } from '../types'
import { currentYear, finishedBooksInYear, goalPercent, validGoal } from '../utils/stats'
import button from '../components/Button.module.css'
import styles from './HomePage.module.css'

/** 홈에 보여 줄 '읽는 중' 책 수. 더 많으면 내 책장으로 가는 링크를 단다 */
const READING_LIMIT = 5
/** 홈에 보여 줄 최근 문장 수 (PRD 5.1) */
const QUOTE_LIMIT = 3

// 홈: 올해 목표 달성률 · 읽는 중인 책 · 최근 수집한 문장 3개 · 책 추가 버튼 (PRD US-09, 5.1)
function HomePage() {
  const { data } = useData()
  const year = currentYear()
  const goal = validGoal(data.settings.yearlyGoals[year])
  const done = finishedBooksInYear(data.books, year).length

  // 최근에 손댄 책이 위로
  const reading = data.books
    .filter((book) => book.status === 'reading')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  const booksById = new Map(data.books.map((book) => [book.id, book]))
  // 가장 최근에 수집한 문장부터 (책이 남아 있는 문장만)
  const recentQuotes = [...data.quotes]
    .filter((quote) => booksById.has(quote.bookId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, QUOTE_LIMIT)

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.heading}>{year}년의 독서</h1>
        <Link to="/add" className={button.primary}>
          + 책 추가
        </Link>
      </div>

      <GoalProgress goal={goal} done={done} />

      <section className={styles.section} aria-labelledby="reading-heading">
        <h2 id="reading-heading" className={styles.sectionTitle}>
          읽는 중 <span className={styles.count}>({reading.length})</span>
        </h2>
        {reading.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyText}>읽는 중인 책이 없어요.</p>
            <Link to="/library?status=want" className={styles.textLink}>
              읽고 싶은 책 보러 가기
            </Link>
          </div>
        ) : (
          <>
            <ul className={styles.readingList}>
              {reading.slice(0, READING_LIMIT).map((book) => (
                <li key={book.id}>
                  <ReadingItem book={book} />
                </li>
              ))}
            </ul>
            {reading.length > READING_LIMIT && (
              <Link to="/library?status=reading" className={styles.textLink}>
                읽는 중인 책 {reading.length}권 모두 보기
              </Link>
            )}
          </>
        )}
      </section>

      <section className={styles.section} aria-labelledby="quotes-heading">
        <h2 id="quotes-heading" className={styles.sectionTitle}>
          최근 수집한 문장
        </h2>
        {recentQuotes.length === 0 ? (
          <p className={styles.emptyText}>
            아직 수집한 문장이 없어요. 책 상세 화면에서 마음에 남은 문장을 모아 보세요.
          </p>
        ) : (
          <ul className={styles.quoteList}>
            {recentQuotes.map((quote) => {
              const book = booksById.get(quote.bookId)
              return (
                <li key={quote.id}>
                  <figure className={styles.quote}>
                    <blockquote className={styles.quoteText}>{quote.text}</blockquote>
                    <figcaption className={styles.quoteSource}>
                      <Link to={`/books/${quote.bookId}`} className={styles.quoteBook}>
                        {book?.title}
                      </Link>
                      {quote.page !== undefined && <span>, p.{quote.page}</span>}
                    </figcaption>
                  </figure>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}

interface GoalProgressProps {
  goal: number | undefined
  done: number
}

/** 올해 목표: "올해 N권 중 M권 (xx%)" + 진행 막대. 목표가 없으면 설정하러 가는 버튼 (PRD US-09) */
function GoalProgress({ goal, done }: GoalProgressProps) {
  if (goal === undefined) {
    return (
      <section className={styles.goal} aria-label="올해 독서 목표">
        <p className={styles.goalText}>올해 목표를 아직 정하지 않았어요.</p>
        <p className={styles.goalSub}>올해 다 읽은 책: {done}권</p>
        <Link to="/settings" className={button.secondary}>
          목표 설정하기
        </Link>
      </section>
    )
  }

  const percent = goalPercent(done, goal)
  const summary = `올해 ${goal}권 중 ${done}권 (${percent}%)`

  return (
    <section className={styles.goal} aria-label="올해 독서 목표">
      <p className={styles.goalText}>{summary}</p>
      <div
        className={styles.bar}
        role="progressbar"
        aria-label="올해 목표 진행"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(done, goal)}
        aria-valuetext={summary}
      >
        <div className={styles.barFill} style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
      {done >= goal && (
        <p className={styles.cheer}>
          {done === goal
            ? '올해 목표를 달성했어요. 축하해요!'
            : `목표보다 ${done - goal}권 더 읽었어요. 축하해요!`}
        </p>
      )}
    </section>
  )
}

/** 읽는 중인 책 한 줄: 작은 표지 · 제목 · 저자 · 시작일 */
function ReadingItem({ book }: { book: Book }) {
  return (
    <Link to={`/books/${book.id}`} className={styles.readingItem}>
      <BookCover title={book.title} coverUrl={book.coverUrl} width={56} />
      <span className={styles.readingInfo}>
        <span className={styles.readingTitle}>{book.title}</span>
        {book.authors.length > 0 && (
          <span className={styles.readingMeta}>{book.authors.join(', ')}</span>
        )}
        {book.startedAt && <span className={styles.readingMeta}>{book.startedAt}부터</span>}
      </span>
    </Link>
  )
}

export default HomePage
