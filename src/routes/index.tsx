import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="page-wrap px-4 pb-8 pt-14">
      {/* Hero */}
      <section className="rise-in relative overflow-hidden rounded-[2rem] border border-[var(--line)] px-6 py-12 sm:px-10 sm:py-16"
        style={{
          background: 'linear-gradient(165deg, var(--surface-strong), var(--surface))',
          boxShadow: '0 1px 0 var(--inset-glint) inset, 0 22px 44px rgba(30,90,72,0.1), 0 6px 18px rgba(23,58,64,0.08)',
        }}
      >
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />

        <p className="mb-3 text-[0.69rem] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--kicker)' }}>
          DeepBook Predict — Market Integrity Monitor
        </p>
        <h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight sm:text-6xl" style={{ color: 'var(--sea-ink)' }}>
          Trust Through Transparency
        </h1>
        <p className="mb-8 max-w-2xl text-base sm:text-lg" style={{ color: 'var(--sea-ink-soft)' }}>
          Detect anomalous trading, oracle delays, concentrated positions, price jumps, and vault risk
          in DeepBook Predict markets. Generate verifiable integrity reports on Walrus.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold no-underline transition hover:-translate-y-0.5"
            style={{
              border: '1px solid rgba(50,143,151,0.3)',
              background: 'rgba(79,184,178,0.14)',
              color: 'var(--lagoon-deep)',
            }}
          >
            Launch Dashboard
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="mt-10">
        <h2 className="mb-6 text-xl font-bold" style={{ color: 'var(--sea-ink)' }}>Integrity Signals</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {([
            ['Trade Surge', 'MagnifyingGlass', 'Detect abnormal trading volume spikes near market expiry that may indicate informed trading.'],
            ['Price Jump', 'RocketLaunch', 'Identify sudden oracle price movements that could signal manipulation or feed errors.'],
            ['Concentrated Positions', 'Stack', 'Flag addresses holding disproportionately large positions that can sway market outcomes.'],
            ['Oracle Staleness', 'ClockCountdown', 'Monitor oracle update delays that leave markets pricing off stale data.'],
            ['Vault Risk', 'ShieldCheck', 'Track vault risk scores and utilization rates for liquidity stress signals.'],
            ['Walrus Reports', 'FileText', 'Export verifiable integrity reports to Walrus permanent storage for audit trails.'],
          ] as const).map(([title, _, desc]) => (
            <article
              key={title}
              className="rounded-2xl border p-5 transition hover:-translate-y-0.5"
              style={{
                borderColor: 'var(--line)',
                background: 'linear-gradient(165deg, color-mix(in oklab, var(--surface-strong) 93%, white 7%), var(--surface))',
                boxShadow: '0 1px 0 var(--inset-glint) inset, 0 18px 34px rgba(30,90,72,0.1), 0 4px 14px rgba(23,58,64,0.06)',
              }}
            >
              <h3 className="mb-2 text-base font-semibold" style={{ color: 'var(--sea-ink)' }}>{title}</h3>
              <p className="m-0 text-sm" style={{ color: 'var(--sea-ink-soft)' }}>{desc}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
