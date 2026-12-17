import { dateLabel, format } from '@/i18n'
import { validDate } from '@/lib/workspace'
import { correction, initial } from '@/lib/demo/fixtures.json'
import type { EditorState } from './useEditor'

type Props = Pick<EditorState, 'draft' | 'edit' | 'locale' | 't'> & {
  field: 'deathDate' | 'pickupDate'
}

export function Passage({ field, draft, edit, locale, t }: Props) {
  const first = field === 'deathDate'
  const value = draft[field]
  const label = validDate(value) ? dateLabel(value, locale) : t.missingName
  const [before, after] = format(first ? t.first : t.second, {
    name: draft.character.trim() || t.missingName,
  }).split('{date}')
  return (
    <article>
      <div className="book">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12M17 17v4M9 3v14" />
        </svg>
        <h2>{first ? t.book1 : t.book2}</h2>
      </div>
      <p>
        {before}
        <mark>{label}</mark>
        {after}
      </p>
      <div className="date">
        <label htmlFor={field}>{t[field]}</label>
        <input
          id={field}
          type="date"
          min="0001-01-01"
          max="9999-12-31"
          required
          value={value}
          onChange={(event) => edit({ [field]: event.target.value })}
        />
      </div>
      {!first && draft.deathDate === initial.deathDate && value === initial.pickupDate && (
        <button
          type="button"
          className="suggest link"
          onClick={() => edit({ pickupDate: correction })}
        >
          {format(t.suggest, { date: dateLabel(correction, locale) })}
        </button>
      )}
    </article>
  )
}
