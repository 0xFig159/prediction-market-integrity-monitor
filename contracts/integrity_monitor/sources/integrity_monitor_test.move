#[test_only]
module integrity_monitor::integrity_monitor_test;

use sui::clock;
use sui::transfer;
use sui::tx_context::TxContext;
use integrity_monitor::integrity_monitor::{
    Self as im, AdminCap, ReportRegistry, WalrusBlobEvidence, EInvalidBlobId,
};

#[test]
fun test_anchor_and_verify() {
    let ctx = &mut tx_context::dummy();
    let clock = clock::create_for_testing(ctx);

    let admin_cap = im::create_admin_cap_for_testing(ctx);
    let mut registry = im::create_registry_for_testing(ctx);

    let market_id: vector<u8> = b"market_sui_usdc_1";
    let blob_id: vector<u8> = b"test_blob_id_12345";

    im::anchor_report(
        &admin_cap,
        &mut registry,
        market_id,
        blob_id,
        5,   // signal_count
        72,  // integrity_score
        &clock,
        ctx,
    );

    assert!(im::report_count(&registry) == 1, 0);

    let evidence = im::get_evidence(&registry, b"market_sui_usdc_1");
    assert!(im::signal_count(&evidence) == 5, 1);
    assert!(im::integrity_score(&evidence) == 72, 2);

    // Cleanup non-drop objects
    clock::share_for_testing(clock);
    transfer::public_transfer(admin_cap, @0x0);
    transfer::public_transfer(registry, @0x0);
}

#[test]
#[expected_failure(abort_code = EInvalidBlobId)]
fun test_empty_blob_id_rejected() {
    let ctx = &mut tx_context::dummy();
    let clock = clock::create_for_testing(ctx);

    let admin_cap = im::create_admin_cap_for_testing(ctx);
    let mut registry = im::create_registry_for_testing(ctx);

    im::anchor_report(
        &admin_cap,
        &mut registry,
        b"market_1",
        b"", // empty blob ID should fail
        3,
        80,
        &clock,
        ctx,
    );

    // Unreachable cleanup (required by Move 2024 for non-drop objects)
    clock::share_for_testing(clock);
    transfer::public_transfer(admin_cap, @0x0);
    transfer::public_transfer(registry, @0x0);
}
