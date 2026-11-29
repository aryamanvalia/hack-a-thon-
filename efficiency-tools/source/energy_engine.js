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
