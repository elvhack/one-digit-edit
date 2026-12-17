import { format, type Messages } from '@/i18n'
import type { Report } from '@/lib/continuity'
import type { EditorState } from './useEditor'

function explain(report: Report, name: string, t: Messages) {
  const count = Math.abs(report.difference)
  if (count === 0) return t.same
  const duration = count === 1 ? t.one : format(t.many, { count })
  return format(report.difference > 0 ? t.after : t.before, { name, duration })
}

export function Result({
  report,
  t,
  draft,
  valid,
  busy,
}: Pick<EditorState, 'report' | 't' | 'draft' | 'valid' | 'busy'>) {
  const className = 'result ' + (report?.verdict ?? 'pending')
  return (
    <section className={className} role="status" aria-atomic="true">
      <div>
        <h2>{report ? t[report.verdict] : busy ? t.busy : t.pending}</h2>
        <p>{report ? explain(report, draft.character, t) : valid ? t.pendingBody : t.invalid}</p>
      </div>
      {report && (
        <dl>
          <div>
            <dt>{t.newReads}</dt>
            <dd>{report.calls}</dd>
          </div>
          <div>
            <dt>{t.reused}</dt>
            <dd>{2 - report.calls}</dd>
          </div>
          <div>
            <dt>{t.total}</dt>
            <dd>{report.totalCalls}</dd>
          </div>
        </dl>
      )}
    </section>
  )
}
