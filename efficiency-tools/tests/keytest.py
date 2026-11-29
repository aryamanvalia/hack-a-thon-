"""Your own Gemini key, and on-device OCR, across both tools that read photos."""
import subprocess, sys, time
from playwright.sync_api import sync_playwright

# no built-in reader, and a stand-in for Google
MOCK = """
window.claude = undefined;
window.__mode = 'ok';
window.__calls = [];
window.__realFetch = window.fetch;
window.fetch = async (url, opts) => {
  url = String(url);
  if(url.indexOf('generativelanguage') < 0) return window.__realFetch(url, opts);
  const body = opts && opts.body ? JSON.parse(opts.body) : null;
  window.__calls.push({url, key: (url.split('key=')[1]||''), body});
  const J = (status, obj) => ({ok: status < 400, status, text: async () => JSON.stringify(obj)});
  if(window.__mode === 'dead') throw new TypeError('Failed to fetch');
  if(window.__mode === 'badkey') return J(400, {error:{message:'API key not valid. Please pass a valid API key.'}});
  if(window.__mode === 'nomodel') return J(404, {error:{message:'models/nope is not found'}});
  if(url.indexOf('/models?') >= 0) return J(200, {models:[
      {name:'models/gemini-2.5-flash', supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-2.5-pro', supportedGenerationMethods:['generateContent']},
      {name:'models/embed-1', supportedGenerationMethods:['embedContent']}]});
  const imgs = (body.contents[0].parts||[]).filter(p => p.inline_data).length;
  const prompt = (body.contents[0].parts[0]||{}).text || '';
  const answer = /fridge or kitchen/i.test(prompt)
    ? {items:[{name:'Tomatoes', quantity:'4', confidence:'high'},
              {name:'spinach', confidence:'high'},
              {name:'cloudy tub', confidence:'low'}]}
    : {text:'ECO-FRIENDLY SHAMPOO\\n100% Natural\\nRecyclable bottle'};
  window.__lastImgs = imgs;
  return J(200, {candidates:[{content:{parts:[{text: JSON.stringify(answer)}]}}]});
};
"""

n = 0
def main():
    global n
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8802", "-d", "/tmp/plat"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    def ok(c, m):
        global n
        n += 1
        if not c:
            print("FAIL:", m); srv.kill(); sys.exit(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(viewport={"width": 1180, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "fonts.goog" not in m.text and "ERR_" not in m.text else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8802/index.html#food")
            pg.wait_for_timeout(800)

            # ---------- nothing is set up yet ----------
            ok(pg.is_visible("#fd-ai-panel"), "the key panel is offered in the fridge planner")
            ok("not set up" in pg.inner_text("#fd-ai-panel"), "and says so")
            ok(pg.eval_on_selector_all("#fd-ai-panel .aikey", "e => e[0].open") is True,
               "and it is open, because nothing else can read a photo here")
            ok("not available here" in pg.inner_text("#fd-ai-state"), "reading is off to begin with")
            ok(pg.eval_on_selector_all("#fd-ai-panel .k-key", "e => e[0].type") == "password",
               "the key box hides what you type")

            # ---------- a key that Google refuses ----------
            pg.evaluate("window.__mode='badkey'")
            pg.fill("#fd-ai-panel .k-key", "AIzaWRONGKEYLONGENOUGHTOTRY")
            pg.wait_for_timeout(1400)
            box = pg.inner_text("#fd-ai-panel .keystate")
            ok("cannot be used from here" in box, "typing alone applies the key: " + box[:90])
            ok("refused the key" in box, "and a refused key says so plainly")
            ok("not valid" in box, "passing Google's own words through")

            # ---------- a key that works ----------
            pg.evaluate("window.__mode='ok'")
            pg.fill("#fd-ai-panel .k-key", "AIzaGOODKEYLONGENOUGHTOTRY")
            pg.wait_for_timeout(1500)
            box = pg.inner_text("#fd-ai-panel .keystate")
            ok("Your key works" in box, "a good key confirms itself without any button: " + box[:90])
            ok("gemini" in box, "and names the model it settled on")
            ok("Photo reading is on" in pg.inner_text("#fd-ai-state"), "reading turns on")
            ok("Google" in pg.inner_text("#fd-ai-state"), "saying where the photo goes")

            pg.click("#fd-ai-panel .k-models"); pg.wait_for_timeout(700)
            note = pg.inner_text("#fd-ai-panel .k-note")
            ok("gemini-2.5-pro" in note, "the full model list comes from Google")
            ok("embed-1" not in note, "models that cannot answer prompts are left out")
            pg.eval_on_selector_all("#fd-ai-panel .k-pick",
                                    "els => els.find(e => e.textContent === 'gemini-2.5-pro').click()")
            pg.wait_for_timeout(400)
            ok("gemini-2.5-pro" in pg.inner_text("#fd-ai-state"), "picking a model switches to it")
            pg.fill("#fd-ai-panel .k-model", "gemini-2.5-flash")
            pg.dispatch_event("#fd-ai-panel .k-model", "change"); pg.wait_for_timeout(900)

            # ---------- a fridge photo really goes through it ----------
            pg.set_input_files("#fd-photo", {"name": "f.jpg", "mimeType": "image/jpeg", "buffer": jpeg()})
            pg.wait_for_timeout(1800)
            note = pg.inner_text("#fd-photo-note")
            ok("added" in note, "items come back: " + note[:90])
            names = pg.eval_on_selector_all("#fd-items .fname", "e => e.map(x => x.textContent)")
            ok(any("tomato" in x for x in names), "and land in the list: %s" % names[:4])
            ok("cloudy tub" in note, "the uncertain one is named, not silently dropped")
            call = pg.evaluate("window.__calls[window.__calls.length-1]")
            ok("gemini-2.5-flash:generateContent" in call["url"], "it called the model you chose")
            ok(call["key"].startswith("AIzaGOOD"), "with your key")
            ok(pg.evaluate("window.__lastImgs") == 1, "and the picture attached")
            ok(call["body"]["generationConfig"]["responseMimeType"] == "application/json",
               "asking for a machine-readable answer")

            # ---------- the key is not in anything you would share ----------
            ok("AIzaGOOD" not in pg.content(), "the key is never written into the page")
            ok("AIzaGOOD" in pg.evaluate("localStorage.getItem('eff.ai.v1')"),
               "it lives only in this browser's storage")
            ok(pg.eval_on_selector_all("#view-food #reread", "e => e.length") == 1,
               "and it offers to read the photos you already chose")

            # ---------- the claim checker sees the same key ----------
            pg.evaluate("location.hash = 'claims'"); pg.wait_for_timeout(700)
            ok(pg.is_visible("#gcc-reader-row"), "a choice of readers appears")
            opts = pg.eval_on_selector_all("#gcc-reader option", "e => e.map(x => x.value)")
            ok("gemini" in opts and "ocr" in opts, "both your key and OCR are offered: %s" % opts)
            ok(opts[0] == "gemini", "and your own key is the default: %s" % opts)
            ok("Reading is on" in pg.inner_text("#gcc-photo-state"), "and the checker says reading works")
            pg.select_option("#gcc-reader", "gemini"); pg.wait_for_timeout(200)
            pg.set_input_files("#gcc-photo", {"name": "p.jpg", "mimeType": "image/jpeg", "buffer": jpeg()})
            pg.wait_for_timeout(1800)
            ok("ECO-FRIENDLY SHAMPOO" in pg.input_value("#gcc-label"), "the pack's words land in the box")
            ok("Read by your Gemini key" in pg.inner_text("#gcc-photo-note"),
               "it names which reader was used: " + pg.inner_text("#gcc-photo-note")[:80])
            ok("Check the words" in pg.inner_text("#gcc-photo-note"), "and tells you to check them")
            ok("Not sayable as written" in pg.inner_text("#gcc-out"),
               "and the rules judge the result, as always")

            # ---------- a model name that does not exist ----------
            pg.evaluate("window.__mode='nomodel'")
            pg.set_input_files("#gcc-photo", {"name": "q.jpg", "mimeType": "image/jpeg", "buffer": jpeg()})
            pg.wait_for_timeout(1200)
            ok("no model by that name" in pg.inner_text("#gcc-photo-note"),
               "a bad model name is explained: " + pg.inner_text("#gcc-photo-note")[:90])

            # ---------- nothing listening at all ----------
            pg.evaluate("window.__mode='dead'")
            pg.set_input_files("#gcc-photo", {"name": "r.jpg", "mimeType": "image/jpeg", "buffer": jpeg()})
            pg.wait_for_timeout(1200)
            note = pg.inner_text("#gcc-photo-note")
            ok("would not let this page call Google" in note,
               "a blocked call explains itself: " + note[:110])
            ok("published link" in note, "and says where that happens")

            # ---------- forgetting it ----------
            pg.evaluate("window.__mode='ok'")
            pg.eval_on_selector_all("#gcc-ai-panel .aikey", "els => els[0].open = true")
            pg.wait_for_timeout(200)
            pg.click("#gcc-ai-panel .k-clear"); pg.wait_for_timeout(400)
            ok("Nothing of yours is left" in pg.inner_text("#gcc-ai-panel .k-note"), "it can be forgotten")
            ok("AIzaGOOD" not in (pg.evaluate("localStorage.getItem('eff.ai.v1')") or ""),
               "and really is gone from storage")
            ok(pg.is_hidden("#gcc-ai-panel .keystate"), "the verdict box clears with it")
            opts = pg.eval_on_selector_all("#gcc-reader option", "e => e.map(x => x.value)")
            ok(opts == ["ocr"], "leaving only the reader that needs nothing: %s" % opts)

            # ---------- OCR, with the reader unreachable from this test machine ----------
            # with the key forgotten, OCR is the only reader left, so it is used without asking
            ok(pg.is_hidden("#gcc-reader-row"), "no pointless choice when there is only one reader")
            pg.set_input_files("#gcc-photo", {"name": "s.jpg", "mimeType": "image/jpeg", "buffer": jpeg()})
            pg.wait_for_timeout(1500)
            note = pg.inner_text("#gcc-photo-note")
            ok("reading the words" in note.lower() or "could not be loaded" in note,
               "OCR either runs or explains why not: " + note[:110])
            if "could not be loaded" in note:
                ok("downloaded copy" in note, "and points you at the copy where it does work")
            else:
                ok(True, "OCR ran here")

            # ---------- OCR preprocessing: scaled up, grey, contrast stretched ----------
            got = pg.evaluate("""async () => {
              const c = document.createElement('canvas'); c.width = 400; c.height = 300;
              const x = c.getContext('2d');
              x.fillStyle = '#8a8f96'; x.fillRect(0,0,400,300);
              x.fillStyle = '#6b7fa0'; x.font = '28px sans-serif'; x.fillText('RECYCLABLE', 30, 120);
              const src = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
              const out = await window.EffOCR.prep(src, 2200);
              const im = new Image(); const u = URL.createObjectURL(out);
              await new Promise(r => { im.onload = r; im.src = u; });
              const c2 = document.createElement('canvas'); c2.width = im.width; c2.height = im.height;
              const x2 = c2.getContext('2d'); x2.drawImage(im, 0, 0);
              const d = x2.getImageData(0, 0, im.width, im.height).data;
              let grey = true, lo = 255, hi = 0;
              for(let i = 0; i < d.length; i += 4){
                if(d[i] !== d[i+1] || d[i+1] !== d[i+2]) grey = false;
                if(d[i] < lo) lo = d[i];
                if(d[i] > hi) hi = d[i];
              }
              return {w: im.width, h: im.height, grey, lo, hi, srcBytes: src.size};
            }""")
            ok(got["w"] > 400 and got["w"] <= 1200, "the photo is scaled up for the reader: %dpx" % got["w"])
            ok(got["grey"], "colour is dropped, which is what the reader wants")
            ok(got["hi"] - got["lo"] > 200,
               "and the contrast is stretched across the range: %d..%d" % (got["lo"], got["hi"]))

            # ---------- the packing tool can use the same key ----------
            pg.goto("http://localhost:8802/index.html#pack"); pg.wait_for_timeout(800)
            ok(pg.eval_on_selector_all("#pk-ai-panel .aikey", "e => e.length") == 1,
               "the packing tool offers the key panel too")
            pg.eval_on_selector_all("#pk-ai-panel .aikey", "els => els[0].open = true")
            pg.fill("#pk-ai-panel .k-key", "AIzaGOODKEYLONGENOUGHTOTRY"); pg.wait_for_timeout(1600)
            ok("Your key works" in pg.inner_text("#pk-ai-panel .keystate"),
               "and confirms the key: " + pg.inner_text("#pk-ai-panel .keystate")[:70])
            ok(pg.is_visible("#pk-ai-off-row"),
               "which switches the packing tool's AI features on")
            ok(pg.is_visible("#pk-ai-photo-wrap"), "including the ones that need a photo")

            ok(not errs, "no console errors: %s" % errs[:3])
            b.close()
    finally:
        srv.kill()
    print("%d checks" % n)
    print("OWN KEY + OCR PASS")

def jpeg():
    from PIL import Image
    import io
    im = Image.new("RGB", (900, 700), (225, 225, 220))
    buf = io.BytesIO(); im.save(buf, "JPEG")
    return buf.getvalue()

main()
