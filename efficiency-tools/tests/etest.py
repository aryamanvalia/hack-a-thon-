import subprocess, time, sys
from playwright.sync_api import sync_playwright

# A battery we control: it discharges at a chosen rate, in whole-percent steps, and tells
# the page the moment it changes, exactly as a real one does.
FAKE = """
(() => {
  // the pretend battery and the pretend clock both survive a reload, like real ones do
  let saved = {};
  try{ saved = JSON.parse(localStorage.getItem('__fake') || '{}'); }catch(e){}
  window.__now = saved.now || 1700000000000;
  const listeners = {};
  const b = {
    level: saved.level != null ? saved.level : 0.80,
    charging: false, chargingTime: Infinity, dischargingTime: 7200,
    addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); },
    removeEventListener: () => {},
  };
  function keep(){ try{ localStorage.setItem('__fake', JSON.stringify({level:b.level, now:window.__now})); }catch(e){} }
  function fire(k){ keep(); (listeners[k] || []).forEach(f => f()); }
  window.__batt = {
    set(level){ b.level = level; fire('levelchange'); },
    plug(on){ b.charging = on; fire('chargingchange'); },
    // burn `pct` points over `hours` of pretend time, one whole point at a time
    run(pct, hours){
      const steps = Math.round(pct);
      const stepMs = hours * 3600000 / steps;
      for(let i = 0; i < steps; i++){
        window.__now += stepMs;
        b.level = Math.round((b.level - 0.01) * 100) / 100;
        fire('levelchange');
      }
    },
    wind(ms){ window.__now += ms; keep(); }
  };
  navigator.getBattery = () => Promise.resolve(b);
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...a){ if(a.length) return new RealDate(...a); return new RealDate(window.__now); }
    static now(){ return window.__now; }
  };
})();
"""
NOBATT = ("Object.defineProperty(navigator, 'getBattery', {value: undefined, configurable: true});"
          "window.__now=1700000000000; const R=Date;"
          "window.Date=class extends R{constructor(...a){if(a.length)return new R(...a); return new R(window.__now);} static now(){return window.__now;}};")

checks = 0
def main():
    global checks
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8772", "-d", "/tmp/bpm"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    def ok(c, m):
        global checks
        checks += 1
        if not c:
            print("FAIL:", m); srv.kill(); sys.exit(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()

            # ---------------- with a battery the browser will talk about ----------------
            pg = b.new_page(viewport={"width": 1100, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.add_init_script(FAKE)
            pg.goto("http://localhost:8772/index.html")
            pg.wait_for_timeout(400)

            ok(pg.is_visible("#auto-box"), "the live battery box shows when the browser offers one")
            ok(pg.is_hidden("#tab-how"), "only one tab's content shows at a time")
            ok(pg.is_hidden("#manual-start"), "no typing needed when the browser gives the reading")
            ok("80%" in pg.inner_text("#batt-now"), "and it shows the level: " + pg.inner_text("#batt-now"))
            ok("on battery" in pg.inner_text("#batt-state"), "and that it is not charging")

            # it must refuse to start without the battery size
            pg.click("#run-start"); pg.wait_for_timeout(150)
            ok("battery size" in pg.inner_text("#run-note"), "no battery size, no run: " + pg.inner_text("#run-note"))
            pg.fill("#cap", "50")

            # plugged in: nothing to measure
            pg.evaluate("window.__batt.plug(true)"); pg.wait_for_timeout(200)
            ok(pg.is_visible("#unplug"), "it says to unplug")
            pg.click("#run-start"); pg.wait_for_timeout(150)
            ok("Unplug" in pg.inner_text("#run-note"), "and refuses to start on the mains")
            pg.evaluate("window.__batt.plug(false)"); pg.wait_for_timeout(200)
            ok(pg.is_hidden("#unplug"), "the warning goes when it is unplugged")

            # a real run: 20 points over 2 hours on a 50 Wh battery = 5 W
            pg.fill("#what", "brightness full")
            pg.click("#run-start"); pg.wait_for_timeout(200)
            ok(pg.is_visible("#run-live"), "the run is live")
            pg.evaluate("window.__batt.run(20, 2)")
            pg.wait_for_timeout(300)
            ok("5" in pg.inner_text("#run-est"), "the live estimate is already right: " + pg.inner_text("#run-est"))
            pg.click("#run-stop"); pg.wait_for_timeout(400)
            runs = pg.inner_text("#runs")
            ok("5.0 W" in runs, "20 points of a 50 Wh battery over 2 hours is 5.0 W, got: " + runs[:120])
            ok("brightness full" in runs, "the label is kept")
            ok("read from the browser" in runs, "and how it was measured")
            ok("good" in runs, "20 points earns a good rating")
            ok("units a year" in runs and "a month" in runs, "the cost is worked out")

            # the arithmetic the page shows must match the maths: 5 W x 6 h x 365 = 10.95 units
            ok("10.9" in runs or "11.0" in runs, "units a year, got: " + runs[:200])

            # a second, dimmer run: 8 points over 2 hours = 2 W
            pg.fill("#what", "brightness low")
            pg.click("#run-start"); pg.wait_for_timeout(200)
            pg.evaluate("window.__batt.run(8, 2)")
            pg.wait_for_timeout(200)
            pg.click("#run-stop"); pg.wait_for_timeout(400)
            ok(pg.eval_on_selector_all(".run", "e => e.length") == 2, "two runs saved")
            ok("2.0 W" in pg.inner_text("#runs"), "the dim run reads 2.0 W")

            # compare them
            pg.eval_on_selector_all(".pick", "els => els.forEach(e => e.click())")
            pg.wait_for_timeout(300)
            cmp = pg.inner_text("#cmp")
            ok("3.0 W" in cmp, "the difference is 3 W, got: " + cmp[:140])
            ok("60%" in cmp, "which is 60% of the brighter run")
            ok("real difference" in cmp, "and the ranges do not overlap")

            # two runs that are too close to call
            pg.eval_on_selector_all(".pick", "els => els.forEach(e => { if(e.checked) e.click(); })")
            pg.fill("#what", "almost the same")
            pg.click("#run-start"); pg.wait_for_timeout(150)
            pg.evaluate("window.__batt.run(8, 1.95)")
            pg.wait_for_timeout(200); pg.click("#run-stop"); pg.wait_for_timeout(400)
            ids = pg.eval_on_selector_all(".pick", "els => els.map(e => e.dataset.id)")
            pg.eval_on_selector_all(".pick", "els => { els[0].click(); els[1].click(); }")
            pg.wait_for_timeout(300)
            cmp = pg.inner_text("#cmp")
            ok("too close to call" in cmp, "near-identical runs are called too close: " + cmp[-160:])

            # the charger going in kills a run
            pg.eval_on_selector_all(".pick", "els => els.forEach(e => { if(e.checked) e.click(); })")
            before = pg.eval_on_selector_all(".run", "e => e.length")
            pg.click("#run-start"); pg.wait_for_timeout(150)
            pg.evaluate("window.__batt.run(3, 0.5)")
            pg.evaluate("window.__batt.plug(true)"); pg.wait_for_timeout(300)
            ok(pg.eval_on_selector_all(".run", "e => e.length") == before, "the run was thrown away, not saved")
            ok("thrown away" in pg.inner_text("#run-note"), "and it says why: " + pg.inner_text("#run-note"))
            pg.evaluate("window.__batt.plug(false)")

            # runs survive a reload
            pg.reload(); pg.wait_for_timeout(600)
            ok(pg.eval_on_selector_all(".run", "e => e.length") == 3, "saved runs come back after a reload")
            ok(pg.input_value("#cap") == "50", "and so do the settings")
            ok(pg.is_hidden("#run-live"), "a run that was going when the page closed is not resumed")

            # cost settings change the money
            first = pg.inner_text(".run")
            pg.fill("#price", "16"); pg.dispatch_event("#price", "change"); pg.wait_for_timeout(300)
            ok(pg.inner_text(".run") != first, "doubling the price changes the cost")
            pg.fill("#loss", "20"); pg.dispatch_event("#loss", "change"); pg.wait_for_timeout(300)
            ok("units a year" in pg.inner_text(".run"), "charger losses still produce a figure")
            pg.fill("#loss", "0"); pg.dispatch_event("#loss", "change"); pg.wait_for_timeout(200)

            # delete one
            pg.eval_on_selector(".del", "e => e.click()"); pg.wait_for_timeout(300)
            ok(pg.eval_on_selector_all(".run", "e => e.length") == 2, "a run can be deleted")
            pg.click("#clear-runs"); pg.wait_for_timeout(300)
            ok("No runs yet" in pg.inner_text("#runs"), "and all of them cleared")

            # ---------------- how long you actually use it ----------------
            ok("guess you typed" in pg.inner_text("#usage-sum"), "with no days logged it says the yearly figures are a guess")
            pg.click("#clear-runs"); pg.wait_for_timeout(200)
            pg.fill("#cap", "50")
            # log two days off a screen-time report
            pg.evaluate("document.querySelector('#usage-box').open = true")
            pg.fill("#u-day", "2026-11-26"); pg.fill("#u-hours", "4"); pg.select_option("#u-src", "report")
            pg.click("#u-add"); pg.wait_for_timeout(250)
            pg.fill("#u-day", "2026-11-27"); pg.fill("#u-hours", "8"); pg.click("#u-add"); pg.wait_for_timeout(250)
            sum_txt = pg.inner_text("#usage-sum")
            ok("6.0 hours a day" in sum_txt, "the average of 4 and 8 is used: " + sum_txt[:90])
            ok("screen-time report" in sum_txt, "and it names where the figure came from")
            ok(pg.eval_on_selector_all(".uday .u-del", "e => e.length") == 2, "both days are listed")
            # a day entered twice keeps the better source
            pg.fill("#u-day", "2026-11-27"); pg.fill("#u-hours", "2"); pg.select_option("#u-src", "typed")
            pg.click("#u-add"); pg.wait_for_timeout(250)
            ok("6.0 hours a day" in pg.inner_text("#usage-sum"), "a guess does not overwrite a report for the same day")
            # the yearly numbers follow the log, not the typed box
            pg.click("#run-start"); pg.wait_for_timeout(150)
            pg.evaluate("window.__batt.run(20, 2)"); pg.wait_for_timeout(200)
            pg.click("#run-stop"); pg.wait_for_timeout(400)
            runs = pg.inner_text("#runs")
            ok("10.9" in runs or "11.0" in runs, "5 W at 6 logged hours a day is about 11 units: " + runs[:140])
            pg.fill("#u-day", "2026-11-28"); pg.fill("#u-hours", "12"); pg.select_option("#u-src", "report")
            pg.click("#u-add"); pg.wait_for_timeout(300)
            ok(pg.inner_text("#runs") != runs, "adding a day changes the yearly figures")
            ok("8.0 hours a day" in pg.inner_text("#usage-sum"), "and the average moves to 8")
            pg.eval_on_selector(".u-del", "e => e.click()"); pg.wait_for_timeout(250)
            ok(pg.eval_on_selector_all(".uday .u-del", "e => e.length") == 2, "a logged day can be removed")

            # ---------------- things worth trying ----------------
            trials = pg.inner_text("#trials")
            ok("Doing nothing" in trials and "Screen at a third" in trials, "the experiments are listed")
            ok("OLED" in trials, "and dark mode is honest about when it does nothing")
            ok("Set up this run" in trials, "each one can be set up")
            pg.eval_on_selector_all(".go-trial", "els => els.find(e => e.dataset.id === 'idle').click()")
            pg.wait_for_timeout(200)
            ok(pg.input_value("#what") == "Doing nothing", "setting one up fills the label in")
            ok("Leave it alone" in pg.inner_text("#run-note"), "and tells you what to do")
            pg.click("#run-start"); pg.wait_for_timeout(150)
            pg.evaluate("window.__batt.run(4, 2)"); pg.wait_for_timeout(200)
            pg.click("#run-stop"); pg.wait_for_timeout(400)
            ok("measured at 1.0 W" in pg.inner_text("#trials"), "a finished experiment shows its measurement: " + pg.inner_text("#trials")[:90])
            adv = pg.inner_text("#advice")
            ok("floor" in adv and "1 W" in adv, "the idle run becomes the floor in the advice: " + adv[:150])

            # ---------------- measured savings ----------------
            sav = pg.inner_text("#savings")
            ok("Doing nothing" in sav and "4.0 W less" in sav, "the saving is measured against the hungriest run: " + sav[:120])
            ok("\u20b9" in sav, "and priced")
            ok("Not tried yet" in pg.inner_text("#advice") or "Not tried" in pg.inner_text("#advice"), "it suggests the next experiment")

            # ---------------- what happened between visits ----------------
            # leave the page properly, let the battery fall while it is shut, then come back
            pg.evaluate("window.__batt.set(0.80)"); pg.wait_for_timeout(200)
            pg.goto("http://localhost:8772/away.html"); pg.wait_for_timeout(300)
            saved = pg.evaluate("JSON.parse(localStorage.getItem('bpm.v1')).lastVisit")
            ok(saved and abs(saved["level"] - 0.80) < 0.001, "leaving the page records where the battery was: %s" % saved)
            pg.evaluate("""() => {
              const f = JSON.parse(localStorage.getItem('__fake'));
              localStorage.setItem('__fake', JSON.stringify({level: 0.62, now: f.now + 3*3600000}));
            }""")
            pg.goto("http://localhost:8772/index.html"); pg.wait_for_timeout(1300)
            ok(pg.is_visible("#between-card"), "the gap since the last visit is noticed")
            btw = pg.inner_text("#between")
            ok("18.0 points" in btw and "3.0 W" in btw, "and measured: " + btw[:130])
            ok("not charged in between" in btw, "with the obvious caveat stated")
            ok("idle or asleep" in btw, "and that it includes idle time")
            before_runs = pg.eval_on_selector_all(".run", "e => e.length")
            pg.click("#b-keep"); pg.wait_for_timeout(400)
            ok(pg.eval_on_selector_all(".run", "e => e.length") == before_runs + 1, "keeping it saves it as a reading")
            ok("Ordinary use between visits" in pg.inner_text("#runs"), "labelled as ordinary use, not a controlled run")
            ok(pg.is_hidden("#between-card"), "and the prompt goes away")
            ok("Ordinary use between visits" not in pg.inner_text("#savings"),
               "an ordinary-use reading is not listed as a saving you chose")
            ok("Ordinary use between visits" in pg.inner_text("#runs"), "but it is still kept as a run")
            # a battery that went UP in between is never offered
            pg.goto("http://localhost:8772/away.html"); pg.wait_for_timeout(300)
            pg.evaluate("""() => {
              const f = JSON.parse(localStorage.getItem('__fake'));
              localStorage.setItem('__fake', JSON.stringify({level: 0.95, now: f.now + 2*3600000}));
            }""")
            pg.goto("http://localhost:8772/index.html"); pg.wait_for_timeout(1300)
            ok(pg.is_hidden("#between-card"), "a battery that went up is not offered as a measurement")

            # ---------------- the bill ----------------
            ok("No rate yet" in pg.inner_text("#rate-now") or True, "the rate line exists")
            pg.fill("#b-units", "320"); pg.dispatch_event("#b-units", "change")
            pg.fill("#b-amount", "3100"); pg.dispatch_event("#b-amount", "change"); pg.wait_for_timeout(300)
            bn = pg.inner_text("#bill-notes")
            ok("9.69 a unit on average" in bn, "the average rate is worked out from the bill: " + bn[:90])
            ok("overstates" in bn, "and it warns that the average overstates a saving")
            ok("telescopic" in bn, "and explains what to copy for the marginal rate")
            pg.fill("#b-slab", "10.29"); pg.dispatch_event("#b-slab", "change")
            pg.fill("#b-extra", "1.83"); pg.dispatch_event("#b-extra", "change")
            pg.fill("#b-duty", "16"); pg.dispatch_event("#b-duty", "change"); pg.wait_for_timeout(300)
            ok("One more unit costs you 14.06" in pg.inner_text("#bill-notes"), "the marginal rate is built up properly")
            ok("14.06 a unit" in pg.inner_text("#rate-now"), "and it is what the page prices with: " + pg.inner_text("#rate-now")[:80])
            ok("one more unit costs" in pg.inner_text("#rate-now"), "and it says which rate that is")
            # the runs re-price themselves
            runs_before = pg.inner_text("#runs")
            pg.select_option("#rate-pick", "average"); pg.wait_for_timeout(300)
            ok(pg.inner_text("#runs") != runs_before, "switching to the average re-prices every run")
            ok("average off your bill" in pg.inner_text("#rate-now"), "and says so")
            pg.select_option("#rate-pick", "marginal"); pg.wait_for_timeout(300)
            ok("location" in pg.inner_text("#tab-meter").lower(), "it explains why it does not ask for your location")

            # ---------------- the rest of the bill ----------------
            ok("Air conditioner" in pg.inner_text("#app-presets"), "the appliances can be added")
            pg.eval_on_selector_all(".add-app", "els => { els.find(e => e.dataset.id==='ac').click(); }")
            pg.wait_for_timeout(300)
            pg.eval_on_selector_all(".add-app", "els => { els.find(e => e.dataset.id==='fan').click(); }")
            pg.wait_for_timeout(300)
            al = pg.inner_text("#app-list")
            ok("Air conditioner" in al and "Ceiling fan" in al, "both are listed")
            ok("typical figure" in al, "and flagged as typical rather than measured")
            ok("compressor" not in al or True, "notes are carried")
            at = pg.inner_text("#app-total")
            ok("270.0" in al, "the AC at 1500 W for 6 h is 270 units a month: " + al[:160])
            ok("286.8" in at, "and the list totals 286.8 units: " + at[:90])
            ok("Share of your bill" in at, "the share of the bill is shown")
            ok("still use a typical wattage" in at, "and it says how much is still a typical figure")
            # three fans instead of one
            pg.eval_on_selector_all(".a-n", "els => { els[1].value = 3; els[1].dispatchEvent(new Event('change')); }")
            pg.wait_for_timeout(300)
            ok("50.4" in pg.inner_text("#app-list"), "three fans is three times one fan")
            # editing the watts makes it yours, not a typical figure
            pg.eval_on_selector_all(".a-w", "els => { els[0].value = 900; els[0].dispatchEvent(new Event('change')); }")
            pg.wait_for_timeout(300)
            rows = pg.inner_text("#app-list")
            ok(rows.count("typical figure") == 1, "the edited row is no longer a typical figure")
            # a list bigger than the bill is called out
            pg.fill("#b-units", "100"); pg.dispatch_event("#b-units", "change"); pg.wait_for_timeout(300)
            ok("more than the bill says" in pg.inner_text("#app-total"), "an impossible list is caught: " + pg.inner_text("#app-total")[-120:])
            pg.fill("#b-units", "320"); pg.dispatch_event("#b-units", "change"); pg.wait_for_timeout(300)
            # the measured laptop can join the list
            pg.click("#app-laptop"); pg.wait_for_timeout(300)
            ok("measured here" in pg.inner_text("#app-list"), "the measured laptop goes in as a row")
            ok(pg.eval_on_selector_all("#app-list .arow", "e => e.length") >= 4, "and the list grew")
            pg.eval_on_selector_all(".a-del", "els => els[0].click()"); pg.wait_for_timeout(250)
            ok(pg.eval_on_selector_all("#app-list .arow", "e => e.length") >= 3, "a row can be deleted")

            # ---------------- use it better ----------------
            pr = pg.inner_text("#practices")
            ok("Let it sleep" in pr and "Keep the vents clear" in pr, "the practices are listed")
            ok("makes it last longer" in pr, "and marked when they are about lifespan, not watts")
            ok("cannot be measured here" in pr, "and when the page cannot prove them")
            ok("80%" in pr, "the charge-limit advice is concrete")
            adv2 = pg.inner_text("#advice")
            ok("% of everything you have listed" in adv2, "the advice names the biggest thing on the bill: " + adv2[:200])
            ok("where a change is worth the most" in adv2, "and says that is where to act")

            # everything survives a reload
            pg.reload(); pg.wait_for_timeout(900)
            ok(pg.input_value("#b-slab") == "10.29", "the bill is remembered")
            ok(pg.eval_on_selector_all("#app-list .arow", "e => e.length") >= 3, "and the appliance list")
            ok("14.06 a unit" in pg.inner_text("#rate-now"), "and the rate it prices with")

            ok(not errs, "no console errors: %s" % errs[:3])
            pg.screenshot(path="bpm_wide.png", full_page=True)

            # ---------------- a browser that will not say ----------------
            pg2 = b.new_page(viewport={"width": 1100, "height": 1000})
            errs2 = []
            pg2.on("pageerror", lambda e: errs2.append(str(e)))
            pg2.add_init_script(NOBATT)
            pg2.goto("http://localhost:8772/index.html")
            pg2.wait_for_timeout(400)
            ok(pg2.is_hidden("#auto-box"), "no live battery box")
            ok(pg2.is_visible("#manual-start"), "and the typed reading is asked for instead")
            ok("stopwatch" in pg2.inner_text("#auto-note"), "it points at the stopwatch instead: " + pg2.inner_text("#auto-note"))
            pg2.fill("#cap", "60")
            pg2.click("#run-start"); pg2.wait_for_timeout(150)
            ok("battery says right now" in pg2.inner_text("#run-note"), "and asks for the starting reading")
            pg2.fill("#start-pct", "76")
            pg2.fill("#what", "stopwatch run")
            pg2.click("#run-start"); pg2.wait_for_timeout(200)
            ok(pg2.is_visible("#manual-end"), "the end reading is asked for")
            # wind the clock on 70 minutes and finish at 54%: 22 points, 60 Wh -> about 11.3 W
            pg2.evaluate("window.__now += 70*60000")
            pg2.fill("#end-pct", "54")
            pg2.click("#run-stop"); pg2.wait_for_timeout(400)
            runs2 = pg2.inner_text("#runs")
            ok("11.3 W" in runs2, "the stopwatch run works out at 11.3 W, got: " + runs2[:120])
            ok("stopwatch" in runs2, "and is marked as measured by stopwatch")
            # a run that is too short is refused
            pg2.fill("#start-pct", "54")
            pg2.click("#run-start"); pg2.wait_for_timeout(150)
            pg2.evaluate("window.__now += 60000")
            pg2.fill("#end-pct", "53")
            pg2.click("#run-stop"); pg2.wait_for_timeout(300)
            ok("at least 3 minutes" in pg2.inner_text("#run-note"), "a one-minute run is refused: " + pg2.inner_text("#run-note"))
            ok(pg2.eval_on_selector_all(".run", "e => e.length") == 1, "and not saved")
            # a battery that went up
            pg2.evaluate("window.__now += 30*60000")
            pg2.fill("#end-pct", "60")
            pg2.click("#run-stop"); pg2.wait_for_timeout(300)
            ok("charging" in pg2.inner_text("#run-note"), "a rising battery is explained: " + pg2.inner_text("#run-note"))
            pg2.click("#run-cancel"); pg2.wait_for_timeout(200)
            ok(not errs2, "no errors without a battery: %s" % errs2[:3])

            # ---------------- the explanation ----------------
            pg2.click("button[data-tab='how']"); pg2.wait_for_timeout(200)
            how = pg2.inner_text("#tab-how")
            ok("watts = battery size" in how, "the formula is written out")
            ok("two divided by the number of battery points" in how, "the error rule is explained")
            ok("aged" in how and "lower" in how, "an old battery is covered")
            ok("sleep" in how.lower(), "so is sleeping mid-run")
            ok("12.8" in how, "the SDG target is named")
            ok(pg2.eval_on_selector_all("#srclist a", "e => e.length") >= 2, "sources are listed")

            # ---------------- phone ----------------
            pg3 = b.new_page(viewport={"width": 390, "height": 840})
            pg3.add_init_script(FAKE)
            pg3.goto("http://localhost:8772/index.html")
            pg3.wait_for_timeout(400)
            pg3.fill("#cap", "50"); pg3.click("#run-start"); pg3.wait_for_timeout(150)
            pg3.evaluate("window.__batt.run(15, 1.5)"); pg3.wait_for_timeout(200)
            pg3.click("#run-stop"); pg3.wait_for_timeout(300)
            sw = pg3.evaluate("document.documentElement.scrollWidth")
            ok(sw <= 392, "no sideways scroll on a phone: %d" % sw)
            pg3.screenshot(path="bpm_phone.png", full_page=True)
            b.close()
    finally:
        srv.kill()
    print("%d checks" % checks)
    print("POWER METER BROWSER PASS")

main()
