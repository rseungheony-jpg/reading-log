import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import styles from './MonthlyChart.module.css'

interface MonthlyChartProps {
  /** 1~12월 권수 (배열 0번 = 1월) */
  counts: number[]
  /** 지금 고른 달 (1~12). 없으면 null */
  selectedMonth: number | null
  /** 막대(또는 그 달 칸)를 눌렀을 때 */
  onSelectMonth: (month: number) => void
}

interface MonthDatum {
  month: number
  count: number
}

/** 마우스를 올렸을 때 뜨는 작은 상자: "11월 3권" */
function MonthTooltip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  const datum = payload?.[0]?.payload as MonthDatum | undefined
  if (!active || !datum) return null
  return (
    <div className={styles.tooltip}>
      <strong>{datum.month}월</strong> {datum.count}권
    </div>
  )
}

// 월별 완독 권수 막대그래프 (PRD US-10). 막대를 누르면 그 달을 고른다.
// 색·선 굵기는 CSS(MonthlyChart.module.css)에서 정한다.
function MonthlyChart({ counts, selectedMonth, onSelectMonth }: MonthlyChartProps) {
  const data: MonthDatum[] = counts.map((count, index) => ({ month: index + 1, count }))
  // 세로축 위쪽 끝: 적어도 3권까지는 보여서, 1권짜리 막대가 화면을 꽉 채우지 않게
  const top = Math.max(3, ...counts)

  return (
    <div className={styles.chart}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={data}
          margin={{ top: 8, right: 4, bottom: 0, left: -20 }}
          // 막대가 짧아도 그 달 세로줄 아무 곳이나 누르면 고를 수 있게, 그래프 전체에서도 클릭을 받는다.
          // 단, 마우스를 올리기 전에 바로 누르면(휴대폰 터치 등) "몇 번째 달" 값이 비어(null) 올 수 있다.
          // Number(null)은 0이라 1월로 잘못 골라지므로, 비어 있으면 아무것도 하지 않는다.
          // (막대 자체를 누른 경우는 아래 Bar의 onClick이 정확한 달을 넘겨준다)
          onClick={(state) => {
            const active = state?.activeTooltipIndex
            if (active === null || active === undefined || active === '') return
            const index = Number(active)
            if (Number.isInteger(index) && index >= 0 && index < 12) onSelectMonth(index + 1)
          }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="month"
            tickLine={false}
            interval={0}
            tickMargin={6}
            tick={{ style: { fill: 'var(--pencil)', fontSize: 12 } }}
          />
          <YAxis
            allowDecimals={false}
            domain={[0, top]}
            axisLine={false}
            tickLine={false}
            width={44}
            tick={{ style: { fill: 'var(--pencil)', fontSize: 12 } }}
          />
          <Tooltip
            content={MonthTooltip}
            cursor={{ className: styles.cursor }}
            isAnimationActive={false}
          />
          <Bar
            dataKey="count"
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            // 막대를 누르면 그 막대의 달을 바로 고른다 (index 0 = 1월). 터치에서도 정확하다.
            onClick={(_, index) => onSelectMonth(index + 1)}
          >
            {data.map((datum) => (
              <Cell
                key={datum.month}
                className={datum.month === selectedMonth ? styles.barSelected : styles.bar}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* 그래프를 볼 수 없는 사람(화면 읽기 프로그램)을 위한 같은 내용의 표 */}
      <table className={styles.srOnly}>
        <caption>월별 다 읽은 권수</caption>
        <thead>
          <tr>
            <th scope="col">월</th>
            <th scope="col">권수</th>
          </tr>
        </thead>
        <tbody>
          {data.map((datum) => (
            <tr key={datum.month}>
              <th scope="row">{datum.month}월</th>
              <td>{datum.count}권</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default MonthlyChart
