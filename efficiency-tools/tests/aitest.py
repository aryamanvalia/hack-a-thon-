"""The fridge photo box has to stay usable when no photo reader is available."""
import subprocess, sys, time
from playwright.sync_api import sync_playwright

NO_AI = "window.claude = undefined;"

n = 0
def main():
    global n
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8791", "-d", "/tmp/plat"],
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

            # ================= 1. no AI anywhere =================
            pg = b.new_page(viewport={"width": 1180, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "fonts.goog" not in m.text and "ERR_" not in m.text else None)
            pg.add_init_script(NO_AI)
            pg.goto("http://localhost:8791/index.html#food")
            pg.wait_for_timeout(700)

            ok(pg.is_visible("#fd-photo-row"), "the photo box is there even with no AI")
            ok(not pg.is_disabled("#fd-photo"), "and the file picker works")
            st = pg.inner_text("#fd-ai-state")
            ok("not available here" in st, "it says reading is off: " + st[:80])
            ok("outside Claude" in st, "and why: " + st[:120])
            ok("type what is there" in st, "and what to do instead")
            ok("own" not in st.lower() or "endpoint" not in st.lower(),
               "no endpoint setup is offered any more: " + st[:120])

            pg.set_input_files("#fd-photo", [
                {"name": "a.jpg", "mimeType": "image/jpeg", "buffer": jpeg()},
                {"name": "b.jpg", "mimeType": "image/jpeg", "buffer": jpeg()}])
            pg.wait_for_timeout(700)
            ok(pg.eval_on_selector_all("#fd-shots img.shot", "e => e.length") == 2,
               "the photos are still shown back to you")
            note = pg.inner_text("#fd-photo-note")
            ok("2 photos added" in note, "it confirms the upload: " + note[:80])
            ok("type what you can see" in note, "and tells you what to do with them")
            pg.close()

            ok(not errs, "no console errors: %s" % errs[:3])
            b.close()
    finally:
        srv.kill()
    print("%d checks" % n)
    print("PHOTO INPUT PASS")

def jpeg():
    from PIL import Image
    import io
    im = Image.new("RGB", (800, 600), (200, 205, 195))
    buf = io.BytesIO(); im.save(buf, "JPEG")
    return buf.getvalue()

main()
