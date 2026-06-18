/** DeepBook Predict Market info */
export interface PredictMarket {
  id: string
  name: string
  description: string
  oracleId: string
  expiryTimestampMs: number
  createdAtMs: number
  resolution?: string
  status: "active" | "resolved" | "expired"
}

/** Trade event from DeepBook Predict */
export interface TradeEvent {
  txDigest: string
  timestampMs: number
  sender: string
  size: number
  price: number
  side: "buy" | "sell"
  marketId: string
}

/** Oracle state snapshot */
export interface OracleSnapshot {
  timestampMs: number
  price: number
  lastUpdatedMs: number
  source: string
  marketId: string
}

/** Vault summary */
export interface VaultSummary {
  totalLocked: number
  riskScore: number
  utilizationRate: number
  timestampMs: number
  marketId: string
}

/** Position info */
export interface PositionInfo {
  owner: string
  marketId: string
  size: number
  entryPrice: number
  timestampMs: number
}

// ─── Signal Types ───

export type SignalType =
  | "tradeSurge"
  | "priceJump"
  | "concentratedPosition"
  | "oracleStale"
  | "vaultRisk"

export type Severity = "low" | "medium" | "high" | "critical"

export interface IntegritySignal {
  id: string
  type: SignalType
  severity: Severity
  title: string
  description: string
  timestampMs: number
  marketId: string
  details: Record<string, unknown>
}

export interface IntegrityScore {
  overall: number // 0-100
  tradeSurge: number
  priceJump: number
  concentratedPosition: number
  oracleStale: number
  vaultRisk: number
}

export interface IntegrityReport {
  id: string
  marketId: string
  marketName: string
  generatedAtMs: number
  score: IntegrityScore
  signals: IntegritySignal[]
  summary: string
  walrusBlobId?: string
  walrusUrl?: string
}

// ─── Demo Data Types ───

export interface MarketData {
  market: PredictMarket
  trades: TradeEvent[]
  oracleHistory: OracleSnapshot[]
  vault: VaultSummary
  positions: PositionInfo[]
}
