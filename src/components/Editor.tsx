'use client'

import { format } from '@/i18n'
import { alternate, initial } from '@/lib/demo/fixtures.json'
import { NAME_LIMIT, type Mode } from '@/lib/workspace'
import { History } from './History'
import { Passage } from './Passage'
import { Result } from './Result'
import { useEditor } from './useEditor'

export function Editor({ mode }: { mode: Mode }) {
  const editor = useEditor(mode)
  const { t, locale, draft, language, edit, busy, check, valid, isSaved, notice } = editor
  const other = draft.character.trim() === alternate ? initial.character : alternate
  const failed = notice === 'error' || notice === 'readError'

  return (
    <main>
      <header>
        <div className="brand">
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <rect width="36" height="36" rx="8" />
            <path d="M7 10q5-1 11 2.5Q24 9 29 10v15q-6-1-11 2-5-3-11-2ZM18 13v13" />
          </svg>
          {t.title}
        </div>
        <div role="group" aria-label={t.language} className="language">
          {(['en', 'fr'] as const).map((value) => (
            <button
              key={value}
              type="button"
              title={value === 'en' ? t.english : t.french}
              aria-pressed={value === locale}
              onClick={() => language(value)}
            >
              {t[value]}
            </button>
          ))}
        </div>
        <History {...editor} />
      </header>
      <div className="lead">
        <div className="mode">{t[mode]}</div>
        <h1>{t.heading}</h1>
        <p>{t.intro}</p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void check()
        }}
      >
        <fieldset disabled={busy}>
          <div className="character">
            <label htmlFor="character">{t.name}</label>
            <input
              id="character"
              value={draft.character}
              autoComplete="off"
              maxLength={NAME_LIMIT}
              required
              onChange={(event) => edit({ character: event.target.value })}
            />
            <button type="button" className="link" onClick={() => edit({ character: other })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 8h16l-4-4M20 16H4l4 4" />
              </svg>
              {format(t.swap, { name: other })}
            </button>
          </div>
          <div className="passages">
            <Passage {...editor} field="deathDate" />
            <Passage {...editor} field="pickupDate" />
          </div>
        </fieldset>
        <Result {...editor} />
        <div className="toolbar">
          <p>{t.hint}</p>
          <button type="submit" className="primary" disabled={!valid || busy}>
            {busy ? t.busy : isSaved ? t.again : t.check}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12h16m-6-6 6 6-6 6" />
            </svg>
          </button>
        </div>
        {notice && (
          <p className={failed ? 'danger message' : 'message'} role={failed ? 'alert' : 'status'}>
            {t[notice]}
          </p>
        )}
      </form>
      <footer>{mode === 'demo' ? t.demoNote : t.postgresNote}</footer>
    </main>
  )
}
