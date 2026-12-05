# Raris

Raris is a Gno treasury that buys priced strategy evidence, records the reasoning behind a recommendation, and settles qualifying limit orders. The project uses an original implementation in one Gno realm.

Raris is live on `onyx-1`. [Open Raris](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris)

## What runs on-chain

- Each wallet can fund a treasury with native GNOT, delegate research and buy orders, allowlist strategies, pause execution, and withdraw uncommitted balance.
- Research screens up to eight strategies, then buys liquidity, due diligence and market reports within the budget. The contract pays each evidence publisher in ugnot and records what it bought. A deterministic scorer recommends a strategy or abstains.
- The allocation cap limits cumulative gross buys for each strategy. A sell returns funds to the treasury but leaves cumulative purchases and daily spend recorded. The UTC daily cap covers research and purchases. Every run also has a separate on-chain spending cap.
- A buy fills at the ask if it is at or below the limit. A sell fills at the bid if it is at or above the limit. A wallet submits the fill transaction. The realm checks the current quote, expiry, authorization and balances again before settling. Successful fills are final and cannot be repeated.
- The realm renders the market, treasury activity, and transaction details. Evidence receipts are also queryable as CSV.

The strategy markets use operator-published quotes for internal test units. A buy credits units and sends ugnot from treasury accounting to that market's reserve. A sell retires units and pays ugnot from the reserve. Quote updates and reports are signed transactions, and the demo uses seeded test data. Reports and receipts are public on-chain. Published quotes can move before execution, so an order's price limit applies to the quote at the moment of fill.

## Test

Run from the repository root with the Gno CLI.

```sh
cd realm
gno test -v .
```

Set `GNOROOT=/path/to/gno` if the Gno binary needs help finding its standard library. Tests cover real banker transfers inside the Gno VM, strategy selection and abstention, allocation and research limits, daily and quote boundaries, owner approval, pause, buy and sell price limits, cancellation and duplicate settlement.

## Deploy to Onyx

Use `gnokey`, a funded Onyx key, and the key's address namespace. The checked-in module path is for local tests. The commands below stage just the production modules and update the module path before uploading.

```sh
export GNOKEY=gnokey
export RPC=https://rpc.onyx.testnets.gno.land
export KEY=raris
export OWNER=g1_your_onyx_address
export REALM="gno.land/r/$OWNER/raris"
export STAGE="$(mktemp -d)"
cp realm/treasury.gno realm/market.gno realm/research.gno realm/orders.gno realm/render.gno "$STAGE/"
printf 'module = "%s"\ngno = "0.9"\n' "$REALM" > "$STAGE/gnomod.toml"

"$GNOKEY" maketx addpkg -remote "$RPC" -chainid onyx-1 -broadcast \
  -gas-fee 10000000ugnot -gas-wanted 65000000 -max-deposit 20000000ugnot \
  -pkgpath "$REALM" -pkgdir "$STAGE" "$KEY"
```

Check the transaction result after uploading. Onyx initially parks new packages for its approval service. The realm opens at `https://onyx.testnets.gno.land/r/$OWNER/raris` once active. [Onyx network](https://docs.gno.land/resources/gnoland-networks) · [Onyx faucet](https://faucet.gno.land) · [Gnokey guide](https://docs.gno.land/users/interact-with-gnokey)

## Demo after activation

The examples use one wallet to seed and operate a test market, then use its treasury to buy and sell. They require about 10 GNOT in test reserves plus transaction fees. Every number passed to a method is an integer. One GNOT equals 1,000,000 ugnot.

```sh
call() {
  local fn="$1"
  local amount="$2"
  shift 2
  local args=()
  for item in "$@"; do args+=(-args "$item"); done
  if [ -n "$amount" ]; then args+=(-send "$amount"); fi
  "$GNOKEY" maketx call -remote "$RPC" -chainid onyx-1 -broadcast \
    -gas-fee 1000000ugnot -gas-wanted 20000000 -max-deposit 20000000ugnot -pkgpath "$REALM" -func "$fn" "${args[@]}" "$KEY"
}

call Open '' 2000000 4000000 100000 500000 50 75
call Deposit 5000000ugnot
call RegisterStrategy 5000000ugnot orchard 'Orchard demo strategy' 600
call Allow '' orchard true
for kind in market risk liquidity diligence; do
  call SetProvider '' orchard "$kind" "$OWNER"
  score=90
  if [ "$kind" = risk ]; then score=15; fi
  call PublishEvidence '' orchard "$kind" 10000 "$score" 3600 'Demo publisher evidence'
done
call PublishQuote '' orchard 90000 110000
call RunResearch '' "$OWNER" orchard 50000
```

Read the run ID from the transaction result. Place a buy at a limit of 100,000 ugnot per unit. The initial 110,000 ask leaves it open. Update the quote and fill at 99,000 ugnot per unit, then place and fill a sell for one unit.

```sh
call PlaceBuy '' "$OWNER" "$RUN_ID" 2 100000 1800
call PublishQuote '' orchard 93000 99000
call FillOrder '' "$BUY_ID"
call PlaceSell '' orchard 1 95000 1800
call PublishQuote '' orchard 97000 102000
call FillOrder '' "$SELL_ID"
```

Use the order IDs returned by the corresponding place transactions for `BUY_ID` and `SELL_ID`. Append `:treasury/$OWNER`, `:run/$RUN_ID`, or `:order/$BUY_ID` to the realm URL for the activity views. Add `$help` to the realm URL to see callable functions.

Query a run's evidence receipts with `gnokey`.

```sh
"$GNOKEY" query -remote "$RPC" -data "$REALM.ReceiptCSV($RUN_ID)" vm/qeval
```
