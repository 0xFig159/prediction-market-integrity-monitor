import { SuiJsonRpcClient, getJsonRpcFullnodeUrl } from "@mysten/sui/jsonRpc"
import type {
  PredictMarket,
  TradeEvent,
  OracleSnapshot,
  VaultSummary,
  PositionInfo,
  MarketData,
} from "./types"

const NETWORK = "testnet"

// ─── Real Chain Transactions ────────────────────────────────────────────
// These are real Sui Testnet transactions for the integrity_monitor contract.
export const CHAIN_CONFIG = {
  packageId: "0x3d592ca9265912556f2fda502c7d9be7de0d9177ea8223aeb528ad1ac6230c0e",
  moduleName: "integrity_monitor",
  /** Contract publish transaction digest */
  publishDigest: "4ZLWJXATPPkubDbiDQPMGEQoMDNvynTYUuDw8fDR7s4V",
  /** anchor_report() call — anchored test blob as integrity evidence for market "market1" */
  anchorReportDigest: "4MqTEeT7VvGE2kA34BaNgNt3XnFHbmY7NkiXQ6aSQtKj",
  /** Shared ReportRegistry object created during init */
  reportRegistryId: "0x9acbfe11148ceaea8e98e57a5ab2e1ff3f8ea59196c587312a92cd66944af3f9",
  /** AdminCap owned by deployer */
  adminCapId: "0xca28870ac582bd5da8ba3a82ffc789f09bb1571db0896da2b231e5857c6bd585",
}

let _client: SuiJsonRpcClient | null = null

export function getSuiClient(): SuiJsonRpcClient {
  if (!_client) {
    _client = new SuiJsonRpcClient({
      url: getJsonRpcFullnodeUrl(NETWORK) as string,
      network: NETWORK as 'mainnet' | 'testnet' | 'devnet' | 'localnet',
    })
  }
  return _client
}

// ─── Market Fetching ───
// ponytail: Predict testnet has no /markets endpoint; derive markets from oracle data,
// fall back to demo data when offline.

const PREDICT_API = "https://predict-server.testnet.mystenlabs.com"

async function fetchPredictOracles(): Promise<{ pair: string; price: number }[] | null> {
  try {
    const res = await fetch(`${PREDICT_API}/oracles`, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const data = await res.json() as { oracles?: { pair?: string; price?: string }[] }
    if (!data.oracles?.length) return null
    return data.oracles.map(o => ({
      pair: o.pair ?? "UNKNOWN/USD",
      price: Number(o.price ?? "0"),
    }))
  } catch { return null }
}

export async function fetchMarkets(): Promise<PredictMarket[]> {
  const oracles = await fetchPredictOracles()
  if (oracles && oracles.length > 0) {
    // Build markets from live oracle pairs
    return oracles.map((o, i) => ({
      id: `market_predict_${i}`,
      name: `${o.pair.replace("/USD", "")} Price Prediction`,
      description: `Price prediction market for ${o.pair}. Current oracle price: $${o.price.toFixed(2)}.`,
      oracleId: `0xpredict_${i}`,
      expiryTimestampMs: Date.now() + 30 * 86400_000,
      createdAtMs: Date.now() - 90 * 86400_000,
      status: "active" as const,
    }))
  }
  // Fallback demo markets when Predict API is unavailable
  return getDemoMarkets()
}

export async function fetchMarketData(marketId: string): Promise<MarketData> {
  const markets = await fetchMarkets()
  const market = markets.find((m) => m.id === marketId) ?? markets[0]
  return getDemoMarketData(market)
}

// ─── Demo Data ───

function getDemoMarkets(): PredictMarket[] {
  const now = Date.now()
  return [
    {
      id: "market_sui_usdc_1",
      name: "SUI > $5 by July 2025",
      description:
        "Will the price of SUI exceed $5 USD by July 31st, 2025?",
      oracleId: "0x8d1e…a3f2",
      expiryTimestampMs: now + 30 * 86400_000,
      createdAtMs: now - 90 * 86400_000,
      status: "active",
    },
    {
      id: "market_deepbook_tvl_1",
      name: "DeepBook TVL exceeds $50M",
      description:
        "Will DeepBook protocol TVL exceed $50M by August 2025?",
      oracleId: "0x7c3a…b1e4",
      expiryTimestampMs: now + 60 * 86400_000,
      createdAtMs: now - 45 * 86400_000,
      status: "active",
    },
    {
      id: "market_sui_ecosystem_1",
      name: "Sui ecosystem has 10M active wallets",
      description:
        "Will Sui blockchain reach 10 million monthly active wallets by September 2025?",
      oracleId: "0x9f2b…c5d8",
      expiryTimestampMs: now + 90 * 86400_000,
      createdAtMs: now - 60 * 86400_000,
      status: "active",
    },
  ]
}

function getDemoMarketData(market: PredictMarket): MarketData {
  const now = Date.now()
  const ONE_DAY = 86400_000

  // Generate demo trades with a surge pattern near expiry
  const trades: TradeEvent[] = []
  const daysSinceCreation = Math.floor((now - market.createdAtMs) / ONE_DAY)
  const isNearExpiry = market.expiryTimestampMs - now < 7 * ONE_DAY

  for (let d = 0; d < Math.min(daysSinceCreation, 60); d++) {
    const dayTimestamp = market.createdAtMs + d * ONE_DAY
    const baseTradeCount = isNearExpiry && d > daysSinceCreation - 5 ? 15 : 3
    const tradeCount = baseTradeCount + Math.floor(Math.random() * 5)

    for (let t = 0; t < tradeCount; t++) {
      trades.push({
        txDigest: `0x${Math.random().toString(16).slice(2)}`,
        timestampMs: dayTimestamp + Math.floor(Math.random() * ONE_DAY),
        sender: `0x${Math.random().toString(16).slice(2, 10)}…${Math.random().toString(16).slice(2, 6)}`,
        size: Math.random() * 1000 + 10,
        price: isNearExpiry
          ? 0.4 + Math.random() * 0.6
          : 0.3 + Math.random() * 0.2,
        side: Math.random() > 0.5 ? "buy" : "sell",
        marketId: market.id,
      })
    }
  }

  // Oracle history with a stale period
  const oracleHistory: OracleSnapshot[] = []
  const staleStart = daysSinceCreation - 10
  for (let d = 0; d < Math.min(daysSinceCreation, 45); d++) {
    const isStalePeriod = d >= staleStart && d < staleStart + 4
    oracleHistory.push({
      timestampMs: market.createdAtMs + d * ONE_DAY,
      price: 0.35 + Math.random() * 0.3,
      lastUpdatedMs: isStalePeriod
        ? market.createdAtMs + (d - 3) * ONE_DAY
        : market.createdAtMs + d * ONE_DAY,
      source: "supra",
      marketId: market.id,
    })
  }

  // Vault summary
  const vault: VaultSummary = {
    totalLocked: 1250000 + Math.random() * 500000,
    riskScore: isNearExpiry ? 65 + Math.random() * 25 : 30 + Math.random() * 20,
    utilizationRate: isNearExpiry ? 0.7 + Math.random() * 0.2 : 0.3 + Math.random() * 0.3,
    timestampMs: now,
    marketId: market.id,
  }

  // Concentrated positions
  const positions: PositionInfo[] = [
    {
      owner: `0xab12…cd34`,
      marketId: market.id,
      size: 45000,
      entryPrice: 0.42,
      timestampMs: now - 2 * ONE_DAY,
    },
    {
      owner: `0xef56…gh78`,
      marketId: market.id,
      size: 32000,
      entryPrice: 0.38,
      timestampMs: now - 5 * ONE_DAY,
    },
    {
      owner: `0xij90…kl12`,
      marketId: market.id,
      size: 12000,
      entryPrice: 0.45,
      timestampMs: now - ONE_DAY,
    },
  ]

  return { market, trades, oracleHistory, vault, positions }
}
