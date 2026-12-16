import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createReader, firstBook, secondBook, type Report } from './continuity'
import './style.css'

const choices = [14, 10, 12]
const labels = {
  review: 'Check the timeline',
  'same-day': 'Check the time of day',
  clear: 'The dates line up'
}

function Passage({ order, text }: { order: string; text: string }) {
  const [before, date, after] = text.split(/(June \d+, 2024)/)
  return <article>
    <h2>{order}</h2>
    <p>{before}<mark>{date}</mark>{after}</p>
  </article>
}

function App({ initial, check }: {
  initial: Report
  check: ReturnType<typeof createReader>
}) {
  const [report, setReport] = useState(initial)
  const [day, setDay] = useState(10)
  const [error, setError] = useState(false)
  const { first, second, verdict, calls, totalCalls } = report
  const difference = second.day - first.day

  async function revise() {
    setError(false)
    try {
      const current = await check(firstBook, secondBook(day))
      if (current) setReport(current)
    } catch {
      setError(true)
    }
  }

  return <main>
    <header><span>Continuity desk</span><span>Fictional sample</span></header>
    <h1>One Digit Edit</h1>
    <p className="intro">Change the date in the sequel. Watch the evidence and the cost of each revision.</p>
    <section aria-label="Source passages" className="passages">
      <Passage order="Book one" text={first.passage} />
      <Passage order="Book two" text={second.passage} />
    </section>
    <section className={'result ' + verdict} aria-live="polite" aria-atomic="true">
      <div>
        <h2>{labels[verdict]}</h2>
        <p>{difference === 0
          ? 'Both events fall on June 12. The passages give no times.'
          : `Paul picks up his daughter ${Math.abs(difference)} days ${difference > 0 ? 'after' : 'before'} his death.`}</p>
      </div>
      <dl>
        <div><dt>New reads</dt><dd>{calls}</dd></div>
        <div><dt>Reused</dt><dd>{2 - calls}</dd></div>
        <div><dt>Total reads</dt><dd>{totalCalls}</dd></div>
      </dl>
    </section>
    <form onSubmit={event => { event.preventDefault(); void revise() }}>
      <label htmlFor="day">Date in book two</label>
      <select id="day" value={day} onChange={event => setDay(Number(event.target.value))}>
        {choices.map(n => <option key={n} value={n}>June {n}, 2024</option>)}
      </select>
      <button>Recheck book two</button>
    </form>
    {error && <p role="alert">Couldn’t read this revision. The previous result is still shown.</p>}
    <footer>One read counts as one simulated extraction. Try the same revision twice. No files leave this tab.</footer>
  </main>
}

async function start() {
  const check = createReader()
  const initial = await check(firstBook, secondBook(14))
  if (initial) createRoot(document.getElementById('root')!).render(<App initial={initial} check={check} />)
}
void start()
