import type { IntegrityReport } from "../sui/types"

// Walrus testnet endpoints — confirmed working from TradeTrace project
const WALRUS_PUBLISHER = "https://publisher.walrus-testnet.walrus.space/v1/blobs"
const WALRUS_AGGREGATOR = "https://aggregator.walrus-testnet.walrus.space"

// ponytail: localStorage cache so report is never lost when Walrus is unreachable
const CACHE_KEY = "pmi_walrus_fallback"

function cacheReportLocally(report: IntegrityReport): void {
  try {
    const existing = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]")
    existing.unshift({ id: report.id, marketName: report.marketName, ts: report.generatedAtMs, report })
    localStorage.setItem(CACHE_KEY, JSON.stringify(existing.slice(0, 50)))
  } catch { /* quota exceeded → silently skip */ }
}

export async function uploadReportToWalrus(
  report: IntegrityReport
): Promise<{ blobId: string; url: string } | { error: string }> {
  try {
    const response = await fetch(WALRUS_PUBLISHER, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report, null, 2),
    })

    if (!response.ok) {
      const text = await response.text()
      return { error: `Walrus upload failed: ${response.status} – ${text}` }
    }

    // Walrus v2 returns { newlyCreated: { blobObject: { id } } }
    // Walrus v1 returns { blobId: "..." }
    const result = (await response.json()) as Record<string, unknown>
    const blobId =
      (result as { newlyCreated?: { blobObject?: { id?: string } } }).newlyCreated?.blobObject?.id
      ?? (result as { blobId?: string }).blobId

    if (!blobId || typeof blobId !== "string") {
      // cache locally as fallback
      cacheReportLocally(report)
      return { error: "Walrus returned success but no blobId" }
    }

    return {
      blobId,
      url: `${WALRUS_AGGREGATOR}/v1/blobs/${encodeURIComponent(blobId)}`,
    }
  } catch (err) {
    cacheReportLocally(report)
    return {
      error: `Network error: ${err instanceof Error ? err.message : String(err)}`,
    }
  }
}

export async function verifyWalrusBlob(blobId: string): Promise<boolean> {
  try {
    const resp = await fetch(
      `${WALRUS_AGGREGATOR}/v1/blobs/${encodeURIComponent(blobId)}`,
      { method: "HEAD" }
    )
    return resp.ok
  } catch {
    return false
  }
}

/** Retrieve locally-cached reports (up to 50). */
export function getCachedReports(): IntegrityReport[] {
  try {
    return (JSON.parse(localStorage.getItem(CACHE_KEY) || "[]") as { report: IntegrityReport }[]).map(e => e.report)
  } catch { return [] }
}

/**
 * Generate a complete integrity report and optionally upload to Walrus.
 * If Walrus upload fails, returns the report without Walrus fields set.
 */
export async function generateAndUploadReport(
  report: IntegrityReport
): Promise<IntegrityReport> {
  const result = await uploadReportToWalrus(report)

  if ("error" in result) {
    console.warn("Walrus upload skipped:", result.error)
    return report
  }

  return {
    ...report,
    walrusBlobId: result.blobId,
    walrusUrl: result.url,
  }
}
