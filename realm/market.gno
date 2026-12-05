package raris

const (
	quoteLife       int64 = 900
	evidenceMaxLife int64 = 604_800
)

type quote struct {
	bid  int64
	ask  int64
	when int64
}
