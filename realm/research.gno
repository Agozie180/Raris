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
