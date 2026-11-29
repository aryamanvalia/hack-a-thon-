var L = require("./lendloop_engine.js");
var n = 0;
function ok(c, m){ n++; if(!c){ console.log("FAIL:", m); process.exit(1); } }

/* ---- days are inclusive ---- */
ok(L.llDays("2026-03-05", "2026-03-05") === 1, "same day is one day");
ok(L.llDays("2026-03-05", "2026-03-07") === 3, "three days");
ok(L.llDays("2026-03-07", "2026-03-05") === 0, "backwards is zero");
ok(L.llDays("2026-02-27", "2026-03-02") === 4, "across a month end");
ok(L.llDays("2028-02-27", "2028-03-01") === 4, "across a leap-year February");
ok(L.llDays("bad", "2026-03-05") === 0, "nonsense is zero");
ok(L.llParse("2026-02-30") === null, "a date that does not exist is refused");

/* ---- borrowing is free, and says what buying would have cost ---- */
var q = L.llQuote({newPrice:4200}, "2026-03-05", "2026-03-07");
ok(q.days === 3 && q.free === true, "three days, free: " + JSON.stringify(q));
ok(q.instead === 4200, "and it carries what buying one would have cost");
ok(L.llQuote({}, "2026-03-05", "2026-03-05").instead === 0, "no price given, nothing claimed");
ok(L.llMoney(1234567) === "\u20B912,34,567", "indian digit grouping: " + L.llMoney(1234567));

/* ---- listing rules ---- */
ok(L.llCheckItem({title:"", cat:"Tools", spot:"Doorstep"}).length === 1, "a nameless item is refused");
ok(L.llCheckItem({title:"Drill", cat:"Tools", newPrice:-5, spot:"Doorstep"})
    .join(" ").indexOf("cannot be negative") >= 0, "a negative price is refused");
ok(L.llCheckItem({title:"Drill", cat:"Nope", spot:"Doorstep"}).length === 1, "an unknown category is refused");
ok(L.llCheckItem({title:"Drill", cat:"Tools", newPrice:900, spot:"Doorstep"}).length === 0, "a good listing passes");

/* ---- borrow rules ---- */
var item = {id:"i1", owner:"me"};
ok(L.llCheckRequest(item, L.llToday(), L.llToday(), "me").join(" ").indexOf("your own") >= 0, "you cannot borrow your own thing");
var t = L.llToday();
var yest = L.llDateStr(new Date(Date.now() - 86400000));
ok(L.llCheckRequest({id:"i1", owner:"other"}, yest, t, "me").join(" ").indexOf("today or a later") >= 0, "no borrowing in the past");
ok(L.llCheckRequest({id:"i1", owner:"other"}, t, t, "me").length === 0, "today to today is fine");

/* ---- state machine ---- */
ok(L.llCanMove("pending", "accepted"), "pending can be accepted");
ok(!L.llCanMove("pending", "returned"), "a request cannot skip straight to returned");
ok(!L.llCanMove("declined", "accepted"), "a decline is final");
var r = {state:"pending", ownerId:"o", borrower:"b"};
ok(L.llMove(r, "returned").ok === false, "an illegal move is refused");
ok(r.state === "pending", "and changes nothing");
ok(L.llMove(r, "accepted").ok && r.state === "accepted", "a legal move works");
ok(r.at && r.at.accepted, "and is timestamped");

/* ---- who may press what ---- */
r = {state:"pending", ownerId:"o", borrower:"b"};
ok(L.llActions(r, "o").map(function(a){return a.to;}).join(",") === "accepted,declined", "the owner accepts or declines");
ok(L.llActions(r, "b").map(function(a){return a.to;}).join(",") === "cancelled", "the borrower may only cancel");
ok(L.llActions(r, "someone-else").length === 0, "a bystander gets no buttons");
r.state = "out";
ok(L.llActions(r, "b").length === 0, "the borrower cannot mark it returned");
ok(L.llActions(r, "o")[0].to === "returned", "only the owner closes the loop");

/* ---- listing state ---- */
var reqs = [{itemId:"i1", state:"out"}];
ok(L.llItemState({id:"i1", owner:"x"}, reqs, "me") === "borrowed", "an item that is out shows as out");
ok(L.llItemState({id:"i1", owner:"me"}, reqs, "me") === "yours", "your own listing says so first");
ok(L.llItemState({id:"i2", owner:"x", paused:true}, reqs, "me") === "paused", "paused beats available");
ok(L.llItemState({id:"i2", owner:"x"}, reqs, "me") === "available", "otherwise available");

/* ---- search ---- */
var items = L.LL_SEED.items;
ok(L.llSearch(items, {q:"impact drill"}).length === 1, "search finds the drill");
ok(L.llSearch(items, {q:"drill"}).length >= 2, "and a looser word matches the descriptions too");
ok(items.length >= 30, "the example society is properly stocked: " + items.length);
ok(items.every(function(i){ return i.mode === undefined || i.mode === "free"; }), "and nothing in it is for hire");
ok(L.llSearch(items, {q:"IMPACT DRILL"}).length === 1, "search ignores case");
ok(L.llSearch(items, {cat:"Travel"}).length === 5, "category filter");

ok(L.llSearch(items, {q:"zzzz"}).length === 0, "a miss is a miss");
ok(L.llSearch(items, {hideMine:true, me:"n-priya"}).every(function(i){ return i.owner !== "n-priya"; }), "your own items can be hidden");
ok(L.LL_CATS.every(function(c){ return L.llSearch(items, {cat:c}).length >= 3; }), "every category has something in it");

/* ---- impact: counted, never modelled ---- */
var st = L.llImpact(
  [{id:"a", owner:"me"}, {id:"b", owner:"me"}, {id:"c", owner:"other"}, {id:"d", owner:"me", demo:true}],
  [{state:"returned", borrower:"me", ownerId:"o", from:"2026-03-01", to:"2026-03-03", newPrice:4200},
   {state:"out",      borrower:"me", ownerId:"o", from:"2026-03-05", to:"2026-03-05", newPrice:3100},
   {state:"returned", borrower:"x",  ownerId:"me", from:"2026-03-01", to:"2026-03-02"},
   {state:"pending",  borrower:"me", ownerId:"o", from:"2026-03-09", to:"2026-03-12", newPrice:9999}],
  "me");
ok(st.listed === 2, "demo items are not counted as yours: " + st.listed);
ok(st.borrowed === 2 && st.lent === 1, "borrows and lends counted separately");
ok(st.borrowDays === 4, "borrow days add up inclusively: " + st.borrowDays);
ok(st.notSpent === 4200 + 3100, "money not spent adds the owners' prices: " + st.notSpent);
ok(st.unpriced === 0, "borrows with no price are counted separately");
ok(st.exact === true, "the panel is marked as counted, not estimated");

var badges = L.llBadges({lent:3, listed:3, borrowed:1});
ok(badges.length === 3, "three badges earned");
ok(L.llBadges({lent:0, listed:0, borrowed:0}).length === 0, "nothing is given away for free");

/* ---- overdue ---- */
ok(L.llOverdue({state:"out", to:"2026-03-05"}, "2026-03-08") === 3, "three days late");
ok(L.llOverdue({state:"out", to:"2026-03-05"}, "2026-03-05") === 0, "due today is not late");
ok(L.llOverdue({state:"returned", to:"2026-03-01"}, "2026-03-08") === 0, "a returned item is never late");

console.log(n + " checks");
console.log("LENDLOOP ENGINE PASS");
