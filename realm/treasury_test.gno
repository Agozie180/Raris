package raris

import (
	"chain"
	"testing"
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
