package raris

const (
	denom            = "ugnot"
	moneyMax   int64 = 1_000_000_000_000
	maxPrice   int64 = 1_000_000_000
	maxUnits   int64 = 1_000_000
	daySeconds int64 = 86_400
)

type policy struct {
	allocation    int64
	daily         int64
	research      int64
	approval      int64
	maxRisk       int64
	minConfidence int64
}
