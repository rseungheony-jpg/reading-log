import { GENRES } from '../types'
import type { Genre } from '../types'

interface GenreSelectProps {
  /** 선택 칸 id (바깥의 <label htmlFor>와 연결) */
  id: string
  className?: string
  /** 지금 고른 장르 (없으면 "선택 안 함") */
  value: Genre | undefined
  onChange: (genre: Genre | undefined) => void
}

// 장르 고르는 칸: "선택 안 함" + PRD의 장르 목록 (PRD US-06). 책 상세 화면과 책 수정 화면이 함께 쓴다.
function GenreSelect({ id, className, value, onChange }: GenreSelectProps) {
  return (
    <select
      id={id}
      className={className}
      value={value ?? ''}
      // "선택 안 함"(빈 값)은 목록에 없으니 undefined가 된다
      onChange={(e) => onChange(GENRES.find((genre) => genre === e.target.value))}
    >
      <option value="">선택 안 함</option>
      {GENRES.map((genre) => (
        <option key={genre} value={genre}>
          {genre}
        </option>
      ))}
    </select>
  )
}

export default GenreSelect
