import { Skeleton } from '@/components/ui/skeleton'

export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-7" aria-busy="true" aria-label="Đang tải">
      <Skeleton className="h-11 w-72 max-w-[70%]" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {Array.from({ length: cards }, (_, i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
