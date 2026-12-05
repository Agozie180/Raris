package raris

const (
	maxCandidates            = 8
	recommendationLife int64 = 3_600
)

type receipt struct {
	strategy string
	kind     string
	report   report
}

type assessment struct {
	id         string
	rank       int64
	risk       int64
	confidence int64
	score      int64
	reason     string
}

type decision struct {
	owner       address
	signer      address
	when        int64
	budget      int64
	spent       int64
	choice      string
	risk        int64
	confidence  int64
	receipts    []receipt
	assessments []assessment
}

var nextRunID int64
var runs = make(map[int64]*decision)
var evidenceKinds = []string{"market", "risk", "liquidity", "diligence"}
