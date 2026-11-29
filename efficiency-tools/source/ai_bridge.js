/* ---------------------------------------------------------------------------
   Two optional readers, shared by every tool on this site.

   EffAI  — your own Google Gemini key, typed in by you, kept in this browser.
   EffOCR — Tesseract, which runs in the page and reads printed words with no
            key and no service at all.

   Neither is required. Everything the tools do with fixed rules works without
   them, and the built-in reader on the published page is tried first.

   Where each one works:
     published link   built-in reader only (the page may only talk to a short
                      list of hosts, so Google and the OCR data are blocked)
     downloaded file  Gemini and OCR both work; there is no built-in reader
   Both report which of those they hit, rather than failing silently.
--------------------------------------------------------------------------- */

window.EffAI = (function(){
  "use strict";
  var LS = "eff.ai.v1";
  var S = {key:"", model:"gemini-2.5-flash"};
  var listeners = [];

  try{
    var raw = localStorage.getItem(LS);
    if(raw){ var d = JSON.parse(raw); S.key = d.key || ""; S.model = d.model || S.model; }
  }catch(e){}

  function save(){ try{ localStorage.setItem(LS, JSON.stringify(S)); }catch(e){} }
  function on(){ return !!(S.key && S.model); }
  function changed(){ listeners.forEach(function(f){ try{ f(); }catch(e){} }); }
  function onChange(f){ listeners.push(f); }

  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }

  function asBase64(blob){
    return new Promise(function(res, rej){
      var r = new FileReader();
      r.onload = function(){
        var s = String(r.result), i = s.indexOf(",");
        res({mime:(/data:([^;]+)/.exec(s) || [])[1] || "image/jpeg", data:s.slice(i + 1)});
      };
      r.onerror = function(){ rej({code:"bad_image"}); };
      r.readAsDataURL(blob);
    });
  }

  function looseJSON(txt){
    var t = String(txt || "").trim()
      .replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    try{ return JSON.parse(t); }catch(e){}
    var a = t.indexOf("{"), b = t.lastIndexOf("}");
    if(a >= 0 && b > a){ try{ return JSON.parse(t.slice(a, b + 1)); }catch(e2){} }
    throw {code:"not_json", message:String(txt || "").slice(0, 200)};
  }

  function base(){ return "https://generativelanguage.googleapis.com/v1beta"; }

  /* one call. blobs may be empty; the answer is always parsed as JSON. */
  function ask(prompt, blobs, opts){
    opts = opts || {};
    if(!on()) return Promise.reject({code:"no_key"});
    return Promise.all((blobs || []).map(asBase64)).then(function(imgs){
      var parts = [{text:prompt}];
      imgs.forEach(function(i){ parts.push({inline_data:{mime_type:i.mime, data:i.data}}); });
      var body = {contents:[{role:"user", parts:parts}],
                  generationConfig:{responseMimeType:"application/json", temperature:0}};
      return fetch(base() + "/models/" + encodeURIComponent(S.model) + ":generateContent?key=" +
                   encodeURIComponent(S.key),
        {method:"POST", headers:{"Content-Type":"application/json"},
         body:JSON.stringify(body), signal:opts.signal})
        .catch(function(){ throw {code:"blocked"}; });
    }).then(function(r){
      return r.text().then(function(t){
        var j = null;
        try{ j = JSON.parse(t); }catch(e){}
        if(!r.ok){
          var m = (j && j.error && j.error.message) || t.slice(0, 200);
          throw {code:"http", status:r.status, message:m};
        }
        var c = j && j.candidates && j.candidates[0];
        if(!c) throw {code:"empty", message:(j && j.promptFeedback && j.promptFeedback.blockReason) || ""};
        var txt = (c.content && c.content.parts || []).map(function(p){ return p.text || ""; }).join("");
        return looseJSON(txt);
      });
    });
  }

  /* the same call, but the answer is prose rather than JSON */
  function askText(prompt, blobs, opts){
    opts = opts || {};
    if(!on()) return Promise.reject({code:"no_key"});
    return Promise.all((blobs || []).map(asBase64)).then(function(imgs){
      var parts = [{text:prompt}];
      imgs.forEach(function(i){ parts.push({inline_data:{mime_type:i.mime, data:i.data}}); });
      return fetch(base() + "/models/" + encodeURIComponent(S.model) + ":generateContent?key=" +
                   encodeURIComponent(S.key),
        {method:"POST", headers:{"Content-Type":"application/json"},
         body:JSON.stringify({contents:[{role:"user", parts:parts}],
                              generationConfig:{temperature:0.2}}), signal:opts.signal})
        .catch(function(){ throw {code:"blocked"}; });
    }).then(function(r){
      return r.text().then(function(t){
        var j = null;
        try{ j = JSON.parse(t); }catch(e){}
        if(!r.ok) throw {code:"http", status:r.status,
                         message:(j && j.error && j.error.message) || t.slice(0, 200)};
        var c = j && j.candidates && j.candidates[0];
        if(!c) throw {code:"empty"};
        return {text:(c.content && c.content.parts || []).map(function(p){ return p.text || ""; }).join(""),
                truncated:false};
      });
    });
  }

  /* Tools on this site were written against the page's own reader. This hands them
     the same shape, backed by your key, so they work in the downloaded copy too. */
  function sampleShim(){
    function flat(input){
      if(typeof input === "string") return input;
      return (input || []).map(function(m){ return m.role.toUpperCase() + ": " + m.content; }).join("\n\n");
    }
    var f = function(input, opts){ return askText(flat(input), (opts || {}).images, opts); };
    f.json = function(input, opts){ return ask(flat(input), (opts || {}).images, opts); };
    f.limits = function(){
      return Promise.resolve({images:{maxCount:4, maxInputBytes:2e7,
        mediaTypes:["image/jpeg", "image/png", "image/webp"]}});
    };
    return f;
  }

  /* which models this key may actually use, straight from Google */
  function models(){
    if(!S.key) return Promise.reject({code:"no_key"});
    return fetch(base() + "/models?key=" + encodeURIComponent(S.key))
      .catch(function(){ throw {code:"blocked"}; })
      .then(function(r){
        return r.text().then(function(t){
          var j = null;
          try{ j = JSON.parse(t); }catch(e){}
          if(!r.ok) throw {code:"http", status:r.status,
                           message:(j && j.error && j.error.message) || t.slice(0, 200)};
          return ((j && j.models) || [])
            .filter(function(m){ return (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0; })
            .map(function(m){ return String(m.name).replace(/^models\//, ""); });
        });
      });
  }

  function why(e){
    var c = e && e.code;
    if(c === "no_key") return "No key has been entered yet.";
    if(c === "blocked") return "The browser would not let this page call Google. On the published link " +
      "that is expected — it may only talk to a short list of hosts. Use the downloaded copy of this " +
      "site for your own key.";
    if(c === "http" && (e.status === 400 || e.status === 403)) return "Google refused the key" +
      (e.message ? ": " + e.message : ".");
    if(c === "http" && e.status === 404) return "There is no model by that name for this key" +
      (e.message ? " (" + e.message + ")" : "") + ". Press “Which models can I use?”.";
    if(c === "http" && e.status === 429) return "Google is rate-limiting this key. Wait a moment.";
    if(c === "http") return "Google answered with an error " + (e.status || "") +
      (e.message ? ": " + e.message : ".");
    if(c === "empty") return "The model returned nothing" + (e.message ? " (" + e.message + ")" : "") + ".";
    if(c === "not_json") return "The model replied, but not with the list that was asked for. It said: " +
      (e.message || "");
    if(c === "bad_image") return "That image could not be read.";
    return "It did not answer.";
  }

  /* ---- the settings panel ----
     The key applies as you type: no button to forget to press. The moment one looks
     complete the panel asks Google whether it works, so "I entered it and nothing
     happened" turns into an answer instead of silence. ---- */
  var verdict = {state:"none", text:""};     // none | checking | ok | bad
  function setVerdict(st, txt){ verdict = {state:st, text:txt}; changed(); }
  function verdictOf(){ return verdict; }

  function check(){
    if(!S.key){ setVerdict("none", ""); return Promise.resolve(); }
    setVerdict("checking", "Checking the key with Google\u2026");
    return models().then(function(list){
      var pick = list.indexOf(S.model) >= 0 ? S.model
               : (list.filter(function(n){ return /flash/.test(n); })[0] || list[0]);
      if(pick && pick !== S.model){ S.model = pick; save(); }
      setVerdict("ok", "Your key works. Photos will be read with " + S.model + ".");
      return list;
    }, function(e){
      setVerdict("bad", why(e));
      throw e;
    });
  }

  function panel(host){
    if(!host) return;
    host.innerHTML =
      '<div class="keystate" hidden></div>' +
      '<details class="aikey"><summary>Use your own Google Gemini key' +
      '<span class="aistate"></span></summary>' +
      '<p class="hint">Type it in and it applies straight away \u2014 there is nothing to press. It is kept ' +
      'in this browser and sent only to Google: not in the file, not in the page source, not in anything ' +
      'you share.</p>' +
      '<div class="grid2">' +
        '<div><label class="f">Your API key</label>' +
          '<input type="password" class="k-key" autocomplete="off" placeholder="AIza\u2026" aria-label="Your Google Gemini API key"></div>' +
        '<div><label class="f">Model</label>' +
          '<input type="text" class="k-model" autocomplete="off" placeholder="gemini-2.5-flash" aria-label="Gemini model name"></div>' +
      '</div>' +
      '<div class="actions">' +
        '<button type="button" class="btn sm k-models">Which models can I use?</button>' +
        '<button type="button" class="btn sm k-show">Show key</button>' +
        '<button type="button" class="btn sm k-clear">Forget it</button>' +
      '</div>' +
      '<p class="hint k-note"></p>' +
      '<p class="hint"><b>Where this works:</b> in the downloaded copy of this site. On the published ' +
      'link the page is only allowed to talk to a short list of hosts, so Google is out of reach there ' +
      '\u2014 but the link has its own built-in reader and needs no key at all.</p>' +
      '</details>';

    var box = host.querySelector(".keystate"),
        k = host.querySelector(".k-key"), m = host.querySelector(".k-model"),
        note = host.querySelector(".k-note"), state = host.querySelector(".aistate"),
        det = host.querySelector(".aikey");
    k.value = S.key; m.value = S.model;

    function paint(){
      state.textContent = on() ? " \u2014 on, " + S.model : " \u2014 not set up";
      state.className = "aistate" + (on() ? " ok" : "");
      var v = verdictOf();
      box.hidden = v.state === "none";
      box.className = "keystate " + v.state;
      box.innerHTML = v.state === "checking" ? esc(v.text)
        : v.state === "ok" ? "<b>\u2713 " + esc(v.text) + "</b>"
        : v.state === "bad" ? "<b>Your key is saved, but it cannot be used from here.</b> " + esc(v.text)
        : "";
      if(k.value !== S.key) k.value = S.key;
      if(m.value !== S.model) m.value = S.model;
    }
    paint();
    onChange(paint);

    var timer = null;
    function apply(run){
      S.key = k.value.trim();
      S.model = m.value.trim() || "gemini-2.5-flash";
      save(); changed();
      if(run && S.key.length > 20) check().catch(function(){});
      else if(!S.key) setVerdict("none", "");
    }
    k.addEventListener("input", function(){
      clearTimeout(timer);
      timer = setTimeout(function(){ apply(true); }, 500);
    });
    m.addEventListener("change", function(){ apply(true); });
    if(S.key && verdict.state === "none") check().catch(function(){});

    host.querySelector(".k-show").onclick = function(){
      k.type = k.type === "password" ? "text" : "password";
      this.textContent = k.type === "password" ? "Show key" : "Hide key";
    };
    host.querySelector(".k-clear").onclick = function(){
      S.key = ""; k.value = ""; save(); setVerdict("none", ""); changed();
      note.textContent = "Forgotten. Nothing of yours is left in this browser.";
    };
    host.querySelector(".k-models").onclick = function(){
      apply(false);
      note.textContent = "Asking Google\u2026";
      models().then(function(list){
        changed();
        var g = list.filter(function(n){ return /gemini/.test(n); }).slice(0, 12);
        note.innerHTML = "<b>The key works.</b> Models it can use: " +
          g.map(function(n){ return '<button type="button" class="undo k-pick">' + esc(n) + '</button>'; }).join(" ") +
          (list.length > g.length ? " and " + (list.length - g.length) + " more." : "") +
          " Click one to use it.";
        [].slice.call(note.querySelectorAll(".k-pick")).forEach(function(bt){
          bt.onclick = function(){
            S.model = bt.textContent; m.value = S.model; save();
            setVerdict("ok", "Your key works. Photos will be read with " + S.model + ".");
            note.innerHTML = "<b>Using " + esc(S.model) + ".</b>";
          };
        });
      }).catch(function(e){
        setVerdict("bad", why(e));
        note.innerHTML = '<span class="bad-text">' + esc(why(e)) + "</span>";
      });
    };
    if(!on()) det.open = true;
  }

  return {on:on, ask:ask, askText:askText, sampleShim:sampleShim,
          models:models, why:why, panel:panel, onChange:onChange,
          check:check, verdict:verdictOf,
          state:S, modelName:function(){ return S.model; }};
})();


/* ---- OCR: printed words out of a picture, with no service behind it ---- */
window.EffOCR = (function(){
  "use strict";
  var SRC = "https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js";
  var loading = null, worker = null;

  function load(){
    if(window.Tesseract) return Promise.resolve(window.Tesseract);
    if(loading) return loading;
    loading = new Promise(function(res, rej){
      var s = document.createElement("script");
      s.src = SRC;
      s.onload = function(){ window.Tesseract ? res(window.Tesseract) : rej({code:"ocr_blocked"}); };
      s.onerror = function(){ rej({code:"ocr_blocked"}); };
      document.head.appendChild(s);
      setTimeout(function(){ if(!window.Tesseract) rej({code:"ocr_blocked"}); }, 25000);
    });
    return loading;
  }

  /* Tesseract is far better on a big, flat, high-contrast grey image than on a phone
     snap. This does the three things that matter: scale it up so the letters are tall
     enough, drop the colour, and stretch what contrast there is across the full range. */
  function prep(blob, target){
    target = target || 2200;
    return new Promise(function(res, rej){
      var img = new Image(), url = URL.createObjectURL(blob);
      img.onload = function(){
        var long = Math.max(img.width, img.height);
        var k = Math.min(3, Math.max(1, target / long));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var x = c.getContext("2d", {willReadFrequently:true});
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
        x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        try{
          var d = x.getImageData(0, 0, c.width, c.height), a = d.data;
          var i, lum, lo = 255, hi = 0, hist = new Uint32Array(256);
          for(i = 0; i < a.length; i += 4){
            lum = (0.299 * a[i] + 0.587 * a[i+1] + 0.114 * a[i+2]) | 0;
            a[i] = a[i+1] = a[i+2] = lum;
            hist[lum]++;
          }
          /* Trim a sliver off each end so one glare spot cannot flatten everything, but
             only a sliver: printed words are often well under 1% of the pixels, and a
             bigger cut throws the letters away along with the glare. */
          var total = c.width * c.height, cut = total * 0.002, run = 0;
          for(i = 0; i < 256; i++){ run += hist[i]; if(run > cut){ lo = i; break; } }
          run = 0;
          for(i = 255; i >= 0; i--){ run += hist[i]; if(run > cut){ hi = i; break; } }
          if(hi - lo < 30){            // almost flat: fall back to the true extremes
            for(i = 0; i < 256; i++){ if(hist[i]){ lo = i; break; } }
            for(i = 255; i >= 0; i--){ if(hist[i]){ hi = i; break; } }
          }
          if(hi - lo > 8){
            var scale = 255 / (hi - lo);
            for(i = 0; i < a.length; i += 4){
              var v = (a[i] - lo) * scale;
              v = v < 0 ? 0 : v > 255 ? 255 : v;
              a[i] = a[i+1] = a[i+2] = v;
            }
          }
          x.putImageData(d, 0, 0);
        }catch(e){ /* a tainted or huge canvas: carry on with the plain resize */ }
        c.toBlob(function(b){ b ? res(b) : rej({code:"bad_image"}); }, "image/png");
      };
      img.onerror = function(){ URL.revokeObjectURL(url); rej({code:"bad_image"}); };
      img.src = url;
    });
  }

  function score(d){
    var t = (d && d.text) || "";
    var letters = (t.match(/[A-Za-z]{2,}/g) || []).join("").length;
    return letters * Math.max(0.1, (d && d.confidence || 0) / 100);
  }

  /* Two passes: packaging is usually scattered words (sparse), but a label with a
     paragraph on it reads better as one block. Whichever scores higher wins. */
  function read(blob, onStep){
    var step = onStep || function(){};
    return load().then(function(T){
      return prep(blob).then(function(img){
        if(worker) return {T:T, img:img};
        return T.createWorker("eng", 1, {
          logger:function(p){ if(p && p.status === "recognizing text") step(0.1 + 0.8 * (p.progress || 0)); }
        }).then(function(w){ worker = w; return {T:T, img:img}; });
      });
    }).then(function(ctx){
      var best = null;
      function pass(psm){
        return worker.setParameters({tessedit_pageseg_mode:String(psm),
                                     preserve_interword_spaces:"1"})
          .then(function(){ return worker.recognize(ctx.img); })
          .then(function(r){
            var d = r && r.data;
            if(d && (!best || score(d) > score(best))) best = d;
          }, function(){});
      }
      return pass(11).then(function(){ return pass(6); }).then(function(){
        step(1);
        var txt = ((best && best.text) || "")
          .replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n")
          .replace(/\n{3,}/g, "\n\n").trim();
        /* lines that are one or two stray marks are noise, not words */
        txt = txt.split("\n").filter(function(l){
          return (l.match(/[A-Za-z0-9]/g) || []).length >= 2;
        }).join("\n").trim();
        if(!txt) throw {code:"ocr_empty"};
        return txt;
      });
    }, function(e){
      if(e && e.code) throw e;
      throw {code:"ocr_failed", message:String(e && e.message || e)};
    });
  }

  function why(e){
    var c = e && e.code;
    if(c === "ocr_blocked") return "The reader could not be loaded. On the published link that is " +
      "expected \u2014 the page may only talk to a short list of hosts, and the reader needs to fetch " +
      "its own language data. Use the downloaded copy of this site, with an internet connection the " +
      "first time.";
    if(c === "ocr_empty") return "No words could be made out. OCR needs a flat, sharp, well-lit photo " +
      "taken straight on \u2014 it is poor on curved bottles, shiny foil and stylised type. Try filling " +
      "the frame with just the block of text you care about.";
    return "Reading the photo failed" + (e && e.message ? ": " + e.message : ".");
  }

  return {read:read, why:why, prep:prep, available:true};
})();
