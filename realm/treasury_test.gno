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
	if runs[limited].choice != "" || runs[limited].spent != 10 {
		t.Fatal("research must abstain without purchasing a partial evidence bundle")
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
		vaults[testOwner].balance != 740 || orders[orderID].executor != testKeeper {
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
		vaults[testOwner].balance != 839 || !strings.Contains(Render("order/"+number(sellID)), "Filled at 99") {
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
	if orders[second].status != "open" || vaults[testOwner].balance != 839 {
		t.Fatal("failed fill altered treasury or order")
	}
	CancelOrder(cross(cur), second)
	Withdraw(cross(cur), 29)
	if vaults[testOwner].balance != 810 || b.GetCoin(testOwner, denom) != 29 {
		t.Fatal("withdrawal did not move ugnot to the owner")
	}

	SetEvidencePublisher(cross(cur), "steady", "risk", testKeeper)
	mustAbort(t, "recommendation evidence has changed or expired", func() {
		PlaceBuy(cross(cur), testOwner, runID, 1, 90, 500)
	})
	SetEvidencePublisher(cross(cur), "steady", "risk", "")
	third := PlaceBuy(cross(cur), testOwner, runID, 1, 90, 500)
	testing.SetRealm(testing.NewUserRealm(testPublisher))
	PublishEvidence(cross(cur), "steady", "risk", 10, 90, 600, "Updated risk report")
	mustAbort(t, "recommendation evidence has changed or expired", func() {
		FillOrder(cross(cur), third)
	})
	if orders[third].status != "open" || vaults[testOwner].balance != 810 {
		t.Fatal("stale evidence must leave the treasury and order unchanged")
	}
	runExport := RunJSON(runID)
	if !strings.Contains(runExport, `"outcome":"recommended"`) ||
		!strings.Contains(runExport, `"recommended_strategy":"steady"`) ||
		!strings.Contains(runExport, `"spent_ugnot":"50"`) ||
		!strings.Contains(runExport, `"result":"risk-limit"`) ||
		!strings.Contains(runExport, `"note":"Signed test report"`) ||
		!strings.Contains(RunJSON(limited), `"outcome":"abstained"`) {
		t.Fatalf("unexpected research export: %s", runExport)
	}
	sellExport := OrderJSON(sellID)
	openExport := OrderJSON(third)
	if !strings.Contains(sellExport, `"status":"filled"`) ||
		!strings.Contains(sellExport, `"settled_amount":"99"`) ||
		!strings.Contains(sellExport, `"settled_unit":"ugnot"`) ||
		!strings.Contains(openExport, `"research_run_id":"`+number(runID)+`"`) ||
		strings.Contains(openExport, `"settled_amount"`) {
		t.Fatalf("unexpected order exports: %s, %s", sellExport, openExport)
	}
	if RunJSON(0) != "null" || OrderJSON(0) != "null" {
		t.Fatal("unknown IDs must return JSON null")
	}
}

func TestResearchKeepsOneReviewFunded(cur realm, t *testing.T) {
	owner := chain.PackageAddress("gno.land/r/raris/testresearch")
	shortlist := "first-review,budget-review,last-screen"
	ids := strings.Split(shortlist, ",")
	testing.SetRealm(testing.NewUserRealm(testPublisher))
	testing.SetOriginSend(chain.Coins{{"ugnot", 3_000}})
	RegisterStrategy(cross(cur), ids[0], "First review", 500)
	RegisterStrategy(cross(cur), ids[1], "Budget review", 300)
	RegisterStrategy(cross(cur), ids[2], "Last screen", 100)
	testing.SetOriginSend(nil)
	for i, id := range ids {
		PublishQuote(cross(cur), id, 90, 100)
		SetProvider(cross(cur), id, "risk", testPublisher)
		risk := int64(10)
		if i == 2 {
			risk = 90
		}
		PublishEvidence(cross(cur), id, "risk", 10, risk, 600, "Risk report")
	}
	for i, id := range ids[:2] {
		for _, kind := range []string{"liquidity", "diligence", "market"} {
			SetProvider(cross(cur), id, kind, testPublisher)
			PublishEvidence(cross(cur), id, kind, 10-5*int64(i), 90, 600, "Review report")
		}
	}
	testing.SetRealm(testing.NewUserRealm(owner))
	Open(cross(cur), 400, 500, 100, 100, 50, 75)
	for _, id := range ids {
		Allow(cross(cur), id, true)
	}
	testing.SetOriginSend(chain.Coins{{"ugnot", 1_000}})
	Deposit(cross(cur))
	testing.SetOriginSend(nil)
	pkg := chain.PackageAddress("gno.land/r/raris/raris")
	testing.IssueCoins(pkg, chain.Coins{{"ugnot", 10_000}})

	reserved := runs[RunResearch(cross(cur), owner, shortlist, 40)]
	if reserved.choice != ids[0] || reserved.spent != 40 || len(reserved.receipts) != 4 ||
		reserved.assessments[1].reason != "budget-reserved-for-review" ||
		reserved.assessments[2].reason != "budget-reserved-for-review" {
		t.Fatalf("later screening consumed the review reserve: %v", reserved)
	}
	cheaper := runs[RunResearch(cross(cur), owner, shortlist, 50)]
	if cheaper.choice != ids[1] || cheaper.spent != 45 || len(cheaper.receipts) != 6 ||
		cheaper.assessments[0].reason != "insufficient-evidence-budget" ||
		cheaper.assessments[2].reason != "risk-limit" {
		t.Fatalf("the remaining budget did not complete the affordable review: %v", cheaper)
	}
}

func TestSwapBuyCeilingIncludesNativeResearch(t *testing.T) {
	v := &vault{balance: 500, wrapped: 400, limits: newPolicy(300, 400, 100, 75, 40, 80),
		allocated: map[string]int64{"pool": 100}}
	at := time.Date(2026, 12, 5, 0, 0, 0, 0, time.UTC).Unix()
	chargeDay(v, 250, at)
	o := &order{strategy: "pool", limit: 280}
	if ceiling := swapBuyCeiling(v, o, at); ceiling != 75 {
		t.Fatalf("delegated fill ceiling is %d, want 75", ceiling)
	}
	o.approved = true
	if ceiling := swapBuyCeiling(v, o, at); ceiling != 150 {
		t.Fatalf("daily fill ceiling is %d, want 150", ceiling)
	}
	if ceiling := swapBuyCeiling(v, o, at+daySeconds); ceiling != 200 {
		t.Fatalf("cumulative fill ceiling is %d, want 200", ceiling)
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
