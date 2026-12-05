package raris

import (
	"chain"
	"chain/banker"
	"strings"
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

func TestResearchSettlement(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(testPublisher))
	testing.SetOriginSend(chain.Coins{{"ugnot", 3_000}})
	RegisterStrategy(cross(cur), "steady", "Steady strategy", 500)
	RegisterStrategy(cross(cur), "flash", "Flash strategy", 9_400)
	testing.SetOriginSend(nil)
	PublishQuote(cross(cur), "steady", 90, 100)
	PublishQuote(cross(cur), "flash", 90, 100)
	for _, kind := range evidenceKinds {
		SetProvider(cross(cur), "steady", kind, testPublisher)
		score := int64(90)
		if kind == "risk" {
			score = 10
		}
		PublishEvidence(cross(cur), "steady", kind, 10, score, 600, "Signed test report")
	}
	SetProvider(cross(cur), "flash", "risk", testPublisher)
	PublishEvidence(cross(cur), "flash", "risk", 10, 94, 600, "Extremely high risk")

	testing.SetRealm(testing.NewUserRealm(testOwner))
	Open(cross(cur), 400, 500, 100, 100, 50, 75)
	Allow(cross(cur), "steady", true)
	Allow(cross(cur), "flash", true)
	testing.SetOriginSend(chain.Coins{{"ugnot", 1_000}})
	Deposit(cross(cur))
	testing.SetOriginSend(nil)
	pkg := chain.PackageAddress("gno.land/r/raris/raris")
	testing.IssueCoins(pkg, chain.Coins{{"ugnot", 7_000}})

	mustAbort(t, "research run limit exceeded", func() {
		RunResearch(cross(cur), testOwner, "steady", 101)
	})
	runID := RunResearch(cross(cur), testOwner, "steady,flash", 80)
	d := runs[runID]
	if d == nil || d.choice != "steady" || d.spent != 50 || len(d.receipts) != 5 ||
		d.assessments[0].reason != "risk-limit" || d.confidence != 90 {
		t.Fatalf("unexpected research result: %v", d)
	}
	b := banker.NewReadonlyBanker()
	if b.GetCoin(testPublisher, denom) != 50 || vaults[testOwner].balance != 950 {
		t.Fatal("evidence proceeds and treasury balances did not reconcile")
	}
	if !strings.Contains(ReceiptCSV(runID), "Signed test report") ||
		!strings.Contains(Render("run/"+number(runID)), "recommended steady") {
		t.Fatal("research output did not include the recorded result")
	}

	limited := RunResearch(cross(cur), testOwner, "steady", 20)
	if runs[limited].choice != "" || runs[limited].spent != 20 {
		t.Fatal("research must abstain when the purchased evidence is insufficient")
	}

	SetAgent(cross(cur), testKeeper)
	testing.SetRealm(testing.NewUserRealm(testKeeper))
	orderID := PlaceBuy(cross(cur), testOwner, runID, 2, 100, 500)
	mustAbort(t, "allocation limit or owner approval required", func() {
		FillOrder(cross(cur), orderID)
	})
	testing.SetRealm(testing.NewUserRealm(testOwner))
	ApproveOrder(cross(cur), orderID)
	testing.SetRealm(testing.NewUserRealm(testKeeper))
	FillOrder(cross(cur), orderID)
	if vaults[testOwner].positions["steady"] != 2 || strategies["steady"].reserve != 3_200 ||
		vaults[testOwner].balance != 730 || orders[orderID].executor != testKeeper {
		t.Fatal("buy did not settle exactly once at the on-chain quote")
	}
	mustAbort(t, "order is not open", func() { FillOrder(cross(cur), orderID) })
	mustAbort(t, "allocation limit exceeded", func() {
		PlaceBuy(cross(cur), testOwner, runID, 3, 100, 500)
	})

	testing.SetRealm(testing.NewUserRealm(testOwner))
	sellID := PlaceSell(cross(cur), "steady", 1, 95, 500)
	mustAbort(t, "bid below sell limit", func() { FillOrder(cross(cur), sellID) })
	Pause(cross(cur), true)
	mustAbort(t, "treasury is paused", func() { FillOrder(cross(cur), sellID) })
	Pause(cross(cur), false)
	testing.SetRealm(testing.NewUserRealm(testPublisher))
	PublishQuote(cross(cur), "steady", 99, 105)
	FillOrder(cross(cur), sellID)
	if vaults[testOwner].positions["steady"] != 1 || strategies["steady"].reserve != 3_101 ||
		vaults[testOwner].balance != 829 || !strings.Contains(Render("order/"+number(sellID)), "Filled at 99") {
		t.Fatal("sell did not redeem at the qualifying bid")
	}

	testing.SetRealm(testing.NewUserRealm(testOwner))
	second := PlaceBuy(cross(cur), testOwner, runID, 2, 100, 500)
	mustAbort(t, "ask exceeds buy limit", func() { FillOrder(cross(cur), second) })
	testing.SetRealm(testing.NewUserRealm(testPublisher))
	PublishQuote(cross(cur), "steady", 89, 90)
	testing.SetRealm(testing.NewUserRealm(testOwner))
	SetPolicy(cross(cur), 400, 410, 100, 100, 50, 75)
	mustAbort(t, "treasury balance or daily limit exceeded", func() {
		FillOrder(cross(cur), second)
	})
	if orders[second].status != "open" || vaults[testOwner].balance != 829 {
		t.Fatal("failed fill altered treasury or order")
	}
	CancelOrder(cross(cur), second)
	Withdraw(cross(cur), 29)
	if vaults[testOwner].balance != 800 || b.GetCoin(testOwner, denom) != 29 {
		t.Fatal("withdrawal did not move ugnot to the owner")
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
