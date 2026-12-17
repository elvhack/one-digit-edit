import { Editor } from '@/components/Editor'

export const dynamic = 'force-dynamic'

export default function Home() {
  return <Editor mode={process.env.ONE_DIGIT_MODE === 'postgres' ? 'postgres' : 'demo'} />
}
