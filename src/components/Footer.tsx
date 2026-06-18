export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer mt-16 px-4 py-6 text-center text-xs" style={{ color: 'var(--sea-ink-soft)' }}>
      <p>Prediction Market Integrity Monitor — Built for Sui Overflow 2026</p>
      <p className="mt-1 opacity-70">&copy; {year} — Uses DeepBook Predict data + Walrus permanent storage</p>
    </footer>
  )
}
