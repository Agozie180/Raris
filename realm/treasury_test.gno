package raris

import (
	"chain"
	"testing"
	"time"
)

var (
	testOwner     = address("g1dmt3sa5ucvecxuhf3j6ne5r0e3z4x7h6c03xc0")
	testPublisher = address("g1akeqsvhucjt8gf5yupyzjxsjd29wv8fayng37c")
	testKeeper    = chain.PackageAddress("gno.land/r/raris/testkeeper")
)

func mustAbort(t *testing.T, want string, fn func()) {
	t.Helper()
	if got := revive(fn); got != want {
		t.Fatalf("expected abort %q, got %v", want, got)
	}
}

func TestDayAndQuoteBoundaries(t *testing.T) {
	v := &vault{balance: 500, limits: newPolicy(100, 150, 90, 0, 40, 80)}
	dayStart := time.Date(2026, 12, 5, 0, 0, 0, 0, time.UTC).Unix()
	debit(v, 100, dayStart+daySeconds-1)
	if available(v, dayStart+daySeconds-1) != 50 || available(v, dayStart+daySeconds) != 150 {
		t.Fatal("daily limit did not reset at the UTC day boundary")
	}
	s := &strategy{enabled: true, quote: quote{90, 100, dayStart}}
	if !currentQuote(s, dayStart+quoteLife) || currentQuote(s, dayStart+quoteLife+1) {
		t.Fatal("quote freshness boundary is wrong")
	}
}
