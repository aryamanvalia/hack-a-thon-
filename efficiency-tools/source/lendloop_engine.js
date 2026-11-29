/* LendLoop engine — borrowing instead of buying, inside one building.
   Pure logic: no DOM. Every number it reports is counted, not modelled.
   Ported from the team's LendLoop prototype (React) to plain JS. */

var LL_CATS = ["Tools", "Electronics", "Party & Events", "Travel", "Kitchen", "Outdoors"];
var LL_SPOTS = ["Building Lobby", "Security Gate", "Doorstep"];

/* A starting society so the tool is not empty on first open.
   Everything here is marked demo:true and is never counted in your own totals. */
var LL_SEED = {
  society: "Greenwood Heights",
  items: [
    {id:"i00", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"Bosch impact drill kit", cat:"Tools", spot:"Building Lobby", newPrice:4200,
     desc:"Corded impact drill with 4 masonry bits, 2 wood bits and a carry case. Good for concrete walls.", demo:true},
    {id:"i01", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"6-step aluminium ladder", cat:"Tools", spot:"Security Gate", newPrice:3100,
     desc:"Light enough to carry up one floor. Please return it to the gate, not my door.", demo:true},
    {id:"i02", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Sewing machine", cat:"Tools", spot:"Doorstep", newPrice:8900,
     desc:"Basic straight and zigzag stitch. I can show you how to thread it.", demo:true},
    {id:"i03", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"Socket and spanner set", cat:"Tools", spot:"Security Gate", newPrice:1800,
     desc:"Metric, 8 to 22 mm, in a hard case. Everything is in there, please check before you go.", demo:true},
    {id:"i04", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Cordless screwdriver", cat:"Tools", spot:"Doorstep", newPrice:2400,
     desc:"Small, light, charges on USB-C. Perfect for flat-pack furniture.", demo:true},
    {id:"i05", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"Stud finder and spirit level", cat:"Tools", spot:"Building Lobby", newPrice:1200,
     desc:"Saves you drilling into a pipe. The level is 60 cm.", demo:true},
    {id:"i06", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Hand saw and mitre box", cat:"Tools", spot:"Doorstep", newPrice:900,
     desc:"For cutting skirting or dowel at a clean angle.", demo:true},
    {id:"i07", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"Tile cutter", cat:"Tools", spot:"Security Gate", newPrice:2600,
     desc:"Manual scoring cutter, up to 400 mm tiles. Heavy.", demo:true},
    {id:"i08", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Portable projector + HDMI cable", cat:"Electronics", spot:"Doorstep", newPrice:12000,
     desc:"1080p, bright enough with the lights off. Comes with a 3 m HDMI cable and a tripod.", demo:true},
    {id:"i09", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"DSLR camera with 18-55 lens", cat:"Electronics", spot:"Doorstep", newPrice:38000,
     desc:"Two batteries and a 32 GB card. Please do not change the lens outdoors.", demo:true},
    {id:"i10", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"Tripod and ring light", cat:"Electronics", spot:"Building Lobby", newPrice:3200,
     desc:"For school presentations and video calls. The ring light clamps to a desk.", demo:true},
    {id:"i11", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Label printer", cat:"Electronics", spot:"Doorstep", newPrice:4500,
     desc:"Thermal, no ink. I will give you a part roll of labels.", demo:true},
    {id:"i12", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Power bank, 20000 mAh", cat:"Electronics", spot:"Security Gate", newPrice:2200,
     desc:"Two USB-C ports. Fully charged when it leaves me.", demo:true},
    {id:"i13", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"Noise-cancelling headphones", cat:"Electronics", spot:"Doorstep", newPrice:9000,
     desc:"Over-ear, with the case. Good for exam revision.", demo:true},
    {id:"i14", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"Bluetooth party speaker", cat:"Party & Events", spot:"Security Gate", newPrice:9500,
     desc:"Loud enough for the terrace. Battery lasts about 6 hours at half volume.", demo:true},
    {id:"i15", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"6 folding chairs", cat:"Party & Events", spot:"Building Lobby", newPrice:5400,
     desc:"For when more people turn up than you have chairs. Stack them back please.", demo:true},
    {id:"i16", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"Folding trestle table", cat:"Party & Events", spot:"Building Lobby", newPrice:3400,
     desc:"180 cm. Folds in half and fits in a lift.", demo:true},
    {id:"i17", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"String lights, 20 m", cat:"Party & Events", spot:"Doorstep", newPrice:1100,
     desc:"Warm white, mains powered. Please coil them, do not bundle them.", demo:true},
    {id:"i18", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Chafing dish and serving spoons", cat:"Party & Events", spot:"Doorstep", newPrice:2800,
     desc:"Keeps food warm for a crowd. Return it clean and I will not say anything.", demo:true},
    {id:"i19", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Carrom board", cat:"Party & Events", spot:"Building Lobby", newPrice:2900,
     desc:"All the coins and the striker are in the bag. Powder is yours to buy.", demo:true},
    {id:"i20", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"Baby car seat (9-18 kg)", cat:"Travel", spot:"Building Lobby", newPrice:6500,
     desc:"Outgrown by ours. Washed covers.", demo:true},
    {id:"i21", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"Large check-in suitcase", cat:"Travel", spot:"Doorstep", newPrice:4800,
     desc:"Four wheels, 28 inch. Sits in my loft for 50 weeks of the year.", demo:true},
    {id:"i22", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"Cabin suitcase", cat:"Travel", spot:"Doorstep", newPrice:3200,
     desc:"Fits most hand-baggage limits. Soft shell.", demo:true},
    {id:"i23", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Travel cot", cat:"Travel", spot:"Building Lobby", newPrice:5600,
     desc:"Folds into its own bag. Mattress wipes clean.", demo:true},
    {id:"i24", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Roof rack straps and bungees", cat:"Travel", spot:"Security Gate", newPrice:800,
     desc:"Four ratchet straps. Check them yourself before you load anything.", demo:true},
    {id:"i25", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Stand mixer with dough hook", cat:"Kitchen", spot:"Building Lobby", newPrice:18000,
     desc:"Heavy. Bring a bag. Dough hook, whisk and flat beater included.", demo:true},
    {id:"i26", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"Pressure cooker, 7 litre", cat:"Kitchen", spot:"Doorstep", newPrice:3600,
     desc:"For when you are cooking for twenty. Gasket replaced this year.", demo:true},
    {id:"i27", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"Cake turntable and piping nozzles", cat:"Kitchen", spot:"Doorstep", newPrice:1400,
     desc:"Twelve nozzles, two bags. Everything washes in the sink.", demo:true},
    {id:"i28", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Ice cream maker", cat:"Kitchen", spot:"Doorstep", newPrice:5200,
     desc:"The bowl needs a night in the freezer first, so plan ahead.", demo:true},
    {id:"i29", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"Electric kettle, 1.7 litre", cat:"Kitchen", spot:"Security Gate", newPrice:1500,
     desc:"Spare one. Useful if yours dies mid-exam-season.", demo:true},
    {id:"i30", owner:"n-aisha", ownerName:"Aisha Qureshi", ownerFlat:"Wing A, Flat 203",
     title:"Waffle iron", cat:"Kitchen", spot:"Doorstep", newPrice:2700,
     desc:"Non-stick, still good. Comes with the little measuring cup.", demo:true},
    {id:"i31", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"2-person camping tent", cat:"Outdoors", spot:"Doorstep", newPrice:5400,
     desc:"Used twice. Pegs and the fly sheet are all there \u2014 please check before you leave.", demo:true},
    {id:"i32", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Sleeping bags, pair", cat:"Outdoors", spot:"Doorstep", newPrice:3800,
     desc:"Washed after the last trip. Rated for mild nights, not the hills in winter.", demo:true},
    {id:"i33", owner:"n-meera", ownerName:"Meera Pillai", ownerFlat:"Wing C, Flat 203",
     title:"Badminton set", cat:"Outdoors", spot:"Building Lobby", newPrice:1600,
     desc:"Four racquets, a net and a tube of shuttles.", demo:true},
    {id:"i34", owner:"n-rahul", ownerName:"Rahul Menon", ownerFlat:"Wing B, Flat 104",
     title:"Cricket kit bag", cat:"Outdoors", spot:"Security Gate", newPrice:7400,
     desc:"Bat, pads, gloves and a helmet. The helmet is a medium.", demo:true},
    {id:"i35", owner:"n-vikram", ownerName:"Vikram Desai", ownerFlat:"Wing C, Flat 606",
     title:"Bicycle pump and puncture kit", cat:"Outdoors", spot:"Security Gate", newPrice:700,
     desc:"Floor pump with a gauge. Fits both valve types.", demo:true},
    {id:"i36", owner:"n-priya", ownerName:"Priya Sharma", ownerFlat:"Wing A, Flat 402",
     title:"Cool box, 25 litre", cat:"Outdoors", spot:"Building Lobby", newPrice:2300,
     desc:"With two freezer blocks. Keeps things cold most of a day.", demo:true}
  ],
  iso: [
    {id:"r-neha", by:"n-neha", byName:"Neha Iyer", byFlat:"Wing B, Flat 702",
     title:"Glue gun + extension cord", when:"tonight",
     note:"Looking for a glue gun and an extension cord for my kid's school project tonight.", state:"open", demo:true},
    {id:"r-arjun", by:"n-arjun", byName:"Arjun Rao", byFlat:"Wing A, Flat 105",
     title:"Car vacuum cleaner", when:"this Sunday",
     note:"Anyone have a car vacuum I can borrow for an hour on Sunday?", state:"open", demo:true},
    {id:"r-zara", by:"n-zara", byName:"Zara Khan", byFlat:"Wing B, Flat 301",
     title:"Cake turntable + piping nozzles", when:"tomorrow",
     note:"Need a cake turntable and piping nozzles for a birthday bake tomorrow.", state:"open", demo:true}
  ]
};

/* ---------- small helpers ---------- */

function llId(p){ return p + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random()*1e6).toString(36); }

function llToday(){ var d = new Date(); return llDateStr(d); }

function llDateStr(d){
  function p(n){ return (n < 10 ? "0" : "") + n; }
  return d.getFullYear() + "-" + p(d.getMonth()+1) + "-" + p(d.getDate());
}

function llParse(s){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if(!m) return null;
  var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if(d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return d;
}

/* Inclusive: borrowing on the 5th and returning on the 5th is one day. */
function llDays(from, to){
  var a = llParse(from), b = llParse(to);
  if(!a || !b) return 0;
  var n = Math.round((b - a) / 86400000) + 1;
  return n > 0 ? n : 0;
}

function llMoney(n){
  n = Math.round(Number(n) || 0);
  var s = String(Math.abs(n)), out = "", i;
  if(s.length > 3){
    var last3 = s.slice(-3), rest = s.slice(0, -3);
    rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    out = rest + "," + last3;
  } else out = s;
  return (n < 0 ? "-" : "") + "₹" + out;
}

/* ---------- what a borrow costs ----------
   Nothing. Everything in LendLoop is free to borrow: no rent, no deposit, no money
   between neighbours at all. What the tool still works out is how long you have it
   for, and what buying the thing instead would have cost you. */
function llQuote(item, from, to){
  var d = llDays(from, to);
  return {days:d, free:true, instead:Math.round(Number(item && item.newPrice) || 0)};
}

/* ---------- what state a listing is in ---------- */

function llItemState(item, reqs, meId){
  if(item.owner === meId) return "yours";
  if(item.paused) return "paused";
  var out = (reqs || []).some(function(r){ return r.itemId === item.id && r.state === "out"; });
  if(out) return "borrowed";
  return "available";
}

function llStateLabel(st){
  return {yours:"Your listing", paused:"Paused by the owner",
          borrowed:"Out with a neighbour", available:"Available"}[st] || st;
}

/* ---------- search and filter ---------- */

function llSearch(items, opts){
  opts = opts || {};
  var q = String(opts.q || "").toLowerCase().trim();
  var cat = opts.cat || "All";
  var free = !!opts.freeOnly;
  var hideMine = !!opts.hideMine, me = opts.me;
  return (items || []).filter(function(it){
    if(hideMine && it.owner === me) return false;
    if(cat !== "All" && it.cat !== cat) return false;
    if(free && it.mode !== "free") return false;
    if(!q) return true;
    return (it.title + " " + (it.desc || "") + " " + it.cat + " " + (it.ownerName || ""))
             .toLowerCase().indexOf(q) >= 0;
  });
}

/* ---------- listing and borrowing, with the rules stated ---------- */

function llCheckItem(d){
  var e = [];
  if(!String(d.title || "").trim()) e.push("Give your item a name.");
  if(LL_CATS.indexOf(d.cat) < 0) e.push("Pick a category.");
  if(Number(d.newPrice) < 0) e.push("A price cannot be negative.");
  if(LL_SPOTS.indexOf(d.spot) < 0) e.push("Pick a handover spot.");
  return e;
}

function llCheckRequest(item, from, to, meId){
  var e = [];
  if(!item) { return ["That item is gone."]; }
  if(item.owner === meId) e.push("This is your own listing.");
  if(!llParse(from) || !llParse(to)) e.push("Pick both dates.");
  else {
    if(llDays(from, to) < 1) e.push("The return date cannot be before the pickup date.");
    if(llParse(from) < llParse(llToday())) e.push("Pick today or a later date.");
    if(llDays(from, to) > 30) e.push("Thirty days is the longest a single borrow can run.");
  }
  return e;
}

/* ---------- the honest impact panel ----------
   Only two things here are counted from what actually happened in this app.
   Everything a lending app usually claims (CO2, "waste prevented", raw
   materials) is modelled, not measured, so this tool refuses to print it.   */

function llImpact(items, reqs, meId){
  var mine = (items || []).filter(function(i){ return i.owner === meId && !i.demo; });
  var done = (reqs || []).filter(function(r){ return r.state === "out" || r.state === "returned"; });
  var borrowed = done.filter(function(r){ return r.borrower === meId; });
  var lent = done.filter(function(r){ return r.ownerId === meId; });

  function dayCount(list){ return list.reduce(function(a, r){ return a + llDays(r.from, r.to); }, 0); }

  /* borrowing costs nothing here, so what you did not spend is simply the price the
     owner put on the thing \u2014 for the borrows where an owner gave one at all. */
  var priced = borrowed.filter(function(r){ return Number(r.newPrice) > 0; });
  var notSpent = priced.reduce(function(a, r){ return a + Number(r.newPrice); }, 0);
  var unpriced = borrowed.length - priced.length;

  return {
    listed: mine.length,
    borrowed: borrowed.length,
    lent: lent.length,
    borrowDays: dayCount(borrowed),
    lentDays: dayCount(lent),
    notSpent: notSpent,
    unpriced: unpriced,
    /* every one of these is a count of events in this app, nothing inferred */
    exact: true
  };
}

function llBadges(st){
  var out = [];
  if(st.lent >= 3) out.push({name:"Trusted Lender", why:"lent " + st.lent + " times"});
  if(st.listed >= 3) out.push({name:"Community Hero", why:"listed " + st.listed + " items"});
  if(st.borrowed >= 1 && st.lent >= 1) out.push({name:"Helpful Neighbour", why:"both borrowed and lent"});
  return out;
}

/* ---------- the borrow state machine ----------
   pending -> accepted -> out -> returned
   pending -> declined;  pending|accepted -> cancelled                        */

var LL_FLOW = {
  pending:   ["accepted", "declined", "cancelled"],
  accepted:  ["out", "cancelled"],
  out:       ["returned"],
  returned:  [],
  declined:  [],
  cancelled: []
};

function llCanMove(from, to){ return (LL_FLOW[from] || []).indexOf(to) >= 0; }

function llMove(req, to){
  if(!llCanMove(req.state, to)) return {ok:false, why:"A borrow cannot go from " + req.state + " to " + to + "."};
  req.state = to;
  req.at = req.at || {};
  req.at[to] = new Date().toISOString();
  return {ok:true};
}

/* Who is allowed to press which button. The owner lends; the borrower asks. */
function llActions(req, meId){
  var out = [];
  var owner = req.ownerId === meId, borrower = req.borrower === meId;
  if(req.state === "pending"){
    if(owner){ out.push({to:"accepted", label:"Accept"}); out.push({to:"declined", label:"Decline"}); }
    if(borrower) out.push({to:"cancelled", label:"Cancel request"});
  } else if(req.state === "accepted"){
    if(owner) out.push({to:"out", label:"Handed over", needsCheckin:true});
    if(borrower) out.push({to:"cancelled", label:"Cancel"});
  } else if(req.state === "out"){
    if(owner) out.push({to:"returned", label:"Returned to me"});
  }
  return out;
}

function llOverdue(req, today){
  if(req.state !== "out") return 0;
  var due = llParse(req.to), now = llParse(today || llToday());
  if(!due || !now || now <= due) return 0;
  return Math.round((now - due) / 86400000);
}

if(typeof module !== "undefined" && module.exports){
  module.exports = {LL_CATS:LL_CATS, LL_SPOTS:LL_SPOTS, LL_SEED:LL_SEED, llDays:llDays, llQuote:llQuote,
    llItemState:llItemState, llSearch:llSearch, llCheckItem:llCheckItem, llCheckRequest:llCheckRequest,
    llImpact:llImpact, llBadges:llBadges, llCanMove:llCanMove, llMove:llMove, llActions:llActions,
    llOverdue:llOverdue, llMoney:llMoney, llToday:llToday, llDateStr:llDateStr, llId:llId,
    llStateLabel:llStateLabel, llParse:llParse};
}
