#!/usr/bin/env python3
"""Quote GnoSwap liquidity on Onyx and publish through a designated wallet."""

import argparse
import base64
import json
import re
import subprocess
from urllib.parse import urlencode
from urllib.request import urlopen


RPC = "https://rpc.onyx.testnets.gno.land"
DEFAULT_REALM = "gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2"
MAX_MONEY = 1_000_000_000_000


def quote_liquidity(realm, strategy, units):
    # Both quotes run against the same state in a single read-only evaluation.
    expression = f'''func() (int64, int64, int64) {{
        buy, buyErr := SwapQuote("{strategy}", "buy", {units})
        if buyErr != nil {{ panic(buyErr) }}
        sell, sellErr := SwapQuote("{strategy}", "sell", {units})
        if sellErr != nil {{ panic(sellErr) }}
        return buy, sell, now()
    }}()'''
    data = f"{realm}.{expression}".encode("ascii").hex()
    query = urlencode({"path": '"vm/qeval"', "data": f"0x{data}"})
    with urlopen(f"{RPC}/abci_query?{query}", timeout=15) as response:
        payload = json.load(response)
    result = payload["result"]["response"]["ResponseBase"]
    if result.get("Error") or not result.get("Data"):
        raise ValueError("Onyx could not quote this order size on both sides of the selected GnoSwap pool.")
    output = base64.b64decode(result["Data"], validate=True).decode("utf-8")
    match = re.fullmatch(r"\((\d+) int64\)\s*\((\d+) int64\)\s*\((\d+) int64\)\s*", output)
    if not match:
        raise ValueError("Onyx returned an unexpected quote format.")
    buy, sell, observed = map(int, match.groups())
    if not 0 < sell <= buy <= MAX_MONEY or observed <= 0:
        raise ValueError("The GnoSwap quotes or observation time are invalid.")
    return buy, sell, observed


def make_report(args):
    buy, sell, observed = quote_liquidity(args.realm, args.strategy, args.units)
    spread_bps = ((buy - sell) * 10_000 + buy - 1) // buy
    score = max(0, 100 - (spread_bps + 9) // 10)
    note = f"GnoSwap quote {args.units} units buy {buy} sell {sell} wugnot unix {observed}"
    if len(note) > 120:
        raise ValueError("The quote does not fit in a Raris evidence note.")
    return {
        "source": f"https://onyx.testnets.{args.realm}:strategy/{args.strategy}",
        "strategy": args.strategy,
        "kind": "liquidity",
        "units": args.units,
        "buy_wugnot": buy,
        "sell_wugnot": sell,
        "round_trip_cost_bps": spread_bps,
        "observed_unix": observed,
        "score": score,
        "price_ugnot": args.price_ugnot,
        "valid_for_seconds": args.valid_for,
        "note": note,
    }


def publish_report(args, report):
    subprocess.run(
        [
            "gnokey", "maketx", "call", "-remote", RPC, "-chainid", "onyx-1", "-broadcast",
            "-simulate", "test" if args.publish else "only", "-gas-fee", "500000ugnot",
            "-gas-wanted", "30000000", "-max-deposit", "20000000ugnot",
            "-pkgpath", args.realm, "-func", "PublishEvidence",
            "-args", args.strategy, "-args", "liquidity", "-args", str(args.price_ugnot),
            "-args", str(report["score"]), "-args", str(args.valid_for), "-args", report["note"],
            args.key,
        ],
        check=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("strategy", help="registered GnoSwap strategy ID")
    parser.add_argument("--units", required=True, type=int, help="reference trade size in asset base units")
    parser.add_argument("--realm", default=DEFAULT_REALM, help="Raris realm path on Onyx")
    parser.add_argument("--price-ugnot", type=int, default=10_000, help="report price in ugnot")
    parser.add_argument("--valid-for", type=int, default=900, help="report validity in seconds")
    parser.add_argument("--key", help="gnokey name of the designated publisher, to simulate the call")
    parser.add_argument("--publish", action="store_true", help="broadcast the report with the supplied key")
    args = parser.parse_args()

    if not re.fullmatch(r"[a-z][a-z0-9-]{0,23}", args.strategy):
        parser.error("the strategy must be a Raris strategy ID")
    if not re.fullmatch(r"gno\.land/r/[a-z0-9_-]+(?:/[a-z0-9_-]+)+", args.realm):
        parser.error("enter a Gno.land realm path")
    if not 0 < args.units <= MAX_MONEY or not 0 < args.price_ugnot <= MAX_MONEY:
        parser.error(f"units and price must be between 1 and {MAX_MONEY}")
    if not 0 < args.valid_for <= 604_800:
        parser.error("report validity must be between 1 and 604800 seconds")
    if args.publish and not args.key:
        parser.error("--publish requires --key")

    try:
        report = make_report(args)
        print(json.dumps(report, indent=2), flush=True)
        if args.key:
            publish_report(args, report)
    except (KeyError, OSError, TypeError, ValueError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"{parser.prog}: {error}\n")


if __name__ == "__main__":
    main()
