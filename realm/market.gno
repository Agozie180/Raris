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

type report struct {
	publisher address
	cost      int64
	value     int64
	revision  int64
	expires   int64
	note      string
}

type strategy struct {
	operator  address
	title     string
	yield     int64
	enabled   bool
	reserve   int64
	supply    int64
	quote     quote
	providers map[string]address
	reports   map[string]report
}

var strategyIDs []string
var strategies = make(map[string]*strategy)
