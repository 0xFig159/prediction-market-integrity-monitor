import { createFileRoute } from "@tanstack/react-router"
import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { fetchMarkets, fetchMarketData } from "@/lib/sui/client"
import { detectSignals, calculateScore } from "@/lib/signals/detector"
import { generateAndUploadReport } from "@/lib/walrus/uploader"
import type { PredictMarket, IntegritySignal, IntegrityScore, IntegrityReport, MarketData } from "@/lib/sui/types"

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
})

const SEVERITY_COLORS: Record<string, "destructive" | "warning" | "info" | "secondary"> = {
  critical: "destructive",
  high: "warning",
  medium: "info",
  low: "secondary",
}

const SIGNAL_EMOJIS: Record<string, string> = {
  tradeSurge: "📈",
  priceJump: "💹",
  concentratedPosition: "🎯",
  oracleStale: "⏰",
  vaultRisk: "🛡️",
}

function formatTime(ms: number): string {
  const d = new Date(ms)
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function Dashboard() {
  const [markets, setMarkets] = useState<PredictMarket[]>([])
  const [selectedId, setSelectedId] = useState<string>("")
  const [marketData, setMarketData] = useState<MarketData | null>(null)
  const [signals, setSignals] = useState<IntegritySignal[]>([])
  const [score, setScore] = useState<IntegrityScore | null>(null)
  const [report, setReport] = useState<IntegrityReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Load markets on mount
  useEffect(() => {
    fetchMarkets().then(setMarkets)
  }, [])

  async function handleSelectMarket(marketId: string) {
    setSelectedId(marketId)
    setLoading(true)
    setReport(null)

    try {
      const data = await fetchMarketData(marketId)
      setMarketData(data)
      const detected = detectSignals(data)
      setSignals(detected)
      setScore(calculateScore(detected))
    } catch (err) {
      console.error("Failed to load market data:", err)
    } finally {
      setLoading(false)
    }
  }

  async function handleExportReport() {
    if (!marketData || !score) return
    setUploading(true)

    try {
      const reportData: IntegrityReport = {
        id: `rpt-${Date.now()}`,
        marketId: marketData.market.id,
        marketName: marketData.market.name,
        generatedAtMs: Date.now(),
        score,
        signals,
        summary: `Integrity analysis for ${marketData.market.name}: ${signals.length} signals detected, overall score ${score.overall}/100.`,
      }

      const uploaded = await generateAndUploadReport(reportData)
      setReport(uploaded)
    } catch (err) {
      console.error("Upload failed:", err)
    } finally {
      setUploading(false)
    }
  }

  const scoreColor = score
    ? score.overall >= 80
      ? "bg-green-500"
      : score.overall >= 60
        ? "bg-yellow-500"
        : "bg-red-500"
    : "bg-gray-300"

  return (
    <main className="page-wrap px-4 pb-12 pt-8">
      <h1 className="mb-2 text-2xl font-bold" style={{ color: "var(--sea-ink)" }}>
        Market Integrity Dashboard
      </h1>
      <p className="mb-6 text-sm" style={{ color: "var(--sea-ink-soft)" }}>
        Select a DeepBook Predict market to analyze its integrity signals.
      </p>

      {/* Market Selector */}
      <div className="mb-6 flex flex-wrap gap-2">
        {markets.map((m) => (
          <button
            key={m.id}
            onClick={() => handleSelectMarket(m.id)}
            className="rounded-full border px-4 py-2 text-sm font-semibold transition hover:-translate-y-0.5"
            style={{
              borderColor: selectedId === m.id ? "var(--lagoon-deep)" : "var(--line)",
              background: selectedId === m.id ? "rgba(79,184,178,0.14)" : "var(--chip-bg)",
              color: selectedId === m.id ? "var(--lagoon-deep)" : "var(--sea-ink)",
            }}
          >
            {m.name}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="flex items-center gap-3 rounded-2xl border px-6 py-4" style={{ borderColor: "var(--line)" }}>
            <div className="h-5 w-5 animate-spin rounded-full border-2" style={{ borderColor: "var(--lagoon)", borderTopColor: "transparent" }} />
            <span style={{ color: "var(--sea-ink-soft)" }}>Analyzing market data…</span>
          </div>
        </div>
      )}

      {marketData && score && !loading && (
        <>
          {/* Integrity Score */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Integrity Score</CardTitle>
              <CardDescription>
                Overall market integrity assessment for{" "}
                <strong>{marketData.market.name}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-lg font-bold">{score.overall}/100</span>
                  <Badge variant={score.overall >= 80 ? "success" : score.overall >= 60 ? "warning" : "destructive"}>
                    {score.overall >= 80 ? "Good" : score.overall >= 60 ? "Fair" : "Poor"}
                  </Badge>
                </div>
                <Progress value={score.overall} className={scoreColor} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {([
                  ["Trade Surge", score.tradeSurge],
                  ["Price Jump", score.priceJump],
                  ["Concentrated", score.concentratedPosition],
                  ["Oracle Stale", score.oracleStale],
                  ["Vault Risk", score.vaultRisk],
                ] as const).map(([label, val]) => (
                  <div key={label}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span style={{ color: "var(--sea-ink-soft)" }}>{label}</span>
                      <span className="font-semibold">{val}</span>
                    </div>
                    <Progress value={val} className={val >= 80 ? "bg-green-500/20 [&>div]:bg-green-500" : val >= 60 ? "bg-yellow-500/20 [&>div]:bg-yellow-500" : "bg-red-500/20 [&>div]:bg-red-500"} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Signals */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>
                Integrity Signals ({signals.length} detected)
              </CardTitle>
              <CardDescription>
                Chronological timeline of detected anomalies
              </CardDescription>
            </CardHeader>
            <CardContent>
              {signals.length === 0 ? (
                <div className="rounded-xl border py-8 text-center" style={{ borderColor: "var(--line)" }}>
                  <p style={{ color: "var(--sea-ink-soft)" }}>
                    No integrity signals detected for this market.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {signals.map((sig) => (
                    <div
                      key={sig.id}
                      className="rounded-xl border p-4"
                      style={{
                        borderColor: "var(--line)",
                        background: "var(--chip-bg)",
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{SIGNAL_EMOJIS[sig.type]}</span>
                          <span className="font-semibold text-sm" style={{ color: "var(--sea-ink)" }}>
                            {sig.title}
                          </span>
                        </div>
                        <Badge variant={SEVERITY_COLORS[sig.severity]}>
                          {sig.severity}
                        </Badge>
                      </div>
                      <p className="mb-2 text-sm" style={{ color: "var(--sea-ink-soft)" }}>
                        {sig.description}
                      </p>
                      <div className="flex flex-wrap gap-4 text-xs" style={{ color: "var(--sea-ink-soft)" }}>
                        {Object.entries(sig.details).slice(0, 4).map(([k, v]) => (
                          <span key={k}>
                            <span className="font-medium">{k}:</span>{" "}
                            {String(v)}
                          </span>
                        ))}
                        <span>{formatTime(sig.timestampMs)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Export */}
          <Card>
            <CardHeader>
              <CardTitle>Export Integrity Report</CardTitle>
              <CardDescription>
                Generate a verifiable integrity report and upload to Walrus
                permanent storage
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleExportReport}
                disabled={uploading}
                className="mb-4"
              >
                {uploading ? "Uploading to Walrus…" : "Generate & Upload Report"}
              </Button>

              {report?.walrusUrl && (
                <Alert variant="success">
                  <AlertTitle>Report uploaded to Walrus</AlertTitle>
                  <AlertDescription>
                    <p className="mb-2">
                      Your integrity report has been stored permanently on Walrus.
                    </p>
                    <a
                      href={report.walrusUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-sm underline"
                    >
                      {report.walrusUrl}
                    </a>
                    {report.walrusBlobId && (
                      <p className="mt-1 text-xs" style={{ color: "var(--sea-ink-soft)" }}>
                        Blob ID: {report.walrusBlobId}
                      </p>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              {report && !report.walrusUrl && (
                <Alert variant="warning">
                  <AlertTitle>Walrus upload unavailable</AlertTitle>
                  <AlertDescription>
                    Report generated locally but Walrus upload failed. The
                    report data is available in the console.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!selectedId && !loading && (
        <div
          className="flex flex-col items-center justify-center rounded-2xl border py-20"
          style={{ borderColor: "var(--line)" }}
        >
          <p className="mb-2 text-lg font-semibold" style={{ color: "var(--sea-ink-soft)" }}>
            Select a market to begin analysis
          </p>
          <p className="text-sm" style={{ color: "var(--sea-ink-soft)" }}>
            Choose from the available DeepBook Predict markets above
          </p>
        </div>
      )}
    </main>
  )
}
