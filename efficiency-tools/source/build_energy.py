import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))

STYLE = """<style>
:root{
  --bg:#f6f5f0; --surface:#ffffff; --text:#1c2420; --muted:#56635b; --line:#d9d7cd;
  --accent:#1d6b47; --accent-ink:#ffffff; --accent-soft:#e3f1e9;
  --warn:#7a4f00; --warn-bg:#fff3d4; --bad:#962b2b; --bad-bg:#fdeaea; --ok:#14573a; --ok-bg:#e1f2e8;
  --info:#3c4a52; --info-bg:#eceff1; --focus:#0b57d0;
}
@media (prefers-color-scheme:dark){
  :root:not([data-theme="light"]){
    --bg:#111613; --surface:#19201c; --text:#e7ede8; --muted:#a3b0a7; --line:#2d3830;
    --accent:#62c796; --accent-ink:#0a1510; --accent-soft:#17291f;
    --warn:#f0c46c; --warn-bg:#2b2311; --bad:#f2a0a0; --bad-bg:#2d1919; --ok:#8fdcb4; --ok-bg:#152a1f;
    --info:#b9c6cc; --info-bg:#1b2328; --focus:#8ab4f8; color-scheme:dark;
  }
}
:root[data-theme="dark"]{
  --bg:#111613; --surface:#19201c; --text:#e7ede8; --muted:#a3b0a7; --line:#2d3830;
  --accent:#62c796; --accent-ink:#0a1510; --accent-soft:#17291f;
  --warn:#f0c46c; --warn-bg:#2b2311; --bad:#f2a0a0; --bad-bg:#2d1919; --ok:#8fdcb4; --ok-bg:#152a1f;
  --info:#b9c6cc; --info-bg:#1b2328; --focus:#8ab4f8; color-scheme:dark;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding-block:20px 40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
h1{font-size:1.6rem;margin:0 0 4px;letter-spacing:-.01em}
h2{font-size:1.15rem;margin:16px 0 6px}
h3{font-size:1rem;margin:14px 0 6px}
p{margin:6px 0 10px}
.sub{color:var(--muted);margin:0 0 10px}
.hint{font-size:.88rem;color:var(--muted);margin:2px 0 8px}
.pill-row{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px}
.pill{font-size:.76rem;border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:999px;padding:3px 10px}
nav.tabs{display:flex;gap:6px;margin:16px 0 14px;border-bottom:1px solid var(--line)}
nav.tabs button{appearance:none;background:none;border:0;border-bottom:2px solid transparent;color:var(--muted);font:inherit;font-weight:600;padding:8px 12px;cursor:pointer;border-radius:8px 8px 0 0}
nav.tabs button.on{color:var(--accent);border-bottom-color:var(--accent)}
nav.tabs button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.card+.card{margin-top:12px}
.card.inner{background:var(--bg);margin-top:14px}
textarea{width:100%;min-height:150px;font:inherit;line-height:1.5;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);resize:vertical}
.btn{appearance:none;font:inherit;font-weight:600;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
.btn:hover{border-color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn.sm{padding:5px 9px;font-size:.85rem}
.btn:disabled{opacity:.55;cursor:default}
.btn:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}
.radio-row{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:4px 0 10px}
.radio-row label{cursor:pointer}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
.chip{font-size:.8rem;border-radius:999px;padding:3px 10px;border:1px solid var(--line);background:var(--bg)}
.chip.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.chip.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.chip.ok{background:var(--ok-bg);color:var(--ok);border-color:var(--ok)}
.chip.info{background:var(--info-bg);color:var(--info)}
.marked{white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:10px 0;font-size:.95rem;overflow-wrap:anywhere}
mark{background:none;padding:0 1px;border-bottom:2px solid}
mark.m-bad{border-color:var(--bad);color:var(--bad)}
mark.m-warn{border-color:var(--warn);color:var(--warn)}
mark.m-ok{border-color:var(--ok);color:var(--ok)}
mark.m-info{border-color:var(--muted);color:var(--muted)}
.claim{border:1px solid var(--line);border-left-width:4px;border-radius:10px;padding:10px 14px;margin:10px 0;background:var(--surface)}
.claim.bad{border-left-color:var(--bad)}.claim.warn{border-left-color:var(--warn)}
.claim.ok{border-left-color:var(--ok)}.claim.info{border-left-color:var(--muted)}
.claim-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.claim-label{color:var(--muted);font-size:.85rem}
.claim blockquote{margin:8px 0;font-weight:600}
.claim p{margin:6px 0}
.fix{background:var(--accent-soft);border-radius:8px;padding:6px 10px}
.pill2{font-size:.75rem;border-radius:999px;padding:2px 9px;border:1px solid var(--line);font-weight:650}
.pill2.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.pill2.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.pill2.ok{background:var(--ok-bg);color:var(--ok);border-color:var(--ok)}
.pill2.info{background:var(--info-bg);color:var(--info)}
.callout{border-radius:10px;padding:9px 12px;margin:10px 0;border:1px solid var(--line);font-size:.93rem;background:var(--bg)}
.callout.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.callout.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.tag{display:inline-block;font-size:.72rem;line-height:1;border-radius:6px;padding:3px 6px;margin-left:5px;vertical-align:1px;text-decoration:none;white-space:nowrap}
a.tag.src{background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent)}
pre{white-space:pre-wrap;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit;overflow-wrap:anywhere}
pre.ai-pre{border-style:dashed}
ul.list{padding-left:20px}ul.list li{margin:5px 0}
.rulerow{padding:5px 0;border-bottom:1px dashed var(--line)}
footer{color:var(--muted);font-size:.85rem;margin-top:26px;border-top:1px solid var(--line);padding-top:12px}
input[type=file]{font:inherit;max-width:100%}

.bigrow{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:8px 0}
.big{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg)}
.big small{display:block;color:var(--muted);font-size:.8rem}
.big strong{font-size:1.25rem;line-height:1.2;display:block;margin-top:2px}
.big.good strong{color:var(--accent)}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
label.f{display:block;font-size:.88rem;color:var(--muted);margin:8px 0 3px}
input[type=text],input[type=number]{font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--text);width:100%;min-width:0}
.run{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--bg);position:relative}
.runpick{display:flex;gap:8px;align-items:center;cursor:pointer}
.runbig{font-size:1.3rem;font-weight:700;margin-top:4px}
.range{font-size:.85rem;font-weight:400;color:var(--muted)}
.runcost{margin-top:4px;font-size:.92rem}
.run .del{position:absolute;top:8px;right:8px}
.q{border-radius:99px;padding:0 7px;border:1px solid var(--line)}
.q.good{background:var(--ok-bg);color:var(--ok);border-color:var(--ok)}
.q.fair{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.q.rough{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.live{border:1px solid var(--accent);background:var(--accent-soft);border-radius:12px;padding:10px 12px}
.live b{font-size:1.1rem}
.bad-text{color:var(--bad)}
.trial{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0;background:var(--bg)}
.trial.done{opacity:.6}
.trial b{display:block}
.adv{border-left:3px solid var(--line);padding:4px 0 4px 10px;margin:8px 0}
.adv.win{border-color:var(--accent)}.adv.warn{border-color:var(--warn)}.adv.do{border-color:var(--focus)}
.uday{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px dashed var(--line);padding:4px 0;font-size:.9rem}
select{font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--text);width:100%}
input[type=date]{font:inherit;padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--text);width:100%}
summary{cursor:pointer;padding:6px 0}
.arow{display:grid;grid-template-columns:1fr 80px 80px 60px auto;gap:6px;align-items:center;border-bottom:1px dashed var(--line);padding:6px 0}
.arow input{padding:5px 7px;font-size:.9rem}
.arow .nm{font-weight:600;font-size:.92rem}
.arow .nm small{display:block;font-weight:400;color:var(--muted);font-size:.78rem}
@media (max-width:620px){.arow{grid-template-columns:1fr 1fr 1fr;grid-auto-rows:auto}.arow .nm{grid-column:1/-1}}
.atag{font-size:.7rem;border:1px dashed var(--muted);color:var(--muted);border-radius:99px;padding:0 6px;margin-left:4px}
.prac{border-left:3px solid var(--line);padding:6px 0 6px 10px;margin:8px 0}
.prac.energy{border-color:var(--accent)}.prac.life{border-color:var(--focus)}.prac.both{border-color:var(--warn)}.prac.honest{border-color:var(--muted)}
.prac b{display:block}
.kindtag{font-size:.7rem;border-radius:99px;padding:0 7px;border:1px solid var(--line);color:var(--muted);margin-left:6px}
code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.92em;overflow-wrap:anywhere}
.hint,.run,.callout{overflow-wrap:anywhere}
</style>"""

BODY = """
<div class="wrap">
  <header>
    <h1>Battery Power Meter</h1>
    <p class="sub">Find out what your laptop actually costs to run, by watching its own battery go down. Nothing is assumed: the number comes off your machine.</p>
    <div class="pill-row">
      <span class="pill">Measured, not estimated</span>
      <span class="pill">Nothing leaves this tab</span>
      <span class="pill">Every answer carries its error</span>
    </div>
  </header>

  <nav class="tabs" role="tablist">
    <button data-tab="meter" class="on" role="tab" aria-selected="true">Measure</button>
    <button data-tab="how" role="tab" aria-selected="false">How it works</button>
  </nav>

  <section class="tab" id="tab-meter">
    <div class="card">
      <h2 style="margin-top:0">1. Your battery</h2>
      <div class="grid2">
        <div>
          <label class="f" for="cap">Battery size, in watt-hours (Wh)</label>
          <input type="number" id="cap" min="5" max="250" step="0.1" placeholder="e.g. 50">
        </div>
        <div>
          <label class="f">Right now</label>
          <div id="auto-box" hidden><span id="batt-now" class="runbig" style="font-size:1.1rem"></span>
            <span id="batt-state" class="pill2"></span></div>
          <p class="hint" id="auto-note"></p>
        </div>
      </div>
      <p class="hint">The watt-hour figure is printed on the battery itself, and your computer knows it too:
        <b>macOS</b> &rarr; System Information &rarr; Power; <b>Windows</b> &rarr; run <code>powercfg /batteryreport</code> and open the file it names;
        <b>Linux</b> &rarr; <code>upower -i /org/freedesktop/UPower/devices/battery_BAT0</code>. If yours is given in mAh, watt-hours = mAh &times; volts &divide; 1000.</p>
      <div class="callout warn" id="unplug" hidden>You are plugged in. Pull the charger out, or there is nothing to measure.</div>
    </div>

    <div class="card">
      <h2 style="margin-top:0">2. Run it</h2>
      <label class="f" for="what">What are you doing during the run?</label>
      <input type="text" id="what" placeholder="e.g. brightness full, video playing" maxlength="60">
      <div id="manual-start">
        <label class="f" for="start-pct">What does the battery say right now? (only needed if the browser will not tell us)</label>
        <input type="number" id="start-pct" min="0" max="100" step="1" placeholder="e.g. 83">
      </div>
      <div class="actions">
        <button type="button" class="btn primary" id="run-start">Start the run</button>
        <button type="button" class="btn primary" id="run-stop" hidden>Finish and work it out</button>
        <button type="button" class="btn sm" id="run-cancel">Throw it away</button>
      </div>
      <div class="live" id="run-live" hidden style="margin-top:10px">
        <b id="run-time"></b>
        <div class="hint" id="run-est" style="margin-bottom:0"></div>
        <div id="manual-end" hidden>
          <label class="f" for="end-pct">When you are done, what does the battery say?</label>
          <input type="number" id="end-pct" min="0" max="100" step="1" placeholder="e.g. 71">
        </div>
      </div>
      <p class="hint" id="run-note"></p>
    </div>

    <div class="card">
      <h2 style="margin-top:0">3. What a unit costs you</h2>
      <p class="hint" style="margin-top:0">Copy these off your own electricity bill. Nothing is looked up: tariffs differ by supplier, by category and by slab, and they change.</p>
      <div class="grid2">
        <div><label class="f" for="b-units">Units on the bill (kWh)</label><input type="number" id="b-units" min="1" step="1" placeholder="e.g. 320"></div>
        <div><label class="f" for="b-amount">Total amount on the bill</label><input type="number" id="b-amount" min="1" step="1" placeholder="e.g. 3100"></div>
        <div><label class="f" for="b-slab">Rate of the highest slab you reached</label><input type="number" id="b-slab" min="0" step="0.01" placeholder="e.g. 10.29"></div>
        <div><label class="f" for="b-extra">Per-unit charges on top (wheeling, fuel adjustment)</label><input type="number" id="b-extra" min="0" step="0.01" placeholder="e.g. 1.83"></div>
        <div><label class="f" for="b-duty">Electricity duty, percent</label><input type="number" id="b-duty" min="0" max="100" step="0.1" placeholder="e.g. 16"></div>
        <div><label class="f" for="cur">Currency sign</label><input type="text" id="cur" value="&#8377;" maxlength="3"></div>
      </div>
      <div id="bill-notes"></div>
      <label class="f" for="rate-pick">Which rate should the figures on this page use?</label>
      <div class="grid2">
        <select id="rate-pick">
          <option value="marginal">What one more unit costs (recommended)</option>
          <option value="average">The average off the bill</option>
          <option value="own">A number I type myself</option>
        </select>
        <div><label class="f" for="price">My own number</label><input type="number" id="price" value="8" min="0" step="0.01"></div>
      </div>
      <p class="hint" id="rate-now"></p>
      <details style="margin-top:6px"><summary><b>Why this page does not ask for your location</b></summary>
        <p class="hint" style="margin-top:8px">A published page like this one is not allowed to read your GPS, and even if it were, a position does not give a price.
        What you pay depends on which company supplies you, which category you are billed under, and which slab you have reached this month,
        and those change with every tariff order. The bill in your hand is the only source that is actually about you, so that is what this asks for.</p>
      </details>
      <label class="f" for="loss">Charger losses to add, in percent</label>
      <input type="number" id="loss" value="0" min="0" max="50" step="1" style="max-width:160px">
      <p class="hint">The measurement is what the <i>laptop</i> drew; the wall socket also pays for the charger's own losses, which this does not measure. Leave it at zero to keep strictly to what was measured.</p>
    </div>

    <div class="card">
      <h2 style="margin-top:0">4. How long you really use it</h2>
      <div id="usage-sum" class="callout"></div>
      <details id="usage-box" style="margin:8px 0" open>
        <summary><b>Log your days</b></summary>
        <p class="hint" style="margin-top:8px">A guess makes the yearly figures a guess too. Your phone and your Mac already count this for you:
          <b>iPhone</b> &rarr; Settings &rarr; Screen Time; <b>Android</b> &rarr; Settings &rarr; Digital Wellbeing;
          <b>macOS</b> &rarr; System Settings &rarr; Screen Time. Windows has no built-in count, so log the days yourself.</p>
        <div class="grid2">
          <div><label class="f" for="u-day">Which day</label><input type="date" id="u-day"></div>
          <div><label class="f" for="u-hours">Hours that day</label><input type="number" id="u-hours" min="0.1" max="24" step="0.1" placeholder="e.g. 5.5"></div>
          <div><label class="f" for="u-src">Where the figure came from</label>
            <select id="u-src"><option value="report">My device's screen-time report</option><option value="typed">My own guess</option></select></div>
        </div>
        <div class="actions">
          <button type="button" class="btn" id="u-add">Add that day</button>
          <button type="button" class="btn sm" id="u-page">Use what this page measured today (<span id="u-page-h">0.0</span> h)</button>
        </div>
        <p class="hint" id="u-note"></p>
        <div id="u-list"></div>
      </details>
      <label class="f" for="hours">Hours a day, if you have logged none</label>
      <input type="number" id="hours" value="6" min="0.5" max="24" step="0.5" style="max-width:160px">
    </div>

    <div class="card">
      <h2 style="margin-top:0">The rest of the bill</h2>
      <p class="hint" style="margin-top:0">A laptop is a small part of what you pay for. Add the things that are actually running and see where the money goes.</p>
      <div class="actions" id="app-presets"></div>
      <div class="actions">
        <button type="button" class="btn sm" id="app-laptop">Add my measured laptop</button>
        <button type="button" class="btn sm" id="app-custom">Add something else</button>
      </div>
      <div id="app-list"></div>
      <div id="app-total"></div>
    </div>

    <div class="card" id="between-card" hidden>
      <h2 style="margin-top:0">Since you last had this open</h2>
      <div id="between"></div>
    </div>

    <div class="card">
      <h2 style="margin-top:0">Use it better</h2>
      <p class="hint" style="margin-top:0">Nothing here is a tip someone told us. Each line is either a reading off your own machine, or an experiment you have not run yet.</p>
      <div id="advice"></div>
      <h3>Worth doing anyway</h3>
      <div id="practices"></div>
      <h3>Things worth trying</h3>
      <div id="trials"></div>
      <h3>What you have saved, measured</h3>
      <div id="savings"></div>
    </div>

    <div class="card">
      <h2 style="margin-top:0">Your runs</h2>
      <div id="runs"></div>
      <div id="cmp" style="margin-top:10px"></div>
      <div class="actions"><button type="button" class="btn sm" id="clear-runs">Clear all runs</button></div>
      <p class="hint">Runs are kept in this browser only. They are not sent anywhere and they will not follow you to another device.</p>
    </div>
  </section>

  <section class="tab" id="tab-how" hidden>
    <div class="card">
      <h2 style="margin-top:0">How it works</h2>
      <p>A battery holds a known amount of energy, measured in watt-hours. If you know how much of it drained and how long that took, you know the power the machine was drawing, in watts. That is the whole idea: <b>watts = battery size &times; percent an hour &divide; 100</b>.</p>
      <h3>Two ways of reading it</h3>
      <ul class="list">
        <li><b>The stopwatch.</b> You read the battery percentage before and after. Works in every browser and on a phone. Each reading is a whole number, so each is out by up to half a point.</li>
        <li><b>Straight from the browser.</b> Where the browser offers it, the page is told the instant the level changes, so the charge used between the first and last change is exact and only the reporting delay is left. About four times tighter than reading it yourself.</li>
      </ul>
      <h3>Why the answer comes with a range</h3>
      <p id="spread-note"></p>
      <h3>What this does not measure</h3>
      <ul class="list">
        <li><b>The charger's own losses.</b> The wall draws a little more than the laptop does. Chargers have to meet minimum efficiency standards, but yours is not measured here, so add a percentage yourself if you want the wall figure.</li>
        <li><b>A battery that has aged.</b> The watt-hour figure printed on it is what it held when new. An older battery holds less, which makes the real draw <i>lower</i> than this page says.</li>
        <li><b>Anything while plugged in.</b> On the mains the battery does not go down, so there is nothing to time. A run is thrown away if the charger goes in.</li>
        <li><b>A sleeping machine.</b> If the lid closes or the laptop sleeps during a run, the clock keeps going and the battery does not, so the answer comes out too low. Start again.</li>
      </ul>
      <h3>What to do with it</h3>
      <p>Run it twice: once at full screen brightness, once at a third. Tick both and the page shows the difference in watts, in units a year, and in money at your own tariff &mdash; and tells you when two runs are too close to tell apart. That is the point of it: a change you can measure, rather than advice you have to take on trust.</p>
      <h3>Why this is SDG 12</h3>
      <p>Target 12.8 asks that people have the information they need to live sustainably. Most energy advice arrives as a rule of thumb with no number attached to your own equipment. This replaces the rule of thumb with a reading off your own machine, and shows the error so you know how far to trust it.</p>
      <h3>Sources</h3>
      <ul class="list" id="srclist"></ul>
    </div>
  </section>

  <footer>
    Built for SDG 12, responsible consumption and production. Measured on your device, in your browser.
  </footer>
</div>
"""

def build(frag_path, standalone_path):
    eng = open(os.path.join(HERE, "energy_engine.js"), encoding="utf-8").read()
    ui = open(os.path.join(HERE, "energy_ui.js"), encoding="utf-8").read()
    srcs = ('<script>(function(){var el=document.getElementById("srclist");if(!el)return;'
            'el.innerHTML=Object.keys(ESRC).map(function(k){var s=ESRC[k];'
            'return "<li><b>"+s.body+"</b> \u2014 <a href=\'"+s.url+"\' target=\'_blank\' rel=\'noopener\'>"+s.title+"</a></li>";}).join("");})();</script>')
    frag = ('<title>Battery Power Meter</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
            + STYLE + "\n" + BODY + "\n<script>\n" + eng + "\n" + ui + "\n</script>\n" + srcs)
    open(frag_path, "w", encoding="utf-8").write(frag)
    full = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>html{color-scheme:light}img{max-width:100%}[hidden]{display:none!important}</style>'
            '</head><body style="margin:0">' + frag + "</body></html>")
    open(standalone_path, "w", encoding="utf-8").write(full)
    return len(frag)

if __name__ == "__main__":
    print("built", build(sys.argv[1], sys.argv[2]), "bytes ->", sys.argv[1])
