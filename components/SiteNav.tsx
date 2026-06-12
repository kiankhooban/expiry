'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { label: 'Radar', href: '/' },
  { label: 'Cohort', href: '/cohort' },
  { label: 'Try it', href: '/try' },
] as const

export function SiteNav() {
  const pathname = usePathname()

  return (
    <div className="sticky top-0 z-40 flex justify-center px-4 py-3">
      <nav
        aria-label="Site navigation"
        className="glass-pill flex h-[52px] items-center gap-1 rounded-full px-3"
      >
        {/* Wordmark */}
        <Link
          href="/"
          className={cn(
            'mr-3 px-2 font-display text-[1.05rem] font-medium italic tracking-tight',
            'text-[oklch(0.476_0.182_264)] focus-visible:outline-none',
            'focus-visible:ring-2 focus-visible:ring-[oklch(0.476_0.182_264)] focus-visible:ring-offset-1 rounded-sm'
          )}
          aria-label="Expiry home"
        >
          Expiry
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {NAV_LINKS.map(({ label, href }) => {
            const isActive =
              href === '/' ? pathname === '/' : pathname.startsWith(href)

            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2',
                  'focus-visible:ring-[oklch(0.476_0.182_264)] focus-visible:ring-offset-1',
                  isActive
                    ? 'bg-[oklch(0.476_0.182_264)] text-white'
                    : 'text-[oklch(0.40_0.016_264)] nav-link-hover'
                )}
                style={{ transitionTimingFunction: 'var(--ease-out)', transitionDuration: '160ms' }}
              >
                {label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
