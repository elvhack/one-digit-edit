import { useEffect, useRef, useState } from 'react'
import { defaultLocale, dictionaries, type Locale } from '@/i18n'
import { createReader, type Report } from '@/lib/continuity'
import { createDemoArchive } from '@/lib/demo/archive'
import { initial } from '@/lib/demo/fixtures.json'
import { localArchive } from '@/lib/local-archive'
import {
  parseDraft,
  sameDraft,
  type Archive,
  type Draft,
  type Mode,
  type Snapshot,
} from '@/lib/workspace'

const preference = 'one-digit-edit.locale'
type Notice = 'error' | 'readError' | 'saved' | 'unchanged' | null

function preferredLanguage(): Locale {
  try {
    const saved = localStorage.getItem(preference)
    if (saved === 'en' || saved === 'fr') return saved
  } catch {
    /* Storage is optional for checking a passage. */
  }
  return navigator.language.startsWith('fr') ? 'fr' : defaultLocale
}

export function useEditor(mode: Mode) {
  const [locale, setLocale] = useState<Locale>(defaultLocale)
  const [rows, setRows] = useState<Snapshot[]>([])
  const [draft, setDraft] = useState<Draft>(initial)
  const [checked, setChecked] = useState<Draft>(initial)
  const [report, setReport] = useState<Report | null>(null)
  const [busy, setBusy] = useState(true)
  const [notice, setNotice] = useState<Notice>(null)
  const archive = useRef<Archive | null>(null)
  const reader = useRef<ReturnType<typeof createReader> | null>(null)
  const t = dictionaries[locale]

  useEffect(() => {
    let cancelled = false
    async function open() {
      let history: Snapshot[] = []
      let failed = false
      try {
        archive.current = mode === 'postgres' ? localArchive : createDemoArchive(localStorage)
        history = await archive.current.list()
      } catch {
        failed = true
      }
      const current = parseDraft(history[0]) ?? initial
      const check = createReader()
      const result = await check(current)
      if (cancelled) return
      reader.current = check
      setLocale(preferredLanguage())
      setRows(history)
      setDraft(current)
      setChecked(current)
      setReport(result)
      setNotice(failed ? 'error' : null)
      setBusy(false)
    }
    void open()
    return () => {
      cancelled = true
    }
  }, [mode])

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t.title
    document.querySelector('meta[name=description]')?.setAttribute('content', t.description)
  }, [locale, t])

  function language(value: Locale) {
    setLocale(value)
    try {
      localStorage.setItem(preference, value)
    } catch {
      /* Keep it for this session. */
    }
  }

  function edit(changes: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...changes }))
    setNotice(null)
  }

  async function check() {
    const current = parseDraft(draft)
    if (busy || !current || !reader.current) return
    setBusy(true)
    setNotice(null)
    try {
      const result = await reader.current(current)
      if (!result) return
      setDraft(current)
      setChecked(current)
      setReport(result)
      try {
        if (!archive.current) throw new Error()
        const history = await archive.current.save(current)
        setRows(history)
        setNotice(history[0]?.id === rows[0]?.id ? 'unchanged' : 'saved')
      } catch {
        setNotice('error')
      }
    } catch {
      setNotice('readError')
    } finally {
      setBusy(false)
    }
  }

  async function reset() {
    if (busy || !window.confirm(t.confirm)) return
    setBusy(true)
    try {
      if (!archive.current) throw new Error()
      setRows(await archive.current.reset())
      reader.current = createReader()
      setReport(await reader.current(initial))
      setDraft(initial)
      setChecked(initial)
      setNotice(null)
    } catch {
      setNotice('error')
    } finally {
      setBusy(false)
    }
  }

  const valid = parseDraft(draft)
  return {
    t,
    locale,
    language,
    draft,
    edit,
    rows,
    check,
    reset,
    busy,
    notice,
    valid: Boolean(valid),
    report: valid && sameDraft(checked, valid) ? report : null,
    isSaved: Boolean(valid && rows[0] && sameDraft(rows[0], valid)),
  }
}

export type EditorState = ReturnType<typeof useEditor>
