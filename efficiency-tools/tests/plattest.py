import subprocess, time, sys
from playwright.sync_api import sync_playwright
MOCK = """
// force the stopwatch route here; the automatic battery path has its own suite
Object.defineProperty(navigator, 'getBattery', {value: undefined, configurable: true});
window.__calls=[]; window.__saved=[]; window.__files={}; window.__photoText='Eco-Friendly Shampoo\\n100% Natural\\nRecyclable bottle';
const sample = async (input, opts={}) => { window.__calls.push({images:(opts.images||[]).length}); return {text: window.__photoText, truncated:false}; };
sample.json = async () => ({label:"Bottle made from [30%] recycled plastic.\\nBottle recyclable where facilities exist."});
sample.limits = async () => ({images:{maxCount:1,maxInputBytes:2e7,mediaTypes:['image/jpeg']}});
const downloads = { save: async (r) => { window.__files[r.filename]=r.data; window.__saved.push(r.filename); return {status:'saved'}; } };
window.claude = { use: async (n) => n==='sample'?sample : n==='downloads'?downloads : null };
"""
checks = 0
def main():
    global checks
    srv = subprocess.Popen([sys.executable,'-m','http.server','8780','-d','/tmp/plat'],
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
            pg = b.new_page(viewport={"width":1280,"height":1000})
            errs=[]
            pg.on("pageerror", lambda e: errs.append(str(e)))
            # this container cannot reach Google Fonts; that is the sandbox, not the page
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "ERR_TUNNEL_CONNECTION_FAILED" not in m.text else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8780/index.html")
            pg.wait_for_timeout(900)

            # ---------- the home page ----------
            ok(pg.is_visible("#view-home"), "the home page shows first")
            ok(pg.eval_on_selector_all("#view-home .tcard", "e => e.length") == 5, "five categories on the home page")
            ok(pg.eval_on_selector_all("#view-home .lnk", "e => e.length") >= 8, "and a set of outside sources")
            ok(all(u.startswith("https://") for u in
                   pg.eval_on_selector_all("#view-home .lnk", "e => e.map(x => x.href)")),
               "every outside link is a real https address")
            ok("12.3" in pg.inner_text("#view-home") and "12.8" in pg.inner_text("#view-home"),
               "the home page names the SDG 12 targets")
            for c in ("c-food", "c-packaging", "c-consumables", "c-energy", "c-lending"):
                pg.goto("http://localhost:8780/index.html#" + c); pg.wait_for_timeout(260)
                ok(pg.is_visible("#view-" + c), "the %s category page opens" % c)
                ok(pg.eval_on_selector_all("#view-%s .tcard" % c, "e => e.length") >= 1,
                   "%s has at least one tool" % c)
                ok(pg.eval_on_selector_all("#view-%s .rcard" % c, "e => e.length") == 2,
                   "%s has its two writeups" % c)
            pg.goto("http://localhost:8780/index.html"); pg.wait_for_timeout(300)
            ok("SDG 12" in pg.inner_text(".hero"), "the goal is named")
            ok(pg.eval_on_selector_all("section.view:not([hidden])", "e => e.length") == 1, "only one view at a time")
            for key in ["food","claims","pdf","energy"]:
                ok(pg.is_hidden("#view-" + key), "tool %s starts hidden" % key)

            # ---------- routing ----------
            pg.click("#view-home .tcard[data-go='c-consumables']")
            pg.wait_for_timeout(350)
            ok(pg.is_visible("#view-c-consumables"), "a home card opens its category")
            pg.click("#view-c-consumables .tcard[data-go='pdf']")
            pg.wait_for_timeout(400)
            ok(pg.is_visible("#view-pdf") and pg.is_hidden("#view-home"), "opening a tool swaps the view")
            ok("pdf" in pg.evaluate("location.hash"), "the address carries the tool: " + pg.evaluate("location.hash"))
            ok("PDF Page Saver" in pg.title(), "and the page title: " + pg.title())
            pg.reload(); pg.wait_for_timeout(900)
            ok(pg.is_visible("#view-pdf"), "a reload lands back on the same tool")
            pg.click("#view-pdf .backlink"); pg.wait_for_timeout(400)
            ok(pg.is_visible("#view-c-consumables"), "the tool's back link returns to its category")
            pg.click("#view-c-consumables .backlink"); pg.wait_for_timeout(400)
            ok(pg.is_visible("#view-home"), "and the category's back link returns home")
            pg.evaluate("location.hash = 'energy'")
            pg.wait_for_timeout(300)
            ok(pg.is_visible("#view-energy"), "the top nav switches tools")
            ok(pg.eval_on_selector_all(".navtools button.on", "e => e.length") == 1, "one nav item is marked")
            ok(pg.eval_on_selector_all(".navtools button.on", "e => e.map(x => x.dataset.go)") == ["c-energy"],
               "and it is the tool's own category")

            # ---------- nothing leaks between tools ----------
            ids = pg.evaluate("""() => { const seen={}, dup=[];
              document.querySelectorAll('[id]').forEach(e => { if(seen[e.id]) dup.push(e.id); seen[e.id]=1; });
              return dup; }""")
            ok(not ids, "no two elements share an id: %s" % ids[:6])
            labels = pg.evaluate("""() => { const bad=[];
              document.querySelectorAll('label[for]').forEach(l => { if(!document.getElementById(l.htmlFor)) bad.push(l.htmlFor); });
              return bad; }""")
            ok(not labels, "every label points at a real field: %s" % labels[:6])
            # a radio group is safe when its name is prefixed, or when every input carrying
            # that name lives inside one tool. Two tools sharing a name would merge the groups.
            bad = pg.evaluate("""() => {
              const byName = {};
              document.querySelectorAll('input[name]').forEach(i => {
                const root = i.closest('section.view');
                (byName[i.name] = byName[i.name] || new Set()).add(root ? root.id : 'none');
              });
              return Object.entries(byName).filter(([n, s]) => s.size > 1).map(([n]) => n);
            }""")
            ok(not bad, "no two tools share a radio group: %s" % bad)

            # ---------- 1. food ----------
            pg.evaluate("location.hash = 'food'")
            pg.wait_for_timeout(300)
            ok(pg.eval_on_selector_all("#fd-cuisines .chipbtn", "e => e.length") >= 6, "the cuisines are offered")
            pg.click("#fd-sample"); pg.wait_for_timeout(700)
            n = pg.eval_on_selector_all("#fd-items .frow[data-i]", "e => e.length")
            ok(n >= 35, "the example fridge is a full one: %d items" % n)
            pg.select_option("#fd-diet", "vegetarian")
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(700)
            out = pg.inner_text("#fd-plan-out")
            ok("Meals planned" in out and "9 of 9" in out, "every slot is filled from a full fridge: " + out[:60])
            ok("DAY 1" in out.upper(), "the days are laid out")
            ok(pg.eval_on_selector_all("#fd-plan-out .method", "e => e.length") >= 6, "each meal carries its method")
            steps = pg.eval_on_selector("#fd-plan-out .method ol", "e => e.textContent")
            ok(len(steps) > 40 and "portion number" in steps, "the method has real steps and the honest note")
            ok(pg.eval_on_selector_all("#fd-plan-out .cz", "e => e.length") >= 6, "and the cuisine of each dish")
            ok("egg" in out.lower(), "the egg is called out as unused on a vegetarian diet")
            ok(pg.eval_on_selector_all("#fd-items .frow.used", "e => e.length") >= 5, "items that got cooked are marked")
            ok(pg.eval_on_selector_all("#fd-items .frow.spare", "e => e.length") >= 1, "and the ones nothing uses")
            # a cuisine filter is a filter, and it says what it cost
            pg.eval_on_selector_all("#fd-cuisines .chipbtn", "els => els.find(e => e.dataset.c === 'italian').click()")
            pg.wait_for_timeout(700)
            out2 = pg.inner_text("#fd-plan-out")
            ok("italian only" in out2.lower(), "the filter is stated: " + out2[:140].replace("\n", " "))
            ok("could be cooked from this fridge if you opened it up" in out2, "and what it cost you")
            ok(pg.eval_on_selector_all("#fd-plan-out .cz", "e => e.length") >= 1, "dishes still planned")
            cz = pg.eval_on_selector_all("#fd-plan-out .cz", "e => e.map(x => x.textContent)")
            ok(all(c.lower() == "italian" for c in cz), "and every one of them is Italian: %s" % cz)
            pg.eval_on_selector_all("#fd-cuisines .chipbtn", "els => els.find(e => e.dataset.c === '').click()")
            pg.wait_for_timeout(600)
            # days-left moves a dish up the plan
            pg.click("#fd-clear-fridge"); pg.wait_for_timeout(300)
            pg.fill("#fd-fridge-text", "rice, tomato, onion, pasta, cheese, spinach, milk")
            pg.click("#fd-add"); pg.wait_for_timeout(400)
            pg.eval_on_selector_all("#fd-items .f-days", """() => {}""")
            pg.eval_on_selector_all("#fd-items .frow[data-i]", """els => { const row = els.find(r => r.innerText.toLowerCase().startsWith('spinach'));
                const d = row.querySelector('.f-days'); d.value = 1; d.dispatchEvent(new Event('change')); }""")
            pg.wait_for_timeout(600)
            ok("use first" in pg.inner_text("#fd-items"), "an item about to spoil is flagged")
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(600)
            first = pg.eval_on_selector("#fd-plan-out .meal .uses", "e => e.textContent")
            ok("spinach" in first, "and the first meal is the one that uses it: " + first)
            ok("One more thing would help" in pg.inner_text("#fd-plan-out"), "it suggests what would unlock more dishes")
            pg.click("#fd-clear-fridge"); pg.wait_for_timeout(300)
            ok("Nothing in the list" in pg.inner_text("#fd-items"), "the list can be emptied")

            # ---------- 2. claims ----------
            pg.evaluate("location.hash = 'claims'")
            pg.wait_for_timeout(300)
            pg.eval_on_selector_all("#view-claims .sample", "els => els.find(e => e.dataset.s==='shampoo').click()")
            pg.wait_for_timeout(500)
            o = pg.inner_text("#gcc-out")
            ok("claims found" in o, "the checker runs inside the platform: " + o[:60])
            ok("Not sayable as written" in o, "with its verdicts")
            ok(pg.eval_on_selector_all("#gcc-out a.tag.src", "e => e.length") >= 4, "and its source links")
            ok(pg.is_visible("#gcc-photo-row"), "the AI photo reader is offered")
            pg.check("#view-claims input[name='gcc-juris'][value='us']"); pg.wait_for_timeout(400)
            ok("no rule in this tool" in pg.inner_text("#gcc-out"), "jurisdiction switching still works")
            pg.check("#view-claims input[name='gcc-juris'][value='both']"); pg.wait_for_timeout(300)

            # ---------- 3. pdf ----------
            pg.evaluate("location.hash = 'pdf'")
            pg.wait_for_timeout(300)
            pg.set_input_files("#pdf-file", "/tmp/plat/mixed.pdf")
            pg.wait_for_selector("#pdf-grid-card:not([hidden])", timeout=40000)
            ok(pg.eval_on_selector_all("#pdf-grid .pcard", "e => e.length") == 9, "the pdf is read and shown")
            ok("6 of 9" in pg.inner_text("#pdf-kept-count"), "blank pages are dropped: " + pg.inner_text("#pdf-kept-count"))
            s = pg.inner_text("#pdf-summary")
            ok("45 g" in s and "15 g" in s, "the paper sums are right")
            pg.check("#pdf-nup-2"); pg.wait_for_timeout(300)
            ok("→ 2" in pg.inner_text("#pdf-summary"), "two to a sheet still works")
            pg.click("#view-pdf #build"); pg.wait_for_selector("#pdf-dl-row:not([hidden])", timeout=20000)
            pg.eval_on_selector("#pdf-dl-row .btn.primary", "e => e.click()"); pg.wait_for_timeout(400)
            ok(pg.evaluate("window.__saved.length") >= 1, "and the file is made")

            # ---------- 4. energy ----------
            pg.evaluate("location.hash = 'energy'")
            pg.wait_for_timeout(300)
            ok("stopwatch" in pg.inner_text("#bpm-auto-note"), "without a battery reading it points at the stopwatch")
            ok(pg.is_visible("#bpm-manual-start"), "and asks for the typed reading")
            pg.fill("#bpm-cap", "50")
            pg.fill("#bpm-start-pct", "80")
            pg.fill("#bpm-what", "platform test")
            pg.click("#bpm-run-start"); pg.wait_for_timeout(300)
            ok(pg.is_visible("#bpm-run-live"), "a run starts")
            pg.evaluate("window.__meter.live.at -= 70*60000")   # pretend 70 minutes went by
            pg.fill("#bpm-end-pct", "58")
            pg.click("#bpm-run-stop"); pg.wait_for_timeout(500)
            ok("9.4 W" in pg.inner_text("#bpm-runs"), "22 points of 50 Wh over 70 min: " + pg.inner_text("#bpm-runs")[:90])
            pg.fill("#bpm-b-units", "320"); pg.dispatch_event("#bpm-b-units", "change")
            pg.fill("#bpm-b-amount", "3100"); pg.dispatch_event("#bpm-b-amount", "change"); pg.wait_for_timeout(400)
            ok("9.69 a unit on average" in pg.inner_text("#bpm-bill-notes"), "the bill maths works here too")
            pg.eval_on_selector_all("#bpm-app-presets .add-app", "els => els.find(e => e.dataset.id==='fan').click()")
            pg.wait_for_timeout(400)
            ok("Ceiling fan" in pg.inner_text("#bpm-app-list"), "appliances can be added")

            # ---------- state is kept per tool ----------
            pg.evaluate("location.hash = 'claims'")
            pg.wait_for_timeout(200)
            pg.evaluate("location.hash = 'energy'")
            pg.wait_for_timeout(300)
            ok("9.4 W" in pg.inner_text("#bpm-runs"), "switching away and back keeps the run")

            # ---------- the claim checker's photo box is always reachable ----------
            pg.evaluate("location.hash = 'claims'"); pg.wait_for_timeout(400)
            ok(pg.is_visible("#gcc-photo-row"), "the claim checker's photo box is always there")
            st = pg.inner_text("#gcc-photo-state")
            ok("not available here" in st or "Reading is on" in st,
               "and it says whether reading works: " + st[:90])
            ok(not pg.is_disabled("#gcc-photo"), "the file picker is usable either way")

            # ---------- the packing tool came across whole ----------
            pg.evaluate("location.hash = 'pack'"); pg.wait_for_timeout(500)
            ok(pg.is_visible("#view-pack"), "the packing tool opens")
            ok("Best Way to Pack It" in pg.inner_text("#view-pack h1"), "with its own heading")
            ok(pg.eval_on_selector_all("#view-pack .opt, #view-pack button", "e => e.length") > 10,
               "and its choices")
            before = pg.inner_text("#view-pack")
            ok(pg.eval_on_selector_all("#view-pack .opt input[type=radio]", "e => e.length") > 5,
               "its option groups are built")
            pg.eval_on_selector_all("#view-pack .opt label", "els => els[0].click()")
            pg.wait_for_timeout(700)
            ok(pg.inner_text("#view-pack") != before, "choosing something changes the page")
            ok(pg.eval_on_selector_all("#view-pack a[href^='https://']", "e => e.length") >= 1,
               "its carrier sources survived the move")

            # ---------- the bigger print sizes ----------
            pg.evaluate("location.hash = 'pdf'"); pg.wait_for_timeout(400)
            sizes = pg.eval_on_selector_all("#pdf-fsize option", "e => e.map(x => x.value)")
            ok("24" in sizes and "16" in sizes, "words-only offers large print too: %s" % sizes)
            ok(len(sizes) >= 10, "and a proper range of sizes")

            ok(not errs, "no console errors anywhere: %s" % errs[:4])
            pg.screenshot(path="plat_home.png", full_page=False)
            pg.evaluate("location.hash = 'food'")
            pg.wait_for_timeout(300)
            pg.screenshot(path="plat_food.png", full_page=True)
            pg.click(".brand"); pg.wait_for_timeout(400)
            pg.screenshot(path="plat_home_full.png", full_page=True)

            # ---------- phone ----------
            pg2 = b.new_page(viewport={"width":390,"height":860})
            pg2.add_init_script(MOCK)
            pg2.goto("http://localhost:8780/index.html"); pg2.wait_for_timeout(800)
            sw = pg2.evaluate("document.documentElement.scrollWidth")
            ok(sw <= 392, "home does not scroll sideways on a phone: %d" % sw)
            pg2.evaluate("location.hash = 'food'")
            pg2.wait_for_timeout(400)
            pg2.click("#fd-sample"); pg2.wait_for_timeout(400)
            sw = pg2.evaluate("document.documentElement.scrollWidth")
            ok(sw <= 392, "nor does a tool: %d" % sw)
            pg2.screenshot(path="plat_phone.png", full_page=False)
            b.close()
    finally:
        srv.kill()
    print("%d checks" % checks)
    print("PLATFORM PASS")
main()
