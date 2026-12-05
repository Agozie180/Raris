package raris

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
