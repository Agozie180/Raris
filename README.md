# Raris

[![Live demo on Onyx](https://img.shields.io/badge/Live%20demo-Onyx-2563eb)](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu)
[![Gno lint and tests](https://github.com/Agozie180/Raris/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/Agozie180/Raris/actions/workflows/verify.yml)
[![Gno v1.8.1](https://img.shields.io/badge/Gno-v1.8.1-0e7490)](https://github.com/gnolang/gno/releases/tag/v1.8.1)
[![MIT License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

Raris is an on-chain treasury for Gno.land. It buys strategy research within a budget, records the evidence behind each decision, and settles buy and sell limit orders under wallet-defined policies.

**A treasury buy settles only while the recommendation, its paid evidence, and the owner's spending policy remain valid.**

| Start here | Open |
| --- | --- |
| Judge guide | [Run and verify Raris](judge.md) |
| Gno.land mainnet | [Realm, RPC, and activation status](#mainnet-deployment) |
| Live demo without a wallet | [Delegated treasury on Onyx](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu) |
| Inspect the decision and trade | [Research run 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2) · [Filled order 4](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/4) |
| Reproduce the demo | [Read-only verification](#verify-recorded-onyx-results) · [Three-wallet walkthrough](docs/onyx-delegated-run.md) · [Web dashboard](#web-dashboard) |
| Hackathon submission | [Update the existing DoraHacks entry](docs/gnome-tavern-submission.md#update-the-existing-dorahacks-buidl) · [90-second demo script](docs/gnome-tavern-submission.md#90-second-demo) |
| Tests | [Gno lint and tests](https://github.com/Agozie180/Raris/actions/workflows/verify.yml) |

Raris v2 is live on Onyx. The original Onyx realm serves the earlier demo-market history. [Onyx v2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) · [Original Onyx realm](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris)

The initial v2 walkthrough paid for four reports, bought 0.1 tUSD for 0.100553 wGNOT, and sold 0.1 tUSD for 0.099651 wGNOT. [Research run](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/1) · [Buy](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/2) · [Sell](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/3)

## Gnome Tavern Hackathon

Raris was built for the Gnome Tavern Hackathon. The recorded demo uses Onyx (`onyx-1`), where a treasury owner delegated research and buy order placement and traced the completed buy back to the reports and recommendation that authorized it. The hackathon requires the mainnet realm URL and package path in the existing DoraHacks entry. [Gnome Tavern Hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail) · [DoraHacks update](docs/gnome-tavern-submission.md#update-the-existing-dorahacks-buidl)

## Mainnet deployment

Raris v2 was uploaded on December 11, 2026 using the same deployment wallet and realm path as on Onyx.

| Field | Value |
| --- | --- |
| Chain ID | `gnoland-1` |
| RPC endpoint | `https://rpc.gno.land` |
| Realm path | `gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2` |
| Public realm | [Open on Gno.land](https://gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) |
| Deployer | `g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2` |
| Upload transaction | `CB846596CBF2FA10DDABD9F477CC88E921C9E6F27645541348E114682B6F757E` · [Block 2,210,388](https://rpc.gno.land/block?height=2210388) |
| Activation status | [Gno.land package approval service](https://gpas.gno.land/?path=gno.land%2Fr%2Fg1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2%2Fraris%2Fv2) |

Check for `"status":"live"` before querying the realm's render output. These checks need no wallet.

```sh
MAINNET_RPC=https://rpc.gno.land
MAINNET_REALM=gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2
gnokey query -remote "$MAINNET_RPC" -data "$MAINNET_REALM" vm/qpkgmeta_json
gnokey query -remote "$MAINNET_RPC" -data "$MAINNET_REALM:" vm/qrender
```

Mainnet starts with an empty strategy list. The recorded treasuries, research runs, fills, and dashboard walkthrough use Onyx. [Recorded Onyx results](#verify-recorded-onyx-results) · [Mainnet JSON queries](#export-decisions-and-settlements)

## Web dashboard

From the repository root, start the dashboard and open it in your browser. It reads treasury balances, research decisions, markets, and settlements directly from Onyx. Use the address menu to view a different Onyx treasury. [Local dashboard](http://127.0.0.1:4173/) · [Mainnet realm and queries](#mainnet-deployment)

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

## How a delegated buy settles

```mermaid
sequenceDiagram
    actor Owner
    actor Publisher
    actor Delegate
    participant Raris as Raris realm
    participant GnoSwap
    actor Executor
    Owner->>Raris: Fund the treasury, set policy, authorize the delegate
    Publisher->>Raris: Publish authorized reports with prices and expiry
    Delegate->>Raris: RunResearch with candidate IDs and a budget
    Raris->>Publisher: Pay for reports purchased
    alt A strategy meets the policy
        Raris-->>Delegate: Record the recommendation and paid receipts
        Delegate->>Raris: PlaceBuy with the run ID and a limit
        opt Fill requires explicit owner approval
            Owner->>Raris: ApproveOrder
        end
        Executor->>Raris: FillOrder
        Raris->>GnoSwap: Exact-output buy within the permitted cost
        Raris-->>Executor: Record the fill against the order and run
    else The run abstains
        Raris-->>Delegate: Record the candidate results and receipts
    end
```

| Rule | How to check it in this repository |
| --- | --- |
| Screening leaves room for a full review | `RunResearch` reserves budget once it finds an affordable review. The test exercises both preserving that reserve and finishing a cheaper review. [Research budget test](realm/treasury_test.gno#L165) |
| An order stays tied to current evidence | The realm checks the linked recommendation at placement and fill. The test changes the pinned publisher and the report revision to check both paths. [Buy validation](realm/orders.gno#L43) · [Settlement test](realm/treasury_test.gno#L24) |
| Owner approval lifts the delegate ceiling | An approved buy still uses the lowest of the order limit, wrapped balance, remaining daily budget, and strategy allocation. Research payments already count against the same daily budget. [GnoSwap ceiling](realm/swap.gno#L135) · [Shared budget test](realm/treasury_test.gno#L215) |
| An order can settle once | `FillOrder` requires an open order. The test submits a second fill against a settled order and checks that the realm rejects it. [Fill handler](realm/orders.gno#L126) · [Settlement test](realm/treasury_test.gno#L24) |

### Gno.land integrations

| Integration | What Raris uses |
| --- | --- |
| Gno realm | The realm enforces treasury policies, pays evidence publishers in native GNOT, and serves records and receipt CSV through public queries. [Mainnet deployment](#mainnet-deployment) · [Live Onyx demo realm](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) |
| GnoSwap and wrapped GNOT | Buys request a fixed token output. Sells offer a fixed token input. The realm uses the registered pool and verifies the swap against treasury balance changes. [Swap implementation](realm/swap.gno#L143) |
| Adena | For an eligible open delegated buy, the dashboard requests `ApproveOrder` from the owner account on `onyx-1` and reads the resulting approval from the realm. [Wallet guide](docs/treasury-tools.md#approve-a-delegated-buy) |

## Verify recorded Onyx results

These are individual testnet records. Open the Onyx links without a wallet, or run the read-only queries to compare the recorded amounts and receipt counts.

| Record | Observed result | Onyx |
| --- | --- | --- |
| Research run 1 | 40,000 of 50,000 ugnot spent on four reports. | [Run 1](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/1) |
| Research run 2 | 50,000 of 50,000 ugnot spent on five reports. The high-yield candidate scored 90 against a risk ceiling of 50. tUSD passed with final risk 12 and confidence 90. | [Treasury policy](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu) · [Run 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2) |
| Buy order 2 | Bought 0.1 tUSD for 0.100553 wGNOT, within the 0.11 wGNOT maximum. | [Order 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/2) |
| Sell order 3 | Sold 0.1 tUSD for 0.099651 wGNOT, above the 0.09 wGNOT minimum. | [Order 3](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/3) |
| Delegated buy order 4 | Owner approval in block 1691956. The delegate bought 0.1 tUSD for 0.100554 wGNOT in block 1691958, within the 0.11 wGNOT maximum. | [Approval transaction](https://rpc.onyx.testnets.gno.land/tx?hash=0x566EBCBF29A7528503D151F8BF7DE06264AE1269B91FCDDD81FC858E8F8A5AB8) · [Fill transaction](https://rpc.onyx.testnets.gno.land/tx?hash=0x60816A474AADA30A8E8ED2FB49C096F59B3063E2EDE62B6858872967D866E148) · [Order 4](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/4) |

```sh
RPC=https://rpc.onyx.testnets.gno.land
REALM=gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2
for record in run/1 run/2 order/2 order/3 order/4; do
  gnokey query -remote "$RPC" -data "$REALM:$record" vm/qrender
done
gnokey query -remote "$RPC" -data "$REALM.ReceiptCSV(2)" vm/qeval
```

## Limitations

- The recorded demo used testnet assets and example scores from a designated publisher. The owner chooses which publisher to trust, and the realm verifies the report's publisher, revision, and expiry. The quote-derived liquidity publisher has been checked with live reads and an on-node publication simulation. [Publisher guide](docs/treasury-tools.md#publish-liquidity-evidence)
- A wallet submits each research run, order, and fill. An open order fills when a wallet calls it and the current quote and policy still allow it. The on-node pre-approval check for order 4 was a simulation. The approval and fill were broadcast testnet transactions. [Delegated walkthrough](docs/onyx-delegated-run.md)
- The Chrome approval flow was checked with a simulated Adena wallet. The recorded Onyx approval used `gnokey`. The dashboard downloads receipt CSV from the Onyx realm and assembles JSON from the Onyx records. The mainnet package includes native `RunJSON` and `OrderJSON` queries. [Dashboard guide](docs/treasury-tools.md#download-a-record) · [Mainnet JSON queries](#export-decisions-and-settlements)

## Test

Run with Gno v1.8.1 on Linux or WSL.

```sh
cd realm
gno mod download -remote-overrides gno.land=https://rpc.onyx.testnets.gno.land
gno lint .
gno test -v .
```

Set `GNOROOT` to a matching Gno source tree if the binary cannot locate its standard library. To resolve dependencies from mainnet, run the download step with `-remote-overrides gno.land=https://rpc.gno.land` and a fresh `GNOHOME`. Tests cover research payments, abstention, publisher and revision checks, shared spending limits, delegated approval, quote expiry, order replay, and withdrawals.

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

Run these commands in Bash with the Onyx `RPC`, `REALM`, `OWNER`, and `KEY` from the deployment example. The deployment wallet publishes four demonstration reports for the Onyx wGNOT/tUSD pool. Use your own unused strategy ID on a shared deployment. One GNOT or wGNOT equals 1,000,000 base units, and this tUSD has six decimals. [Deploy on Onyx](#deploy-on-onyx)

```bash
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

The mainnet package includes `RunJSON` and `OrderJSON`. Once it is live, use `MAINNET_RPC` and `MAINNET_REALM` from the mainnet deployment section with a run ID and order ID from mainnet. To download records from the existing Onyx demo, use the Onyx dashboard. [Mainnet deployment](#mainnet-deployment) · [Onyx dashboard downloads](docs/treasury-tools.md#download-a-record)

```sh
gnokey query -remote "$MAINNET_RPC" -data "$MAINNET_REALM.RunJSON($RUN_ID)" vm/qeval
gnokey query -remote "$MAINNET_RPC" -data "$MAINNET_REALM.OrderJSON($ORDER_ID)" vm/qeval
```

`RunJSON` includes the recommendation or abstention, budget and spend in ugnot, candidate assessments, pool snapshots when checked, and paid report revisions. `OrderJSON` includes the venue, side, expiry, limit and its unit, approval, and the linked research run for a buy. Filled orders include the settled amount, currency unit, and executor. Integer values are decimal strings so consumers can retain full precision. An unknown ID returns `null`.

The project is distributed under the [MIT license](LICENSE).
