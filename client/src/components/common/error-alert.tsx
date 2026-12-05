import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

export function ErrorAlert({ error }: { error: Error | null | undefined }) {
  if (!error) return null
  return (
    <Alert variant="destructive" className="border-danger/40 bg-danger-soft">
      <CircleAlert />
      <AlertDescription>{error.message}</AlertDescription>
    </Alert>
  )
}
