// ---------- UI ----------
(function(){
  var $ = function(s){ return document.querySelector(s); };
  var $$ = function(s){ return [].slice.call(document.querySelectorAll(s)); };
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  var AI = {sample:null, ctl:null, images:false}, DL = null;
  var state = {result:null, text:"", juris:"both"};
  try{ window.__claims = state; }catch(e){}

  var SAMPLES = {
    shampoo: "100% Natural & Eco-Friendly Shampoo\n" +
      "Our bottle is made from 30% recycled plastic.\n" +
      "Recyclable. Biodegradable formula.\n" +
      "Carbon neutral by 2030.\n" +
      "Green Dot · PET 1\n" +
      "The best shampoo in the world.",
    honest: "Bottle made from 30% recycled plastic.\n" +
      "Bottle recyclable where facilities exist.\n" +
      "Cap is not recyclable: please put it in the bin.\n" +
      "Refill pouches on sale at our stores.",
    snack: "Sustainably sourced. Plastic-free packaging.\n" +
      "Compostable wrapper. Sugar-free.\n" +
      "Kind to the planet.\n" +
      "Certified by EcoLabel."
  };

  function srcTag(k){
    var s = CSRC[k]; if(!s) return "";
    return '<a class="tag src" href="' + s.url + '" target="_blank" rel="noopener" title="' + esc(s.body + " — " + s.title) + '">' + esc(s.short) + '</a>';
  }
  function srcTags(list){ return (list || []).map(srcTag).join(""); }

  // ---------- running the check ----------
  function run(){
    var text = $("#label").value;
    state.text = text;
    state.juris = ($$('input[name="juris"]').filter(function(e){ return e.checked; })[0] || {value:"both"}).value;
    if(!text.trim()){ $("#out").hidden = true; $("#empty-note").hidden = false; return; }
    $("#empty-note").hidden = true;
    state.result = check(text, state.juris);
    render();
  }
  function render(){
    var r = state.result, t = r.counts;
    var h = '<h2 style="margin-top:0">' + esc(headline(r)) + '</h2>';
    if(!r.empty){
      h += '<div class="chips">' +
        chip(t.fail, "Cannot be said", "bad") + chip(t.qualify, "Needs a qualifier", "warn") +
        chip(t.proof, "Needs evidence", "warn") + chip(t.ok, "Fine", "ok") +
        chip(t.note, "Misread symbol", "info") + chip(t.exempt, "Puffery, not a claim", "info") + '</div>';
      h += '<div class="marked">' + marked(state.text, r.claims) + '</div>';
    }
    if(r.scope) h += '<div class="callout warn"><b>Which part is this about?</b> ' + esc(r.scope) + ' ' + srcTags(["ccpa", "asci"]) + '</div>';
    r.conflicts.forEach(function(c){
      h += '<div class="callout bad"><b>These two cannot both be right.</b> ' + esc(c.t) + '</div>';
    });
    h += groups(r.claims).map(card).join("");
    if(!r.empty) h += rewriteBlock(r);
    $("#out").innerHTML = h;
    $("#out").hidden = false;
    wire();
  }
  function chip(n, label, kind){
    if(!n) return "";
    return '<span class="chip ' + kind + '"><b>' + n + '</b> ' + esc(label) + '</span>';
  }
  // the same rule firing on several words gets one card, not one card each
  function groups(claims){
    var by = {}, order = [];
    claims.forEach(function(c){
      var k = c.rule + "|" + c.verdict;
      if(!by[k]){ by[k] = {rule:c.rule, verdict:c.verdict, label:c.label, why:c.why, fix:c.fix, extra:c.extra, sources:c.sources, texts:[]}; order.push(k); }
      if(by[k].texts.indexOf(c.text) < 0) by[k].texts.push(c.text);
    });
    return order.map(function(k){ return by[k]; });
  }
  function card(c){
    var v = V[c.verdict];
    return '<div class="claim ' + v.kind + '">' +
      '<div class="claim-top"><span class="pill2 ' + v.kind + '">' + esc(v.label) + '</span>' +
      '<span class="claim-label">' + esc(c.label) + (c.texts.length > 1 ? " · " + c.texts.length + " on this label" : "") + '</span></div>' +
      '<blockquote>' + c.texts.map(function(t){ return "“" + esc(t) + "”"; }).join("  ") + '</blockquote>' +
      '<p>' + esc(c.why) + ' ' + srcTags(c.sources) + '</p>' +
      (c.extra ? '<p class="hint">' + esc(c.extra) + '</p>' : '') +
      (c.fix ? '<p class="fix"><b>What would work:</b> ' + esc(c.fix) + '</p>' : '') +
      '</div>';
  }
  // the label with every claim underlined in its own colour
  function marked(text, claims){
    var spans = claims.slice().sort(function(a, b){ return a.at - b.at; });
    var out = "", at = 0;
    spans.forEach(function(c){
      if(c.at < at) return;                       // claims that overlap: mark the first only
      out += esc(text.slice(at, c.at));
      out += '<mark class="m-' + V[c.verdict].kind + '" title="' + esc(V[c.verdict].label) + ': ' + esc(c.label) + '">' + esc(text.substr(c.at, c.text.length)) + '</mark>';
      at = c.at + c.text.length;
    });
    out += esc(text.slice(at));
    return out.replace(/\n/g, "<br>");
  }
  function rewriteBlock(r){
    var lines = rewrite(r);
    var h = '<div class="card inner"><h3 style="margin-top:0">A label that would pass</h3>';
    if(!lines.length) h += '<p class="hint">Nothing here needs changing.</p>';
    else {
      h += '<p class="hint">Claims that already work are kept word for word. The rest are replaced by what the rule actually asks for, in square brackets, for you to fill in.</p>';
      h += '<pre id="rewrite-text">' + esc(lines.join("\n")) + '</pre>';
    }
    h += '<div class="actions">' +
      '<button type="button" class="btn" id="copy-rw">Copy it</button>' +
      '<button type="button" class="btn" id="report">Download the report</button>' +
      (AI.sample ? '<button type="button" class="btn" id="ai-rw">Ask AI to word it nicely</button><button type="button" class="btn sm" id="ai-rw-stop" hidden>Stop</button>' : '') +
      '</div><p class="hint" id="rw-note"></p><div id="ai-rw-out"></div></div>';
    return h;
  }
  function wire(){
    var cp = $("#copy-rw"); if(cp) cp.onclick = function(){
      var el = $("#rewrite-text");
      copy(el ? el.textContent : "", cp);
    };
    var rp = $("#report"); if(rp) rp.onclick = report;
    var ai = $("#ai-rw"); if(ai) ai.onclick = aiRewrite;
    var st = $("#ai-rw-stop"); if(st) st.onclick = function(){ if(AI.ctl) AI.ctl.abort(); };
  }
  function copy(text, btn){
    var old = btn.textContent;
    try{
      navigator.clipboard.writeText(text).then(function(){ btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = old; }, 1200); },
        function(){ selectIt(); });
    }catch(e){ selectIt(); }
    function selectIt(){
      var el = $("#rewrite-text"); if(!el) return;
      var rng = document.createRange(); rng.selectNodeContents(el);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rng);
      btn.textContent = "Selected: press copy";
      setTimeout(function(){ btn.textContent = old; }, 1800);
    }
  }

  // ---------- the report ----------
  function report(){
    var r = state.result;
    var when = new Date().toISOString().slice(0, 10);
    var css = "body{font:15px/1.55 system-ui,Segoe UI,Arial,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#1c2420}" +
      "h1{font-size:1.4rem}blockquote{margin:6px 0;padding:6px 10px;border-left:3px solid #999;background:#f6f5f0}" +
      ".c{border:1px solid #ddd;border-radius:10px;padding:10px 12px;margin:10px 0}" +
      ".bad{background:#fdeaea}.warn{background:#fff3d4}.ok{background:#e1f2e8}.info{background:#eef1ef}" +
      ".v{font-weight:700}.s{color:#555;font-size:.85rem}";
    var h = "<h1>Green claim check</h1><p class='s'>" + esc(when) + " · rules applied: " +
      (r.juris === "in" ? "India" : r.juris === "us" ? "United States" : "India and United States") + "</p>" +
      "<p><b>" + esc(headline(r)) + "</b></p>" +
      "<h2>The label</h2><blockquote>" + esc(state.text).replace(/\n/g, "<br>") + "</blockquote>";
    if(r.scope) h += "<div class='c warn'><b>Which part is this about?</b> " + esc(r.scope) + "</div>";
    r.conflicts.forEach(function(c){ h += "<div class='c bad'><b>Cannot both be right.</b> " + esc(c.t) + "</div>"; });
    h += "<h2>Claim by claim</h2>";
    groups(r.claims).forEach(function(c){
      h += "<div class='c " + V[c.verdict].kind + "'><p class='v'>" + esc(V[c.verdict].label) + " — " + esc(c.label) + "</p>" +
        "<blockquote>" + c.texts.map(esc).join("  ·  ") + "</blockquote><p>" + esc(c.why) + "</p>" +
        (c.extra ? "<p class='s'>" + esc(c.extra) + "</p>" : "") +
        (c.fix ? "<p><b>What would work:</b> " + esc(c.fix) + "</p>" : "") +
        "<p class='s'>Rule: " + c.sources.map(function(k){ return esc(CSRC[k].body) + ", " + esc(CSRC[k].title); }).join("; ") + "</p></div>";
    });
    var lines = rewrite(r);
    if(lines.length) h += "<h2>A label that would pass</h2><blockquote>" + esc(lines.join("\n")).replace(/\n/g, "<br>") + "</blockquote>";
    h += "<h2>What this check cannot do</h2><ul>" +
      "<li>It reads words, not evidence. It cannot tell you whether a claim is true, only whether it is sayable.</li>" +
      "<li>It cannot verify a certificate, a test report or a licence number.</li>" +
      "<li>It is not legal advice. Every verdict names the rule it came from, so you can read that rule yourself.</li></ul>" +
      "<p class='s'>Sources: " + Object.keys(CSRC).map(function(k){ return esc(CSRC[k].title) + " — " + esc(CSRC[k].url); }).join("<br>") + "</p>";
    var doc = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Green claim check</title><style>' + css + '</style></head><body>' + h + '</body></html>';
    var name = "green-claim-check-" + when + ".html";
    if(DL) DL.save({filename:name, data:doc}).catch(function(e){ $("#rw-note").textContent = dlErr(e); });
    else {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([doc], {type:"text/html"}));
      a.download = name; a.click();
    }
  }
  function dlErr(e){
    var c = e && e.code;
    if(c === "declined") return "You turned the download down.";
    if(c === "rate_limited") return "One save at a time. Try again in a moment.";
    return "It could not be saved here.";
  }

  // ---------- AI: reads a photo, and may suggest wording. It never decides a verdict. ----------
  function aiErr(e){
    var cc = e && e.code;
    if(cc && String(cc).indexOf("ocr") === 0) return window.EffOCR.why(e);
    if(window.EffAI && ["blocked","http","empty","not_json","bad_image","no_key"].indexOf(cc) >= 0)
      return window.EffAI.why(e);
    var c = e && e.code;
    if(c === "not_granted") return "You turned the AI helper down. Everything else still works.";
    if(c === "rate_limited") return "The AI helper is busy. Wait a moment and try again.";
    if(c === "cancelled") return "";
    return "The AI helper could not be reached. Type the words in instead.";
  }
  function shrink(file, maxPx){
    return new Promise(function(res, rej){
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function(){
        var s = Math.min(1, (maxPx || 1600) / Math.max(img.width, img.height));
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
  /* Three possible ways to get the words off a packet, and you choose.
     Whichever runs, the verdicts afterwards are decided by the rules alone. */
  function readers(){
    /* your own key comes first once you have set one: you chose it on purpose */
    var out = [];
    if(window.EffAI && window.EffAI.on()) out.push({id:"gemini", label:"Your Gemini key (" + window.EffAI.modelName() + ")"});
    if(AI.sample && AI.images) out.push({id:"builtin", label:"Built-in reader (no setup)"});
    out.push({id:"ocr", label:"On-device OCR (no key, no service)"});
    return out;
  }
  function chosenReader(){
    var sel = $("#reader"), list = readers();
    var want = sel && sel.value;
    for(var i = 0; i < list.length; i++) if(list[i].id === want) return want;
    return list[0].id;
  }
  function renderReaders(){
    var row = $("#reader-row"), sel = $("#reader");
    if(!row || !sel) return;
    var list = readers(), keep = sel.value;
    sel.innerHTML = list.map(function(r){
      return '<option value="' + r.id + '">' + esc(r.label) + '</option>'; }).join("");
    if(list.some(function(r){ return r.id === keep; })) sel.value = keep;
    row.hidden = list.length < 2;
  }

  function readPhoto(file){
    if(!file) return;
    var note = $("#photo-note"), how = chosenReader();
    var bar = $("#ocr-bar");
    if(AI.ctl) AI.ctl.abort();
    AI.ctl = new AbortController();

    function landed(txt, who){
      txt = String(txt || "").trim();
      if(bar) bar.hidden = true;
      if(!txt){ note.textContent = "Nothing could be read from that photo. Try a closer, straighter shot."; return; }
      $("#label").value = txt;
      note.innerHTML = "<b>Read by " + esc(who) + ".</b> Check the words are right before you trust the " +
        "result \u2014 every reader misreads things, and the verdicts below are only as good as these words.";
      run();
    }
    function failed(e, who){
      if(bar) bar.hidden = true;
      note.innerHTML = '<span class="bad-text">' + esc(who + ": " + aiErr(e)) + "</span>";
    }

    if(how === "ocr"){
      note.textContent = "Reading the words on the pack, here in the page\u2026";
      if(bar){ bar.hidden = false; bar.firstChild.style.width = "0%"; }
      /* no shrinking first: the reader does its own scaling up, and starting from
         the full-size photo is the single biggest thing that improves OCR */
      Promise.resolve(file).then(function(blob){
        return window.EffOCR.read(blob, function(p){
          if(bar) bar.firstChild.style.width = Math.round(p * 100) + "%";
        });
      }).then(function(txt){ landed(txt, "on-device OCR"); },
              function(e){ failed(e, "OCR"); });
      return;
    }

    var PROMPT = "Copy out every word printed on this packaging, exactly as it appears, one line per line " +
      "of text. Do not translate, correct, summarise or explain anything, and add no words of your own. " +
      "If a word is unreadable, write [?] in its place.";
    note.textContent = "Reading the pack\u2026";

    if(how === "gemini"){
      shrink(file).then(function(blob){
        return window.EffAI.ask(PROMPT + " Reply as JSON: {\"text\":\"<the words, newline separated>\"}",
                                [blob], {signal:AI.ctl.signal});
      }).then(function(d){ landed(d && d.text, "your Gemini key"); },
              function(e){ failed(e, "Gemini"); });
      return;
    }

    if(!AI.sample){ note.textContent = "No reader is available here. Type the words in instead."; return; }
    shrink(file).then(function(blob){
      return AI.sample(PROMPT + " Reply with the words only.",
        {images:[blob], signal:AI.ctl.signal, modelTier:"default", cache:false});
    }).then(function(res){ landed(res && res.text, "the built-in reader"); },
            function(e){ failed(e, "The built-in reader"); });
  }

  // AI may reword the label. The rules then check its wording, and it is only shown if it passes.
  function aiRewrite(){
    if(!AI.sample) return;
    var r = state.result, note = $("#rw-note"), btn = $("#ai-rw");
    note.textContent = "Asking…"; btn.disabled = true; $("#ai-rw-stop").hidden = false;
    if(AI.ctl) AI.ctl.abort();
    AI.ctl = new AbortController();
    var facts = r.claims.filter(function(c){ return c.verdict !== "exempt"; }).map(function(c, i){
      return (i + 1) + '. "' + c.text + '" — ' + V[c.verdict].label + ". " + c.why + (c.fix ? " Needed: " + c.fix : "");
    }).join("\n");
    var prompt = "Rewrite this product label so every environmental claim would pass the rules below. " +
      "Keep the brand's meaning and tone. Do not invent facts: where the rule needs a number, a certification or a place, " +
      "leave a square-bracket blank such as [30%] or [certifier] for the company to fill in. " +
      "Do not add any claim that is not already on the label. Remove claims that cannot be fixed.\n\n" +
      "THE LABEL\n\"\"\"\n" + state.text.slice(0, 2000) + "\n\"\"\"\n\nWHAT EACH CLAIM NEEDS\n" + facts +
      "\n\nReply with only JSON: {\"label\":\"the rewritten label, newlines between lines\"}";
    AI.sample.json(prompt, {signal:AI.ctl.signal, modelTier:"default", cache:false}).then(function(d){
      var text = d && typeof d.label === "string" ? d.label.trim() : "";
      if(!text) throw {code:"empty"};
      // the AI's wording goes through the same rules as everything else.
      // A blank like [30%] is read as what it stands for, so a blank that holds a figure
      // counts as a figure, and a vague blank like [X] still fails.
      var re = check(text.replace(/\[([^\]]*)\]/g, "$1"), state.juris);
      var bad = re.counts.fail + re.counts.qualify;
      if(bad > 0){
        note.textContent = "The AI's version still breaks " + bad + " rule" + (bad > 1 ? "s" : "") + ", so it is not shown. The rule-written version above is the one to use.";
        $("#ai-rw-out").innerHTML = "";
      } else {
        note.textContent = "Checked against the same rules and it passes, reading each square bracket as the kind of thing it stands for. Fill those in with real values, and remember AI can make mistakes.";
        $("#ai-rw-out").innerHTML = '<pre class="ai-pre">' + esc(text) + '</pre>' +
          '<p class="hint">Written by AI, then checked by the rules on this page. ' +
          (re.counts.proof ? re.counts.proof + " claim" + (re.counts.proof > 1 ? "s" : "") + " in it still need evidence published somewhere you can point to." : "") + '</p>';
      }
    }).catch(function(e){
      var m = aiErr(e); if(m) note.textContent = m;
    }).then(function(){ btn.disabled = false; $("#ai-rw-stop").hidden = true; });
  }

  // ---------- the rulebook tab ----------
  function rulebook(){
    var h = RULES.map(function(rule){
      var probe = {match:"", sentence:"", q:quals(""), juris:"both"};
      return '<div class="rulerow"><b>' + esc(rule.label) + '</b><span class="hint"> · finds: ' + esc(String(rule.find).slice(1, 90)) + '…</span></div>';
    }).join("");
    $("#rulelist").innerHTML = h;
    $("#srclist").innerHTML = Object.keys(CSRC).map(function(k){
      var s = CSRC[k];
      return '<li><b>' + esc(s.body) + '</b> — <a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.title) + '</a></li>';
    }).join("");
  }

  // ---------- wiring ----------
  $("#check").onclick = run;
  $("#label").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.ctrlKey || e.metaKey)) run(); });
  $$('input[name="juris"]').forEach(function(e){ e.addEventListener("change", function(){ if(state.text.trim()) run(); }); });
  $$(".sample").forEach(function(b){
    b.onclick = function(){ $("#label").value = SAMPLES[b.getAttribute("data-s")]; run(); };
  });
  $("#clear").onclick = function(){ $("#label").value = ""; $("#out").hidden = true; state.text = ""; $("#photo-note").textContent = ""; };
  $("#photo").addEventListener("change", function(){ readPhoto(this.files[0]); });
  function useOwnKey(){
    /* with a key set, the AI rewrite works here too, not only on the published link.
       If the key is then forgotten, the stand-in has to go with it. */
    var on = !!(window.EffAI && window.EffAI.on());
    if(on && !AI.sample){
      AI.sample = window.EffAI.sampleShim(); AI.images = true; AI.fromKey = true;
      if(state.result) render();
    } else if(!on && AI.fromKey){
      AI.sample = null; AI.images = false; AI.fromKey = false;
      if(state.result) render();
    }
  }
  if(window.EffAI){
    window.EffAI.panel($("#ai-panel"));
    window.EffAI.onChange(function(){ useOwnKey(); renderReaders(); photoState(AI.images ? null : "x"); });
    useOwnKey();
  }
  renderReaders();
  $$(".tabs button").forEach(function(b){
    b.onclick = function(){
      $$(".tabs button").forEach(function(x){ x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      $$("section.tab").forEach(function(s){ s.hidden = s.id !== "tab-" + b.getAttribute("data-tab"); });
    };
  });
  rulebook();
  function photoState(why){
    var el = $("#photo-state");
    if(!el) return;
    renderReaders();
    if(window.EffAI && window.EffAI.on()){
      el.innerHTML = "<b>Reading is on</b>, through your own Gemini key (" +
        esc(window.EffAI.modelName()) + ")" +
        (AI.images ? ", with the built-in reader also available \u2014 pick one above." : ".") +
        " Whichever reads the pack, the verdicts are decided by the rules alone.";
      return;
    }
    el.innerHTML = why
      ? "<b>The built-in reader is not available here.</b> " + esc(why) +
        " You can still read a packet with <b>on-device OCR</b>, which needs no key and no service, or with " +
        "your own Gemini key \u2014 both are below. Or type the words in: that is all the checker reads."
      : "<b>Reading is on.</b> Take or choose a photo of the packet and its words are copied into the box " +
        "above for you to correct. The verdicts are decided by the rules, never by the AI.";
  }
  photoState("Still checking\u2026");
  if(!(window.claude && window.claude.use)) photoState("This copy is running outside Claude, so there is no built-in helper.");
  if(window.claude && window.claude.use){
    window.claude.use("downloads").then(function(d){ if(d) DL = d; }).catch(function(){});
    window.claude.use("sample").then(function(s){
      if(!s){ photoState("The AI helper is switched off for this page."); return; }
      AI.sample = s;
      return s.limits().then(function(l){
        AI.images = !!(l && l.images);
        photoState(AI.images ? null : "The helper here cannot be given pictures.");
        if(state.result) render();
      }, function(){ photoState("The helper would not say whether it can read pictures."); });
    }).catch(function(){ photoState("The AI helper could not be started."); });
  }
})();
