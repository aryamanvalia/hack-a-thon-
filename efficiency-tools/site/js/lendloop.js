(function(){
  var PFX = "ll-";
  var ROOT = document.getElementById("tool-lend");
  // "#thing" means "#ll-thing" inside this tool, so the tools cannot reach each other
  function fix(sel){
    return String(sel).replace(/#([A-Za-z][\w-]*)/g, function(_, id){ return "#" + PFX + id; })
                      .replace(/\[name="([^"]+)"\]/g, function(_, n){ return '[name="' + PFX + n + '"]'; });
  }
  // elements a tool builds at runtime keep their plain ids, so fall back to those.
  // Every lookup stays inside this tool's root either way, so tools cannot collide.
  var $ = function(s){ return ROOT.querySelector(fix(s)) || ROOT.querySelector(s); };
  var $$ = function(s){ var a = ROOT.querySelectorAll(fix(s)); if(!a.length) a = ROOT.querySelectorAll(s); return [].slice.call(a); };
  function $id(id){ return document.getElementById(PFX + id) || ROOT.querySelector("#" + id); }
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

/* LendLoop — interface. Account, listings, ISO board, borrowing, returns. */
(function(){
"use strict";

var KEY = "lendloop.v1";
var S = {acct:null, flash:null, items:[], reqs:[], iso:[], msgs:[], q:"", cat:"All", freeOnly:false, sort:"new",
         open:null, shared:false, db:null, tab:"explore"};

/* ---------- category artwork (drawn here, nothing loaded) ---------- */
var ICON = {
  "Tools":'<path d="M14 7a4 4 0 0 1-5.3 3.8L5 14.5 4 20l5.5-1 3.7-3.7A4 4 0 1 0 14 7Z"/><path d="M15.5 8.5 20 4"/>',
  "Electronics":'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 20h8M12 17v3"/>',
  "Party & Events":'<path d="M4 20 9 9l6 6-11 5Z"/><path d="M14 4v3M18 7l2-2M17 11h3"/>',
  "Travel":'<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
  "Kitchen":'<path d="M7 3v8a3 3 0 0 0 6 0V3"/><path d="M10 11v10"/><path d="M18 3c-1.5 2-2 4-2 7h3V3Z"/><path d="M18 10v11"/>',
  "Outdoors":'<path d="m12 3 9 17H3l9-17Z"/><path d="m8.5 12 3.5 3 3.5-3"/>'
};
function icon(cat, cls){
  return '<svg class="llic ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
         'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
         (ICON[cat] || ICON.Tools) + '</svg>';
}

function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}

/* ---------- storage ----------
   Two layers. LOCAL always exists and lives in this browser. SHARED is the artifact's
   own database: when it is reachable, everyone who opens the page reads and writes the
   same listings, and that is what makes this a lending library rather than a notepad.
   The example society is never written to either store. */
var LOCAL = {items:[], iso:[], reqs:[], msgs:[]};
var REMOTE = {items:[], iso:[], reqs:[], msgs:[]};
var DB = null, SHARED = false, shareWhy = "Looking for the shared database\u2026";

function load(){
  try{
    var raw = localStorage.getItem(KEY);
    if(raw){
      var d = JSON.parse(raw);
      S.acct = d.acct || null;
      LOCAL.items = d.items || []; LOCAL.reqs = d.reqs || [];
      LOCAL.iso = d.iso || []; LOCAL.msgs = d.msgs || [];
    }
  }catch(e){ /* private window, blocked storage: carry on in memory */ }
  recompute();
}
function save(){
  try{
    localStorage.setItem(KEY, JSON.stringify({acct:S.acct, items:LOCAL.items,
      reqs:LOCAL.reqs, iso:LOCAL.iso, msgs:LOCAL.msgs}));
  }catch(e){}
}
function src(){ return SHARED ? REMOTE : LOCAL; }
function recompute(){
  var d = src();
  S.items = LL_SEED.items.concat(d.items || []);
  S.iso = LL_SEED.iso.concat(d.iso || []);
  S.reqs = (d.reqs || []).slice();
  S.msgs = (d.msgs || []).slice();
}

/* every change goes through one of these, so local and shared stay in step */
function put(kind, row){
  var list = LOCAL[kind], i = -1, k;
  for(k = 0; k < list.length; k++) if(list[k].id === row.id) i = k;
  if(i >= 0) list[i] = row; else list.unshift(row);
  save();
  if(SHARED && DB){
    try{
      DB.collection(kind).doc(row.id).set(row).catch(function(e){ shareFail(e); });
    }catch(e){ shareFail(e); }
  } else recompute();
}
function drop(kind, id){
  LOCAL[kind] = LOCAL[kind].filter(function(x){ return x.id !== id; });
  save();
  if(SHARED && DB){
    try{ DB.collection(kind).doc(id).delete().catch(function(e){ shareFail(e); }); }
    catch(e){ shareFail(e); }
  } else recompute();
}
function shareFail(e){
  SHARED = false;
  shareWhy = (e && e.code === "permission_denied")
    ? "You can open this page but not add to its shared list, so your listings are staying in this browser."
    : "The shared list could not be written to, so your listings are staying in this browser.";
  recompute(); render();
}

/* ---------- the shared database ---------- */
function dbStart(){
  if(!(window.claude && window.claude.use)){
    shareWhy = "This copy is running outside Claude, so there is no shared society \u2014 " +
      "everything you add stays in this browser."; shareLine(); return;
  }
  var done = false;
  setTimeout(function(){ if(!done){ shareWhy = "The shared database did not answer."; shareLine(); } }, 10500);
  window.claude.use("db").then(function(db){
    done = true;
    if(!db){ shareWhy = "The shared database is not available here, so listings stay in this browser."; shareLine(); return; }
    DB = db;
    ["items", "iso", "reqs", "msgs"].forEach(function(kind){
      try{
        DB.collection(kind).onSnapshot(function(snap){
          REMOTE[kind] = snap.docs.map(function(d){ return d.data(); })
                                  .filter(function(x){ return x && x.id; });
          if(!SHARED){ SHARED = true; shareWhy = ""; pushUp(); }
          recompute(); render();
        }, function(e){ shareFail(e); });
      }catch(e){ shareFail(e); }
    });
  }).catch(function(){ done = true;
    shareWhy = "The shared database could not be started."; shareLine(); });
}
/* anything listed before the database answered is sent up once */
var pushedUp = false;
function pushUp(){
  if(pushedUp || !DB) return;
  pushedUp = true;
  ["items", "iso", "reqs", "msgs"].forEach(function(kind){
    (LOCAL[kind] || []).forEach(function(row){
      try{ DB.collection(kind).doc(row.id).set(row).catch(function(){}); }catch(e){}
    });
  });
}
function shareLine(){
  var el = $("#share-state");
  if(!el) return;
  el.innerHTML = SHARED
    ? "<b>Shared society: on.</b> Everyone who opens this page sees the same listings, and " +
      "anything you add appears for them straight away."
    : "<b>Shared society: off.</b> " + esc(shareWhy) + "";
}

function meId(){ return S.acct ? S.acct.id : "__nobody__"; }
function meFlat(){ return S.acct ? (S.acct.wing + ", Flat " + S.acct.flat) : ""; }

/* ---------- the account gate ---------- */
function renderAcct(){
  var box = $("#acct");
  if(!box) return;
  if(!S.acct){
    box.className = "card llgate";
    box.innerHTML =
      '<div class="llgate-art">' + joinArt() + '</div>' +
      '<div class="llgate-body">' +
        '<h2 style="margin-top:0">Join your building</h2>' +
        '<p class="sub">LendLoop only works if neighbours can tell who they are handing a drill to. ' +
        'Make an account and your name and flat number are shown to the people you borrow from — nothing else.</p>' +
        '<div class="grid2">' +
          '<div><label class="f" for="ll-name">Your name</label><input type="text" id="ll-name" placeholder="e.g. Aarav Shah" autocomplete="name"></div>' +
          '<div><label class="f" for="ll-society">Building or society</label><input type="text" id="ll-society" value="Greenwood Heights"></div>' +
          '<div><label class="f" for="ll-wing">Wing</label><input type="text" id="ll-wing" placeholder="e.g. Wing A"></div>' +
          '<div><label class="f" for="ll-flat">Flat number</label><input type="text" id="ll-flat" placeholder="e.g. 301"></div>' +
        '</div>' +
        '<div class="actions"><button type="button" class="btn primary" id="ll-join">Create my account</button>' +
        '<button type="button" class="btn sm" id="ll-guest">Look around first</button></div>' +
        '<p class="hint" id="ll-join-note"></p>' +
        '<p class="hint"><b>Where this is kept:</b> in this browser, on this device. There is no server, ' +
        'no password and no email. Clearing your site data deletes the account, and nobody else can see it ' +
        'unless you turn on the shared society below.</p>' +
      '</div>';
    return;
  }
  box.className = "card llwho";
  var st = llImpact(S.items, S.reqs, meId());
  var badges = llBadges(st);
  box.innerHTML =
    '<div class="llav">' + esc(S.acct.name.slice(0,1).toUpperCase()) + '</div>' +
    '<div class="llwho-t"><b>' + esc(S.acct.name) + '</b>' +
      '<span class="hint">' + esc(meFlat()) + ' · ' + esc(S.acct.society) + '</span>' +
      (badges.length ? '<span class="llbadges">' + badges.map(function(b){
        return '<span class="chip ok" title="' + esc(b.why) + '">' + esc(b.name) + '</span>'; }).join("") + '</span>' : '') +
    '</div>' +
    '<div class="llwho-a">' +
      '<span class="pill mono">' + st.listed + ' listed · ' + st.borrowed + ' borrowed · ' + st.lent + ' lent</span>' +
      '<button type="button" class="btn sm" id="ll-out">Sign out</button>' +
    '</div>';
}

function joinArt(){
  return '<svg viewBox="0 0 120 92" fill="none" aria-hidden="true">' +
    '<rect x="4" y="26" width="46" height="62" rx="5" stroke="var(--line)" stroke-width="2" fill="var(--surface-2)"/>' +
    '<rect x="70" y="14" width="46" height="74" rx="5" stroke="var(--line)" stroke-width="2" fill="var(--surface-2)"/>' +
    '<g fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2">' +
    '<rect x="12" y="36" width="12" height="10" rx="2"/><rect x="30" y="36" width="12" height="10" rx="2"/>' +
    '<rect x="12" y="54" width="12" height="10" rx="2"/><rect x="30" y="54" width="12" height="10" rx="2"/>' +
    '<rect x="78" y="24" width="12" height="10" rx="2"/><rect x="96" y="24" width="12" height="10" rx="2"/>' +
    '<rect x="78" y="42" width="12" height="10" rx="2"/><rect x="96" y="42" width="12" height="10" rx="2"/>' +
    '<rect x="78" y="60" width="12" height="10" rx="2"/><rect x="96" y="60" width="12" height="10" rx="2"/></g>' +
    '<path d="M50 50h20" stroke="var(--orange)" stroke-width="2.4" stroke-dasharray="4 4"/>' +
    '<circle cx="60" cy="50" r="9" fill="var(--bg)" stroke="var(--orange)" stroke-width="2.4"/>' +
    '<path d="M56 50.4l2.6 2.6L64 47.6" stroke="var(--orange)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
}

/* ---------- explore ---------- */
function renderChips(){
  var row = $("#cats");
  if(!row) return;
  row.innerHTML = ["All"].concat(LL_CATS).map(function(c){
    return '<button type="button" class="chipbtn' + (S.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' +
      (c === "All" ? "" : icon(c, "sm")) + esc(c) + '</button>';
  }).join("");
}

function itemCard(it){
  var st = llItemState(it, S.reqs, meId());
  var price = "Free to borrow";
  return '<article class="llcard' + (st === "available" ? "" : " off") + '" data-item="' + esc(it.id) + '" tabindex="0" role="button">' +
    '<div class="llcard-top">' + icon(it.cat) +
      '<span class="llcat">' + esc(it.cat) + '</span>' +
      (it.demo ? '<span class="llchip demo">example</span>' : '') +
      '<span class="llchip ' + (st === "available" ? "ok" : st === "yours" ? "mine" : "off") + '">' + esc(llStateLabel(st)) + '</span>' +
    '</div>' +
    '<h3>' + esc(it.title) + '</h3>' +
    '<p>' + esc((it.desc || "").slice(0, 110)) + ((it.desc || "").length > 110 ? "…" : "") + '</p>' +
    '<div class="llcard-foot">' +
      '<span class="llprice free">' + price + '</span>' +
      (it.newPrice > 0 ? '<span class="hint">buying one: about ' + llMoney(it.newPrice) + '</span>' : '') +
      '<span class="hint llowner">' + esc(it.ownerName) + ' · ' + esc(it.ownerFlat || "") + '</span>' +
    '</div></article>';
}

function renderExplore(){
  var grid = $("#grid");
  if(!grid) return;
  var list = llSearch(S.items, {q:S.q, cat:S.cat, freeOnly:S.freeOnly});
  if(S.sort === "az") list = list.slice().sort(function(a, b){ return a.title.localeCompare(b.title); });
  else if(S.sort === "save") list = list.slice().sort(function(a, b){ return (b.newPrice || 0) - (a.newPrice || 0); });
  var cnt = $("#count");
  if(cnt) cnt.textContent = list.length + (list.length === 1 ? " item" : " items") +
      " in " + esc((S.acct && S.acct.society) || LL_SEED.society);
  if(!list.length){
    grid.innerHTML = '<div class="callout">No items match that. Try another word, or ask for it on the ' +
      '<button type="button" class="linklike" data-tab2="iso">ISO board</button> so a neighbour can offer one.</div>';
    return;
  }
  grid.innerHTML = list.map(itemCard).join("");
}

/* ---------- one item, opened ---------- */
function renderDetail(){
  var box = $("#detail");
  if(!box) return;
  if(!S.open){ box.hidden = true; box.innerHTML = ""; return; }
  var it = S.items.filter(function(i){ return i.id === S.open; })[0];
  if(!it){ S.open = null; box.hidden = true; return; }
  var st = llItemState(it, S.reqs, meId());
  var today = llToday();
  box.hidden = false;
  var thread = S.msgs.filter(function(m){ return m.itemId === it.id; });
  box.innerHTML =
    '<div class="lldet-head">' + icon(it.cat, "big") +
      '<div><span class="llcat">' + esc(it.cat) + '</span><h2>' + esc(it.title) + '</h2>' +
      '<p class="hint">Listed by <b>' + esc(it.ownerName) + '</b> · ' + esc(it.ownerFlat || "") + '</p></div>' +
      '<button type="button" class="btn sm" id="ll-close">Close</button></div>' +
    '<p>' + esc(it.desc || "No description given.") + '</p>' +
    '<div class="bigrow">' +
      '<div class="big good"><small>To borrow</small><strong>Free</strong></div>' +
      '<div class="big"><small>Handover</small><strong>' + esc(it.spot) + '</strong></div>' +
      '<div class="big"><small>Category</small><strong>' + esc(it.cat) + '</strong></div>' +
      (it.newPrice ? '<div class="big"><small>Buying one instead</small><strong>' + llMoney(it.newPrice) + '</strong></div>' : '') +
    '</div>' +
    (st !== "available"
      ? '<div class="callout warn">' + ({
          yours:"This is your own listing. Manage it from My activity.",
          paused:"The owner has paused this listing for now.",
          borrowed:"Someone is borrowing this right now. Check back once it is returned."
        }[st] || "") + '</div>'
      : (!S.acct
        ? '<div class="callout warn">Make an account first — the owner needs to know who is at the door.</div>'
        : '<div class="card inner"><h3 style="margin-top:0">Ask to borrow it</h3>' +
          '<div class="grid2">' +
            '<div><label class="f" for="ll-from">Pick it up</label><input type="date" id="ll-from" value="' + today + '" min="' + today + '"></div>' +
            '<div><label class="f" for="ll-to">Give it back</label><input type="date" id="ll-to" value="' + today + '" min="' + today + '"></div>' +
          '</div>' +
          '<label class="f" for="ll-note">A line for the owner</label>' +
          '<input type="text" id="ll-note" placeholder="e.g. Need it Saturday morning for one shelf.">' +
          '<div id="ll-quote" class="llquote"></div>' +
          '<div class="actions"><button type="button" class="btn primary" id="ll-ask">Send the request</button></div>' +
          '<p class="hint" id="ll-ask-note"></p></div>')) +
    '<div class="card inner"><h3 style="margin-top:0">Messages</h3>' +
      (thread.length
        ? '<div class="llthread">' + thread.map(function(m){
            return '<div class="llmsg' + (m.from === meId() ? " mine" : "") + '">' + esc(m.text) + '</div>'; }).join("") + '</div>'
        : '<p class="hint">Nothing sent yet.</p>') +
      (S.acct ? '<div class="inline" style="margin-top:8px"><input type="text" id="ll-msg" placeholder="Ask the owner something">' +
        '<button type="button" class="btn sm" id="ll-send">Send</button></div>' : '') +
      '<p class="hint"><b>Being straight with you:</b> the example neighbours are not real people and will never ' +
      'reply. Your messages are stored in this browser only. In a real building this is where the owner would answer.</p>' +
    '</div>';
  if(st === "available" && S.acct) quote();
  if(S.flash){
    var fn = $("#ll-ask-note");
    if(fn) fn.innerHTML = S.flash;
    S.flash = null;
  }
}

function quote(){
  var box = $("#ll-quote"), it = S.items.filter(function(i){ return i.id === S.open; })[0];
  if(!box || !it) return;
  var from = ($("#ll-from") || {}).value, to = ($("#ll-to") || {}).value;
  var bad = llCheckRequest(it, from, to, meId());
  if(bad.length){ box.innerHTML = '<p class="hint bad-text">' + esc(bad[0]) + '</p>'; return; }
  var q = llQuote(it, from, to);
  box.innerHTML = '<div class="llq">' +
    '<div class="llq-row"><span>How long you would have it</span><b>' + q.days +
      (q.days === 1 ? ' day' : ' days') + '</b></div>' +
    '<div class="llq-row"><span>What it costs you</span><b class="free">Nothing</b></div>' +
    (q.instead ? '<div class="llq-row tot"><span>What buying one would have cost</span><b>' +
      llMoney(q.instead) + '</b></div>' : '') +
    '<p class="hint">Everything in LendLoop is free: no rent, no deposit, no money between ' +
    'neighbours.' + (q.instead ? ' The last line is the owner\'s own estimate of what they paid, ' +
    'which is the only figure this tool has for what you did not spend.' : '') + '</p>' +
    '</div>';
}

/* ---------- ISO board ---------- */
function renderIso(){
  var box = $("#isolist");
  if(!box) return;
  var open = S.iso.filter(function(r){ return r.state === "open"; });
  if(!open.length){ box.innerHTML = '<div class="callout">No open requests right now. Post one if you need something.</div>'; return; }
  box.innerHTML = open.map(function(r){
    var mine = r.by === meId();
    return '<article class="lliso"><div class="lliso-h"><b>' + esc(r.title) + '</b>' +
      '<span class="llchip">needed ' + esc(r.when || "soon") + '</span>' +
      (r.demo ? '<span class="llchip demo">example</span>' : '') + '</div>' +
      '<p>' + esc(r.note || "") + '</p>' +
      '<div class="lliso-f"><span class="hint">' + esc(r.byName) + ' · ' + esc(r.byFlat || "") + '</span>' +
      (mine ? '<button type="button" class="btn sm" data-close="' + esc(r.id) + '">Close this — I found one</button>'
            : '<button type="button" class="btn sm" data-offer="' + esc(r.id) + '">I have one</button>') +
      '</div></article>';
  }).join("");
}

/* ---------- my activity ---------- */
function renderMine(){
  var box = $("#mine");
  if(!box) return;
  if(!S.acct){ box.innerHTML = '<div class="callout warn">Make an account to see your borrowing and lending here.</div>'; return; }
  var st = llImpact(S.items, S.reqs, meId());
  var mine = S.items.filter(function(i){ return i.owner === meId(); });
  var asBorrower = S.reqs.filter(function(r){ return r.borrower === meId(); });
  var asOwner = S.reqs.filter(function(r){ return r.ownerId === meId(); });

  function reqRow(r){
    var it = S.items.filter(function(i){ return i.id === r.itemId; })[0] || {title:"(deleted item)"};
    var late = llOverdue(r, llToday());
    var acts = llActions(r, meId());
    return '<div class="llreq ' + r.state + '">' +
      '<div class="llreq-h"><b>' + esc(it.title) + '</b><span class="llchip ' +
        ({pending:"",accepted:"ok",out:"warn",returned:"ok",declined:"off",cancelled:"off"}[r.state] || "") + '">' +
        esc(r.state) + '</span>' + (late ? '<span class="llchip bad">' + late + ' day' + (late>1?"s":"") + ' late</span>' : '') + '</div>' +
      '<p class="hint">' + esc(r.from) + ' → ' + esc(r.to) + ' · ' + llDays(r.from, r.to) + ' day' + (llDays(r.from,r.to)>1?"s":"") +
        ' · ' + (r.borrower === meId() ? "you borrow from " + esc(r.ownerName) : esc(r.borrowerName) + " borrows from you") + '</p>' +
      (r.note ? '<p class="hint">“' + esc(r.note) + '”</p>' : '') +
      (r.checkin ? '<p class="hint">Handover logged: ' + esc(r.checkin) + '</p>' : '') +
      (acts.some(function(a){ return a.needsCheckin; })
        ? '<label class="f" for="ll-cond-' + esc(r.id) + '">Note the condition as you hand it over</label>' +
          '<input type="text" id="ll-cond-' + esc(r.id) + '" placeholder="e.g. small scratch on the casing, cable fine">' +
          '<p class="hint">Written down by you, not photographed. A real version would take a picture at handover; ' +
          'this prototype does not, so nothing here is proof of anything.</p>'
        : '') +
      (acts.length ? '<div class="actions">' + acts.map(function(a){
        return '<button type="button" class="btn sm' + (a.to === "accepted" || a.to === "out" || a.to === "returned" ? " primary" : "") +
               '" data-move="' + esc(r.id) + '" data-to="' + a.to + '">' + esc(a.label) + '</button>'; }).join("") + '</div>' : '') +
      '</div>';
  }

  box.innerHTML =
    '<h2 style="margin-top:0">What you have actually done</h2>' +
    '<div class="bigrow">' +
      '<div class="big"><small>Items you have listed</small><strong>' + st.listed + '</strong></div>' +
      '<div class="big"><small>Times you borrowed</small><strong>' + st.borrowed + '</strong></div>' +
      '<div class="big"><small>Times you lent</small><strong>' + st.lent + '</strong></div>' +
      '<div class="big good"><small>Money you did not spend</small><strong>' + llMoney(st.notSpent) + '</strong></div>' +
      '<div class="big"><small>Days things were out</small><strong>' + st.borrowDays + '</strong></div>' +
    '</div>' +
    '<p class="hint"><b>Every number above is a count of things that happened in this app</b>, not a model. ' +
    '&ldquo;Money you did not spend&rdquo; is the owner’s stated price of the item minus the rent you actually paid, ' +
    'added up over your borrows. It assumes you would otherwise have bought one, which is the honest weak point — ' +
    'if you would have borrowed from a friend anyway, the real saving is zero.</p>' +
    '<div class="callout">' + noCo2() + '</div>' +

    '<h3>Your listings</h3>' +
    (mine.length ? mine.map(function(it){
      var out = llItemState(it, S.reqs, "__nobody__") === "borrowed";
      return '<div class="llreq"><div class="llreq-h"><b>' + esc(it.title) + '</b>' +
        '<span class="llchip">' + esc(it.cat) + '</span>' +
        (it.paused ? '<span class="llchip off">paused</span>' : '') +
        (out ? '<span class="llchip warn">out</span>' : '') + '</div>' +
        '<p class="hint">' + (it.mode === "free" ? "Free to borrow" : llMoney(it.rent) + " / day") +
        (it.deposit ? " · " + llMoney(it.deposit) + " deposit" : "") + ' · ' + esc(it.spot) + '</p>' +
        '<div class="actions">' +
          '<button type="button" class="btn sm" data-pause="' + esc(it.id) + '">' + (it.paused ? "Make it available" : "Pause it") + '</button>' +
          '<button type="button" class="btn sm" data-del="' + esc(it.id) + '">Remove</button>' +
        '</div></div>';
    }).join("") : '<p class="hint">Nothing listed yet. Everything in your flat that sits still for 50 weeks a year is a candidate.</p>') +

    '<h3>You are borrowing</h3>' +
    (asBorrower.length ? asBorrower.map(reqRow).join("") : '<p class="hint">Nothing borrowed right now.</p>') +

    '<h3>Neighbours are borrowing from you</h3>' +
    (asOwner.length ? asOwner.map(reqRow).join("") : '<p class="hint">No requests yet.</p>') +

    '<div class="actions" style="margin-top:18px"><button type="button" class="btn sm" id="ll-reset">Reset this tool to the example society</button></div>';
}

function noCo2(){
  return '<b>What this tool refuses to tell you.</b> Most sharing apps print a carbon figure next to every ' +
    'borrow. We do not, because we would have to invent it: the honest calculation needs the emissions of ' +
    'making that exact model, how long it would have lasted, and whether you would really have bought one. ' +
    'We know none of those three. A number we made up would look better on a poster and mean nothing, so ' +
    'the panel above stops at what we can count.';
}

/* ---------- actions ---------- */
function join(){
  var name = ($("#ll-name") || {}).value || "", society = ($("#ll-society") || {}).value || "",
      wing = ($("#ll-wing") || {}).value || "", flat = ($("#ll-flat") || {}).value || "";
  var note = $("#ll-join-note");
  var miss = [];
  if(!name.trim()) miss.push("your name");
  if(!society.trim()) miss.push("the building");
  if(!flat.trim()) miss.push("your flat number");
  if(miss.length){ if(note) note.innerHTML = '<span class="bad-text">Still need ' + esc(miss.join(", ")) + '.</span>'; return; }
  S.acct = {id: llId("u"), name: name.trim(), society: society.trim(),
            wing: (wing.trim() || "Wing A"), flat: flat.trim(), created: new Date().toISOString()};
  save(); render();
}

function listItem(){
  var d = {
    title: ($("#t") || {}).value || "",
    cat: ($("#c") || {}).value || "",
    desc: ($("#d") || {}).value || "",
    spot: ($("#s") || {}).value || "",
    newPrice: Number(($("#np") || {}).value || 0)
  };
  var note = $("#list-note");
  if(!S.acct){ if(note) note.innerHTML = '<span class="bad-text">Make an account first.</span>'; return; }
  var errs = llCheckItem(d);
  if(errs.length){ if(note) note.innerHTML = '<span class="bad-text">' + esc(errs.join(" ")) + '</span>'; return; }
  d.id = llId("i"); d.owner = meId(); d.ownerName = S.acct.name; d.ownerFlat = meFlat();
  d.title = d.title.trim(); d.created = new Date().toISOString();
  put("items", d);
  ["#ll-t", "#ll-d", "#ll-r", "#ll-dep", "#ll-np"].forEach(function(s){ var el = $(s); if(el) el.value = ""; });
  if(note) note.innerHTML = '<b>Listed.</b> ' + esc(d.title) + ' is now visible to everyone in ' + esc(S.acct.society) + '.';
  /* drop any filter, or the thing you just listed is invisible */
  S.q = ""; S.cat = "All"; S.freeOnly = false;
  var sb = $("#search"); if(sb) sb.value = "";
  var fo = $("#freeonly"); if(fo) fo.checked = false;
  S.open = d.id;
  showTab("explore"); render();
}

function ask(){
  var it = S.items.filter(function(i){ return i.id === S.open; })[0];
  var note = $("#ll-ask-note");
  if(!it || !S.acct) return;
  var from = ($("#ll-from") || {}).value, to = ($("#ll-to") || {}).value;
  var errs = llCheckRequest(it, from, to, meId());
  if(errs.length){ if(note) note.innerHTML = '<span class="bad-text">' + esc(errs.join(" ")) + '</span>'; return; }
  var q = llQuote(it, from, to);
  put("reqs", {id: llId("r"), itemId: it.id, borrower: meId(), borrowerName: S.acct.name,
    borrowerFlat: meFlat(), ownerId: it.owner, ownerName: it.ownerName, from: from, to: to,
    note: (($("#ll-note") || {}).value || "").trim(), state: "pending",
    newPrice: it.newPrice || 0,
    at: {pending: new Date().toISOString()}});
  /* render() rebuilds this panel, so the message has to survive the rebuild */
  S.flash = '<b>Request sent to ' + esc(it.ownerName) + '.</b> It is waiting in My activity. ' +
    (it.demo ? 'The example neighbours never answer, so accept it yourself there to walk through the rest.' : '');
  render();
}

function move(id, to){
  var r = S.reqs.filter(function(x){ return x.id === id; })[0];
  if(!r) return;
  if(to === "out"){
    var c = $("#ll-cond-" + id);
    r.checkin = (c && c.value.trim()) || "no condition note written";
    r.checkinAt = new Date().toISOString();
  }
  var res = llMove(r, to);
  if(res.ok) put("reqs", r);
  render();
}

function postIso(){
  var note = $("#iso-note");
  if(!S.acct){ if(note) note.innerHTML = '<span class="bad-text">Make an account first.</span>'; return; }
  var title = ($("#iso-t") || {}).value || "", when = ($("#iso-w") || {}).value || "",
      body = ($("#iso-n") || {}).value || "";
  if(!title.trim()){ if(note) note.innerHTML = '<span class="bad-text">Say what you are looking for.</span>'; return; }
  put("iso", {id: llId("q"), by: meId(), byName: S.acct.name, byFlat: meFlat(),
    title: title.trim(), when: when.trim() || "soon", note: body.trim(), state: "open",
    created: new Date().toISOString()});
  ["#ll-iso-t", "#ll-iso-w", "#ll-iso-n"].forEach(function(s){ var el = $(s); if(el) el.value = ""; });
  if(note) note.innerHTML = '<b>Your request is live on the board.</b> Neighbours who have one can offer it.';
  render();
}

/* ---------- tabs ---------- */
function showTab(name){
  S.tab = name;
  $$(".tabs button").forEach(function(b){
    var on = b.getAttribute("data-tab") === name;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  });
  $$("section.tab").forEach(function(s){
    s.hidden = s.getAttribute("data-tabid") !== name;
  });
}

/* ---------- render ---------- */
function render(){
  renderAcct(); renderChips(); renderExplore(); renderDetail(); renderIso(); renderMine();
  var c = $("#itemcount"); if(c) c.textContent = String(S.items.length);
  var l = $("#lend-society"); if(l) l.textContent = (S.acct && S.acct.society) || LL_SEED.society;
  shareLine();
}

/* ---------- wiring ---------- */
load();
showTab("explore");
render();
dbStart();

var R = $("#root") || document;

R.addEventListener("click", function(e){
  var t = e.target;
  function hit(sel){ return t.closest ? t.closest(sel) : null; }
  var b;
  if((b = hit(".tabs [data-tab]"))){ showTab(b.getAttribute("data-tab")); return; }
  if((b = hit("[data-tab2]"))){ showTab(b.getAttribute("data-tab2")); return; }
  if((b = hit("[data-cat]"))){ S.cat = b.getAttribute("data-cat"); renderChips(); renderExplore(); return; }
  if(hit("#ll-close")){ S.open = null; renderDetail(); return; }
  if((b = hit("[data-item]"))){ S.open = b.getAttribute("data-item"); renderDetail();
    var d = $("#detail"); if(d && d.scrollIntoView) d.scrollIntoView({block:"nearest"}); return; }
  if(hit("#ll-join")){ join(); return; }
  if(hit("#ll-guest")){ var g = $("#acct"); if(g) g.hidden = true; return; }
  if(hit("#ll-out")){ S.acct = null; S.open = null; save(); render(); return; }
  if(hit("#ll-ask")){ ask(); return; }
  if(hit("#ll-do-list")){ listItem(); return; }
  if(hit("#ll-iso-post")){ postIso(); return; }
  if((b = hit("[data-move]"))){ move(b.getAttribute("data-move"), b.getAttribute("data-to")); return; }
  if((b = hit("[data-pause]"))){
    var it = S.items.filter(function(i){ return i.id === b.getAttribute("data-pause"); })[0];
    if(it){ it.paused = !it.paused; put("items", it); render(); } return;
  }
  if((b = hit("[data-del]"))){
    drop("items", b.getAttribute("data-del")); render(); return;
  }
  if((b = hit("[data-close]"))){
    var q = S.iso.filter(function(x){ return x.id === b.getAttribute("data-close"); })[0];
    if(q){ q.state = "closed"; put("iso", q); render(); } return;
  }
  if((b = hit("[data-offer]"))){
    var q2 = S.iso.filter(function(x){ return x.id === b.getAttribute("data-offer"); })[0];
    if(q2){
      showTab("list");
      var ti = $("#t"); if(ti && !ti.value) ti.value = q2.title;
      var el = $("#list-note");
      if(el) el.innerHTML = 'Listing this for <b>' + esc(q2.byName) + '</b>, who asked for it on the board. ' +
        'Once it is listed they can request it like any other item.';
    }
    return;
  }
  if(hit("#ll-send")){
    var m = $("#ll-msg");
    if(m && m.value.trim() && S.open && S.acct){
      put("msgs", {id: llId("m"), itemId: S.open, from: meId(), fromName: S.acct.name,
        text: m.value.trim(), at: new Date().toISOString()});
      renderDetail();
    }
    return;
  }
  if(hit("#ll-reset")){
    (LOCAL.items || []).slice().forEach(function(x){ drop("items", x.id); });
    (LOCAL.iso || []).slice().forEach(function(x){ drop("iso", x.id); });
    (LOCAL.reqs || []).slice().forEach(function(x){ drop("reqs", x.id); });
    (LOCAL.msgs || []).slice().forEach(function(x){ drop("msgs", x.id); });
    S.open = null; recompute(); render(); return;
  }
});

R.addEventListener("input", function(e){
  var el = e.target, id = el.id || "";
  if(el === $("#search")){ S.q = el.value; renderExplore(); return; }
  if(id === "ll-from" || id === "ll-to") quote();
});

R.addEventListener("change", function(e){
  var el = e.target;
  if(el === $("#sortby")){ S.sort = el.value; renderExplore(); }
});

})();

})();
