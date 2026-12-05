package raris

import "strings"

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

func candidateList(ids string) []assessment {
	if len(ids) > maxCandidates*25 {
		panic("too many candidates")
	}
	list := strings.Split(ids, ",")
	if len(list) > maxCandidates {
		panic("too many candidates")
	}
	result := make([]assessment, 0, len(list))
	seen := make(map[string]bool)
	for _, id := range list {
		s := getStrategy(id)
		if seen[id] || !s.enabled {
			panic("duplicate or disabled candidate")
		}
		seen[id] = true
		// Give more research priority to abnormally high advertised yields.
		rank := s.yield
		if rank > 1_500 {
			rank += 1_500
		}
		row := assessment{id: id, rank: rank, risk: 100, reason: "not-allowlisted"}
		i := len(result)
		result = append(result, row)
		for i > 0 && (result[i-1].rank < rank || result[i-1].rank == rank && result[i-1].id > id) {
			result[i] = result[i-1]
			i--
		}
		result[i] = row
	}
	return result
}

func buyEvidence(_ int, rlm realm, v *vault, d *decision, id, kind string) report {
	s := strategies[id]
	r := s.reports[kind]
	if r.revision == 0 || r.publisher != s.providers[kind] || r.expires < d.when || r.cost > d.budget-d.spent {
		return report{}
	}
	debit(v, r.cost, d.when)
	d.spent += r.cost
	d.receipts = append(d.receipts, receipt{id, kind, r})
	send(0, rlm, r.publisher, r.cost)
	return r
}
