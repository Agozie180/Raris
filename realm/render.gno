package raris

import "strings"

const pageSize = 12

func renderMarket(offset int) string {
	var out strings.Builder
	out.WriteString("# Raris\n\nResearch strategies, manage a GNOT treasury, and settle limit orders.\n\n")
	out.WriteString("Prices and balances are in ugnot. One GNOT equals 1,000,000 ugnot. Market operators publish quotes for test strategy units.\n\n")
	out.WriteString("Open a wallet dashboard at `:treasury/YOUR_GNO_ADDRESS`. See a market and its report prices at `:strategy/ID`. View callable functions with `$help`.\n\n")
	out.WriteString("## Strategy markets\n\n")
	if len(strategyIDs) == 0 {
		out.WriteString("No strategy markets have been listed.")
		return out.String()
	}
	out.WriteString("| ID | Strategy | Advertised yield (bps) | Bid | Ask | Reserve | Quote |\n| --- | --- | ---: | ---: | ---: | ---: | --- |\n")
	at := now()
	for i := offset; i < len(strategyIDs) && i < offset+pageSize; i++ {
		id := strategyIDs[i]
		s := strategies[id]
		status := "stale"
		if currentQuote(s, at) {
			status = "current"
		} else if !s.enabled {
			status = "disabled"
		}
		out.WriteString("| " + id + " | " + s.title + " | " + number(s.yield) + " | " +
			number(s.quote.bid) + " | " + number(s.quote.ask) + " | " + number(s.reserve) + " | " + status + " |\n")
	}
	if offset+pageSize < len(strategyIDs) {
		out.WriteString("\nNext page `:markets/" + number(int64(offset+pageSize)) + "`.\n")
	}
	return out.String()
}
