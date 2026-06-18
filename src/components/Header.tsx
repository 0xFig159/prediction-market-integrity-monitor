import { Link } from '@tanstack/react-router'
import ThemeToggle from './ThemeToggle'
import { WalletConnect } from './WalletConnect'

export default function Header() {
  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md"
      style={{
        borderColor: 'var(--line)',
        background: 'var(--header-bg)',
      }}
    >
      <div className="page-wrap flex h-14 items-center justify-between px-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm font-bold no-underline"
          style={{ color: 'var(--sea-ink)' }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          Integrity Monitor
        </Link>

        <nav className="flex items-center gap-6">
          <Link
            to="/"
            className="nav-link text-sm font-medium"
            activeProps={{ className: 'nav-link is-active text-sm font-medium' }}
          >
            Home
          </Link>
          <Link
            to="/dashboard"
            className="nav-link text-sm font-medium"
            activeProps={{ className: 'nav-link is-active text-sm font-medium' }}
          >
            Dashboard
          </Link>
          <WalletConnect />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
