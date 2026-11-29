import subprocess, time, sys
from playwright.sync_api import sync_playwright
# a stand-in for the photo reader, so the AI path can be tested without the real one
MOCK = """
window.__photo = {items:[{name:'tomatoes',quantity:'3',confidence:'high'},
                         {name:'Onion',quantity:'',confidence:'medium'},
                         {name:'packet',quantity:'',confidence:'high'},
                         {name:'paneer',quantity:'200g',confidence:'low'},
                         {name:'curd',quantity:'',confidence:'high'}]};
window.__mode='ok';
const sample = async () => ({text:'', truncated:false});
sample.json = async (input, opts={}) => {
  window.__lastPrompt = input; window.__imgs = (opts.images||[]).length;
  if(window.__mode==='empty') return {items:[]};
  if(window.__mode==='throw') throw {code:'rate_limited'};
  return window.__photo;
};
sample.limits = async () => ({images:{maxCount:1,maxInputBytes:2e7,mediaTypes:['image/jpeg']}});
window.claude = { use: async (n) => n==='sample'?sample:null };
"""
def jpeg():
    from PIL import Image; import io
    buf = io.BytesIO(); Image.new("RGB",(900,700),(230,230,220)).save(buf,"JPEG"); return buf.getvalue()
checks = 0
def main():
    global checks
    srv = subprocess.Popen([sys.executable,'-m','http.server','8786','-d','/tmp/plat'],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
    def ok(c,m):
        global checks
        checks += 1
        if not c: print("FAIL:", m); srv.kill(); sys.exit(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page(viewport={"width":1280,"height":1000})
            errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8786/index.html#food"); pg.wait_for_timeout(900)

            # ---------- the photo ----------
            ok(pg.is_visible("#fd-photo-row"), "the photo reader appears when AI is available")
            ok("never chooses a meal" in pg.inner_text("#fd-photo-row"), "and says what it will not do")
            pg.set_input_files("#fd-photo", {"name":"fridge.jpg","mimeType":"image/jpeg","buffer":jpeg()})
            pg.wait_for_timeout(1200)
            note = pg.inner_text("#fd-photo-note")
            names = pg.eval_on_selector_all("#fd-items .fname", "e => e.map(x => x.textContent)")
            ok(any("tomato" in n for n in names), "what the AI saw lands in the list: %s" % names)
            ok(any("onion" in n for n in names), "singular and lowercase, whatever case it used")
            ok(not any("packet" in n for n in names), "a packet is not food and is dropped")
            ok(not any("paneer" in n for n in names), "and anything it was unsure about is left out")
            ok("1 the AI was unsure about" in note or "unsure" in note, "it says how many it dropped: " + note[:110])
            ok("Check them" in note and "misreads" in note, "and tells you to check")
            ok(pg.eval_on_selector_all("#fd-items .frm", "e => e.length") >= 3, "photo items are marked as such")
            ok(pg.evaluate("window.__imgs") == 1, "the image really was sent")
            ok("do not guess" in pg.evaluate("window.__lastPrompt").lower(), "the prompt tells it not to guess")

            # an empty answer, and an error, are both explained
            pg.evaluate("window.__mode='empty'")
            pg.set_input_files("#fd-photo", {"name":"f2.jpg","mimeType":"image/jpeg","buffer":jpeg()})
            pg.wait_for_timeout(900)
            ok("Nothing could be made out" in pg.inner_text("#fd-photo-note"), "an empty read is explained")
            pg.evaluate("window.__mode='throw'")
            pg.set_input_files("#fd-photo", {"name":"f3.jpg","mimeType":"image/jpeg","buffer":jpeg()})
            pg.wait_for_timeout(900)
            ok("busy" in pg.inner_text("#fd-photo-note").lower(), "and so is a refusal")
            pg.evaluate("window.__mode='ok'")

            # ---------- cuisines and methods ----------
            pg.click("#fd-clear-fridge"); pg.wait_for_timeout(300)
            pg.click("#fd-sample"); pg.wait_for_timeout(600)
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(700)
            all_cz = pg.eval_on_selector_all("#fd-plan-out .cz", "e => [...new Set(e.map(x => x.textContent))]")
            ok(len(all_cz) >= 3, "a full fridge draws on several cuisines: %s" % all_cz)
            for c in ["east asian", "mexican"]:
                pg.eval_on_selector_all("#fd-cuisines .chipbtn", "els => els.forEach(e => { if(e.classList.contains('on') && e.dataset.c) e.click(); })")
                pg.wait_for_timeout(300)
                pg.eval_on_selector_all("#fd-cuisines .chipbtn", "(els, c) => els.find(e => e.dataset.c === c).click()", c)
                pg.wait_for_timeout(700)
                got = pg.eval_on_selector_all("#fd-plan-out .cz", "e => [...new Set(e.map(x => x.textContent.toLowerCase()))]")
                ok(got and all(g == c for g in got), "%s only gives %s dishes: %s" % (c, c, got))
            pg.eval_on_selector_all("#fd-cuisines .chipbtn", "els => els.find(e => e.dataset.c === '').click()")
            pg.wait_for_timeout(500)

            # the method shows real steps when opened
            pg.eval_on_selector("#fd-plan-out .method", "e => e.open = true"); pg.wait_for_timeout(200)
            m = pg.eval_on_selector("#fd-plan-out .method", "e => e.innerText")
            ok(len(m) > 60 and "not a tested recipe" in m, "the method opens with its honest note: " + m[:70].replace("\n"," "))

            # ---------- the plan survives a reload ----------
            pg.reload(); pg.wait_for_timeout(1000)
            ok(pg.eval_on_selector_all("#fd-items .frow[data-i]", "e => e.length") >= 35, "the fridge list is remembered")
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(700)
            ok("Meals planned" in pg.inner_text("#fd-plan-out"), "and it can plan again")

            # ---------- copying ----------
            txt = pg.evaluate("""() => { const el = document.querySelector('#fd-plan-out'); return el.innerText.length; }""")
            ok(txt > 400, "the plan is substantial")
            ok(not errs, "no console errors: %s" % errs[:3])
            pg.screenshot(path="food_wide.png", full_page=True)
            b.close()
    finally:
        srv.kill()
    print("%d checks" % checks); print("FOOD TOOL PASS")
main()
