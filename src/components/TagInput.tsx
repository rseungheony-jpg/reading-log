import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { TAG_MAX_COUNT, addTags, hasTag, tagKey } from '../utils/tags'
import styles from './TagInput.module.css'

/** 자동완성 목록에 보여 줄 최대 개수 */
const MAX_SUGGESTIONS = 8

interface TagInputProps {
  /** 입력 칸 id (바깥의 <label htmlFor>와 연결) */
  id: string
  /** 지금 붙어 있는 태그 */
  value: string[]
  onChange: (tags: string[]) => void
  /** 자동완성 후보: 이전에 쓴 태그 (많이 쓴 순서) */
  suggestions: string[]
  /** 칸에 쓰고 아직 태그로 붙이지 않은 글자가 바뀔 때 (책 수정 폼이 저장할 때 함께 붙이려고 쓴다) */
  onDraftChange?: (draft: string) => void
  /** 바깥에서 보여 줄 안내 문구 (예: 저장할 때 붙이지 못한 글자) */
  error?: string
}

// 태그 입력 칸: Enter·쉼표로 태그 추가, × 로 지우기, 이전에 쓴 태그 자동완성 (PRD US-06)
// 같은 태그(대소문자·# 무시)는 두 번 붙지 않는다.
function TagInput({ id, value, onChange, suggestions, onDraftChange, error }: TagInputProps) {
  const listId = useId()
  const hintId = useId()
  const [text, setTextState] = useState('')
  const [open, setOpen] = useState(false)
  // 자동완성 목록에서 ↑↓로 고른 위치 (-1: 고르지 않음)
  const [activeIndex, setActiveIndex] = useState(-1)
  // 추가하지 못한 이유 등 안내 문구
  const [message, setMessage] = useState('')

  const full = value.length >= TAG_MAX_COUNT
  const typed = tagKey(text)
  const matches =
    typed === ''
      ? []
      : suggestions
          .filter((tag) => tagKey(tag).includes(typed) && !hasTag(value, tag))
          .slice(0, MAX_SUGGESTIONS)
  const showList = open && matches.length > 0

  function setText(next: string) {
    setTextState(next)
    onDraftChange?.(next)
  }

  /** 글자들을 태그로 붙이고, 붙이지 못한 글자(너무 긺·개수 초과)만 칸에 남겨서 고칠 수 있게 한다 */
  function commit(parts: string[], rest: string) {
    const result = addTags(value, parts)
    if (result.tags.length !== value.length) onChange(result.tags)
    setMessage(result.message)
    setText([...result.failed, rest].filter((part) => part.trim() !== '').join(', '))
    setActiveIndex(-1)
  }

  function handleTextChange(nextText: string) {
    // 쉼표를 치거나 "성장, 가족"을 붙여 넣으면 쉼표 앞부분을 태그로 붙인다
    if (nextText.includes(',')) {
      const parts = nextText.split(',')
      const rest = parts.pop() ?? ''
      commit(parts, rest)
    } else {
      setText(nextText)
      setActiveIndex(-1)
    }
    setOpen(true)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // 한글을 조합하는 중에 누른 Enter는 글자를 완성하는 용도라서 무시한다
    if (event.nativeEvent.isComposing || event.keyCode === 229) return

    if (event.key === 'ArrowDown' && matches.length > 0) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => (index + 1) % matches.length)
    } else if (event.key === 'ArrowUp' && matches.length > 0) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => (index <= 0 ? matches.length - 1 : index - 1))
    } else if (event.key === 'Escape' && showList) {
      event.preventDefault()
      setOpen(false)
      setActiveIndex(-1)
    } else if (event.key === 'Enter') {
      const picked = showList && activeIndex >= 0 ? matches[activeIndex] : null
      if (picked) {
        event.preventDefault()
        commit([picked], '')
      } else if (text.trim() !== '') {
        // 쓰던 글자가 있으면 태그로 붙이고, 폼이 저장되지는 않게 한다
        event.preventDefault()
        commit([text], '')
      }
    }
  }

  function handleBlur() {
    // 칸을 벗어날 때는 쓰던 글자를 그대로 둔다.
    // (여기서 태그를 붙이면 칩이 늘어나 아래 버튼이 밀려서, 누르려던 버튼이 눌리지 않는다)
    setOpen(false)
    setActiveIndex(-1)
  }

  function removeTag(tag: string) {
    onChange(value.filter((item) => item !== tag))
    setMessage('')
  }

  const activeId = showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined

  return (
    <div className={styles.tagInput}>
      {value.length > 0 && (
        <ul className={styles.chips} aria-label="붙은 태그">
          {value.map((tag) => (
            <li key={tag} className={styles.chip}>
              <span className={styles.chipText}>#{tag}</span>
              <button
                type="button"
                className={styles.remove}
                onClick={() => removeTag(tag)}
                aria-label={`${tag} 태그 지우기`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.field}>
        <input
          id={id}
          className={styles.input}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          placeholder={full ? `태그는 ${TAG_MAX_COUNT}개까지예요` : '태그 입력 후 Enter (예: 성장)'}
          disabled={full}
          autoComplete="off"
          enterKeyHint="enter"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-describedby={hintId}
        />
        {/* 목록을 눌러도 입력 칸의 초점이 빠지지 않게(onMouseDown) 해서, 쓰던 글자가 먼저 태그로 붙지 않게 한다 */}
        <ul
          id={listId}
          role="listbox"
          aria-label="이전에 쓴 태그"
          className={styles.list}
          hidden={!showList}
        >
          {matches.map((tag, index) => (
            <li
              key={tag}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={`${styles.option} ${index === activeIndex ? styles.active : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commit([tag], '')}
            >
              #{tag}
            </li>
          ))}
        </ul>
      </div>

      <p id={hintId} className={error || message ? styles.message : styles.hint} aria-live="polite">
        {error ||
          message ||
          `Enter나 쉼표(,)로 추가해요. 이전에 쓴 태그가 아래에 제안돼요. (${value.length}/${TAG_MAX_COUNT})`}
      </p>
    </div>
  )
}

export default TagInput
