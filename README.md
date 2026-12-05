# Raris

Raris is a Gno treasury that buys priced strategy evidence, records the reasoning behind a recommendation, and settles qualifying limit orders. The project uses an original implementation in one Gno realm.

Raris is live on `onyx-1`. [Open Raris](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris)

## What runs on-chain

- Each wallet can fund a treasury with native GNOT, delegate research and buy orders, allowlist strategies, pause execution, and withdraw uncommitted balance.
- Research screens up to eight strategies, then buys liquidity, due diligence and market reports within the budget. The contract pays each evidence publisher in ugnot and records what it bought. A deterministic scorer recommends a strategy or abstains.
- The allocation cap limits cumulative gross buys for each strategy. A sell returns funds to the treasury but leaves cumulative purchases and daily spend recorded. The UTC daily cap covers research and purchases. Every run also has a separate on-chain spending cap.
