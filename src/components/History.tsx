import { useRef } from 'react'
import { dateLabel, format } from '@/i18n'
import { initial } from '@/lib/demo/fixtures.json'
import type { Draft } from '@/lib/workspace'
import type { EditorState } from './useEditor'

type Props = Pick<EditorState, 't' | 'locale' | 'rows' | 'busy' | 'edit' | 'reset' | 'notice'>

export function History({ t, locale, rows, busy, edit, reset, notice }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  function restore({ character, deathDate, pickupDate }: Draft) {
    edit({ character, deathDate, pickupDate })
    dialog.current?.close()
  }
  return (
    <>
      <button
        type="button"
        className="history"
        disabled={busy}
        onClick={() => dialog.current?.showModal()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 5v5h5M4 10a8.5 8.5 0 1 1 1.5 8M12 7v5l3 2" />
        </svg>
        <span className="history-label">{t.history}</span>
        <span className="badge">{rows.length}</span>
      </button>
      <dialog ref={dialog} aria-labelledby="history-title">
        <div className="dialog-heading">
          <h2 id="history-title">{t.history}</h2>
          <button type="button" className="link" onClick={() => dialog.current?.close()}>
            {t.close}
          </button>
        </div>
        {rows.length === 0 && <p>{t.empty}</p>}
        <ol>
          {rows.map((row) => (
            <li key={row.id}>
              <div>
                <strong>{row.character}</strong>
                <small>
                  {format(t.dateRange, {
                    first: dateLabel(row.deathDate, locale, true),
                    second: dateLabel(row.pickupDate, locale, true),
                  })}
                </small>
                <time dateTime={row.createdAt}>
                  {new Date(row.createdAt).toLocaleString(locale, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
              </div>
              <button type="button" className="link" onClick={() => restore(row)}>
                {t.restore}
              </button>
            </li>
          ))}
        </ol>
        <div className="dialog-actions">
          <button type="button" className="link" onClick={() => restore(initial)}>
            {t.revert}
          </button>
          <button
            type="button"
            className="link danger"
            disabled={!rows.length && notice !== 'error'}
            onClick={() => {
              dialog.current?.close()
              void reset()
            }}
          >
            {t.reset}
          </button>
        </div>
      </dialog>
    </>
  )
}
