import { useEffect, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { AUTH_REQUIRED_EVENT, savePassword } from '@/lib/api-client'

/** Asks for the deployment's shared password whenever the API answers 401, then retries everything. */
export function PasswordDialog() {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const queryClient = useQueryClient()

  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener(AUTH_REQUIRED_EVENT, show)
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, show)
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!password) return
    savePassword(password)
    setPassword('')
    setOpen(false)
    void queryClient.invalidateQueries()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="text-xl">Nhập mật khẩu</DialogTitle>
          <DialogDescription>Bản deploy này được khóa bằng mật khẩu. Bạn chỉ cần nhập một lần trên mỗi trình duyệt.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Input type="password" autoComplete="current-password" aria-label="Mật khẩu" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          <DialogFooter>
            <Button type="submit" disabled={!password}>
              Mở khóa
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
