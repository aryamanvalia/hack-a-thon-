(function(){
  var PFX = "bpm-";
  var ROOT = document.getElementById("tool-energy");
  // "#thing" means "#bpm-thing" inside this tool, so the tools cannot reach each other
  function fix(sel){
    return String(sel).replace(/#([A-Za-z][\w-]*)/g, function(_, id){ return "#" + PFX + id; })
                      .replace(/\[name="([^"]+)"\]/g, function(_, n){ return '[name="' + PFX + n + '"]'; });
  }
  // elements a tool builds at runtime keep their plain ids, so fall back to those.
  // Every lookup stays inside this tool's root either way, so tools cannot collide.
  var $ = function(s){ return ROOT.querySelector(fix(s)) || ROOT.querySelector(s); };
  var $$ = function(s){ var a = ROOT.querySelectorAll(fix(s)); if(!a.length) a = ROOT.querySelectorAll(s); return [].slice.call(a); };
  function $id(id){ return document.getElementById(PFX + id) || ROOT.querySelector("#" + id); }
// ==ENGINE-START==  pure maths. Nothing here guesses: every number comes from a reading you took.
var ESRC = {
  w3c: {short:"W3C", body:"W3C",
    title:"Battery Status API: the browser reports a level between 0 and 1, and may round it",
    url:"https://www.w3.org/TR/battery-status/"},
  eps: {short:"EU", body:"European Commission",
    title:"External power supplies: chargers must meet minimum efficiency, so the wall draws a little more than the laptop does",
    url:"https://energy-efficient-products.ec.europa.eu/product-list/external-power-supplies_en"},
  merc:{short:"MERC", body:"Maharashtra Electricity Regulatory Commission",
    title:"A residential tariff order: four consumption slabs, a monthly fixed charge, and a separate per-unit wheeling charge",
    url:"https://merc.gov.in/wp-content/uploads/2025/01/Executive-Summay-English-MITL-SIA-239-of-2024.pdf"},
  bill:{short:"Bill guide", body:"Shriram Finance",
    title:"Understanding your electricity bill: slab-based energy charges, fixed charges, fuel adjustment and electricity duty",
    url:"https://www.shriramfinance.in/bbps/articles/understanding-your-electricity-bill"},
  un:  {short:"UN", body:"United Nations",
    title:"Sustainable Development Goal 12: responsible consumption and production",
    url:"https://sdgs.un.org/goals/goal12"}
};

var CAP_MIN = 5, CAP_MAX = 250;        // watt-hours: a phone at one end, a big laptop at the other
var MIN_MINUTES = 3;                   // under this, quantisation swamps the answer
var MIN_DROP = 1;                      // percent

function r1(x){ return Math.round(x * 10) / 10; }
function r2(x){ return Math.round(x * 100) / 100; }

// ---------- the two ways of measuring ----------
// By hand: you read a whole number off the battery indicator, so each reading is out by up to half a point.
function manualRate(startPct, endPct, minutes){
  var s = Number(startPct), e = Number(endPct), t = Number(minutes) / 60;
  if(!isFinite(s) || !isFinite(e) || !isFinite(t)) return {error:"Fill in both readings and the time."};
  if(s < 0 || s > 100 || e < 0 || e > 100) return {error:"Battery readings run from 0 to 100."};
  if(t <= 0) return {error:"The run needs to last longer than no time at all."};
  if(e > s) return {error:"The battery went up, so it was charging. Unplug it and run it again."};
  if(minutes < MIN_MINUTES) return {error:"Run it for at least " + MIN_MINUTES + " minutes. Shorter than that and the rounding on the battery indicator is bigger than the answer."};
  var drop = s - e;
  if(drop < MIN_DROP) return {error:"The battery has not moved a whole point yet. Leave it running longer."};
  var rate = drop / t;                       // percent an hour
  var err = 1 / t;                           // half a point at each end
  return {rate:rate, lo:Math.max(0, rate - err), hi:rate + err, drop:drop, hours:t, how:"manual", steps:drop};
}
// Automatically: the browser tells us the moment the level changes, so the charge between the first
// and the last change is exact. Only the reporting delay is left over.
function autoRate(samples){
  if(!samples || samples.length < 2) return {error:"Waiting for the battery level to change. This can take a few minutes."};
  var a = samples[0], b = samples[samples.length - 1];
  var t = (b.t - a.t) / 3600000;
  var drop = (a.level - b.level) * 100;
  if(t <= 0) return {error:"No time has passed yet."};
  if(drop <= 0) return {error:"The battery is not going down. Unplug the charger."};
  var rate = drop / t;
  var err = 0.25 / t;                        // a quarter of a point, for the delay in reporting
  return {rate:rate, lo:Math.max(0, rate - err), hi:rate + err, drop:drop, hours:t, how:"auto", steps:samples.length - 1};
}

// ---------- what that is in watts ----------
function watts(rate, capacityWh){
  var c = Number(capacityWh);
  if(!isFinite(c) || c < CAP_MIN || c > CAP_MAX) return {error:"Put in the battery size in watt-hours, somewhere between " + CAP_MIN + " and " + CAP_MAX + "."};
  if(rate.error) return {error:rate.error};
  // kept exact: rounding belongs to whatever shows the number, not to the maths
  return {
    w: c * rate.rate / 100,
    lo: c * rate.lo / 100,
    hi: c * rate.hi / 100,
    rate:rate.rate, how:rate.how, hours:rate.hours, drop:rate.drop, steps:rate.steps
  };
}

// how much to trust it
function quality(m){
  if(m.error) return null;
  var spread = m.w > 0 ? (m.hi - m.lo) / m.w : 1;
  if(spread <= 0.1) return {k:"good", t:"Tight enough to compare two settings with."};
  if(spread <= 0.25) return {k:"fair", t:"Good enough to see a big difference, not a small one."};
  return {k:"rough", t:"Very rough. Run it for longer before you believe it."};
}

// ---------- what it costs ----------
function project(m, hoursPerDay, price, lossPct){
  if(m.error) return {error:m.error};
  var h = Number(hoursPerDay), p = Number(price), loss = Number(lossPct) || 0;
  if(!isFinite(h) || h <= 0 || h > 24) return {error:"Hours a day has to be between 0 and 24."};
  if(!isFinite(p) || p < 0) return {error:"Put in what one unit costs on your bill."};
  var f = 1 + loss / 100;
  function y(w){ return w * f * h * 365 / 1000; }
  return {
    kwhYear:r2(y(m.w)), kwhLo:r2(y(m.lo)), kwhHi:r2(y(m.hi)),
    costYear:r2(y(m.w) * p), costLo:r2(y(m.lo) * p), costHi:r2(y(m.hi) * p),
    costMonth:r2(y(m.w) * p / 12), hours:h, price:p, loss:loss, wallW:r1(m.w * f)
  };
}

// ---------- comparing two runs ----------
function compare(a, b, hoursPerDay, price, lossPct){
  if(!a || !b || a.error || b.error) return null;
  var pa = project(a, hoursPerDay, price, lossPct), pb = project(b, hoursPerDay, price, lossPct);
  if(pa.error || pb.error) return null;
  var dw = r1(a.w - b.w);
  // the two ranges overlap, so the difference cannot be told apart from measurement slop
  var real = (a.lo > b.hi) || (b.lo > a.hi);
  return {
    dw:dw, pct:a.w > 0 ? Math.round((a.w - b.w) / a.w * 100) : 0,
    dkwh:r2(pa.kwhYear - pb.kwhYear), dcost:r2(pa.costYear - pb.costYear),
    real:real,
    note: real ? "" : "The two runs are too close to call. Their ranges overlap, so this difference could be measurement slop rather than a real one."
  };
}

// a plain-language reading of the number
function sizeIt(w){
  if(w.error) return "";
  if(w.w < 3) return "About as much as a phone charger ticking over.";
  if(w.w < 8) return "Less than a single old-style light bulb.";
  if(w.w < 20) return "About one LED bulb's worth.";
  if(w.w < 45) return "About a ceiling fan's worth.";
  if(w.w < 90) return "More than a ceiling fan.";
  return "A lot for a laptop. Check the battery size you put in.";
}

// ---------- how much you actually use it ----------
// Every figure carries where it came from, because a typed guess and a reading off
// your phone's own screen-time report are not the same kind of number.
var SRC_KIND = {
  typed:  {label:"your own guess", rank:1},
  report: {label:"your device's screen-time report", rank:3},
  page:   {label:"measured while this page was open", rank:2}
};
function usageSummary(log, days){
  var keep = days || 14;
  if(!log || !log.length) return null;
  var byDay = {};
  log.forEach(function(x){
    if(!x || !isFinite(x.hours) || x.hours <= 0 || x.hours > 24) return;
    var cur = byDay[x.day];
    // a day told to us twice keeps the better-sourced figure
    if(!cur || (SRC_KIND[x.src] || {rank:0}).rank > (SRC_KIND[cur.src] || {rank:0}).rank) byDay[x.day] = x;
  });
  var list = Object.keys(byDay).sort().slice(-keep).map(function(d){ return byDay[d]; });
  if(!list.length) return null;
  var total = 0, kinds = {};
  list.forEach(function(x){ total += x.hours; kinds[x.src] = (kinds[x.src] || 0) + 1; });
  var avg = total / list.length;
  var best = Object.keys(kinds).sort(function(a, b){ return (SRC_KIND[b] || {rank:0}).rank - (SRC_KIND[a] || {rank:0}).rank; })[0];
  return {
    hours:avg, days:list.length, kinds:kinds, bestKind:best, list:list,
    weak: list.length < 3,
    note: list.length < 3 ? "Only " + list.length + " day" + (list.length > 1 ? "s" : "") + " logged, so this is barely an average yet."
                          : "Averaged over " + list.length + " days you logged."
  };
}
// what the page itself can honestly see: the time it was open and visible.
// That is a floor on your usage, never the whole of it.
function pageHours(ms){ return Math.max(0, ms) / 3600000; }

// ---------- what happened between two visits ----------
// If the battery is lower than when you last looked and it was not charged in between,
// that gap is a real measurement of the whole device in ordinary use.
function visitDrain(prev, now, capacityWh){
  if(!prev || !now) return {error:"Nothing to compare with yet."};
  var hours = (now.t - prev.t) / 3600000;
  if(hours <= 0) return {error:"No time has passed."};
  if(hours > 36) return {error:"Too long ago to be sure it was not charged in between."};
  var drop = (prev.level - now.level) * 100;
  if(drop <= 0) return {error:"The battery is higher than last time, so it was charged. Nothing to measure."};
  if(drop < 2) return {error:"Less than two points moved. Too little to tell."};
  var c = Number(capacityWh);
  if(!isFinite(c) || c < CAP_MIN || c > CAP_MAX) return {error:"Put the battery size in first."};
  var wh = c * drop / 100;
  return {hours:hours, drop:drop, wh:wh, w:wh / hours, lo:(c * (drop - 1) / 100) / hours, hi:(c * (drop + 1) / 100) / hours};
}

// ---------- things worth trying, and what they actually saved ----------
var TRIALS = [
  {id:"idle",   label:"Doing nothing",      how:"Leave it alone on the desktop with nothing running.",
   why:"This is the floor. No setting you change in software gets you below what it costs to simply be switched on."},
  {id:"bright", label:"Screen at a third",  how:"Turn the brightness down to about a third and do the same thing as your first run.",
   why:"On most laptops the screen is the single biggest draw, so this is usually the largest saving available to you."},
  {id:"dark",   label:"Dark mode",          how:"Switch the system to dark mode and repeat the run.",
   why:"Worth a lot on an OLED screen, where black pixels are switched off, and close to nothing on an ordinary LCD. Measuring tells you which kind you have."},
  {id:"tabs",   label:"Fewer tabs and apps", how:"Close everything you are not using, then repeat the run.",
   why:"Background pages and apps keep the processor awake."},
  {id:"video",  label:"Video playing",      how:"Play a video full screen for the whole run.",
   why:"Shows what the heaviest ordinary thing you do actually costs."},
  {id:"wifi",   label:"Wi-Fi off",          how:"Turn the wireless off and repeat the run.",
   why:"Small on most machines, but it is the sort of advice people repeat without ever checking."}
];
function trialById(id){ for(var i = 0; i < TRIALS.length; i++) if(TRIALS[i].id === id) return TRIALS[i]; return null; }

// rank the runs against the hungriest one, so saving is measured against your own worst case
function rankRuns(runs, hoursPerDay, price, lossPct){
  if(!runs || runs.length < 2) return null;
  var sorted = runs.slice().sort(function(a, b){ return b.w - a.w; });
  var base = sorted[0];
  var rows = sorted.slice(1).map(function(r){
    var c = compare(base, r, hoursPerDay, price, lossPct);
    return {run:r, dw:base.w - r.w, dcost:c ? c.dcost : 0, dkwh:c ? c.dkwh : 0, real:c ? c.real : false};
  }).filter(function(x){ return x.dw > 0; });
  return {base:base, rows:rows};
}

// advice, built only out of what you measured
function advice(runs, hoursPerDay, price, lossPct, usage){
  var out = [];
  if(!runs || !runs.length){
    out.push({kind:"do", t:"Measure one ordinary run first: whatever you normally do, at your normal brightness. Everything else is compared against it."});
    return out;
  }
  var rough = runs.filter(function(r){ var q = quality(r); return q && q.k === "rough"; });
  if(rough.length) out.push({kind:"warn", t:rough.length + " of your runs burned too few battery points to trust. Run those again until the battery has dropped at least ten points."});
  if(runs.length === 1){
    out.push({kind:"do", t:"Now change one thing and run it again. A single reading tells you what the machine costs; a pair tells you what a habit costs, and that is the number you can act on."});
  }
  var r = rankRuns(runs, hoursPerDay, price, lossPct);
  if(r && r.rows.length){
    var best = r.rows.slice().sort(function(a, b){ return b.dcost - a.dcost; })[0];
    if(best.real){
      out.push({kind:"win", t:"Your best measured saving is “" + (best.run.label || "a quieter run") + "” against “" + (r.base.label || "your heaviest run") + "”: " + (Math.round(best.dw * 10) / 10) + " W, which is " + Math.round(best.dkwh * 100) / 100 + " units a year.", cost:best.dcost});
    } else {
      out.push({kind:"warn", t:"Your runs differ, but not by more than the measurement error. Burn more battery points in each before deciding one setting beats another."});
    }
  }
  var done = {};
  (runs || []).forEach(function(x){ if(x.trial) done[x.trial] = true; });
  var next = TRIALS.filter(function(t){ return !done[t.id]; })[0];
  if(next) out.push({kind:"do", t:"Not tried yet: " + next.label + ". " + next.how, trial:next.id});
  var idle = (runs || []).filter(function(x){ return x.trial === "idle"; })[0];
  if(idle) out.push({kind:"note", t:"Doing nothing costs you " + (Math.round(idle.w * 10) / 10) + " W. That is the floor: no change to how you use the machine gets below it, and only using it less, or for longer before replacing it, does."});
  if(usage && usage.weak) out.push({kind:"warn", t:usage.note + " Log a few more days, or take the figure off your device's own screen-time report, before trusting the yearly numbers."});
  if(!usage) out.push({kind:"do", t:"The yearly figures are using a typed guess at how long you use it. Log some real days, or copy the figure off your device's screen-time report, and they become real."});
  return out;
}


// ---------- your bill ----------
// Two different prices hide in one bill, and they answer different questions.
// The average is what a unit cost you on average, fixed charges and all.
// The marginal is what ONE MORE unit costs, and that is the only one that says
// what using less is worth, because the fixed charges do not move.
function billRates(b){
  var units = Number(b.units), amount = Number(b.amount);
  var out = {avg:null, marginal:null, notes:[]};
  if(isFinite(units) && units > 0 && isFinite(amount) && amount > 0){
    out.avg = amount / units;
    out.notes.push({kind:"note", t:"Your bill works out at " + round2(out.avg) + " a unit on average. That figure has the monthly fixed charge spread through it, and the fixed charge does not fall when you use less — so using the average overstates what saving a unit is worth."});
  } else if(isFinite(units) && units > 0 && (b.amount !== "" && b.amount != null)){
    out.notes.push({kind:"warn", t:"Put the bill total in as well and the average rate works itself out."});
  }
  var slab = Number(b.slabRate), extra = Number(b.perUnit) || 0, duty = Number(b.dutyPct) || 0;
  if(isFinite(slab) && slab > 0){
    out.marginal = (slab + extra) * (1 + duty / 100);
    out.notes.push({kind:"good", t:"One more unit costs you " + round2(out.marginal) + ": the " + round2(slab) + " slab rate" +
      (extra ? ", plus " + round2(extra) + " of per-unit charges" : "") + (duty ? ", plus " + round2(duty) + "% duty" : "") +
      ". That is the number to judge a saving by."});
  } else {
    out.notes.push({kind:"warn", t:"For what one more unit really costs, copy the rate of the highest slab your bill reached, plus any per-unit charges such as wheeling or fuel adjustment. Bills are telescopic: each slab's rate applies only to the units inside it, so the last unit you used is the dearest one."});
  }
  out.use = out.marginal || out.avg;
  out.using = out.marginal ? "marginal" : (out.avg ? "average" : "none");
  return out;
}
function round2(x){ return Math.round(x * 100) / 100; }

// ---------- everything else plugged in ----------
// Every wattage here is a typical one. The plate on your own appliance is the real number,
// and the page says which rows are still guesses.
var APPLIANCES = [
  {id:"led",    label:"LED bulb",            w:9,    hours:5,  note:"The watts are printed on the bulb itself."},
  {id:"tube",   label:"Tube light",          w:20,   hours:5,  note:"An old magnetic-ballast tube draws more than its printed rating."},
  {id:"fan",    label:"Ceiling fan",         w:70,   hours:8,  note:"An older fan is nearer 75 W, a BEE 5-star or BLDC one nearer 30."},
  {id:"ac",     label:"Air conditioner, 1.5 ton", w:1500, hours:6, note:"Varies enormously with star rating, inverter or not, and how hot it is. The star label gives annual units, which is a better number than this."},
  {id:"fridge", label:"Refrigerator",        w:150,  hours:9,  note:"It switches itself on and off, so the hours here are the hours the compressor runs, not 24."},
  {id:"geyser", label:"Water heater",        w:2000, hours:0.5,note:"The element only runs while it is heating, so count the heating time."},
  {id:"tv",     label:"Television",          w:80,   hours:4,  note:"Bigger and brighter screens draw more."},
  {id:"pump",   label:"Water pump",          w:750,  hours:1,  note:"The rating is on the motor plate, often in horsepower: 1 HP is about 746 W."},
  {id:"router", label:"Wi-Fi router",        w:8,    hours:24, note:"Small, but it never switches off, which is the point."}
];
function applianceById(id){ for(var i = 0; i < APPLIANCES.length; i++) if(APPLIANCES[i].id === id) return APPLIANCES[i]; return null; }

function rowEnergy(row, days){
  var w = Number(row.w), h = Number(row.hours), n = Number(row.count) || 1, d = days || 30;
  if(!isFinite(w) || w <= 0) return {error:"Put the watts in."};
  if(!isFinite(h) || h < 0 || h > 24) return {error:"Hours a day has to be between 0 and 24."};
  return {kwh:w * h * n * d / 1000, w:w * n};
}
function applianceTotals(rows, rate, days){
  var d = days || 30, out = [], total = 0, typical = 0, typicalKwh = 0;
  (rows || []).forEach(function(row){
    var r = rowEnergy(row, d);
    if(r.error){ out.push({row:row, error:r.error}); return; }
    total += r.kwh;
    if(row.typical){ typical++; typicalKwh += r.kwh; }
    out.push({row:row, kwh:r.kwh, cost:isFinite(rate) ? r.kwh * rate : null, w:r.w});
  });
  out.sort(function(a, b){ return (b.kwh || 0) - (a.kwh || 0); });
  return {rows:out, kwh:total, cost:isFinite(rate) ? total * rate : null, typical:typical,
          typicalShare: total > 0 ? typicalKwh / total : 0, days:d};
}
// how much of the bill the list actually explains
function billShare(listKwh, billUnits){
  var u = Number(billUnits);
  if(!isFinite(u) || u <= 0) return null;
  var pct = listKwh / u * 100;
  if(pct > 115) return {pct:pct, over:true,
    t:"Your list adds up to more than the bill says you used. Something is too high — usually the hours on an air conditioner, a geyser, or a fridge counted as running all day."};
  if(pct > 85) return {pct:pct, over:false,
    t:"Your list explains nearly all of the bill. What is left is standby, losses and anything you have not listed."};
  return {pct:pct, over:false,
    t:"Your list explains " + Math.round(pct) + "% of the units on your bill. The rest is everything you have not listed, plus standby and losses."};
}

// ---------- using a laptop better ----------
// Nothing here carries a number we did not measure. Each one says what it is for.
var PRACTICES = [
  {id:"sleep",  label:"Let it sleep, and sooner",
   t:"Set the screen to switch off after a couple of minutes and the machine to sleep after ten. An idle screen is the easiest watt you will ever save, and you can prove it with the “doing nothing” run.", kind:"energy"},
  {id:"bright", label:"Stop running the screen at full",
   t:"Full brightness indoors is usually more than you need. This is normally the biggest single draw on a laptop, so measure it rather than take anyone's word for it.", kind:"energy"},
  {id:"tabs",   label:"Shut what you are not using",
   t:"Video calls, games and dozens of open tabs keep the processor busy and the fan running. Closing them shows up in a run immediately.", kind:"energy"},
  {id:"vents",  label:"Keep the vents clear",
   t:"A laptop that cannot breathe runs its fan harder and slows itself down. If your sustained performance falls away over a few minutes, that is the sign.", kind:"both"},
  {id:"charge", label:"Stop charging it to 100 every time",
   t:"Most laptops now offer an 80% charge limit. It will not change what the machine draws, but it slows how fast the battery wears out, which is what decides when the whole laptop gets replaced.", kind:"life"},
  {id:"heat",   label:"Keep it off the bed and out of the sun",
   t:"Heat is what ages a battery fastest. Again, not a watt saved today, but months added before it needs replacing.", kind:"life"},
  {id:"replace",label:"Replace the battery, not the laptop",
   t:"A tired battery is a repair, not a reason to buy a new machine. The energy that went into making a replacement laptop dwarfs anything you will save by dimming a screen.", kind:"life"},
  {id:"charger",label:"Unplug the charger when it is done",
   t:"A charger left in the wall still draws a little. It is small, and this page cannot measure it from inside the browser, so treat it as a habit rather than a saving you can prove here.", kind:"honest"}
];


// ---------- what the list itself tells you ----------
// Worked out from the rows, so it cannot say anything the numbers do not.
function listAdvice(totals, rate, days){
  var out = [], d = days || 30;
  if(!totals || !totals.rows.length || !(totals.kwh > 0)) return out;
  var rows = totals.rows.filter(function(r){ return !r.error; });
  if(!rows.length) return out;
  var top = rows[0], share = Math.round(top.kwh / totals.kwh * 100);
  out.push({kind:"win", t:"“" + top.row.label + "” is " + share + "% of everything you have listed. That is where a change is worth the most.",
    cost:isFinite(rate) ? top.kwh * rate : 0, costUnit:"a month"});
  // one hour a day less on the biggest thing, against switching the laptop off altogether
  var hourLess = Number(top.row.w) * (Number(top.row.count) || 1) * d / 1000;
  var lap = rows.filter(function(r){ return r.row.id === "laptop"; })[0];
  if(lap && lap !== top && hourLess > lap.kwh){
    out.push({kind:"note", t:"Running it one hour a day less saves " + round2(hourLess) + " units a month. Switching the laptop off entirely, all day every day, would save " + round2(lap.kwh) + ". The big thing is where your money is."});
  }
  var standby = rows.filter(function(r){ return Number(r.row.hours) >= 20; });
  if(standby.length){
    var sk = standby.reduce(function(a, r){ return a + r.kwh; }, 0);
    out.push({kind:"note", t:standby.length + " of your rows run more or less all day. Things that are never switched off add up quietly, even when each one is small.",
      cost:isFinite(rate) ? sk * rate : 0, costUnit:"a month"});
  }
  if(totals.typical && totals.typicalShare > 0.4){
    out.push({kind:"warn", t:Math.round(totals.typicalShare * 100) + "% of that total still rests on typical wattages rather than yours. The rating plate on the appliance is the real number, and an air conditioner's star label gives its annual units."});
  }
  return out;
}

// ==ENGINE-END==
if(typeof module !== "undefined") module.exports = {listAdvice, billRates, APPLIANCES, applianceById, rowEnergy, applianceTotals, billShare, PRACTICES, round2, usageSummary, pageHours, visitDrain, TRIALS, trialById, rankRuns, advice, SRC_KIND, manualRate, autoRate, watts, quality, project, compare, sizeIt, ESRC, CAP_MIN, CAP_MAX, MIN_MINUTES};

// ---------- UI ----------
(function(){
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function f1(x){ return (Math.round(x * 10) / 10).toFixed(1); }
  function money(x){ var s = $("#cur").value || "₹"; return s + (Math.round(x * 100) / 100).toLocaleString(undefined, {maximumFractionDigits:2}); }
  var KEY = "bpm.v1";
  var state = {runs:[], live:null, batt:null, samples:[], auto:false, tick:null,
             usage:[], pageMs:{}, lastVisit:null, between:null, pending:null, app:[], bill:{}};
  try{ window.__meter = state; }catch(e){}

  function load(){
    try{
      var raw = localStorage.getItem(KEY);
      if(raw){ var d = JSON.parse(raw); state.runs = d.runs || []; if(d.cap) $("#cap").value = d.cap;
        if(d.hours) $("#hours").value = d.hours; if(d.price) $("#price").value = d.price;
        if(d.cur) $("#cur").value = d.cur; if(d.loss != null) $("#loss").value = d.loss;
        state.usage = d.usage || []; state.pageMs = d.pageMs || {}; state.lastVisit = d.lastVisit || null;
        state.app = d.app || []; state.bill = d.bill || {};
        ["b-units","b-amount","b-slab","b-extra","b-duty"].forEach(function(k){ if(state.bill[k] != null) $("#" + k).value = state.bill[k]; });
        if(d.ratePick) $("#rate-pick").value = d.ratePick;
        if(d.live){ state.live = d.live; } }
    }catch(e){}
  }
  function save(){
    try{
      localStorage.setItem(KEY, JSON.stringify({runs:state.runs, live:state.live, cap:$("#cap").value,
        hours:$("#hours").value, price:$("#price").value, cur:$("#cur").value, loss:$("#loss").value,
        usage:state.usage, pageMs:state.pageMs, lastVisit:state.lastVisit,
        app:state.app, bill:state.bill, ratePick:$("#rate-pick").value}));
    }catch(e){}
  }
  function srcTag(k){
    var s = ESRC[k]; if(!s) return "";
    return '<a class="tag src" href="' + s.url + '" target="_blank" rel="noopener" title="' + esc(s.body + " — " + s.title) + '">' + esc(s.short) + '</a>';
  }

  // ---------- the battery, if the browser offers one ----------
  function initBattery(){
    if(!navigator.getBattery){ noBattery("This browser does not hand pages the battery level, so use the stopwatch below. It works everywhere and measures the same thing."); return; }
    var p;
    try{ p = navigator.getBattery(); }catch(e){ noBattery("This browser blocked the battery reading, so use the stopwatch below."); return; }
    if(!p || !p.then){ noBattery("This browser blocked the battery reading, so use the stopwatch below."); return; }
    p.then(function(b){
      state.batt = b; state.auto = true;
      $("#auto-box").hidden = false;
      $("#manual-start").hidden = true;          // the browser gives us the reading
      $("#auto-note").textContent = "";
      b.addEventListener("levelchange", onLevel);
      b.addEventListener("chargingchange", onCharging);
      onCharging(); showBattery();
    }, function(){ noBattery("This browser refused the battery reading, so use the stopwatch below."); });
  }
  function noBattery(msg){ state.auto = false; $("#auto-box").hidden = true; $("#manual-start").hidden = false; $("#auto-note").textContent = msg; }
  function showBattery(){
    var b = state.batt; if(!b) return;
    $("#batt-now").textContent = Math.round(b.level * 100) + "%";
    $("#batt-state").textContent = b.charging ? "plugged in" : "on battery";
    $("#batt-state").className = "pill2 " + (b.charging ? "warn" : "ok");
  }
  function onCharging(){
    showBattery();
    var b = state.batt;
    $("#unplug").hidden = !(b && b.charging);
    if(b && b.charging && state.live && state.live.auto){
      stopRun("The charger went in, so the run was thrown away. Nothing measured while charging means anything.");
    }
  }
  function onLevel(){
    showBattery();
    if(state.live && state.live.auto){
      state.samples.push({t:Date.now(), level:state.batt.level});
      save(); renderLive();
    }
  }

  // ---------- a run ----------
  function startRun(auto){
    var cap = parseFloat($("#cap").value);
    state.live = {at:Date.now(), auto:!!auto, trial:state.pending, label:$("#what").value.trim(), startPct: auto && state.batt ? Math.round(state.batt.level * 100) : parseFloat($("#start-pct").value)};
    state.samples = auto && state.batt ? [{t:Date.now(), level:state.batt.level}] : [];
    $("#run-live").hidden = false; $("#run-start").hidden = true; $("#run-stop").hidden = false;
    $("#manual-end").hidden = !!auto;
    if(state.tick) clearInterval(state.tick);
    state.tick = setInterval(renderLive, 1000);
    renderLive(); save();
  }
  function stopRun(msg){
    if(state.tick){ clearInterval(state.tick); state.tick = null; }
    var live = state.live;
    state.live = null; state.samples = [];
    $("#run-live").hidden = true; $("#run-start").hidden = false; $("#run-stop").hidden = true;
    $("#run-note").textContent = msg || "";
    save();
    return live;
  }
  function finishRun(){
    var live = state.live; if(!live) return;
    var mins = (Date.now() - live.at) / 60000;
    var rate;
    if(live.auto) rate = autoRate(state.samples);
    else {
      var endPct = parseFloat($("#end-pct").value);
      if(!isFinite(endPct)){ $("#run-note").textContent = "Put in what the battery says now."; return; }
      rate = manualRate(live.startPct, endPct, mins);
    }
    if(rate.error){ $("#run-note").textContent = rate.error; return; }
    var m = watts(rate, parseFloat($("#cap").value));
    if(m.error){ $("#run-note").textContent = m.error; return; }
    stopRun("");
    state.pending = null;
    state.runs.unshift({
      id:Date.now(), label:live.label || "Run", auto:live.auto, trial:live.trial || null,
      w:m.w, lo:m.lo, hi:m.hi, rate:m.rate, drop:m.drop, hours:m.hours, steps:m.steps,
      when:new Date().toISOString()
    });
    state.runs = state.runs.slice(0, 12);
    save(); render();
    var el = $("#runs"); if(el) el.scrollIntoView({behavior:"smooth", block:"nearest"});
  }
  function renderLive(){
    var live = state.live; if(!live) return;
    var mins = (Date.now() - live.at) / 60000;
    var txt = "Running for " + (mins < 1 ? "under a minute" : Math.floor(mins) + " min");
    var est = "";
    if(live.auto){
      var r = autoRate(state.samples);
      if(r.error) est = r.error;
      else {
        var m = watts(r, parseFloat($("#cap").value));
        est = m.error ? m.error : ("so far: about " + f1(m.w) + " W, dropped " + f1(m.drop) + " points. " + dropAdvice(m.drop));
      }
    } else {
      est = isFinite(live.startPct) ? ("started at " + live.startPct + "%. " + dropAdvice(0)) : "Put the starting battery percentage in before you stop.";
    }
    $("#run-time").textContent = txt;
    $("#run-est").textContent = est;
  }
  function dropAdvice(drop){
    if(drop >= 20) return "That is enough for a tight answer.";
    if(drop >= 10) return "Enough to compare big changes. Keep going for a tighter answer.";
    return "Wait until the battery has dropped at least 10 points, because the error is two divided by the number of points you burn.";
  }

  // ---------- showing it all ----------
  function today(){ var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function usage(){ return usageSummary(state.usage); }
  function billInput(){
    return {units:$("#b-units").value, amount:$("#b-amount").value, slabRate:$("#b-slab").value,
            perUnit:$("#b-extra").value, dutyPct:$("#b-duty").value};
  }
  function rates(){ return billRates(billInput()); }
  function rate(){
    var r = rates(), pick = $("#rate-pick").value;
    if(pick === "own") return parseFloat($("#price").value);
    if(pick === "average") return r.avg != null ? r.avg : parseFloat($("#price").value);
    return r.marginal != null ? r.marginal : (r.avg != null ? r.avg : parseFloat($("#price").value));
  }
  function rateLabel(){
    var r = rates(), pick = $("#rate-pick").value;
    if(pick === "own") return "the number you typed";
    if(pick === "average") return r.avg != null ? "the average off your bill" : "the number you typed, because the bill has no average yet";
    return r.marginal != null ? "what one more unit costs you" : (r.avg != null ? "the average off your bill, because no slab rate was given" : "the number you typed");
  }
  function hoursUsed(){
    var s = usage();
    return s ? s.hours : (parseFloat($("#hours").value) || 6);
  }
  function render(){
    renderBill();
    renderApps();
    renderPractices();
    renderUsage();
    renderBetween();
    renderRuns();
    renderCompare();
    renderAdvice();
    renderTrials();
    renderSavings();
    save();
  }

  // ---------- the bill ----------
  function renderBill(){
    ["b-units","b-amount","b-slab","b-extra","b-duty"].forEach(function(k){ state.bill[k] = $("#" + k).value; });
    var r = rates();
    $("#bill-notes").innerHTML = r.notes.map(function(x){
      return '<div class="callout ' + (x.kind === "good" ? "" : x.kind === "warn" ? "warn" : "") + '">' + esc(x.t) + '</div>';
    }).join("");
    var v = rate();
    $("#rate-now").innerHTML = isFinite(v)
      ? "Every figure on this page is priced at <b>" + money(v) + " a unit</b> \u2014 " + esc(rateLabel()) + "."
      : "No rate yet, so nothing can be priced.";
  }

  // ---------- the rest of the bill ----------
  function renderApps(){
    $("#app-presets").innerHTML = APPLIANCES.map(function(a){
      return '<button type="button" class="btn sm add-app" data-id="' + a.id + '">+ ' + esc(a.label) + '</button>';
    }).join("");
    $$(".add-app").forEach(function(b){
      b.onclick = function(){
        var a = applianceById(b.getAttribute("data-id"));
        state.app.push({key:Date.now() + Math.random(), id:a.id, label:a.label, w:a.w, hours:a.hours, count:1, typical:true, note:a.note});
        render();
      };
    });
    var t = applianceTotals(state.app, rate());
    $("#app-list").innerHTML = !state.app.length ? '<p class="hint">Nothing added yet.</p>' :
      '<div class="arow" style="border:0;color:var(--muted);font-size:.8rem"><span>What</span><span>Watts</span><span>Hours a day</span><span>How many</span><span></span></div>' +
      t.rows.map(function(x){
        var r = x.row;
        return '<div class="arow" data-key="' + r.key + '">' +
          '<span class="nm">' + esc(r.label) + (r.typical ? '<span class="atag">typical figure</span>' : '') +
            '<small>' + esc(r.note || "") + '</small></span>' +
          '<input type="number" class="a-w" value="' + esc(r.w) + '" min="0" step="1">' +
          '<input type="number" class="a-h" value="' + esc(r.hours) + '" min="0" max="24" step="0.5">' +
          '<input type="number" class="a-n" value="' + esc(r.count) + '" min="1" step="1">' +
          '<span>' + (x.error ? '<span class="hint bad-text">' + esc(x.error) + '</span>' :
            '<b>' + f1(x.kwh) + '</b> units<br><span class="hint">' + (x.cost != null ? money(x.cost) : "") + ' a month</span>') +
          ' <button type="button" class="btn sm a-del">\u00d7</button></span></div>';
      }).join("");
    $$("#app-list .arow").forEach(function(row){
      var key = row.getAttribute("data-key"); if(!key) return;
      function item(){ return state.app.filter(function(x){ return String(x.key) === key; })[0]; }
      var w = row.querySelector(".a-w"), h = row.querySelector(".a-h"), n = row.querySelector(".a-n"), d = row.querySelector(".a-del");
      if(w) w.onchange = function(){ var it = item(); it.w = parseFloat(w.value); it.typical = false; render(); };
      if(h) h.onchange = function(){ var it = item(); it.hours = parseFloat(h.value); render(); };
      if(n) n.onchange = function(){ var it = item(); it.count = parseInt(n.value, 10) || 1; render(); };
      if(d) d.onclick = function(){ state.app = state.app.filter(function(x){ return String(x.key) !== key; }); render(); };
    });
    var share = billShare(t.kwh, $("#b-units").value);
    $("#app-total").innerHTML = !state.app.length ? "" :
      '<div class="bigrow"><div class="big"><small>Everything listed</small><strong>' + f1(t.kwh) + ' units a month</strong></div>' +
      (t.cost != null ? '<div class="big"><small>At ' + money(rate()) + ' a unit</small><strong>' + money(t.cost) + ' a month</strong></div>' : '') +
      (share ? '<div class="big ' + (share.over ? "" : "good") + '"><small>Share of your bill</small><strong>' + Math.round(share.pct) + '%</strong></div>' : '') +
      '</div>' +
      (share ? '<div class="callout ' + (share.over ? "warn" : "") + '">' + esc(share.t) + '</div>'
             : '<p class="hint">Put the units from your bill in above and this will tell you how much of it your list explains.</p>') +
      (t.typical ? '<p class="hint">' + t.typical + (t.typical > 1 ? " rows still use" : " row still uses") + ' a typical wattage rather than yours, which is ' +
         Math.round(t.typicalShare * 100) + '% of the total. The real number is on the rating plate of the thing itself.</p>' : '');
  }

  // ---------- using it better ----------
  var KINDS = {energy:"saves power", life:"makes it last longer", both:"both", honest:"cannot be measured here"};
  function renderPractices(){
    $("#practices").innerHTML = PRACTICES.map(function(p){
      return '<div class="prac ' + p.kind + '"><b>' + esc(p.label) + '<span class="kindtag">' + esc(KINDS[p.kind] || p.kind) + '</span></b>' +
        '<span class="hint">' + esc(p.t) + '</span></div>';
    }).join("");
  }

  // ---------- how long you actually use it ----------
  function renderUsage(){
    var s = usage(), el = $("#usage-sum");
    var pageToday = pageHours(state.pageMs[today()] || 0);
    $("#u-page-h").textContent = f1(pageToday);
    if(!s){
      el.className = "callout warn";
      el.innerHTML = "The yearly figures below are using <b>" + esc($("#hours").value) + " hours a day</b>, which is a guess you typed. Log a few real days and they stop being a guess.";
    } else {
      el.className = "callout";
      el.innerHTML = "Yearly figures use <b>" + f1(s.hours) + " hours a day</b>. " + esc(s.note) +
        (s.bestKind ? " Best source so far: " + esc(SRC_KIND[s.bestKind].label) + "." : "");
    }
    $("#u-list").innerHTML = !s ? "" : s.list.slice().reverse().map(function(x){
      return '<div class="uday"><span>' + esc(x.day) + ' \u00b7 ' + f1(x.hours) + ' h <span class="hint">' + esc((SRC_KIND[x.src] || {}).label || x.src) + '</span></span>' +
        '<button type="button" class="btn sm u-del" data-day="' + esc(x.day) + '">Remove</button></div>';
    }).join("");
    $$(".u-del").forEach(function(b){
      b.onclick = function(){
        var d = b.getAttribute("data-day");
        state.usage = state.usage.filter(function(x){ return x.day !== d; });
        render();
      };
    });
  }
  function addUsage(day, hours, src){
    if(!day){ $("#u-note").textContent = "Pick the day."; return; }
    if(!isFinite(hours) || hours <= 0 || hours > 24){ $("#u-note").textContent = "Hours has to be between 0 and 24."; return; }
    state.usage = state.usage.filter(function(x){ return !(x.day === day && x.src === src); });
    state.usage.push({day:day, hours:hours, src:src});
    $("#u-note").textContent = "";
    $("#u-hours").value = "";
    render();
  }

  // ---------- what happened while this page was shut ----------
  function renderBetween(){
    var el = $("#between"), card = $("#between-card");
    if(!state.between){ card.hidden = true; return; }
    var d = state.between;
    card.hidden = false;
    el.innerHTML = '<p>Your battery is <b>' + f1(d.drop) + ' points</b> lower than when you last had this page open, ' +
      f1(d.hours) + ' hours ago. That is <b>' + f1(d.wh) + ' Wh</b>, an average of <b>' + f1(d.w) + ' W</b> across everything the machine did in between.</p>' +
      '<p class="hint">This only means anything if it was not charged in between, and it includes any time it sat idle or asleep, so it is not the same as one of your runs.</p>' +
      '<div class="actions"><button type="button" class="btn" id="b-keep">It was not charged: keep it</button>' +
      '<button type="button" class="btn sm" id="b-drop">It was charged: ignore it</button></div>';
    $("#b-keep").onclick = function(){
      state.runs.unshift({id:Date.now(), label:"Ordinary use between visits", auto:true, world:true,
        w:d.w, lo:d.lo, hi:d.hi, rate:d.drop / d.hours, drop:d.drop, hours:d.hours, steps:1, when:new Date().toISOString()});
      state.between = null; render();
    };
    $("#b-drop").onclick = function(){ state.between = null; render(); };
  }

  // ---------- use it better ----------
  function renderAdvice(){
    var list = advice(controlled(), hoursUsed(), rate(), parseFloat($("#loss").value), usage())
                 .concat(listAdvice(applianceTotals(state.app, rate()), rate()));
    $("#advice").innerHTML = list.map(function(a){
      return '<div class="adv ' + a.kind + '">' + esc(a.t) + (a.cost ? ' <b>' + money(a.cost) + ' ' + (a.costUnit || "a year") + '.</b>' : '') + '</div>';
    }).join("");
  }
  function renderTrials(){
    var done = {};
    state.runs.forEach(function(r){ if(r.trial) done[r.trial] = r; });
    $("#trials").innerHTML = TRIALS.map(function(t){
      var r = done[t.id];
      return '<div class="trial' + (r ? ' done' : '') + '"><b>' + esc(t.label) + (r ? ' \u00b7 measured at ' + f1(r.w) + ' W' : '') + '</b>' +
        '<div class="hint">' + esc(t.how) + ' ' + esc(t.why) + '</div>' +
        (r ? '' : '<button type="button" class="btn sm go-trial" data-id="' + t.id + '">Set up this run</button>') + '</div>';
    }).join("");
    $$(".go-trial").forEach(function(b){
      b.onclick = function(){
        var t = trialById(b.getAttribute("data-id"));
        state.pending = t.id;
        $("#what").value = t.label;
        $("#run-note").textContent = t.how;
        $("#what").scrollIntoView({behavior:"smooth", block:"center"});
      };
    });
  }
  function controlled(){ return state.runs.filter(function(r){ return !r.world; }); }   // a between-visits reading is not an experiment
  function renderSavings(){
    var r = rankRuns(controlled(), hoursUsed(), rate(), parseFloat($("#loss").value));
    if(!r || !r.rows.length){ $("#savings").innerHTML = '<p class="hint">Two runs that differ, and the saving shows up here in money.</p>'; return; }
    $("#savings").innerHTML = '<p class="hint">Measured against your hungriest run, \u201c' + esc(r.base.label) + '\u201d at ' + f1(r.base.w) + ' W.</p>' +
      r.rows.slice().sort(function(a, b){ return b.dcost - a.dcost; }).map(function(x){
        return '<div class="uday"><span><b>' + esc(x.run.label) + '</b> \u00b7 ' + f1(x.dw) + ' W less \u00b7 ' + f1(x.dkwh) + ' units a year</span>' +
          '<span>' + (x.real ? '<b>' + money(x.dcost) + '</b>' : '<span class="hint">too close to call</span>') + '</span></div>';
      }).join("");
  }
  function renderRuns(){
    var el = $("#runs");
    if(!state.runs.length){ el.innerHTML = '<p class="hint">No runs yet. Unplug the charger, say what you are doing, and start one.</p>'; $("#cmp").innerHTML = ""; return; }
    el.innerHTML = state.runs.map(function(r, i){
      var p = project(r, hoursUsed(), rate(), parseFloat($("#loss").value));
      var q = quality(r);
      return '<div class="run">' +
        '<label class="runpick"><input type="checkbox" class="pick" data-id="' + r.id + '"><b>' + esc(r.label || ("Run " + (i + 1))) + '</b></label>' +
        '<div class="runbig">' + f1(r.w) + ' W <span class="range">(' + f1(r.lo) + '–' + f1(r.hi) + ')</span></div>' +
        '<div class="hint">' + esc(sizeIt(r)) + '</div>' +
        '<div class="hint">' + f1(r.drop) + ' points in ' + f1(r.hours * 60) + ' min · ' + f1(r.rate) + '%/h · ' +
          (r.auto ? 'read from the browser' : 'stopwatch') + (q ? ' · <span class="q ' + q.k + '">' + q.k + '</span>' : '') + '</div>' +
        (p.error ? '<div class="hint bad-text">' + esc(p.error) + '</div>' :
          '<div class="runcost">' + f1(p.kwhYear) + ' units a year · ' + money(p.costYear) + ' a year · ' + money(p.costMonth) + ' a month</div>') +
        '<button type="button" class="btn sm del" data-id="' + r.id + '">Delete</button>' +
        '</div>';
    }).join("");
    $$(".del").forEach(function(b){
      b.onclick = function(){
        var id = +b.getAttribute("data-id");
        state.runs = state.runs.filter(function(r){ return r.id !== id; });
        render();
      };
    });
    $$(".pick").forEach(function(c){ c.onchange = renderCompare; });
  }
  function renderCompare(){
    var picked = $$(".pick").filter(function(c){ return c.checked; }).map(function(c){
      return state.runs.filter(function(r){ return r.id === +c.getAttribute("data-id"); })[0];
    });
    var el = $("#cmp");
    if(picked.length !== 2){ el.innerHTML = '<p class="hint">Tick two runs to compare them.</p>'; return; }
    var a = picked[0], b = picked[1];
    if(a.w < b.w){ var t = a; a = b; b = t; }
    var c = compare(a, b, hoursUsed(), rate(), parseFloat($("#loss").value));
    if(!c){ el.innerHTML = '<p class="hint">Those two cannot be compared.</p>'; return; }
    el.innerHTML = '<h3 style="margin-top:0">' + esc(a.label) + ' against ' + esc(b.label) + '</h3>' +
      '<div class="bigrow">' +
      '<div class="big"><small>Difference</small><strong>' + f1(c.dw) + ' W</strong></div>' +
      '<div class="big"><small>Share</small><strong>' + c.pct + '%</strong></div>' +
      '<div class="big ' + (c.real ? "good" : "") + '"><small>A year</small><strong>' + money(c.dcost) + '</strong></div>' +
      '</div>' +
      (c.real ? '<p class="hint">The two ranges do not overlap, so this is a real difference and not measurement slop.</p>'
              : '<div class="callout warn">' + esc(c.note) + '</div>') +
      '<p class="hint">' + f1(c.dkwh) + ' units a year, at ' + f1(hoursUsed()) + ' hours a day.</p>';
  }

  // ---------- wiring ----------
  $("#run-start").onclick = function(){
    if(!isFinite(parseFloat($("#cap").value))){ $("#run-note").textContent = "Put the battery size in first, in watt-hours."; return; }
    if(state.auto && state.batt && state.batt.charging){ $("#run-note").textContent = "Unplug the charger first. On the mains, the battery does not go down and there is nothing to measure."; return; }
    if(!state.auto && !isFinite(parseFloat($("#start-pct").value))){ $("#run-note").textContent = "Put in what the battery says right now."; return; }
    $("#run-note").textContent = "";
    startRun(state.auto);
  };
  $("#run-stop").onclick = finishRun;
  $("#run-cancel").onclick = function(){ stopRun("Run thrown away."); };
  ["b-units", "b-amount", "b-slab", "b-extra", "b-duty", "rate-pick"].forEach(function(id){
    var el = $("#" + id); if(el) el.addEventListener("change", function(){ render(); });
  });
  $("#app-laptop").onclick = function(){
    var r = controlled()[0];
    if(!r){ alertish("Measure a run first, then it can go in the list."); return; }
    state.app.push({key:Date.now(), id:"laptop", label:"Laptop, measured here", w:Math.round(r.w * 10) / 10,
      hours:Math.round(hoursUsed() * 10) / 10, count:1, typical:false, note:"From your own run \u201c" + (r.label || "run") + "\u201d."});
    render();
  };
  $("#app-custom").onclick = function(){
    state.app.push({key:Date.now(), id:"custom", label:"Something else", w:100, hours:1, count:1, typical:true,
      note:"Change the name by editing the watts and hours to match the plate on yours."});
    render();
  };
  function alertish(msg){ var el = $("#app-total"); el.innerHTML = '<div class="callout warn">' + esc(msg) + '</div>'; }
  ["cap", "hours", "price", "cur", "loss"].forEach(function(id){
    $("#" + id).addEventListener("change", function(){ render(); });
  });
  $("#clear-runs").onclick = function(){ state.runs = []; render(); };
  $$(".tabs button").forEach(function(b){
    b.onclick = function(){
      $$(".tabs button").forEach(function(x){ x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      $$("section.tab").forEach(function(s){ s.hidden = s.id !== PFX + "tab-" + b.getAttribute("data-tab"); });
    };
  });
  $("#spread-note").innerHTML = "The error works out at two divided by the number of battery points you burn through. " +
    "Ten points gives you about a fifth either way; twenty gives you about a tenth. Sitting there longer at a lower draw does not help — " +
    "it is the points that count. Reading the level changes straight from the browser is about four times tighter than reading the indicator by hand. " + srcTag("w3c");

  $("#u-add").onclick = function(){ addUsage($("#u-day").value, parseFloat($("#u-hours").value), $("#u-src").value); };
  $("#u-page").onclick = function(){
    var h = pageHours(state.pageMs[today()] || 0);
    if(h < 0.05){ $("#u-note").textContent = "This page has barely been open today, so there is nothing worth logging yet."; return; }
    addUsage(today(), Math.round(h * 10) / 10, "page");
  };

  // time this page was actually visible, which is a floor on your usage and never the whole of it
  var seenAt = document.visibilityState === "visible" ? Date.now() : null;
  function flushPage(){
    if(seenAt == null) return;
    var d = today();
    state.pageMs[d] = (state.pageMs[d] || 0) + (Date.now() - seenAt);
    seenAt = document.visibilityState === "visible" ? Date.now() : null;
    save();
  }
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "visible"){ seenAt = Date.now(); }
    else { flushPage(); seenAt = null; }
  });
  window.addEventListener("pagehide", function(){ flushPage(); noteVisit(); });
  setInterval(function(){ flushPage(); $("#u-page-h").textContent = f1(pageHours(state.pageMs[today()] || 0)); }, 30000);

  function noteVisit(){
    if(state.batt) { state.lastVisit = {t:Date.now(), level:state.batt.level}; save(); }
  }
  function checkBetween(){
    if(!state.batt || !state.lastVisit) { noteVisit(); return; }
    var d = visitDrain(state.lastVisit, {t:Date.now(), level:state.batt.level}, parseFloat($("#cap").value));
    state.between = d.error ? null : d;
    noteVisit();
    renderBetween();
  }

  load();
  initBattery();
  // a run that was going when the page was closed is not trustworthy: the laptop may have slept
  if(state.live){ state.live = null; save(); }
  if(!$("#u-day").value) $("#u-day").value = today();
  render();
  setTimeout(checkBetween, 600);          // once the battery has had a chance to answer
})();

(function(){ var el = $("#srclist"); if(el) el.innerHTML = Object.keys(ESRC).map(function(k){ var s = ESRC[k]; return "<li><b>" + s.body + "</b> \u2014 <a href=\"" + s.url + "\" target=\"_blank\" rel=\"noopener\">" + s.title + "</a></li>"; }).join(""); })();

})();
