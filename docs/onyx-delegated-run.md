# Delegated research and settlement on Onyx

This walkthrough uses three funded wallets on Onyx (`onyx-1`). The owner configures the treasury and approves the buy. The delegate runs the research, places the order, and submits the fill. The publisher signs demonstration reports for both candidates. The high-yield candidate uses Raris's demo market, and the tUSD candidate uses the Onyx GnoSwap pool.

The recorded wallets, research runs, and fills below belong to Onyx. For mainnet (`gnoland-1`), use the realm URL and RPC in the deployment reference. [Mainnet realm](https://gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) · [Mainnet deployment and verification](../README.md#mainnet-deployment)

## Recorded Onyx run

The Onyx treasury shows the delegated signer, the 50,000 ugnot cap per research run, and the owner approval threshold. [Demo treasury](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu)

1. The delegate screened both candidates. The high-yield listing scored 90 for risk against a ceiling of 50 and was rejected after its 10,000 ugnot screen. The tUSD candidate passed with a final risk score of 12 and confidence of 90. Four tUSD receipts brought the run's total to 50,000 ugnot, all paid to the separate publisher address. [Research run 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2) · [Research transaction](https://rpc.onyx.testnets.gno.land/tx?hash=0x36B1A6DF8021E21510029198CAFCA8068DAD436B7C7BDF057E5A166533D42815)
2. The delegate placed a buy for 100,000 tUSD base units with a limit of 110,000 wrapped base units. The quote was 100,554. With the order still unapproved, an on-node fill simulation returned `insufficient allowance` at the 50,000 base-unit approval threshold. [Order placement transaction](https://rpc.onyx.testnets.gno.land/tx?hash=0xC2C6CCC6FB2F5275DE9CA6DFCC31AF61BDA774AD144CAAF18556E1CF39DD81B2)
3. The owner approved order 4 in block 1691956. The delegate filled it in block 1691958. GnoSwap delivered 0.1 tUSD for 0.100554 wGNOT, and the order records its link to research run 2. [Owner approval transaction](https://rpc.onyx.testnets.gno.land/tx?hash=0x566EBCBF29A7528503D151F8BF7DE06264AE1269B91FCDDD81FC858E8F8A5AB8) · [Filled buy 4](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/4) · [Fill transaction](https://rpc.onyx.testnets.gno.land/tx?hash=0x60816A474AADA30A8E8ED2FB49C096F59B3063E2EDE62B6858872967D866E148)

## Prepare the treasury

Run the commands in one Bash session with `gnokey` v1.8.1. Set the three key names to your own funded testnet keys. Use an owner address that has yet to open a treasury on this realm. Each successful call broadcasts to `onyx-1` unless simulation is selected. Check the result of each setup step before continuing. [Onyx faucet](https://onyx.testnets.gno.land/faucet)

```bash
RPC=https://rpc.onyx.testnets.gno.land
REALM=gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2
WRAPPER=gno.land/r/gnoland/wugnot
TOKEN=gno.land/r/g14czcnuxrsl9erkuwzh406rc73629rg7swqymqs/tusd.tUSD
OWNER_KEY=owner
DELEGATE_KEY=delegate
PUBLISHER_KEY=publisher

key_address() {
  gnokey list | awk -v key="$1" '$2 == key && $5 == "addr:" { print $6 }'
}

OWNER=$(key_address "$OWNER_KEY")
DELEGATE=$(key_address "$DELEGATE_KEY")
PUBLISHER=$(key_address "$PUBLISHER_KEY")
ADDRESS_PATTERN='^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$'
if [[ ! "$OWNER" =~ $ADDRESS_PATTERN || ! "$DELEGATE" =~ $ADDRESS_PATTERN || ! "$PUBLISHER" =~ $ADDRESS_PATTERN ||
      "$OWNER" == "$DELEGATE" || "$OWNER" == "$PUBLISHER" || "$DELEGATE" == "$PUBLISHER" ]]; then
  printf '%s\n' 'Set three distinct Onyx key names from gnokey list.' >&2
  exit 1
fi

RISKY="screen-${OWNER:2:8}"
TUSD_STRATEGY="tusd-${OWNER:2:8}"
TREASURY_ADDRESS=$(gnokey query -remote "$RPC" -data "$REALM.TreasuryAddress()" vm/qeval |
  grep -oEm1 'g1[023456789acdefghjklmnpqrstuvwxyz]{38}')

call() {
  local key="$1" package="$2" function_name="$3" payment="$4"
  shift 4
  local args=()
  for value do args+=(-args "$value"); done
  if [[ -n "$payment" ]]; then args+=(-send "$payment"); fi
  gnokey maketx call -remote "$RPC" -chainid onyx-1 -broadcast \
    -simulate "${RARIS_SIMULATION:-test}" -gas-fee 500000ugnot -gas-wanted 300000000 \
    -max-deposit 20000000ugnot -pkgpath "$package" -func "$function_name" "${args[@]}" "$key"
}

call "$OWNER_KEY" "$REALM" Open '' 2000000 3000000 50000 50000 50 75
call "$OWNER_KEY" "$REALM" SetAgent '' "$DELEGATE"
call "$OWNER_KEY" "$REALM" Deposit 500000ugnot
call "$OWNER_KEY" "$WRAPPER" Deposit 1000000ugnot
call "$OWNER_KEY" "$WRAPPER" Approve '' "$TREASURY_ADDRESS" 1000000
call "$OWNER_KEY" "$REALM" DepositWrapped '' 1000000
```

The treasury caps research at 50,000 ugnot per run and requires owner approval for a delegated GnoSwap buy costing more than 50,000 wrapped base units. The maximum risk score is 50 and the minimum confidence score is 75.

## Register candidates and publish reports

```bash
call "$OWNER_KEY" "$REALM" RegisterStrategy 10000ugnot "$RISKY" 'High-yield demonstration' 3000
call "$OWNER_KEY" "$REALM" RegisterSwapStrategy '' "$TUSD_STRATEGY" 'tUSD on GnoSwap' 0 "$TOKEN" 3000
call "$OWNER_KEY" "$REALM" Allow '' "$RISKY" true
call "$OWNER_KEY" "$REALM" Allow '' "$TUSD_STRATEGY" true

call "$OWNER_KEY" "$REALM" SetProvider '' "$RISKY" risk "$PUBLISHER"
for kind in market risk liquidity diligence; do
  call "$OWNER_KEY" "$REALM" SetProvider '' "$TUSD_STRATEGY" "$kind" "$PUBLISHER"
done
call "$OWNER_KEY" "$REALM" SetEvidencePublisher '' "$RISKY" risk "$PUBLISHER"
call "$OWNER_KEY" "$REALM" SetEvidencePublisher '' "$TUSD_STRATEGY" risk "$PUBLISHER"

call "$PUBLISHER_KEY" "$REALM" PublishEvidence '' "$RISKY" risk 10000 90 3600 'Demo risk score for the high-yield candidate'
for kind in market risk liquidity diligence; do
  score=90
  if [[ "$kind" == risk ]]; then score=15; fi
  call "$PUBLISHER_KEY" "$REALM" PublishEvidence '' "$TUSD_STRATEGY" "$kind" 10000 "$score" 3600 'Demonstration report for the GnoSwap candidate'
done
```

## Run research and place the buy

```bash
call "$DELEGATE_KEY" "$REALM" RunResearch '' "$OWNER" "$RISKY,$TUSD_STRATEGY" 50000
```

Set `RUN_ID` to the integer returned by the call. Open `https://onyx.testnets.$REALM:run/$RUN_ID` with the shell variables expanded, or query the run directly. The expected result is `risk-limit` for the high-yield candidate and `eligible` for tUSD. The run spends 10,000 ugnot on the rejected candidate's risk screen and 40,000 ugnot on the four tUSD reports.

```bash
gnokey query -remote "$RPC" -data "$REALM:run/$RUN_ID" vm/qrender
gnokey query -remote "$RPC" -data "$REALM.SwapQuote(\"$TUSD_STRATEGY\",\"buy\",100000)" vm/qeval
```

Use a quote above the 50,000 approval threshold and choose a total limit that covers the quote. The example uses 110,000 wrapped base units for 100,000 tUSD base units. Place the order promptly while the recommendation and its evidence are current.

```bash
BUY_LIMIT=110000
call "$DELEGATE_KEY" "$REALM" PlaceBuy '' "$OWNER" "$RUN_ID" 100000 "$BUY_LIMIT" 1800
```

## Verify approval and settlement

Set `BUY_ID` to the integer returned by `PlaceBuy`. Query the open order and simulate the fill. For the quoted trade above the approval threshold, the simulation should fail and leave the order open.

```bash
gnokey query -remote "$RPC" -data "$REALM:order/$BUY_ID" vm/qrender
RARIS_SIMULATION=only call "$DELEGATE_KEY" "$REALM" FillOrder '' "$BUY_ID"
```

Approve as the owner and fill as the delegate. The final order record shows the delegate, the research run, the owner approval, and the settled amounts.

```bash
call "$OWNER_KEY" "$REALM" ApproveOrder '' "$BUY_ID"
call "$DELEGATE_KEY" "$REALM" FillOrder '' "$BUY_ID"
gnokey query -remote "$RPC" -data "$REALM:order/$BUY_ID" vm/qrender
```
