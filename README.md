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
