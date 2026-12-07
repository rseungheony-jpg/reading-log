import { Link, useSearchParams } from 'react-router-dom'
import BookList from '../components/BookList'
import GenreChart from '../components/GenreChart'
import MonthlyChart from '../components/MonthlyChart'
import TagRanking from '../components/TagRanking'
import { useData } from '../store/dataContext'
import {
  ALL_PERIOD,
  countFinishedWithoutDate,
  currentYear,
  finishedBooksInMonth,
  finishedBooksInPeriod,
  genreCounts,
  monthlyFinishedCounts,
  statsYears,
  tagRanking,
} from '../utils/stats'
import button from '../components/Button.module.css'
import styles from './StatsPage.module.css'

/** 주소의 ?month= 값을 1~12로. 아니면 null */
function toMonth(value: string | null): number | null {
  const month = Number(value)
  return value !== null && Number.isInteger(month) && month >= 1 && month <= 12 ? month : null
}

// 통계: 연도(또는 전체 기간) 선택
//   + 월별 완독 막대그래프와 고른 달에 다 읽은 책 목록 (PRD US-10, 연도를 골랐을 때만)
//   + 장르 비율 도넛 그래프와 많이 쓴 태그 순위 (PRD US-11)
// 고른 연도·달은 주소(/stats?year=2026&month=11, 전체 기간은 ?year=all)에 담아서,
// 책 상세에 갔다가 뒤로 와도 그대로 남는다.
function StatsPage() {
  const { data } = useData()
  const [searchParams, setSearchParams] = useSearchParams()

  const years = statsYears(data.books)
  const yearParam = searchParams.get('year')
  const isAll = yearParam === ALL_PERIOD
  const year = isAll || (yearParam !== null && years.includes(yearParam)) ? yearParam : currentYear()
  const periodLabel = isAll ? '지금까지' : `${year}년에`

  const periodBooks = finishedBooksInPeriod(data.books, year)
  const total = periodBooks.length
  const genres = genreCounts(periodBooks)
  const tags = tagRanking(periodBooks)

  const counts = isAll ? [] : monthlyFinishedCounts(data.books, year)
  // 처음에는 책이 있는 가장 최근 달을 보여 준다
  const latestMonth = counts.findLastIndex((count) => count > 0) + 1
  const month = toMonth(searchParams.get('month')) ?? (latestMonth > 0 ? latestMonth : null)
  const monthBooks = isAll || month === null ? [] : finishedBooksInMonth(data.books, year, month)
  const withoutDate = countFinishedWithoutDate(data.books)

  // 주소만 바꾸고 방문 기록은 쌓지 않는다 (뒤로 가기 한 번에 통계 화면을 벗어나게)
  function changeYear(nextYear: string) {
    setSearchParams({ year: nextYear }, { replace: true })
  }

  function changeMonth(nextMonth: number) {
    setSearchParams({ year, month: String(nextMonth) }, { replace: true })
  }

  return (
    <>
      <h1 className={styles.heading}>통계</h1>

      <div className={styles.toolbar}>
        <label htmlFor="stats-year" className={styles.yearLabel}>
          연도
        </label>
        <select
          id="stats-year"
          className={styles.select}
          value={year}
          onChange={(e) => changeYear(e.target.value)}
        >
          <option value={ALL_PERIOD}>전체 기간</option>
          {years.map((option) => (
            <option key={option} value={option}>
              {option}년
            </option>
          ))}
        </select>
      </div>

      <section className={styles.section} aria-labelledby="monthly-heading">
        <h2 id="monthly-heading" className={styles.summary}>
          {periodLabel} 다 읽은 책 {total}권
        </h2>

        {total === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>{periodLabel} 다 읽은 책이 아직 없어요.</p>
            <p className={styles.emptyText}>
              책을 '다 읽음'으로 바꾸고 완독일을 넣으면 여기에 월별로 쌓여요.
            </p>
            <Link to="/library" className={button.secondary}>
              내 책장으로
            </Link>
          </div>
        ) : isAll ? (
          <p className={styles.hint}>월별 그래프는 연도를 고르면 보여요.</p>
        ) : (
          <>
            <p className={styles.hint}>
              막대 높이는 그 달에 다 읽은 권수예요. 막대를 누르면 아래에 그 달의 책이 나와요.
            </p>
            <MonthlyChart counts={counts} selectedMonth={month} onSelectMonth={changeMonth} />

            {month !== null && (
              <div className={styles.monthBooks}>
                <div className={styles.monthHeader}>
                  <h3 className={styles.monthTitle} aria-live="polite">
                    {month}월에 다 읽은 책{' '}
                    <span className={styles.count}>({monthBooks.length}권)</span>
                  </h3>
                  <div className={styles.monthNav}>
                    <button
                      type="button"
                      className={button.secondary}
                      onClick={() => changeMonth(month - 1)}
                      disabled={month <= 1}
                    >
                      이전 달
                    </button>
                    <button
                      type="button"
                      className={button.secondary}
                      onClick={() => changeMonth(month + 1)}
                      disabled={month >= 12}
                    >
                      다음 달
                    </button>
                  </div>
                </div>
                {monthBooks.length === 0 ? (
                  <p className={styles.emptyText}>{month}월에 다 읽은 책이 없어요.</p>
                ) : (
                  <BookList
                    books={monthBooks}
                    details={(book) => [
                      `${book.finishedAt} 완독`,
                      ...(book.rating !== undefined ? [`★ ${book.rating}`] : []),
                    ]}
                  />
                )}
              </div>
            )}
          </>
        )}

        {total > 0 && (
          <>
            <section className={styles.part} aria-labelledby="genre-heading">
              <h3 id="genre-heading" className={styles.partTitle}>
                장르 비율
              </h3>
              <p className={styles.hint}>장르를 고르지 않은 책은 '미분류'로 세요.</p>
              <GenreChart counts={genres} />
            </section>

            <section className={styles.part} aria-labelledby="tag-heading">
              <h3 id="tag-heading" className={styles.partTitle}>
                많이 쓴 태그 <span className={styles.count}>상위 10개</span>
              </h3>
              {tags.length === 0 ? (
                <p className={styles.emptyText}>
                  {periodLabel} 다 읽은 책에 붙인 태그가 없어요. 책 정보 수정에서 태그를 붙여 보세요.
                </p>
              ) : (
                <>
                  <p className={styles.hint}>태그가 붙은 책 수로 셌어요. 권수가 같으면 같은 순위예요.</p>
                  <TagRanking ranks={tags} />
                </>
              )}
            </section>
          </>
        )}

        {withoutDate > 0 && (
          <p className={styles.note}>
            완독일이 없는 '다 읽음' 책 {withoutDate}권은 통계에 빠져 있어요.{' '}
            <Link to="/library?status=finished" className={styles.noteLink}>
              다 읽은 책 보기
            </Link>
          </p>
        )}
      </section>
    </>
  )
}

export default StatsPage
