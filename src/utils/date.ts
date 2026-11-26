// 날짜(YYYY-MM-DD) 관련 계산 모음 (PRD 6장 날짜 형식)

/** 오늘 날짜를 YYYY-MM-DD로. 컴퓨터에 설정된 시간대(한국 시간) 기준이라 새벽에도 하루 밀리지 않는다 */
export function todayString(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** YYYY-MM-DD 모양(연도 4자리)인지 확인한다 */
export function isDateString(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text)
}

const DATE_FORMAT_ERROR = '날짜를 올바르게 입력해 주세요. (연도는 4자리)'
const DATE_ORDER_ERROR = '완독일은 시작일보다 앞설 수 없어요.'

/**
 * 날짜 칸(type="date")에서 연·월·일 중 일부만 지운 상태인지 확인한다.
 * 이때 브라우저는 값을 빈칸('')으로 넘겨주므로, 빈칸만 보고 "날짜를 지웠다"고 판단하면 안 된다.
 */
export function isIncompleteDateInput(input: HTMLInputElement): boolean {
  return input.validity.badInput
}

/**
 * 날짜 칸 하나의 오류 문구 (오류가 없으면 빈 글자).
 * incomplete: 연·월·일을 덜 채운 상태인지 (isIncompleteDateInput 결과)
 */
export function getDateInputError(date: string, incomplete: boolean): string {
  return incomplete ? '날짜를 끝까지 입력해 주세요.' : getDateFormatError(date)
}

/** 날짜 하나의 오류 문구. 비어 있으면 괜찮다 (오류가 없으면 빈 글자) */
export function getDateFormatError(date: string | undefined): string {
  return date && !isDateString(date) ? DATE_FORMAT_ERROR : ''
}

/**
 * 완독일이 시작일보다 앞서면 오류 문구 (PRD US-03).
 * 두 날짜가 모두 올바르게 들어 있을 때만 비교한다. YYYY-MM-DD는 글자 순서 = 날짜 순서.
 */
export function getDateOrderError(
  startedAt: string | undefined,
  finishedAt: string | undefined,
): string {
  if (!startedAt || !finishedAt) return ''
  if (!isDateString(startedAt) || !isDateString(finishedAt)) return ''
  return finishedAt < startedAt ? DATE_ORDER_ERROR : ''
}
