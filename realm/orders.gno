package raris

import "chain"

const maxOrderLife int64 = 604_800

type order struct {
	owner     address
	signer    address
	strategy  string
	side      string
	status    string
	units     int64
	limit     int64
	expires   int64
	runID     int64
	approved  bool
	executor  address
	fillPrice int64
	settled   int64
}

var nextOrderID int64
var orders = make(map[int64]*order)

func volume(units, price int64) int64 {
	if units <= 0 || units > maxUnits || price <= 0 || price > maxPrice || !validMoney(units*price) {
		panic("invalid units, price or order value")
	}
	return units * price
}

func buyDecision(v *vault, owner address, runID, at int64) *decision {
	d := runs[runID]
	if d == nil || d.owner != owner || d.choice == "" ||
		at < d.when || at-d.when > recommendationLife {
		panic("a current treasury recommendation is required")
	}
	if !v.allowed[d.choice] || d.risk > v.limits.maxRisk || d.confidence < v.limits.minConfidence {
		panic("recommendation no longer meets the treasury policy")
	}
	return d
}

func saveOrder(v *vault, o *order) int64 {
	nextOrderID++
	orders[nextOrderID] = o
	v.orderIDs = append(v.orderIDs, nextOrderID)
	chain.Emit("OrderPlaced", "order", number(nextOrderID), "owner", string(o.owner),
		"side", o.side, "strategy", o.strategy, "limit", number(o.limit))
	return nextOrderID
}

func openOrder(id int64) *order {
	o := orders[id]
	if o == nil || o.status != "open" {
		panic("order is not open")
	}
	return o
}
