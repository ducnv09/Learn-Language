import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTheme } from 'next-themes'
import { CloudUpload, House, Layers, ListChecks, Menu, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { ErrorBoundary } from '@/components/common/error-boundary'
import { PageSkeleton } from '@/components/common/page-skeleton'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/', icon: House, label: 'Tổng quan', end: true },
  { to: '/upload', icon: CloudUpload, label: 'Tải tài liệu' },
  { to: '/decks', icon: Layers, label: 'Bộ từ vựng' },
  { to: '/quizzes', icon: ListChecks, label: 'Bộ câu hỏi' },
]

function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-heading text-xl font-semibold tracking-tight">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
      </svg>
      LearnLang
    </span>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  return (
    <Button variant="ghost" size="sm" className="justify-start text-muted-foreground" onClick={() => setTheme(dark ? 'light' : 'dark')}>
      {dark ? <Sun /> : <Moon />}
      {dark ? 'Giao diện sáng' : 'Giao diện tối'}
    </Button>
  )
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-7 px-4 py-6">
      <div className="px-2">
        <Logo />
      </div>
      <nav aria-label="Điều hướng chính" className="flex flex-col gap-0.5">
        {NAV.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex h-10 items-center gap-3 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground',
                isActive && 'bg-sidebar-accent text-foreground shadow-sm',
              )
            }
          >
            <Icon className="size-4.5 group-aria-[current=page]:text-brand" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto">
        <ThemeToggle />
      </div>
    </div>
  )
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-svh">
      <aside className="fixed inset-y-0 left-0 hidden w-62 border-r border-sidebar-border bg-sidebar lg:block">
        <SidebarNav />
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background/90 px-2 backdrop-blur lg:hidden">
        <Button variant="ghost" size="icon" onClick={() => setMenuOpen(true)} aria-label="Mở menu">
          <Menu />
        </Button>
        <Logo />
      </header>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-64 bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="px-4 pt-6 pb-16 sm:px-8 lg:ml-62 lg:px-12 lg:pt-10">
        <div className="mx-auto w-full max-w-5xl animate-in fade-in-0 duration-300">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  )
}
