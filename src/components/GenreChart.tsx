import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { NO_GENRE } from '../utils/stats'
import type { GenreCount } from '../utils/stats'
import styles from './GenreChart.module.css'

/** 그래프에 색을 따로 주는 장르 수. 나머지는 '그 밖의 장르' 한 조각으로 묶는다 */
const MAX_SLICES = 5
const OTHER_LABEL = '그 밖의 장르'
const SLICE_COLORS = [
  'var(--genre-1)',
  'var(--genre-2)',
  'var(--genre-3)',
  'var(--genre-4)',
  'var(--genre-5)',
]
const OTHER_COLOR = 'var(--genre-other)'
const NONE_COLOR = 'var(--genre-none)'
const SIZE = 180

interface Slice {
  name: string
  count: number
  color: string
}

interface GenreChartProps {
  /** 장르별 권수 (많은 순, '미분류'는 맨 뒤) */
  counts: GenreCount[]
}

/** 비율(%) — 소수점은 반올림 */
function percent(count: number, total: number): number {
  return Math.round((count / total) * 100)
}

/** 장르마다 색을 정한다: 많은 순 1~5번 색, 그 뒤는 회색(그 밖의 장르), 미분류는 옅은 회색 */
function colorOf(counts: GenreCount[]): Map<string, string> {
  const colors = new Map<string, string>()
  let index = 0
  for (const { genre } of counts) {
    if (genre === NO_GENRE) colors.set(genre, NONE_COLOR)
    else colors.set(genre, index < MAX_SLICES ? SLICE_COLORS[index] : OTHER_COLOR)
    if (genre !== NO_GENRE) index += 1
  }
  return colors
}

/** 그래프 조각: 1~5위 장르 + 그 밖의 장르(묶음) + 미분류 */
function toSlices(counts: GenreCount[], colors: Map<string, string>): Slice[] {
  const slices: Slice[] = []
  let otherCount = 0
  for (const { genre, count } of counts) {
    const color = colors.get(genre) ?? OTHER_COLOR
    if (color === OTHER_COLOR) otherCount += count
    else if (genre !== NO_GENRE) slices.push({ name: genre, count, color })
  }
  if (otherCount > 0) slices.push({ name: OTHER_LABEL, count: otherCount, color: OTHER_COLOR })
  const none = counts.find(({ genre }) => genre === NO_GENRE)
  if (none) slices.push({ name: NO_GENRE, count: none.count, color: NONE_COLOR })
  return slices
}

/** 조각에 마우스를 올리면 뜨는 상자: "소설 3권 (43%)" */
function SliceTooltip({
  active,
  payload,
  total,
}: TooltipContentProps<ValueType, NameType> & { total: number }) {
  const slice = payload?.[0]?.payload as Slice | undefined
  if (!active || !slice) return null
  return (
    <div className={styles.tooltip}>
      <strong>{slice.name}</strong> {slice.count}권 ({percent(slice.count, total)}%)
    </div>
  )
}

// 장르 비율 도넛 그래프 + 옆 목록 (PRD US-11).
// 목록에 모든 장르의 이름·권수·비율을 글자로 적으므로, 색이 안 보여도 내용을 알 수 있다.
function GenreChart({ counts }: GenreChartProps) {
  const total = counts.reduce((sum, { count }) => sum + count, 0)
  const colors = colorOf(counts)
  const slices = toSlices(counts, colors)

  return (
    <div className={styles.wrap}>
      {/* 그래프는 눈으로 보는 용도. 같은 내용은 옆 목록에 글자로 있다 */}
      <div className={styles.chart} aria-hidden="true">
        <PieChart width={SIZE} height={SIZE} accessibilityLayer={false}>
          <Pie
            data={slices}
            dataKey="count"
            nameKey="name"
            innerRadius={SIZE * 0.3}
            outerRadius={SIZE / 2 - 4}
            startAngle={90}
            endAngle={-270}
            isAnimationActive={false}
            // 조각 사이에 바탕색 틈을 두어 옆 조각과 구분되게
            stroke="var(--paper)"
            strokeWidth={2}
          >
            {slices.map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip
            content={(props) => <SliceTooltip {...props} total={total} />}
            isAnimationActive={false}
          />
        </PieChart>
        <div className={styles.center}>
          <span className={styles.centerNumber}>{total}</span>
          <span className={styles.centerLabel}>권</span>
        </div>
      </div>

      <ul className={styles.list}>
        {counts.map(({ genre, count }) => (
          <li key={genre} className={styles.item}>
            <span
              className={styles.swatch}
              style={{ background: colors.get(genre) }}
              aria-hidden="true"
            />
            <span className={styles.name}>
              {genre}
              {colors.get(genre) === OTHER_COLOR && (
                <span className={styles.grouped}> · {OTHER_LABEL}</span>
              )}
            </span>
            <span className={styles.value}>
              {count}권 <span className={styles.percent}>{percent(count, total)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default GenreChart
