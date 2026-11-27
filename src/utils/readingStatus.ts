import type { Book, ReadingStatus } from '../types'

/** 상태를 바꿀 때 함께 저장할 값 */
export type StatusChange = Pick<Book, 'status' | 'startedAt' | 'finishedAt'>

/**
 * 상태를 바꿀 때 날짜를 어떻게 채울지 정한다 (PRD US-03).
 * - '읽는 중': 시작일이 비어 있으면 오늘로 채운다.
 *   단, 완독일이 이미 오늘보다 앞에 있으면 완독일이 시작일보다 앞서지 않도록 완독일과 같은 날로 채운다.
 * - '다 읽음': 완독일이 비어 있으면 오늘로 채운다.
 *   단, 시작일이 오늘보다 뒤면 같은 이유로 시작일과 같은 날로 채운다.
 * - 이미 들어 있는 날짜는 덮어쓰지 않고, 다른 상태로 되돌려도 날짜를 지우지 않는다.
 */
export function applyStatusChange(
  book: Pick<Book, 'startedAt' | 'finishedAt'>,
  status: ReadingStatus,
  today: string,
): StatusChange {
  let { startedAt, finishedAt } = book

  if (status === 'reading' && !startedAt) {
    startedAt = finishedAt && finishedAt < today ? finishedAt : today
  }

  if (status === 'finished' && !finishedAt) {
    finishedAt = startedAt && startedAt > today ? startedAt : today
  }

  return { status, startedAt, finishedAt }
}
