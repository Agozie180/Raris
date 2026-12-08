# Raris

[![Live demo on Onyx](https://img.shields.io/badge/Live%20demo-Onyx-2563eb)](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu)
[![Gno lint and tests](https://github.com/Agozie180/Raris/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/Agozie180/Raris/actions/workflows/verify.yml)
[![Gno v1.8.1](https://img.shields.io/badge/Gno-v1.8.1-0e7490)](https://github.com/gnolang/gno/releases/tag/v1.8.1)
[![MIT License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

[Judge guide](judge.md)

Raris is an on-chain treasury for Gno.land. It buys strategy research within a budget, records the evidence behind each decision, and settles buy and sell limit orders under wallet-defined policies.

Raris v2 is live on Onyx. The original deployment still serves its demo-market history. [Raris v2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) · [Original deployment](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris)

The initial v2 walkthrough paid for four reports, bought 0.1 tUSD for 0.100553 wGNOT, and sold 0.1 tUSD for 0.099651 wGNOT. [Research run](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/1) · [Buy](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/2) · [Sell](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/3)

## Gnome Tavern Hackathon

Raris is built for the Gnome Tavern Hackathon on Gno.land’s Onyx testnet (`onyx-1`). It gives a treasury owner a way to delegate research and buy order placement, cap how much the delegate can spend, and trace a completed buy back to the reports and recommendation that authorized it. [Gnome Tavern Hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail)

## Web dashboard

From the repository root, start the dashboard and open it in your browser. It reads treasury balances, research decisions, markets, and settlements directly from Onyx. Use the address menu to view a different treasury. [Local dashboard](http://127.0.0.1:4173/)

```sh
python -m http.server 4173 --bind 127.0.0.1 --directory web
```

Open a research run to download its record or receipts. An open delegated buy can be approved with the owner's Adena wallet. Publishers can use their own Onyx wallet to publish GnoSwap liquidity reports. [Publisher and dashboard guide](docs/treasury-tools.md)

## Onyx demo

In research run 2, a delegate screened two candidates on a 50,000 ugnot budget. The higher-risk candidate failed its screen, and tUSD passed a full review. The owner approved the delegate's buy, which filled on GnoSwap at 0.100554 wGNOT for 0.1 tUSD. [Research run 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2) · [Filled buy 4](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/4) · [Delegated walkthrough](docs/onyx-delegated-run.md)

Research run 1 spent 40,000 of its 50,000 ugnot budget. The run page shows the recommendation, the pool balances at review time, and all four paid evidence receipts.

[![Onyx research run showing the tUSD recommendation and four paid evidence receipts](docs/images/onyx-research-run.png)](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/1)

Limit order 2 bought 100,000 tUSD base units for 100,553 wrapped base units, within its ceiling of 110,000. The order page records the research run ID beside the fill.

[![Filled GnoSwap buy showing the 110000 wrapped base unit limit and 100553 actual cost](docs/images/onyx-buy-order.png)](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/2)

## Research and execution

Raris screens candidates before paying for deeper evidence and stores each purchase, rejection, and recommendation in a Gno realm. The treasury owner can delegate research and buy orders, choose eligible strategies, pin evidence publishers, require approval above a threshold, and pause execution.

Research reports carry a publisher, revision, score, price, and expiry. A run pays the publisher in native GNOT and checks the full price of the required liquidity and due diligence reports before buying either. If evidence is insufficient or a policy threshold fails, the run can abstain. A replaced, expired, or newly disallowed report invalidates a recommendation for execution. Reports and receipts are public, and publisher scores are attestations.

Raris supports two venues.

| Venue | Funding | Order limit | Settlement |
| --- | --- | --- | --- |
| GnoSwap | Wrapped GNOT approved and transferred into the treasury | Total wrapped GNOT for a fixed quantity of token base units | An exact-output buy or exact-input sell against the registered pool |
| Demo market | Native GNOT | ugnot per strategy unit | Operator quotes and an on-chain redemption reserve |

The cumulative allocation cap applies per strategy. The UTC daily cap covers both research payments and buys. The per-run cap covers evidence purchases. GnoSwap buys also check the remaining daily and allocation limits, the wrapped balance, any applicable owner approval, and the actual amount received. Sells return the proceeds to the treasury. Any wallet can submit a fill transaction, and each order settles at most once.

### What we plan to build next

- Add independently operated evidence publishers. Treasury owners can already pin a publisher per strategy and report type with `SetEvidencePublisher`.
- Add wallet actions and report downloads to the treasury interface so owners can review, approve, and audit orders from one page.

## Test

Run with Gno v1.8.1 on Linux or WSL.

```sh
cd realm
gno mod download -remote-overrides gno.land=https://rpc.onyx.testnets.gno.land
gno lint .
gno test -v .
```

Set `GNOROOT` to a matching Gno source tree if the binary cannot locate its standard library. Tests cover research payments, abstention, publisher and revision checks, shared spending limits, delegated approval, quote expiry, order replay, and withdrawals.

The budget tests cover a run that skips later screens to keep one review funded and a run that completes a cheaper review after screening more candidates. The settlement test also checks JSON records for recommendations, abstentions, open orders, and fills.

## Deploy on Onyx

Use a funded Onyx key. Run the following from the repository root. Set `OWNER` to the address of `KEY`.

```sh
export RPC=https://rpc.onyx.testnets.gno.land
export KEY=raris
export OWNER=g1_your_onyx_address
export REALM="gno.land/r/$OWNER/raris/v2"
STAGE="$(mktemp -d)"
for file in realm/*.gno; do
  case "$file" in *_test.gno) continue ;; esac
  cp "$file" "$STAGE/"
done
printf 'module = "%s"\ngno = "0.9"\n' "$REALM" > "$STAGE/gnomod.toml"

gnokey maketx addpkg -remote "$RPC" -chainid onyx-1 -broadcast \
  -gas-fee 3000000ugnot -gas-wanted 120000000 -max-deposit 20000000ugnot \
  -pkgpath "$REALM" -pkgdir "$STAGE" "$KEY"
gnokey query -remote "$RPC" -data "$REALM" vm/qpkgmeta_json
```

Wait for the package status to become `live` before calling the realm. [Onyx network](https://docs.gno.land/resources/gnoland-networks) · [Testnet faucet](https://faucet.gno.land) · [Gnokey guide](https://docs.gno.land/users/interact-with-gnokey)

Choose an unused package path when deploying the current source under an address that already has `/raris/v2`.

## Run a GnoSwap order

These commands use the Onyx wGNOT/tUSD pool for an example. In this walkthrough the deployment wallet also publishes four demonstration reports. Use your own unused strategy ID on a shared deployment. One GNOT or wGNOT equals 1,000,000 base units, and this tUSD has six decimals.

```sh
WRAPPER=gno.land/r/gnoland/wugnot
TOKEN=gno.land/r/g14czcnuxrsl9erkuwzh406rc73629rg7swqymqs/tusd.tUSD
STRATEGY=tusd-pool
TREASURY_ADDRESS="$(gnokey query -remote "$RPC" -data "$REALM.TreasuryAddress()" vm/qeval | grep -oE 'g1[a-z0-9]{38}')"

call() {
  local package="$1" fn="$2" send="$3"
  shift 3
  local args=()
  for value do args+=(-args "$value"); done
  if [ -n "$send" ]; then args+=(-send "$send"); fi
  gnokey maketx call -remote "$RPC" -chainid onyx-1 -broadcast \
    -gas-fee 500000ugnot -gas-wanted 300000000 -max-deposit 20000000ugnot \
    -pkgpath "$package" -func "$fn" "${args[@]}" "$KEY"
}

call "$REALM" Open '' 2000000 3000000 100000 500000 50 75
call "$REALM" Deposit 500000ugnot
call "$WRAPPER" Deposit 1000000ugnot
call "$WRAPPER" Approve '' "$TREASURY_ADDRESS" 1000000
call "$REALM" DepositWrapped '' 1000000

call "$REALM" RegisterSwapStrategy '' "$STRATEGY" 'tUSD on GnoSwap' 0 "$TOKEN" 3000
call "$REALM" Allow '' "$STRATEGY" true
for kind in market risk liquidity diligence; do
  call "$REALM" SetProvider '' "$STRATEGY" "$kind" "$OWNER"
  score=90
  if [ "$kind" = risk ]; then score=15; fi
  call "$REALM" PublishEvidence '' "$STRATEGY" "$kind" 10000 "$score" 3600 'Onyx demonstration report'
done
call "$REALM" RunResearch '' "$OWNER" "$STRATEGY" 50000
```

Use the run ID returned by `RunResearch`. Preview the exchange amounts and choose total limits for the fixed order size. These examples buy and sell 100,000 tUSD base units.

```sh
gnokey query -remote "$RPC" -data "$REALM.SwapQuote(\"$STRATEGY\",\"buy\",100000)" vm/qeval
call "$REALM" PlaceBuy '' "$OWNER" "$RUN_ID" 100000 110000 1800
call "$REALM" FillOrder '' "$BUY_ID"

gnokey query -remote "$RPC" -data "$REALM.SwapQuote(\"$STRATEGY\",\"sell\",100000)" vm/qeval
call "$REALM" PlaceSell '' "$STRATEGY" 100000 90000 1800
call "$REALM" FillOrder '' "$SELL_ID"
```

Use the order IDs returned by the placement transactions. The order page records the exact settled amounts. Append `:treasury/$OWNER`, `:run/$RUN_ID`, or `:order/$BUY_ID` to the realm URL to inspect activity. Evidence receipts are available as CSV.

```sh
gnokey query -remote "$RPC" -data "$REALM.ReceiptCSV($RUN_ID)" vm/qeval
```

### Export decisions and settlements

Deploy the current source to use the JSON queries. The screenshots above show the existing Onyx v2 deployment.

```sh
gnokey query -remote "$RPC" -data "$REALM.RunJSON($RUN_ID)" vm/qeval
gnokey query -remote "$RPC" -data "$REALM.OrderJSON($BUY_ID)" vm/qeval
```

`RunJSON` includes the recommendation or abstention, budget and spend in ugnot, candidate assessments, pool snapshots when checked, and paid report revisions. `OrderJSON` includes the venue, side, expiry, limit and its unit, approval, and the linked research run for a buy. Filled orders include the settled amount, currency unit, and executor. Integer values are decimal strings so consumers can retain full precision. An unknown ID returns `null`.

The project is distributed under the [MIT license](LICENSE).
