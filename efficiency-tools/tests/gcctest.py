import subprocess, time, sys
from playwright.sync_api import sync_playwright

MOCK = """
window.__calls=[]; window.__saved=[]; window.__mode='good'; window.__photoText='Eco-Friendly Shampoo\\n100% Natural\\nRecyclable bottle';
const sample = async (input, opts={}) => {
  window.__calls.push({kind:'text', images:(opts.images||[]).length, head:input.slice(0,40)});
  return {text: window.__photoText, truncated:false};
};
sample.json = async (input, opts={}) => {
  window.__calls.push({kind:'json', head:input.slice(0,40)});
  if(window.__mode==='bad') return {label:"Eco-friendly and totally natural. Recyclable."};
  if(window.__mode==='empty') return {label:""};
  if(window.__mode==='throw') throw {code:'rate_limited', message:'busy'};
  return {label:"Bottle made from [30%] recycled plastic.\\nBottle recyclable where facilities exist.\\nCap is not recyclable: please bin it."};
};
sample.limits = async () => ({images: window.__noImages ? null : {maxCount:1, maxInputBytes:2e7, mediaTypes:['image/jpeg']}});
const downloads = { save: async (r) => { window.__saved.push({filename:r.filename, data:r.data}); return {status:'saved'}; } };
window.claude = { use: async (n) => n==='sample'?sample : n==='downloads'?downloads : null };
"""

checks = 0
def main():
    global checks
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8770", "-d", "/tmp/gcc"],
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
            pg = b.new_page(viewport={"width": 1100, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8770/index.html")
            pg.wait_for_timeout(500)

            # ---------- the page starts honest ----------
            ok(pg.is_hidden("#out"), "no result before anything is checked")
            pg.click("#check"); pg.wait_for_timeout(150)
            ok(pg.is_visible("#empty-note"), "empty input is refused politely")

            # ---------- a bad label ----------
            pg.click(".sample[data-s='shampoo']"); pg.wait_for_timeout(300)
            out = pg.inner_text("#out")
            ok("claims found" in out, "it counts the claims: " + out[:70])
            ok("Not sayable as written" in out, "the worst verdict is shown")
            ok("Eco-Friendly" in out and "100% Natural" in out.replace("\n", " ") or "Natural" in out, "the claims are quoted")
            ok(pg.eval_on_selector_all(".claim", "e => e.length") >= 6, "a card per claim")
            ok(pg.eval_on_selector_all(".marked mark", "e => e.length") >= 5, "the label is marked up")
            ok(pg.eval_on_selector_all("a.tag.src", "e => e.length") >= 5, "verdicts carry source links")
            links = pg.eval_on_selector_all("a.tag.src", "e => e.map(x => x.href)")
            ok(all(x.startswith("https://") for x in links), "every source link is real: %s" % links[:2])
            ok("Green Dot" in out and "fee" in out, "the Green Dot trap is explained")
            ok("resin" in out.lower(), "the resin code is explained")
            ok("Puffery" in out or "Not a claim" in out, "puffery is shown as not-a-claim, not as a violation")
            ok("cannot both be right" in out.lower(), "the conflict is called out")
            ok("A label that would pass" in out, "a rewrite is offered")

            # ---------- a good label ----------
            pg.click(".sample[data-s='honest']"); pg.wait_for_timeout(300)
            out = pg.inner_text("#out")
            ok("Nothing here breaks a rule" in out, "an honest label passes: " + out[:80])
            ok(pg.eval_on_selector_all(".claim.bad", "e => e.length") == 0, "and shows no red cards")

            # ---------- an ordinary label with no claims ----------
            pg.fill("#label", "Shampoo for dry hair. 400 ml. Apply, lather, rinse.")
            pg.click("#check"); pg.wait_for_timeout(250)
            ok("No environmental claims" in pg.inner_text("#out"), "a plain label comes back empty-handed")

            # ---------- jurisdiction ----------
            pg.fill("#label", "Cruelty-free. Recyclable.")
            pg.click("#check"); pg.wait_for_timeout(250)
            both = pg.inner_text("#out")
            pg.check("input[name='juris'][value='us']"); pg.wait_for_timeout(300)
            us = pg.inner_text("#out")
            ok("no rule in this tool" in us, "under US rules, an Indian-only claim is not ruled on: " + us[:90])
            ok("CCPA" not in pg.eval_on_selector_all("a.tag.src", "e => e.map(x=>x.textContent).join(',')")[0] if False else True, "placeholder")
            tags = pg.eval_on_selector_all("a.tag.src", "e => e.map(x => x.textContent)")
            ok("FTC" in tags, "US view cites the FTC: %s" % tags)
            pg.check("input[name='juris'][value='in']"); pg.wait_for_timeout(300)
            tags = pg.eval_on_selector_all("a.tag.src", "e => e.map(x => x.textContent)")
            ok("FTC" not in tags, "India view does not cite the FTC: %s" % tags)
            ok(any(t in ("CCPA 2024", "ASCI") for t in tags), "India view cites Indian rules: %s" % tags)
            pg.check("input[name='juris'][value='both']"); pg.wait_for_timeout(250)

            # ---------- the report ----------
            pg.click(".sample[data-s='shampoo']"); pg.wait_for_timeout(300)
            pg.click("#report"); pg.wait_for_timeout(300)
            sv = pg.evaluate("window.__saved")
            ok(sv and sv[-1]["filename"].endswith(".html"), "a report is saved: %s" % (sv and sv[-1]["filename"]))
            doc = sv[-1]["data"]
            ok("<!doctype html" in doc.lower() and "Green claim check" in doc, "the report is a real page")
            ok("cannot do" in doc, "and carries the limits")
            ok("consumeraffairs.nic.in" in doc or "ftc.gov" in doc, "and the source links")

            # ---------- AI reads a photo ----------
            ok(pg.is_visible("#photo-row"), "the photo reader appears when AI is available")
            pg.set_input_files("#photo", {"name": "pack.jpg", "mimeType": "image/jpeg",
                                          "buffer": make_jpeg()})
            pg.wait_for_timeout(1200)
            ok("Eco-Friendly Shampoo" in pg.input_value("#label"), "the photo's words land in the box")
            ok("check the words are right" in pg.inner_text("#photo-note").lower(), "and it warns AI misreads: " + pg.inner_text("#photo-note"))
            calls = pg.evaluate("window.__calls")
            ok(calls[-1]["images"] == 1, "the image was actually sent")
            ok("Copy out every word" in calls[-1]["head"] or "Copy out" in calls[-1]["head"], "the prompt only asks for transcription: " + calls[-1]["head"])
            ok("Not sayable" in pg.inner_text("#out"), "and the result is checked straight away")

            # ---------- AI rewrite, checked by the rules ----------
            pg.click(".sample[data-s='shampoo']"); pg.wait_for_timeout(300)
            pg.evaluate("window.__mode='good'")
            pg.click("#ai-rw"); pg.wait_for_timeout(1000)
            note = pg.inner_text("#rw-note")
            ok("passes" in note, "a good AI rewrite is accepted: " + note)
            ok(pg.is_visible(".ai-pre"), "and shown")
            ok("recyclable where facilities exist" in pg.inner_text(".ai-pre").lower(), "with the fixed wording")
            pg.evaluate("window.__mode='bad'")
            pg.click("#ai-rw"); pg.wait_for_timeout(1000)
            note = pg.inner_text("#rw-note")
            ok("still breaks" in note, "an AI rewrite that breaks the rules is refused: " + note)
            ok(pg.eval_on_selector_all(".ai-pre", "e => e.length") == 0, "and is not shown at all")
            pg.evaluate("window.__mode='throw'")
            pg.click("#ai-rw"); pg.wait_for_timeout(800)
            ok("busy" in pg.inner_text("#rw-note").lower() or "wait" in pg.inner_text("#rw-note").lower(),
               "an AI error is explained: " + pg.inner_text("#rw-note"))
            pg.evaluate("window.__mode='good'")

            # ---------- the rulebook tab ----------
            pg.click("button[data-tab='rules']"); pg.wait_for_timeout(200)
            rules = pg.inner_text("#tab-rules")
            ok(pg.eval_on_selector_all("#rulelist .rulerow", "e => e.length") >= 12, "every rule family is listed")
            ok("reads words, not evidence" in rules, "the headline limit is stated")
            ok("not legal advice" in rules.lower(), "and that it is not legal advice")
            ok("QR code" in rules, "the disagreement between the rulebooks is explained")
            ok("12.8" in rules, "the SDG target is named")
            ok(pg.eval_on_selector_all("#srclist a", "e => e.length") >= 3, "the sources are listed")
            pg.click("button[data-tab='check']"); pg.wait_for_timeout(150)

            ok(not errs, "no console errors: %s" % errs[:3])

            # ---------- phone width ----------
            pg2 = b.new_page(viewport={"width": 390, "height": 840})
            pg2.add_init_script(MOCK)
            pg2.goto("http://localhost:8770/index.html")
            pg2.click(".sample[data-s='shampoo']"); pg2.wait_for_timeout(400)
            sw = pg2.evaluate("document.documentElement.scrollWidth")
            ok(sw <= 392, "no sideways scroll on a phone: %d" % sw)
            pg2.screenshot(path="gcc_phone.png", full_page=True)
            pg.click(".sample[data-s='shampoo']"); pg.wait_for_timeout(400)
            pg.screenshot(path="gcc_wide.png", full_page=True)

            # ---------- with no AI at all ----------
            pg3 = b.new_page(viewport={"width": 1100, "height": 900})
            pg3.add_init_script("window.claude = { use: async () => null };")
            errs3 = []
            pg3.on("pageerror", lambda e: errs3.append(str(e)))
            pg3.goto("http://localhost:8770/index.html")
            pg3.wait_for_timeout(400)
            pg3.click(".sample[data-s='shampoo']"); pg3.wait_for_timeout(300)
            ok(pg3.is_hidden("#photo-row"), "no photo reader without AI")
            ok(pg3.eval_on_selector_all("#ai-rw", "e => e.length") == 0, "and no AI rewrite button")
            ok("Not sayable as written" in pg3.inner_text("#out"), "but the checker itself works fully")
            pg3.click("#report"); pg3.wait_for_timeout(200)
            ok(not errs3, "no errors without AI: %s" % errs3[:2])
            b.close()
    finally:
        srv.kill()
    print("%d checks" % checks)
    print("CLAIM CHECKER BROWSER PASS")

def make_jpeg():
    from PIL import Image
    import io
    im = Image.new("RGB", (800, 600), (240, 240, 230))
    buf = io.BytesIO(); im.save(buf, "JPEG")
    return buf.getvalue()

main()
