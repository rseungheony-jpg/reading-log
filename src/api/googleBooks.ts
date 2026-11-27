// Google Books 도서 검색 (PRD 7장). API 키 없이 브라우저에서 바로 부른다.

const API_URL = 'https://www.googleapis.com/books/v1/volumes'
/** 한 번에 받아 올 결과 수 (PRD 7장) */
const MAX_RESULTS = 20
/** 이 시간 안에 응답이 없으면 오류로 본다 */
const TIMEOUT_MS = 10_000

/** 검색 결과 한 권 (앱에서 쓰는 모양으로 바꾼 것) */
export interface SearchResult {
  googleBooksId: string
  title: string
  authors: string[]
  publisher?: string
  pageCount?: number
  isbn?: string
  coverUrl?: string
}

// Google Books가 보내 주는 값 중 실제로 쓰는 부분만 적었다. 빠져 있을 수 있어서 모두 선택값이다.
interface VolumeResponse {
  items?: {
    id?: string
    volumeInfo?: {
      title?: string
      authors?: string[]
      publisher?: string
      pageCount?: number
      industryIdentifiers?: { type?: string; identifier?: string }[]
      imageLinks?: { thumbnail?: string; smallThumbnail?: string }
    }
  }[]
}

type Volume = NonNullable<VolumeResponse['items']>[number]

/** ISBN-13을 먼저 쓰고, 없으면 ISBN-10을 쓴다 */
function pickIsbn(identifiers: { type?: string; identifier?: string }[] = []): string | undefined {
  const find = (type: string) => identifiers.find((item) => item.type === type)?.identifier
  return find('ISBN_13') ?? find('ISBN_10')
}

/** 표지 주소가 http://로 오면 https://로 바꾼다 (보안 연결 페이지에서 그림이 막히지 않게) */
function toHttps(url: string | undefined): string | undefined {
  return url?.replace(/^http:\/\//i, 'https://')
}

function toSearchResult(volume: Volume): SearchResult | null {
  const info = volume.volumeInfo
  const title = info?.title?.trim()
  // 제목이나 고유 ID가 없으면 책장에 넣을 수 없어서 뺀다
  if (!volume.id || !info || !title) return null

  return {
    googleBooksId: volume.id,
    title,
    authors: (info.authors ?? []).map((name) => name.trim()).filter(Boolean),
    publisher: info.publisher?.trim() || undefined,
    pageCount: info.pageCount && info.pageCount > 0 ? info.pageCount : undefined,
    isbn: pickIsbn(info.industryIdentifiers),
    coverUrl: toHttps(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
  }
}

/**
 * 제목·저자로 책을 검색한다.
 * 인터넷이 끊겼거나, 응답이 오류이거나, 10초 안에 답이 없으면 에러를 던진다.
 * signal로 검색을 중간에 취소할 수 있다 (새 검색을 시작했을 때 등).
 */
export async function searchBooks(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    q: query,
    maxResults: String(MAX_RESULTS),
    printType: 'books', // 잡지는 빼고 책만
  })

  // 호출한 쪽의 취소 신호 + 10초 시간 제한을 하나로 묶는다.
  // (AbortSignal.any 같은 새 기능은 오래된 아이폰 등에서 없어서, 어느 브라우저에서나 되는 방법으로 만든다)
  const controller = new AbortController()
  const stop = () => controller.abort()
  const timer = setTimeout(stop, TIMEOUT_MS)
  if (signal?.aborted) stop()
  signal?.addEventListener('abort', stop)

  let data: VolumeResponse
  try {
    const response = await fetch(`${API_URL}?${params}`, { signal: controller.signal })
    if (!response.ok) throw new Error(`Google Books 응답 오류 (${response.status})`)
    data = (await response.json()) as VolumeResponse
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }

  const results = (data.items ?? []).map(toSearchResult).filter((item) => item !== null)

  // 같은 책이 두 번 오는 경우가 있어서 고유 ID로 한 번씩만 남긴다
  const seen = new Set<string>()
  return results.filter((item) => {
    if (seen.has(item.googleBooksId)) return false
    seen.add(item.googleBooksId)
    return true
  })
}
