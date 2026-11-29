// ---------- UI ----------
(function(){
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  var KEY = "food.v2";
  var state = {items:[], plan:null, cuisines:[], AI:null, ctl:null, shots:[]};

  /* What you told the planner after eating. Kept apart from the fridge list because
     it outlives any single plan, and applied by code, never by the AI. */
  var FBKEY = "food.feedback.v1";
  var FB = {portion:1, skip:{}, applied:[]};
  function fbLoad(){
    try{ var r = localStorage.getItem(FBKEY); if(r){ var d = JSON.parse(r);
      FB.portion = Number(d.portion) > 0 ? Number(d.portion) : 1;
      FB.skip = d.skip || {}; FB.applied = d.applied || []; } }catch(e){}
  }
  function fbSave(){ try{ localStorage.setItem(FBKEY, JSON.stringify(FB)); }catch(e){} }
  function fbNudge(dir){
    /* deliberately small steps, and clamped: feedback should bend the plan, not break it */
    FB.portion = Math.max(0.6, Math.min(1.6, Math.round(FB.portion * (dir > 0 ? 1.08 : 0.92) * 100) / 100));
    fbSave();
  }
  function fbSkip(dish){ FB.skip[String(dish).toLowerCase()] = dish; fbSave(); }
  function fbUnskip(k){ delete FB.skip[k]; fbSave(); }
  function fbReset(){ FB.portion = 1; FB.skip = {}; FB.applied = []; fbSave(); }
  function fbAvoid(){ return Object.keys(FB.skip).map(function(k){ return FB.skip[k]; }); }
  try{ window.__food = state; }catch(e){}

  var MEAL_LABEL = {breakfast:"Breakfast", lunch:"Lunch", dinner:"Dinner"};
  // words a photo reader comes back with that are not food
  var VAGUE = {food:1, packaged:1, package:1, packet:1, item:1, thing:1, stuff:1, container:1,
               jar:1, bottle:1, box:1, leftover:1, meal:1, ingredient:1, produce:1, vegetable:1, fruit:1};

  var EXAMPLE = "2 tomatoes, 3 onions, 1 kg potatoes, 500g rice, 250g pasta, a dozen eggs, " +
    "curd, 1 litre milk, paneer, cheese, butter, bread, flour, semolina, oats, " +
    "spinach, cauliflower, cabbage, 4 carrots, peas, capsicum, cucumber, okra, eggplant, " +
    "mushroom, zucchini, corn, lettuce, lemon, banana, apple, " +
    "lentil, chickpea, kidney bean, noodle, tortilla, flattened rice, coconut milk, cream, tofu, chicken";

  function load(){
    try{
      var d = JSON.parse(localStorage.getItem(KEY) || "null");
      if(d){
        state.items = d.items || [];
        state.cuisines = d.cuisines || [];
        ["household","appetite","meals","diet","days","avoid"].forEach(function(k){
          if(d[k] != null && $("#" + k)) $("#" + k).value = d[k];
        });
      }
    }catch(e){}
  }
  function save(){
    try{
      var d = {items:state.items, cuisines:state.cuisines};
      ["household","appetite","meals","diet","days","avoid"].forEach(function(k){ d[k] = $("#" + k).value; });
      localStorage.setItem(KEY, JSON.stringify(d));
    }catch(e){}
  }
  function profile(){
    return {
      household_size: parseInt($("#household").value, 10) || 1,
      appetite: $("#appetite").value,
      meals_per_day: parseInt($("#meals").value, 10) || 3,
      diet: $("#diet").value,
      avoid: $("#avoid").value,
      cuisines: state.cuisines
    };
  }

  // ---------- the fridge list ----------
  function addItems(parsed, src){
    var added = 0;
    parsed.forEach(function(p){
      if(VAGUE[p.name]) return;
      var existing = state.items.filter(function(x){ return x.name === p.name; })[0];
      if(existing){ if(p.quantity) existing.quantity = p.quantity; }
      else { state.items.push({name:p.name, quantity:p.quantity, days_left:null, src:src || "typed"}); added++; }
    });
    return added;
  }
  function addFromText(){
    var parsed = parseIngredients($("#fridge-text").value);
    if(!parsed.length){ $("#add-note").textContent = "Nothing was read from that. Separate items with commas or new lines."; return; }
    var added = addItems(parsed, "typed");
    $("#fridge-text").value = "";
    $("#add-note").textContent = added ? ("Added " + added + " item" + (added > 1 ? "s" : "") + ".") : "Those were already on the list.";
    render();
  }
  function renderItems(){
    var el = $("#items"), p = state.plan;
    $("#item-count").textContent = state.items.length ? state.items.length + " in the fridge" : "";
    if(!state.items.length){
      el.innerHTML = '<p class="hint">Nothing in the list yet. Type what is in your fridge, or photograph it.</p>';
      return;
    }
    var usedSet = {};
    if(p) p.usedNames.forEach(function(n){ usedSet[n] = 1; });
    el.innerHTML = '<div class="frow head"><span>Item</span><span>How much</span><span>Days left</span><span></span></div>' +
      state.items.map(function(it, i){
        var urgent = typeof it.days_left === "number" && it.days_left <= 2;
        var cls = (urgent ? " urgent" : "") + (p ? (usedSet[it.name] ? " used" : " spare") : "");
        return '<div class="frow' + cls + '" data-i="' + i + '">' +
          '<span class="fname">' + esc(it.name) +
            (urgent ? '<span class="soon">use first</span>' : '') +
            (it.src === "photo" ? '<span class="frm">from the photo</span>' : '') +
            (p ? (usedSet[it.name] ? '<span class="tick">cooked</span>' : '<span class="left">not used</span>') : '') +
          '</span>' +
          '<input type="text" class="f-qty" value="' + esc(it.quantity || "") + '" placeholder="any">' +
          '<input type="number" class="f-days" value="' + (it.days_left == null ? "" : it.days_left) + '" min="0" max="60" step="1" placeholder="—">' +
          '<button type="button" class="btn sm f-del" title="Remove">×</button></div>';
      }).join("");
    $$("#items .frow[data-i]").forEach(function(row){
      var i = parseInt(row.getAttribute("data-i"), 10);
      var q = row.querySelector(".f-qty"), d = row.querySelector(".f-days"), x = row.querySelector(".f-del");
      q.onchange = function(){ state.items[i].quantity = q.value.trim() || null; save(); };
      d.onchange = function(){
        var v = parseInt(d.value, 10);
        state.items[i].days_left = isFinite(v) ? v : null;
        if(state.plan) doPlan(); else render();
      };
      x.onclick = function(){ state.items.splice(i, 1); state.plan = null; render(); };
    });
  }

  // ---------- cuisines ----------
  function renderCuisines(){
    $("#cuisines").innerHTML = CUISINES.map(function(c){
      var on = state.cuisines.indexOf(c.toLowerCase()) >= 0;
      return '<button type="button" class="chipbtn' + (on ? ' on' : '') + '" data-c="' + esc(c.toLowerCase()) + '">' + esc(c) + '</button>';
    }).join("") + '<button type="button" class="chipbtn' + (state.cuisines.length ? '' : ' on') + '" data-c="">Anything</button>';
    $$("#cuisines .chipbtn").forEach(function(b){
      b.onclick = function(){
        var c = b.getAttribute("data-c");
        if(!c) state.cuisines = [];
        else {
          var i = state.cuisines.indexOf(c);
          if(i >= 0) state.cuisines.splice(i, 1); else state.cuisines.push(c);
        }
        if(state.plan) doPlan(); else render();
      };
    });
  }

  // ---------- the plan ----------
  function doPlan(){
    if(!state.items.length){ $("#plan-note").textContent = "Put something in the fridge list first."; return; }
    var p = makePlan(state.items, profile(), parseInt($("#days").value, 10) || 3,
                     {portionMul:FB.portion, avoid:fbAvoid()});
    if(p.error){ $("#plan-note").textContent = p.error; return; }
    $("#plan-note").textContent = "";
    state.plan = p;
    render();
    $("#plan-out").scrollIntoView({behavior:"smooth", block:"nearest"});
  }
  function renderPlan(){
    var p = state.plan, el = $("#plan-out");
    if(!p){ el.hidden = true; return; }
    el.hidden = false;
    var byDay = {};
    p.meals.forEach(function(m){ (byDay[m.day] = byDay[m.day] || []).push(m); });
    var days = Object.keys(byDay).sort(function(a, b){ return a - b; });
    var h = '<div class="bigrow">' +
      '<div class="big"><small>Meals planned</small><strong>' + p.meals.length + ' of ' + p.slots + '</strong></div>' +
      '<div class="big ' + (p.unused.length ? "" : "good") + '"><small>Nothing cooked with</small><strong>' + p.unused.length + '</strong></div>' +
      '<div class="big"><small>Dishes you could cook</small><strong>' + p.cookable + '</strong></div></div>';
    if(FB.portion !== 1 || Object.keys(FB.skip).length){
      var pc = Math.round((FB.portion - 1) * 100);
      h += '<div class="callout fbon"><b>This plan already uses what you told us last time.</b> ' +
        (FB.portion !== 1 ? 'Portions ' + (pc > 0 ? 'up ' + pc : 'down ' + Math.abs(pc)) + '%. ' : '') +
        (Object.keys(FB.skip).length ? Object.keys(FB.skip).length + ' dish' +
          (Object.keys(FB.skip).length > 1 ? 'es are' : ' is') + ' left out because you did not cook ' +
          (Object.keys(FB.skip).length > 1 ? 'them' : 'it') + '. ' : '') +
        '</div>';
    }
    h += '<p class="hint">' + esc(p.diet) + '. Portions for ' + esc($("#household").value) + ' at a ' + esc($("#appetite").value) +
      ' appetite' + (p.cuisines.length ? ', ' + esc(p.cuisines.join(" and ")) + ' only' : '') + '.</p>';
    if(p.cuisines.length && p.blockedByCuisine) h += '<div class="callout">' + p.blockedByCuisine +
      ' more dish' + (p.blockedByCuisine > 1 ? 'es' : '') + ' could be cooked from this fridge if you opened it up to every cuisine.</div>';
    if(!p.meals.length) h += '<div class="callout warn">Nothing in your list makes a whole dish on its own. Add a staple or two — rice, flour, bread, pasta, lentils — and try again.</div>';
    h += days.map(function(d){
      return '<div class="day"><h3>Day ' + esc(d) + '</h3>' + byDay[d].map(function(m, k){
        var id = "m" + d + "-" + k;
        return '<div class="meal"><span class="slot">' + esc(MEAL_LABEL[m.meal] || m.meal) + '</span>' +
          '<span class="dish">' + esc(m.dish) + (m.cuisine ? '<span class="cz">' + esc(m.cuisine) + '</span>' : '') + '</span>' +
          '<span class="uses">uses ' + esc(m.uses.join(", ")) + '</span>' +
          '<span class="portions">×' + esc(m.portion_scale) + '</span>' +
          '<div class="fb" data-dish="' + esc(m.dish) + '">' +
            '<span class="fbl">How was it?</span>' +
            '<button type="button" class="fbb" data-fb="less">Too much</button>' +
            '<button type="button" class="fbb" data-fb="ok">Just right</button>' +
            '<button type="button" class="fbb" data-fb="more">Too little</button>' +
            '<button type="button" class="fbb skip" data-fb="skip">We did not cook it</button>' +
          '</div>' +
          (m.steps && m.steps.length ? '<details class="method"><summary>Method</summary><ol>' +
            m.steps.map(function(s){ return "<li>" + esc(s) + "</li>"; }).join("") +
            '<li class="hint">Quantities scale with the portion number above. This is a plain home method written for this tool, not a tested recipe.</li></ol></details>' : '') +
          '</div>';
      }).join("") + '</div>';
    }).join("");
    if(p.empty) h += '<p class="hint">' + p.empty + ' meal slot' + (p.empty > 1 ? 's were' : ' was') +
      ' left empty rather than filled with something you cannot cook. A dish is never repeated.</p>';
    if(p.unused.length) h += '<div class="callout warn"><b>Nothing uses these:</b> ' + esc(p.unused.join(", ")) +
      '. This is the list that matters — those are what will go off.</div>';
    // what one more thing would unlock
    var un = unlock(state.items, profile(), null, 4);
    if(un.length) h += '<div class="callout"><b>One more thing would help:</b> ' +
      un.map(function(u){ return esc(u.name) + ' (+' + u.gain + ' dish' + (u.gain > 1 ? 'es' : '') + ')'; }).join(", ") +
      '. Worked out by re-running the same test with each one added.</div>';
    h += fbPanel(p);
    h += '<div class="actions"><button type="button" class="btn" id="copy-plan">Copy the plan</button>' +
      '<button type="button" class="btn sm" id="replan">Plan again</button></div>';
    el.innerHTML = h;
    $("#copy-plan").onclick = function(){ copyPlan($("#copy-plan")); };
    $("#replan").onclick = doPlan;
    wireFeedback();
  }
  function fbPanel(p){
    var skipped = Object.keys(FB.skip);
    var pct = Math.round((FB.portion - 1) * 100);
    var h = '<div class="card inner fbbox"><h3 style="margin-top:0">How did this go?</h3>' +
      '<p>Once you have cooked it, tell the planner. <b>It changes the next plan straight away</b> &mdash; ' +
      'this is the only part of the tool that learns anything about you, and it only learns what you type.</p>' +
      '<div class="fb big-fb" data-dish="">' +
        '<span class="fbl">The portions overall were</span>' +
        '<button type="button" class="fbb" data-fb="less">Too much food</button>' +
        '<button type="button" class="fbb" data-fb="ok">About right</button>' +
        '<button type="button" class="fbb" data-fb="more">Not enough</button>' +
      '</div>' +
      '<p class="hint">For a single dish, use the buttons under that meal instead \u2014 including ' +
      '<b>we did not cook it</b>, which takes it out of the book until you put it back.</p>' +
      '<h3>What your feedback has changed so far</h3>';
    if(FB.portion === 1 && !skipped.length){
      h += '<p class="hint">Nothing yet. Portions move by 8% each time you press one of these, and a dish ' +
           'you did not cook stops being suggested.</p>';
    } else {
      h += '<ul class="list">';
      if(FB.portion !== 1) h += '<li><b>Portions are ' + (pct > 0 ? "up " + pct : "down " + Math.abs(pct)) +
        '%</b> on the base calculation (now &times;' + FB.portion + ' per person-share). ' +
        (p.meals.length ? 'Already applied to the plan above.' : '') + '</li>';
      if(skipped.length) h += '<li><b>Not suggested any more:</b> ' +
        skipped.map(function(k){ return '<button type="button" class="undo" data-unskip="' + esc(k) + '">' +
          esc(FB.skip[k]) + ' \u00d7</button>'; }).join(" ") +
        ' <span class="hint">(click one to allow it again)</span></li>';
      if(p.blockedByYou) h += '<li>' + p.blockedByYou + ' dish' + (p.blockedByYou > 1 ? 'es were' : ' was') +
        ' left out of this plan because of that.</li>';
      h += '</ul><div class="actions"><button type="button" class="btn sm" id="fb-reset">Forget my feedback</button></div>';
    }
    if(FB.applied.length) h += '<p class="hint"><b>From what you wrote:</b> ' + esc(FB.applied.join("; ")) + '</p>';
    if(haveAI()){
      h += '<div class="aibox" style="margin-top:12px;border:1px solid var(--line);border-radius:10px;padding:10px 12px">' +
        '<label class="f" for="fb-text"><b>Or just say it in words.</b> The AI turns what you write into ' +
        'changes; the code then throws away anything it does not recognise and shows you what it kept.</label>' +
        '<input type="text" id="fb-text" placeholder="e.g. too much rice, we never eat okra, smaller portions please">' +
        '<div class="actions"><button type="button" class="btn sm ai" id="fb-read">Read it</button></div>' +
        '<p class="hint" id="fb-note"></p></div>';
    }
    return h + '</div>';
  }

  function wireFeedback(){
    $$(".fb .fbb").forEach(function(b){
      b.onclick = function(){
        var dish = b.parentNode.getAttribute("data-dish"), k = b.getAttribute("data-fb");
        if(k === "less") fbNudge(-1);
        else if(k === "more") fbNudge(1);
        else if(k === "skip" && dish) fbSkip(dish);
        var said = '<span class="fbl done">' +
          (k === "ok" ? "Noted \u2014 nothing changed, which is the right answer when it was right."
           : "Noted" + (k === "skip" && dish ? ": " + esc(dish) + " will not be suggested again" : "") +
             ". The next plan uses it.") + '</span>';
        var overall = b.parentNode.className.indexOf("big-fb") >= 0;
        if(!overall) b.parentNode.innerHTML = said;
        /* the panel is rebuilt to show the new totals, which also rebuilds the row
           inside it, so put the acknowledgement back afterwards */
        var panel = $(".fbbox");
        if(panel) panel.outerHTML = fbPanel(state.plan || {meals:[], blockedByYou:0});
        if(overall){ var big = $(".big-fb"); if(big) big.innerHTML = said; }
        wirePanel();
      };
    });
    wirePanel();
  }

  function wirePanel(){
    var r = $("#fb-reset"); if(r) r.onclick = function(){ fbReset(); doPlan(); };
    $$("[data-unskip]").forEach(function(b){
      b.onclick = function(){ fbUnskip(b.getAttribute("data-unskip")); doPlan(); };
    });
    var go = $("#fb-read"); if(go) go.onclick = readFeedback;
  }

  /* The AI only proposes. Every dish name it returns has to match a real recipe in the
     book, letter for letter, or it is thrown away and listed as thrown away. */
  function readFeedback(){
    var box = $("#fb-text"), note = $("#fb-note");
    if(!box || !haveAI()) return;
    var said = box.value.trim();
    if(!said){ note.textContent = "Write what you thought of the meals first."; return; }
    note.textContent = "Reading what you wrote\u2026";
    askJSON(
      "A person is giving feedback on a meal plan. Turn it into JSON only: " +
      '{"portion":"less"|"same"|"more","avoid_dishes":["exact dish names they do not want again"],' +
      '"avoid_ingredients":["ingredients they dislike"],"summary":"one short sentence"}. ' +
      "Only include a dish or ingredient if they clearly said they did not want it. " +
      "The dishes in this plan are: " + (state.plan ? state.plan.meals.map(function(m){ return m.dish; }).join(", ") : "none") + ". " +
      "Their words: " + said,
      null, {modelTier:"quick", cache:false}
    ).then(function(d){
      var kept = [], dropped = [];
      var dir = String((d && d.portion) || "same").toLowerCase();
      if(dir === "less"){ fbNudge(-1); kept.push("smaller portions"); }
      else if(dir === "more"){ fbNudge(1); kept.push("bigger portions"); }
      var names = {};
      RECIPES.forEach(function(r){ names[r.name.toLowerCase()] = r.name; });
      ((d && d.avoid_dishes) || []).forEach(function(n){
        var real = names[String(n || "").toLowerCase().trim()];
        if(real){ fbSkip(real); kept.push("stop suggesting " + real); }
        else dropped.push(String(n));
      });
      var ing = ((d && d.avoid_ingredients) || []).map(function(x){ return cleanName(x); }).filter(Boolean);
      if(ing.length){
        var av = $("#avoid");
        var have = av.value.split(",").map(function(x){ return x.trim(); }).filter(Boolean);
        ing.forEach(function(x){ if(have.indexOf(x) < 0) have.push(x); });
        av.value = have.join(", ");
        kept.push("leave out " + ing.join(", "));
      }
      FB.applied = kept.slice(); fbSave();
      box.value = "";
      doPlan();
      var n2 = $("#fb-note");
      if(n2) n2.innerHTML = kept.length
        ? "<b>Applied:</b> " + esc(kept.join("; ")) + "." +
          (dropped.length ? " <b>Ignored</b> because they are not dishes in the book: " + esc(dropped.join(", ")) + "." : "")
        : "Nothing in that matched something the planner can change" +
          (dropped.length ? ", and these were not real dishes: " + esc(dropped.join(", ")) : "") + ".";
    }).catch(function(e){
      var m = aiErr(e), n3 = $("#fb-note");
      if(n3 && m) n3.textContent = m;
    });
  }

  function planText(){
    var p = state.plan; if(!p) return "";
    var L = ["MEAL PLAN", p.diet, ""];
    p.meals.forEach(function(m){
      L.push("Day " + m.day + " " + (MEAL_LABEL[m.meal] || m.meal) + ": " + m.dish + "  (" + m.cuisine + ", uses " + m.uses.join(", ") + ", x" + m.portion_scale + ")");
      (m.steps || []).forEach(function(s, i){ L.push("    " + (i + 1) + ". " + s); });
    });
    if(p.unused.length) L.push("", "NOTHING USES: " + p.unused.join(", "));
    return L.join("\n");
  }
  function copyPlan(btn){
    var old = btn.textContent;
    try{
      navigator.clipboard.writeText(planText()).then(function(){
        btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = old; }, 1200);
      }, function(){ btn.textContent = "Could not copy"; });
    }catch(e){ btn.textContent = "Could not copy"; }
  }


  /* ---------- the photo reader ----------
     Optional. Nothing else in the planner depends on it: if it is not here, the tool
     still works, it just cannot save you the typing. */
  function gem(){ return window.EffAI && window.EffAI.on(); }
  function haveAI(){ return !!(gem() || state.AI); }
  function askJSON(prompt, blobs, opts){
    /* your own key wins when you have set one, because you chose it on purpose */
    if(gem()) return window.EffAI.ask(prompt, blobs, opts || {});
    if(state.AI) return state.AI.json(prompt, opts || {});
    return Promise.reject({code:"no_ai"});
  }
  function aiState(){
    var el = $("#ai-state");
    if(!el) return;
    if(gem()){
      var v = window.EffAI.verdict();
      el.innerHTML = "<b>Photo reading is on</b>, through your own Gemini key (" +
        esc(window.EffAI.modelName()) + "). The photo goes to Google and nowhere else, and the planner " +
        "itself never sees the picture." +
        (state.lastFiles ? ' <button type="button" class="undo" id="reread">Read my photos again</button>' : "");
    } else if(state.AI){
      el.innerHTML = "<b>Photo reading is on.</b> Choose a photo of your fridge and whatever food it can " +
        "make out drops straight into the list below, ready for you to check. The planner itself never " +
        "sees the picture, and it never picks a meal.";
    } else {
      el.innerHTML = "<b>Photo reading is not available here.</b> " + esc(state.aiWhy || "") +
        " You can still choose photos \u2014 they are shown below, so you can read them and type what is " +
        "there \u2014 or put your own Gemini key in, just underneath.";
    }
  }

  // ---------- the photo: AI reads it, you check it, the planner never sees it ----------
  function aiErr(e){
    var c = e && e.code;
    if(c === "no_ai") return "There is no photo reader here. Type the list instead.";
    if(window.EffAI && c && String(c).indexOf("ocr") !== 0 &&
       ["blocked","http","empty","not_json","bad_image","no_key"].indexOf(c) >= 0)
      return window.EffAI.why(e);
    if(c === "not_granted") return "You turned the AI helper down. Type the list instead.";
    if(c === "rate_limited") return "The AI helper is busy. Wait a moment and try again.";
    if(c === "cancelled") return "";
    return "The AI helper could not be reached. Type the list instead.";
  }
  function shrink(file){
    return new Promise(function(res, rej){
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function(){
        var s = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){ b ? res(b) : rej({code:"bad_image"}); }, "image/jpeg", 0.85);
      };
      img.onerror = function(){ URL.revokeObjectURL(url); rej({code:"bad_image"}); };
      img.src = url;
    });
  }
  function readPhotos(files){
    files = [].slice.call(files || []);
    if(files.length) state.lastFiles = files;
    if(!files.length) return;
    var note = $("#photo-note");
    if(!haveAI()){
      showShots(files);
      aiState();
      note.innerHTML = "<b>" + Math.min(files.length, 4) + " photo" + (files.length === 1 ? "" : "s") +
        " added below.</b> Nothing is reading them automatically here \u2014 look at them and type what you " +
        "can see into the box above, then press <b>Add to the list</b>. That is the same list the planner uses.";
      return;
    }
    var done = 0, addedAll = 0, lowAll = 0, unsureNames = [], failed = 0;
    showShots(files);
    if(state.ctl) state.ctl.abort();
    state.ctl = new AbortController();
    note.textContent = files.length > 1
      ? "Looking at " + files.length + " photos\u2026"
      : "Looking at the photo\u2026";
    files.slice(0, 4).forEach(function(f){
      readPhoto(f, function(added, low, names, err){
        done++; addedAll += added; lowAll += low; if(err) failed++;
        unsureNames = unsureNames.concat(names || []);
        if(done === Math.min(files.length, 4)){
          aiState();
          if(failed){ render(); return; }   /* the error message is already on screen */
          if(!addedAll && !lowAll){
            note.textContent = "Nothing could be made out in that photo. Try a brighter, closer one, " +
              "or type the list.";
          } else {
            note.innerHTML = "<b>" + addedAll + " item" + (addedAll === 1 ? "" : "s") + " added</b> from " +
              (files.length > 1 ? Math.min(files.length, 4) + " photos" : "the photo") +
              (lowAll ? ", and " + lowAll + " the AI was unsure about " + (lowAll === 1 ? "was" : "were") + " left out" +
                (unsureNames.length ? " (" + esc(unsureNames.join(", ")) + ") \u2014 add any of those by hand if they really are there" : "") : "") +
              ". Check them before you plan: AI misreads things, and what it cannot see is not in your list.";
          }
          render();
        }
      });
    });
    if(files.length > 4) note.textContent = "Only the first four photos are read at a time.";
  }

  function showShots(files){
    var row = $("#shots");
    if(!row) return;
    state.shots.forEach(function(u){ try{ URL.revokeObjectURL(u); }catch(e){} });
    state.shots = [];
    row.innerHTML = "";
    files.slice(0, 4).forEach(function(f){
      try{
        var u = URL.createObjectURL(f);
        state.shots.push(u);
        var im = document.createElement("img");
        im.src = u; im.alt = "the fridge photo you chose";
        im.className = "shot";
        row.appendChild(im);
      }catch(e){}
    });
    row.hidden = !row.children.length;
  }

  function readPhoto(file, done){
    if(!haveAI() || !file) return;
    shrink(file).then(function(blob){
      return askJSON(
        "List the food you can see in this photo of a fridge or kitchen. " +
        "Use plain everyday names in English, singular, one per item: tomato, onion, curd, paneer. " +
        "Do not guess at things you cannot actually see, do not list containers, packets or shelves, " +
        "and do not invent a whole shopping list. If you cannot tell what something is, leave it out. " +
        "Reply with only JSON: {\"items\":[{\"name\":\"tomato\",\"quantity\":\"3\",\"confidence\":\"high\"}]}. " +
        "quantity may be an empty string. confidence is high, medium or low.",
        [blob],
        {images:[blob], signal:(state.ctl && state.ctl.signal), modelTier:"default", cache:false});
    }).then(function(d){
      var items = (d && d.items) || [];
      var low = 0, unsure = [], parsed = [];
      items.forEach(function(it){
        var name = cleanName(it && it.name);
        if(!name || VAGUE[name]) return;
        if(String(it.confidence || "").toLowerCase() === "low"){ low++; unsure.push(name); return; }
        parsed.push({name:name, quantity:(it.quantity || "").toString().trim() || null});
      });
      done(addItems(parsed, "photo"), low, unsure);
    }).catch(function(e){
      var m = aiErr(e), n = $("#photo-note");
      if(n && m) n.textContent = m;
      done(0, 0, [], true);
    });
  }

  function render(){
    renderItems(); renderCuisines(); renderPlan(); save();
    var rr = $("#reread");
    if(rr) rr.onclick = function(){ if(state.lastFiles) readPhotos(state.lastFiles); };
  }

  // ---------- wiring ----------
  $("#add").onclick = addFromText;
  $("#fridge-text").addEventListener("keydown", function(e){
    if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); addFromText(); }
  });
  $("#sample").onclick = function(){ $("#fridge-text").value = EXAMPLE; addFromText(); };
  $("#clear-fridge").onclick = function(){ state.items = []; state.plan = null; $("#add-note").textContent = ""; $("#photo-note").textContent = ""; render(); };
  $("#plan-btn").onclick = doPlan;
  $("#photo").addEventListener("change", function(){ readPhotos(this.files); });
  (function dragDrop(){
    var box = $("#photo-row");
    if(!box) return;
    ["dragenter", "dragover"].forEach(function(ev){
      box.addEventListener(ev, function(e){ e.preventDefault(); box.classList.add("over"); });
    });
    ["dragleave", "dragend"].forEach(function(ev){
      box.addEventListener(ev, function(){ box.classList.remove("over"); });
    });
    box.addEventListener("drop", function(e){
      e.preventDefault(); box.classList.remove("over");
      var f = e.dataTransfer && e.dataTransfer.files;
      if(f && f.length) readPhotos(f);
    });
  })();
  ["household", "appetite", "meals", "diet", "days", "avoid"].forEach(function(id){
    var el = $("#" + id); if(el) el.addEventListener("change", function(){ save(); if(state.plan) doPlan(); });
  });
  [$("#recipe-count"), $("#recipe-count-2")].forEach(function(e){ if(e) e.textContent = RECIPES.length; });
  $("#syn-count").textContent = Object.keys(SYNONYMS).length;
  $("#cuisine-count").textContent = CUISINES.length;
  $("#cuisine-list").textContent = CUISINES.join(", ");
  fbLoad();
  load();
  render();
  state.aiWhy = "Still checking\u2026";
  if(window.EffAI){
    window.EffAI.panel($("#ai-panel"));
    window.EffAI.onChange(function(){ aiState(); render(); });
  }
  aiState();

  if(window.claude && window.claude.use){
    var settled = false;
    setTimeout(function(){
      if(!settled && !state.AI){ settled = true;
        state.aiWhy = "The page's AI helper did not answer."; aiState(); }
    }, 10500);
    window.claude.use("sample").then(function(s){
      settled = true;
      if(!s){ state.aiWhy = "The AI helper is switched off for this page."; aiState(); return; }
      return s.limits().then(function(l){
        if(l && l.images){ state.AI = s; }
        else state.aiWhy = "The AI helper here cannot be given pictures.";
        aiState();
      }, function(){ state.aiWhy = "The AI helper would not say whether it can read pictures."; aiState(); });
    }).catch(function(){ settled = true;
      state.aiWhy = "The AI helper could not be started."; aiState(); });
  } else {
    state.aiWhy = "This copy is running outside Claude, so there is no built-in helper.";
    aiState();
  }

})();
