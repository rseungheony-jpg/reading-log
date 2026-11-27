import type { Book } from '../types'

/** 태그 1개 최대 글자 수 */
export const TAG_MAX_LENGTH = 20
/** 책 한 권에 붙일 수 있는 태그 수 */
export const TAG_MAX_COUNT = 20

/** "  #성장 " → "성장" (앞뒤 빈칸과 맨 앞의 # 를 뺀다) */
export function cleanTag(text: string): string {
  return text.trim().replace(/^#+/, '').trim()
}

/** 같은 태그인지 비교할 때 쓰는 값: 영어 대소문자를 구분하지 않는다 ("SF" = "sf") */
export function tagKey(tag: string): string {
  return cleanTag(tag).toLowerCase()
}

/** 목록에 같은 태그가 이미 있는지 */
export function hasTag(tags: string[], tag: string): boolean {
  const key = tagKey(tag)
  return tags.some((item) => tagKey(item) === key)
}

/** 같은 태그를 한 번씩만 남긴다 (처음 나온 모양을 유지) */
export function uniqueTags(tags: string[]): string[] {
  const result: string[] = []
  for (const tag of tags) {
    const cleaned = cleanTag(tag)
    if (cleaned !== '' && !hasTag(result, cleaned)) result.push(cleaned)
  }
  return result
}

/** 글자 여러 개를 태그로 붙여 본 결과 */
export interface AddTagsResult {
  /** 붙인 뒤의 태그 목록 */
  tags: string[]
  /** 너무 길거나 개수가 넘쳐서 붙이지 못한 글자 (이미 붙은 태그는 여기 넣지 않는다) */
  failed: string[]
  /** 안내 문구 (없으면 '') */
  message: string
}

/**
 * ["성장", " 가족 "]처럼 받은 글자들을 태그로 붙인다.
 * 이미 붙은 태그는 건너뛰고, 20자가 넘거나 20개가 넘치면 붙이지 않고 failed에 남긴다.
 */
export function addTags(current: string[], parts: string[]): AddTagsResult {
  const tags = [...current]
  const failed: string[] = []
  let failMessage = ''
  let duplicateMessage = ''

  for (const part of parts) {
    const tag = cleanTag(part)
    if (tag === '') continue
    if (hasTag(tags, tag)) {
      duplicateMessage = `‘${tag}’ 태그는 이미 붙어 있어요.`
    } else if (tag.length > TAG_MAX_LENGTH) {
      failed.push(tag)
      failMessage = `태그는 ${TAG_MAX_LENGTH}자까지 쓸 수 있어요.`
    } else if (tags.length >= TAG_MAX_COUNT) {
      failed.push(tag)
      failMessage = `태그는 ${TAG_MAX_COUNT}개까지 붙일 수 있어요.`
    } else {
      tags.push(tag)
    }
  }

  // 못 붙인 글자가 있으면 그 이유를 먼저 알려 준다 (칸에 글자가 남은 이유)
  return { tags, failed, message: failMessage || duplicateMessage }
}

/**
 * 모든 책에서 쓴 태그를 많이 쓴 순서로 모은다 (자동완성 후보).
 * 같은 수면 가나다순. 대소문자만 다른 태그는 하나로 묶고, 처음 나온 모양을 보여 준다.
 */
export function collectTags(books: Book[]): string[] {
  const counts = new Map<string, { tag: string; count: number }>()
  for (const book of books) {
    for (const tag of book.tags) {
      const key = tagKey(tag)
      if (key === '') continue
      const entry = counts.get(key)
      if (entry) entry.count += 1
      else counts.set(key, { tag: cleanTag(tag), count: 1 })
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'))
    .map((entry) => entry.tag)
}
