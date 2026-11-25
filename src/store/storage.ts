import type { AppData } from '../types'

// 브라우저 저장소(localStorage)에 데이터를 넣고 꺼내는 부분 (PRD 6.3)

export const STORAGE_KEY = 'reading-log:v1'

export function createEmptyData(): AppData {
  return {
    schemaVersion: 1,
    books: [],
    quotes: [],
    settings: { yearlyGoals: {} },
  }
}

export type LoadResult =
  | { status: 'ok'; data: AppData }
  | { status: 'corrupt' } // 저장된 값이 있지만 읽을 수 없음 → 덮어쓰면 안 됨

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 겉모양이 AppData인지 확인한다 (세부 칸 검사는 백업 가져오기(M15)에서 보강) */
function looksLikeAppData(value: unknown): value is AppData {
  return (
    isObject(value) &&
    value.schemaVersion === 1 &&
    Array.isArray(value.books) &&
    Array.isArray(value.quotes) &&
    isObject(value.settings) &&
    isObject(value.settings.yearlyGoals)
  )
}

/** 앱 시작 시 한 번 불러온다. 값이 없으면 빈 데이터로 시작한다. */
export function loadData(): LoadResult {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    // 브라우저 설정 때문에 저장소 자체를 쓸 수 없는 경우
    return { status: 'corrupt' }
  }

  if (raw === null) {
    return { status: 'ok', data: createEmptyData() }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (looksLikeAppData(parsed)) {
      return { status: 'ok', data: parsed }
    }
  } catch {
    // JSON 형식이 깨진 경우 → 아래에서 corrupt 처리
  }
  return { status: 'corrupt' }
}

/** 데이터 전체를 저장한다. 실패하면(용량 초과 등) false를 돌려준다. */
export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
