/// Prediction Market Integrity Monitor — Move Contract
///
/// Anchors integrity reports on-chain by linking Walrus blob IDs to market IDs.
/// Provides an immutable, verifiable trail of market integrity assessments.
#[allow(lint(public_entry))]
module integrity_monitor::integrity_monitor;

use sui::clock::Clock;
use sui::object::{Self, UID};
use sui::table::{Self, Table};
use sui::transfer;
use sui::tx_context::{Self, TxContext};

// ─── Errors ───

const EReportNotFound: u64 = 2;
const EInvalidBlobId: u64 = 3;

// ─── Admin Cap ───

/// Capability granting admin authority to manage the report registry.
public struct AdminCap has key, store {
    id: UID,
}

// ─── Report Registry ───

/// Central registry anchoring integrity report blob IDs to market IDs.
public struct ReportRegistry has key, store {
    id: UID,
    /// market_id -> WalrusBlobEvidence
    reports: Table<vector<u8>, WalrusBlobEvidence>,
    /// Count of reports in the registry
    report_count: u64,
}

/// On-chain evidence linking a market to a Walrus-stored integrity report.
public struct WalrusBlobEvidence has copy, drop, store {
    /// Walrus blob ID referencing the integrity report
    blob_id: vector<u8>,
    /// Epoch when the report was anchored
    anchored_epoch: u64,
    /// Total integrity signals detected in the report
    signal_count: u64,
    /// Overall integrity score (0-100)
    integrity_score: u8,
}

// ─── Events ───

/// Emitted when a new integrity report is anchored on-chain.
public struct ReportAnchored has copy, drop {
    market_id: vector<u8>,
    blob_id: vector<u8>,
    signal_count: u64,
    integrity_score: u8,
    anchored_epoch: u64,
}

/// Emitted when a report is verified.
public struct ReportVerified has copy, drop {
    market_id: vector<u8>,
    blob_id: vector<u8>,
    verifier: address,
}

// ─── Public Functions ───

/// Initialize the registry. Called once during package publish.
fun init(ctx: &mut TxContext) {
    let admin_cap = AdminCap { id: object::new(ctx) };
    transfer::transfer(admin_cap, tx_context::sender(ctx));

    let registry = ReportRegistry {
        id: object::new(ctx),
        reports: table::new(ctx),
        report_count: 0,
    };
    transfer::share_object(registry);
}

/// Anchor a Walrus blob ID as integrity evidence for a market.
/// Only callable by the AdminCap holder.
public fun anchor_report(
    cap: &AdminCap,
    registry: &mut ReportRegistry,
    market_id: vector<u8>,
    blob_id: vector<u8>,
    signal_count: u64,
    integrity_score: u8,
    _clock: &Clock,
    ctx: &TxContext,
) {
    let _ = cap; // access control: AdminCap holder only

    // Validate blob_id is not empty
    assert!(blob_id.length() > 0, EInvalidBlobId);

    let evidence = WalrusBlobEvidence {
        blob_id,
        anchored_epoch: tx_context::epoch(ctx),
        signal_count,
        integrity_score,
    };

    table::add(&mut registry.reports, market_id, evidence);
    registry.report_count = registry.report_count + 1;
}

/// Verify that a report exists for a market.
/// Any user can call this to check on-chain evidence.
public fun verify_report(
    registry: &ReportRegistry,
    market_id: vector<u8>,
    blob_id: vector<u8>,
    ctx: &TxContext,
) {
    let evidence = table::borrow(&registry.reports, market_id);
    assert!(evidence.blob_id == blob_id, EReportNotFound);

    sui::event::emit(ReportVerified {
        market_id,
        blob_id,
        verifier: tx_context::sender(ctx),
    });
}

// ─── Read Functions ───

/// Get the evidence blob ID for a market.
public fun get_evidence(
    registry: &ReportRegistry,
    market_id: vector<u8>,
): WalrusBlobEvidence {
    let evidence = table::borrow(&registry.reports, market_id);
    *evidence
}

/// Get the total number of anchored reports.
public fun report_count(registry: &ReportRegistry): u64 {
    registry.report_count
}

// ─── Field Getters ───

/// Get the signal count from evidence.
public fun signal_count(evidence: &WalrusBlobEvidence): u64 {
    evidence.signal_count
}

/// Get the integrity score from evidence.
public fun integrity_score(evidence: &WalrusBlobEvidence): u8 {
    evidence.integrity_score
}

/// Get the blob ID from evidence.
public fun blob_id(evidence: &WalrusBlobEvidence): &vector<u8> {
    &evidence.blob_id
}

/// Get the anchored epoch from evidence.
public fun anchored_epoch(evidence: &WalrusBlobEvidence): u64 {
    evidence.anchored_epoch
}

// ─── Test Helpers ───

#[test_only]
/// Create an AdminCap for testing.
public fun create_admin_cap_for_testing(ctx: &mut TxContext): AdminCap {
    AdminCap { id: object::new(ctx) }
}

#[test_only]
/// Create a ReportRegistry for testing.
public fun create_registry_for_testing(ctx: &mut TxContext): ReportRegistry {
    ReportRegistry {
        id: object::new(ctx),
        reports: table::new(ctx),
        report_count: 0,
    }
}
