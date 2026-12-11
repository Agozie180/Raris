# Evidence publishing, approvals, and downloads

The dashboard, Adena approval flow, and liquidity publisher in this guide use Onyx (`onyx-1`). For records created on mainnet (`gnoland-1`), query the mainnet realm through `https://rpc.gno.land` once its package is live. Its read-only exports include `ReceiptCSV`, `RunJSON`, and `OrderJSON`. [Mainnet realm](https://gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) · [Mainnet deployment and verification](../README.md#mainnet-deployment) · [JSON query examples](../README.md#export-decisions-and-settlements)

## Publish liquidity evidence

A publisher can run `scripts/publish-liquidity.py` with their own Onyx wallet. From the repository root, use Python 3 to preview the report. The preview reads the GnoSwap buy and sell quotes for the same trade size in a single Onyx query. The report records both quotes, the size in asset base units, and the Onyx observation time in Unix seconds. Its liquidity score starts at 100 and loses one point per 10 basis points of round-trip cost, rounded up and floored at zero.

```bash
python3 scripts/publish-liquidity.py tusd-pool --units 100000
```

The strategy operator designates the publisher for `liquidity`. On a shared deployment, use a dedicated GnoSwap strategy to demonstrate publishing separately. The owner can pin the same address for research in their treasury. Set `STRATEGY`, `PUBLISHER`, `OPERATOR_KEY`, and `OWNER_KEY` to the strategy ID, publisher address, and the respective funded Onyx key names. [Register a GnoSwap strategy](../README.md#run-a-gnoswap-order)

```bash
RPC=https://rpc.onyx.testnets.gno.land
REALM=gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2

gnokey maketx call -remote "$RPC" -chainid onyx-1 -broadcast \
  -gas-fee 500000ugnot -gas-wanted 30000000 -max-deposit 20000000ugnot \
  -pkgpath "$REALM" -func SetProvider \
  -args "$STRATEGY" -args liquidity -args "$PUBLISHER" "$OPERATOR_KEY"

gnokey maketx call -remote "$RPC" -chainid onyx-1 -broadcast \
  -gas-fee 500000ugnot -gas-wanted 30000000 -max-deposit 20000000ugnot \
  -pkgpath "$REALM" -func SetEvidencePublisher \
  -args "$STRATEGY" -args liquidity -args "$PUBLISHER" "$OWNER_KEY"
```

Set `PUBLISHER_KEY` to the designated publisher's key name in `gnokey` v1.8.1. Run with that key to simulate the transaction. Add `--publish` to broadcast a report. The example prices the report at 10,000 ugnot and expires it 900 seconds after publication. A fresh publication advances the current report's revision. The market page shows the current publisher, price, and revision, and a paid run records the report it used.

```bash
python3 scripts/publish-liquidity.py "$STRATEGY" --units 100000 --key "$PUBLISHER_KEY"
python3 scripts/publish-liquidity.py "$STRATEGY" --units 100000 --key "$PUBLISHER_KEY" --publish
```

## Approve a delegated buy

1. In Adena, enable Testnet Mode, select Onyx (`onyx-1`), and switch to the treasury owner's account. [Adena network guide](https://docs.adena.app/user-guide/sidebar-menu/settings/change-network)
2. Open the owner's treasury in the dashboard. Select an open delegated buy awaiting approval and click **Approve in Adena**.
3. Review the `ApproveOrder` call in Adena. Once it succeeds, the order dialog checks the Onyx record for owner approval. Any wallet can submit the separate fill when the order can settle.

## Download a record

Open a research run for **Download run JSON** or **Download receipts CSV**. Open an order for **Download order JSON**. Each JSON file includes the source URL and the fields read by the dashboard. The CSV is the realm's receipt export, including the report revisions and expiry times. [Example research run](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2) · [Example filled order](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/4)
