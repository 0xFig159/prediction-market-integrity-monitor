import type {
  IntegritySignal,
  IntegrityScore,
  MarketData,
  SignalType,
  Severity,
} from "../sui/types"

// ─── Signal Detection Engine ───

export function detectSignals(data: MarketData): IntegritySignal[] {
  const signals: IntegritySignal[] = []
  const now = Date.now()

  // 1. Trade surge near expiry
  signals.push(...detectTradeSurge(data, now))

  // 2. Price jump
  signals.push(...detectPriceJump(data))

  // 3. Concentrated position
  signals.push(...detectConcentratedPosition(data))

  // 4. Oracle stale
  signals.push(...detectOracleStale(data, now))

  // 5. Vault risk change
  signals.push(...detectVaultRisk(data))

  return signals.sort((a, b) => b.timestampMs - a.timestampMs)
}

export function calculateScore(signals: IntegritySignal[]): IntegrityScore {
  const scoreByType: Record<SignalType, number> = {
    tradeSurge: 100,
    priceJump: 100,
    concentratedPosition: 100,
    oracleStale: 100,
    vaultRisk: 100,
  }

  const countByType: Record<SignalType, number> = {
    tradeSurge: 0,
    priceJump: 0,
    concentratedPosition: 0,
    oracleStale: 0,
    vaultRisk: 0,
  }

  signalLoop: for (const signal of signals) {
    countByType[signal.type]++

    // Score deduction based on severity
    const deduction = signal.severity === "critical" ? 40
      : signal.severity === "high" ? 25
      : signal.severity === "medium" ? 15
      : 5

    scoreByType[signal.type] = Math.max(0, scoreByType[signal.type] - deduction)
  }

  const scores = Object.values(scoreByType)
  const overall = Math.round(
    scores.reduce((a, b) => a + b, 0) / scores.length
  )

  return {
    overall,
    tradeSurge: scoreByType.tradeSurge,
    priceJump: scoreByType.priceJump,
    concentratedPosition: scoreByType.concentratedPosition,
    oracleStale: scoreByType.oracleStale,
    vaultRisk: scoreByType.vaultRisk,
  }
}

// ─── Individual Signal Detectors ───

function detectTradeSurge(data: MarketData, now: number): IntegritySignal[] {
  const signals: IntegritySignal[] = []
  const msToExpiry = data.market.expiryTimestampMs - now
  const daysToExpiry = msToExpiry / 86400_000

  if (daysToExpiry > 7 || daysToExpiry < 0) return signals

  // Look at trade volume in recent days
  const recentCutoff = now - 7 * 86400_000
  const recentTrades = data.trades.filter((t) => t.timestampMs >= recentCutoff)
  const olderTrades = data.trades.filter((t) => t.timestampMs < recentCutoff)

  if (olderTrades.length === 0) return signals

  const avgOldVolume =
    olderTrades.reduce((s, t) => s + t.size, 0) / olderTrades.length
  const avgRecentVolume =
    recentTrades.reduce((s, t) => s + t.size, 0) / recentTrades.length

  if (recentTrades.length > olderTrades.length * 2 && avgRecentVolume > avgOldVolume * 1.5) {
    const severity: Severity =
      avgRecentVolume > avgOldVolume * 3
        ? "critical"
        : avgRecentVolume > avgOldVolume * 2
          ? "high"
          : "medium"

    signals.push({
      id: `sig-ts-${Date.now()}`,
      type: "tradeSurge",
      severity,
      title: "Trading Volume Surge Near Expiry",
      description: `Trade volume is ${Math.round(avgRecentVolume / avgOldVolume * 100)}% above the average in the 7-day window before expiry. This may indicate informed trading or market manipulation.`,
      timestampMs: now,
      marketId: data.market.id,
      details: {
        recentTradeCount: recentTrades.length,
        olderTradeCount: olderTrades.length,
        avgRecentVolume: Math.round(avgRecentVolume),
        avgOldVolume: Math.round(avgOldVolume),
        daysToExpiry: Math.round(daysToExpiry),
      },
    })
  }

  return signals
}

function detectPriceJump(data: MarketData): IntegritySignal[] {
  const signals: IntegritySignal[] = []
  const sorted = [...data.oracleHistory].sort(
    (a, b) => a.timestampMs - b.timestampMs
  )

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]
    const curr = sorted[i]
    const change = Math.abs(curr.price - prev.price) / prev.price

    if (change > 0.08) {
      const severity: Severity =
        change > 0.2 ? "critical" : change > 0.15 ? "high" : "medium"

      signals.push({
        id: `sig-pj-${curr.timestampMs}`,
        type: "priceJump",
        severity,
        title: "Oracle Price Jump Detected",
        description: `Price moved ${(change * 100).toFixed(1)}% in a single oracle update. This may indicate oracle manipulation or data feed error.`,
        timestampMs: curr.timestampMs,
        marketId: data.market.id,
        details: {
          previousPrice: prev.price,
          currentPrice: curr.price,
          changePercent: +(change * 100).toFixed(1),
          source: curr.source,
        },
      })
    }
  }

  return signals
}

function detectConcentratedPosition(data: MarketData): IntegritySignal[] {
  const signals: IntegritySignal[] = []
  const totalSize = data.positions.reduce((s, p) => s + p.size, 0)

  for (const pos of data.positions) {
    const concentration = pos.size / totalSize
    if (concentration > 0.35) {
      const severity: Severity =
        concentration > 0.6 ? "critical" : concentration > 0.45 ? "high" : "medium"

      signals.push({
        id: `sig-cp-${pos.owner}-${pos.timestampMs}`,
        type: "concentratedPosition",
        severity,
        title: "Concentrated Position Alert",
        description: `Address ${pos.owner} holds ${(concentration * 100).toFixed(0)}% of total market positions. High concentration increases manipulation risk.`,
        timestampMs: pos.timestampMs,
        marketId: data.market.id,
        details: {
          owner: pos.owner,
          positionSize: pos.size,
          totalSize,
          concentrationPercent: +(concentration * 100).toFixed(1),
          entryPrice: pos.entryPrice,
        },
      })
    }
  }

  return signals
}

function detectOracleStale(data: MarketData, _now: number): IntegritySignal[] {
  const signals: IntegritySignal[] = []
  const sorted = [...data.oracleHistory].sort(
    (a, b) => a.timestampMs - b.timestampMs
  )

  for (const snap of sorted) {
    const updateDelay = snap.timestampMs - snap.lastUpdatedMs
    const delayHours = updateDelay / 3600_000

    if (delayHours > 6) {
      const severity: Severity =
        delayHours > 48 ? "critical" : delayHours > 24 ? "high" : "medium"

      signals.push({
        id: `sig-os-${snap.timestampMs}`,
        type: "oracleStale",
        severity,
        title: "Oracle Update Delay",
        description: `Oracle price was stale for ${Math.round(delayHours)} hours. Stale oracle data can lead to incorrect market settlements.`,
        timestampMs: snap.timestampMs,
        marketId: data.market.id,
        details: {
          delayHours: Math.round(delayHours),
          lastUpdateMs: snap.lastUpdatedMs,
          price: snap.price,
          source: snap.source,
        },
      })
    }
  }

  return signals
}

function detectVaultRisk(data: MarketData): IntegritySignal[] {
  const signals: IntegritySignal[] = []

  if (data.vault.riskScore > 60) {
    const severity: Severity =
      data.vault.riskScore > 80 ? "critical" : data.vault.riskScore > 70 ? "high" : "medium"

    signals.push({
      id: `sig-vr-${data.vault.timestampMs}`,
      type: "vaultRisk",
      severity,
      title: "Elevated Vault Risk Score",
      description: `Vault risk score is ${data.vault.riskScore}/100 with ${(data.vault.utilizationRate * 100).toFixed(0)}% utilization. High vault risk may indicate liquidity stress.`,
      timestampMs: data.vault.timestampMs,
      marketId: data.market.id,
      details: {
        riskScore: data.vault.riskScore,
        utilizationRate: +(data.vault.utilizationRate * 100).toFixed(0),
        totalLocked: data.vault.totalLocked,
      },
    })
  }

  return signals
}
