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
