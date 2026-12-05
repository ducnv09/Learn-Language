import type { ReactNode } from 'react'
import { Progress } from '@/components/ui/progress'

const verdict = (percent: number) => (percent === 100 ? 'Hoàn hảo!' : percent >= 70 ? 'Làm tốt lắm.' : 'Ôn thêm chút nữa nhé.')

/** End-of-session score summary used by exercises and quizzes. */
export function ResultCard({ score, total, children }: { score: number; total: number; children?: ReactNode }) {
  const percent = Math.round((score / Math.max(total, 1)) * 100)
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center shadow-xs sm:p-12">
      <span className="font-heading text-7xl leading-none font-semibold text-brand-strong">
        {score}
        <small className="text-3xl text-muted-foreground">/{total}</small>
      </span>
      <h2 className="text-3xl">{verdict(percent)}</h2>
      <p className="text-muted-foreground">Bạn trả lời đúng {percent}% số câu.</p>
      <Progress value={percent} className="h-1.5 w-full max-w-sm [&>*]:bg-brand" />
      {children && <div className="mt-3 flex flex-wrap justify-center gap-2">{children}</div>}
    </section>
  )
}
