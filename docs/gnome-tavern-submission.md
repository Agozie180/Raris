# Raris for Gnome Tavern

## Update the existing DoraHacks BUIDL

When the mainnet package status reads `live` and the realm page opens, go to **My BUIDLs → Raris → Edit → Details** in DoraHacks. Paste these two lines at the top of the existing Details and save by **December 18, 2026 at 01:00 UTC**. [Official mainnet instructions](https://dorahacks.io/hackathon/gnome-tavern/detail#update-mainnet-deployment-required)

```text
Mainnet deployment link: https://gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2
Mainnet realm or package path: gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2
```

The package was uploaded on `gnoland-1` in block 2,210,388. Check it through Gno.land's package approval service or the mainnet RPC at `https://rpc.gno.land`. [Activation status](https://gpas.gno.land/?path=gno.land%2Fr%2Fg1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2%2Fraris%2Fv2) · [Deployment block](https://rpc.gno.land/block?height=2210388) · [Read-only verification](../README.md#mainnet-deployment)

The two-minute video in the submission ZIP shows the recorded research, owner approval, and GnoSwap fill on Onyx (`onyx-1`). [Onyx realm](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) · [Public repository](https://github.com/Agozie180/Raris)

## What did you build?

Raris is a treasury that lets a wallet owner delegate investment research and buy order placement on Gno.land. It pays designated publishers within a research budget, records which candidates passed or failed, and links each buy to the evidence used to authorize it. A delegated GnoSwap buy outside the owner's approval threshold needs the owner's approval before it can settle. [Live Onyx deployment](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2)

## How does it use Gno.land?

The Gno realm holds the treasury balances, pays publishers in native GNOT, and enforces the spending policy when it settles an order through GnoSwap. The Onyx dashboard reads public records, downloads them, and can submit the owner's approval through Adena. Judges can check the mainnet deployment and inspect the recorded Onyx research and fill without a wallet. [Mainnet deployment](../README.md#mainnet-deployment) · [Gno.land integrations](../README.md#gnoland-integrations) · [Recorded Onyx results](../README.md#verify-recorded-onyx-results)

## 90-second demo

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:14 | Open order 4. Point at the fill status, linked run, and owner approval. | "This is a GnoSwap buy from a delegated treasury. You can trace it back to the research, the publisher payments, and the owner's approval." |
| 0:14–0:36 | Open run 2. Show the two candidate rows and scroll to the paid receipts. | "The owner gave the delegate a research budget of 50,000 ugnot. The first candidate scored 90 for risk and failed the screen. tUSD passed, and Onyx recorded all five report payments." |
| 0:36–0:58 | Show the approval threshold on the treasury page, then the owner's approval transaction. | "Before the owner approved, a simulated fill hit the delegated ceiling of 50,000 wrapped base units. The owner then approved this specific order on-chain." |
| 0:58–1:15 | Return to order 4. Show the order limit and filled amount. | "GnoSwap delivered 0.1 tUSD at a total cost of 0.100554 wGNOT. The buy's limit was 0.11 wGNOT." |
| 1:15–1:30 | Open run 2 in the local dashboard and download the receipts CSV. End on the live record links. | "The dashboard reads the same public records. You can download the receipts and verify the decision, approval, and fill from the links in the README." |

Start the dashboard using the existing setup command and select the delegated demo owner. Use the walkthrough to reproduce the pre-approval simulation for a new open order. Record the simulation with an on-screen label if you include the terminal output. Order 4 is already filled and is the record to show for the confirmed settlement. [Dashboard setup](../README.md#web-dashboard) · [Demo research dashboard](http://127.0.0.1:4173/?wallet=g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu#research) · [Live proof and reproduction](onyx-delegated-run.md)

## Pitch outline

| Slide | Message | Evidence |
| --- | --- | --- |
| Delegate with a fixed budget | A treasury owner can let another wallet run research and place buys with a policy enforced by the realm. | [Delegated treasury](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu) |
| Pay for evidence and record the decision | Run 2 screened out one candidate, recommended tUSD, and recorded five paid reports. | [Run 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2) |
| Show approval and settlement | The owner approved order 4. The delegate then filled it on GnoSwap within the buy limit. | [Approval and settlement evidence](../README.md#verify-recorded-onyx-results) |
| Give judges a way to reproduce it | Judges can check the mainnet realm and reproduce the trading workflow on Onyx. | [Mainnet verification commands](../README.md#mainnet-deployment) · [Onyx walkthrough](onyx-delegated-run.md) · [Realm tests](../README.md#test) |
