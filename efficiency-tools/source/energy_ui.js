// ---------- UI ----------
(function(){
  var $ = function(s){ return document.querySelector(s); };
  var $$ = function(s){ return [].slice.call(document.querySelectorAll(s)); };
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
      $$("section.tab").forEach(function(s){ s.hidden = s.id !== "tab-" + b.getAttribute("data-tab"); });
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
