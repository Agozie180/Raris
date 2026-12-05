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

func renderStrategy(id string) string {
	s := strategies[id]
	if s == nil {
		return "Strategy unavailable."
	}
	var out strings.Builder
	out.WriteString("# " + s.title + "\n\nStrategy `" + id + "` · Operator `" + string(s.operator) + "`.\n\n")
	out.WriteString("Advertised yield " + number(s.yield) + " bps. Reserve " + number(s.reserve) + " ugnot.\n\n")
	at := now()
	if currentQuote(s, at) {
		out.WriteString("Bid " + number(s.quote.bid) + " ugnot · Ask " + number(s.quote.ask) + " ugnot.\n\n")
	} else {
		out.WriteString("No current quote.\n\n")
	}
	out.WriteString("## Available research\n\n")
	out.WriteString("| Type | Price (ugnot) | Publisher | Revision |\n| --- | ---: | --- | ---: |\n")
	for _, kind := range evidenceKinds {
		r := s.reports[kind]
		if r.revision != 0 && r.publisher == s.providers[kind] && r.expires >= at {
			out.WriteString("| " + kind + " | " + number(r.cost) + " | `" + string(r.publisher) + "` | " + number(r.revision) + " |\n")
		}
	}
	return out.String()
}

func outcome(d *decision) string {
	if d.choice == "" {
		return "abstained"
	}
	return "recommended " + d.choice
}

func orderStatus(o *order) string {
	if o.status == "open" && now() >= o.expires {
		return "expired"
	}
	return o.status
}
