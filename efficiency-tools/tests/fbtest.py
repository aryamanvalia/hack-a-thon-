import subprocess, sys, time
from playwright.sync_api import sync_playwright

# the AI feedback reader, mocked: it proposes, the code decides
MOCK = """
window.__fb = {portion:'less', avoid_dishes:['Poha','Dragon stew'], avoid_ingredients:['okra'], summary:'smaller, no okra'};
const sample = async () => ({text:'', truncated:false});
window.__photoItems = [];
sample.json = async (input, opts) => {
  window.__lastPrompt = input;
  if(/feedback on a meal plan/.test(input)) return window.__fb;
  window.__imgs = ((opts && opts.images) || []).length;
  return {items: window.__photoItems};
};
sample.limits = async () => ({images:{maxCount:4, maxInputBytes:2e7, mediaTypes:['image/jpeg']}});
window.claude = { use: async (n) => n === 'sample' ? sample : null };
"""

n = 0
def main():
    global n
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8784", "-d", "/tmp/plat"],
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
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "fonts.goog" not in m.text and "ERR_" not in m.text else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8784/index.html#food")
            pg.wait_for_timeout(700)

            pg.click("#fd-sample"); pg.wait_for_timeout(500)
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(700)
            base = pg.eval_on_selector_all("#fd-plan-out .portions", "e => e.map(x => x.textContent)")
            ok(len(base) >= 3, "a plan came out: %s" % base[:3])
            ok(pg.eval_on_selector_all("#fd-plan-out .meal .fb", "e => e.length") == len(base),
               "every meal carries a feedback row")
            ok(pg.eval_on_selector_all("#fd-plan-out .big-fb", "e => e.length") == 1,
               "and the plan asks outright how it went")
            ok("How did this go?" in pg.inner_text(".fbbox"), "with a plain question")
            ok("Nothing yet" in pg.inner_text(".fbbox"), "and the panel starts empty")

            # ---------- too much shrinks the portions, and it sticks ----------
            first_dish = pg.inner_text("#fd-plan-out .dish")
            pg.click("#fd-plan-out .meal .fb .fbb[data-fb='less']"); pg.wait_for_timeout(300)
            ok("Noted" in pg.inner_text("#fd-plan-out .meal .fb"), "the button acknowledges")
            panel = pg.inner_text(".fbbox")
            ok("Portions are down 8%" in panel, "the panel says what changed: " + panel[:90])
            pg.click("#view-food #replan"); pg.wait_for_timeout(600)
            after = pg.eval_on_selector_all("#fd-plan-out .portions", "e => e.map(x => x.textContent)")
            ok(after != base, "the next plan really uses smaller portions: %s vs %s" % (after[:3], base[:3]))
            ok(all(float(a.replace("×", "")) < float(bb.replace("×", "")) + 0.001
                   for a, bb in zip(after, base)), "every portion moved down")

            # ---------- the overall row works, and the next plan says it used it ----------
            pg.click("#fd-plan-out .big-fb .fbb[data-fb='more']"); pg.wait_for_timeout(300)
            ok("Noted" in pg.inner_text("#fd-plan-out .big-fb"), "the overall row answers too")
            pg.click("#view-food #replan"); pg.wait_for_timeout(600)
            ok("already uses what you told us" in pg.inner_text("#fd-plan-out"),
               "and the next plan says it is using your feedback")
            pg.click("#fd-plan-out .big-fb .fbb[data-fb='ok']"); pg.wait_for_timeout(300)
            ok("nothing changed" in pg.inner_text("#fd-plan-out .big-fb"),
               "saying it was right changes nothing, and says so")

            # ---------- it is clamped, not unbounded ----------
            for _ in range(12):
                pg.click("#fd-plan-out .meal .fb .fbb[data-fb='less']"); pg.wait_for_timeout(90)
                pg.click("#view-food #replan"); pg.wait_for_timeout(260)
            mul = pg.evaluate("JSON.parse(localStorage.getItem('food.feedback.v1')).portion")
            ok(mul >= 0.6 - 1e-9, "the multiplier is clamped at 0.6, not run into the ground: %s" % mul)

            # ---------- a dish you did not cook stops being offered ----------
            pg.evaluate("localStorage.setItem('food.feedback.v1', JSON.stringify({portion:1,skip:{},applied:[]}))")
            pg.reload(); pg.wait_for_timeout(700)
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(600)
            dish = pg.inner_text("#fd-plan-out .dish").split("\n")[0].strip()
            pg.click("#fd-plan-out .meal .fb .fbb[data-fb='skip']"); pg.wait_for_timeout(300)
            ok("will not be suggested again" in pg.inner_text("#fd-plan-out .meal .fb"),
               "it confirms the dish is out")
            pg.click("#view-food #replan"); pg.wait_for_timeout(600)
            dishes = pg.eval_on_selector_all("#fd-plan-out .dish", "e => e.map(x => x.textContent)")
            ok(not any(d.startswith(dish) for d in dishes), "%s is gone from the new plan: %s" % (dish, dishes[:4]))
            ok("Not suggested any more" in pg.inner_text(".fbbox"), "and the panel lists it")

            # ---------- and you can put it back ----------
            pg.click(".fbbox [data-unskip]"); pg.wait_for_timeout(600)
            ok("Nothing yet" in pg.inner_text(".fbbox") or "Not suggested any more" not in pg.inner_text(".fbbox"),
               "undoing clears it")

            # ---------- written feedback: AI proposes, code filters ----------
            pg.fill("#view-food #fb-text", "way too much food, and we never eat okra, and no poha please")
            pg.click("#view-food #fb-read"); pg.wait_for_timeout(900)
            note = pg.inner_text("#view-food #fb-note")
            ok("Applied" in note, "it reports what it applied: " + note[:120])
            ok("smaller portions" in note, "the portion direction was taken")
            ok("Poha" in note, "a real dish name was accepted")
            ok("Dragon stew" in note and "Ignored" in note,
               "a dish that does not exist was thrown out and named: " + note[:160])
            ok("okra" in pg.input_value("#fd-avoid"), "the ingredient went into the leave-out box")
            dishes = pg.eval_on_selector_all("#fd-plan-out .dish", "e => e.map(x => x.textContent)")
            ok(not any("Poha" in d for d in dishes), "and the replan dropped it")

            # ---------- it survives a reload ----------
            pg.reload(); pg.wait_for_timeout(700)
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(600)
            ok("Not suggested any more" in pg.inner_text(".fbbox"), "feedback survives a reload")

            # ---------- forget it ----------
            pg.click("#view-food #fb-reset"); pg.wait_for_timeout(600)
            ok("Nothing yet" in pg.inner_text(".fbbox"), "and can be forgotten entirely")

            # ---------- several photos at once ----------
            pg.evaluate("""window.__photoItems = [
              {name:'Tomatoes', quantity:'3', confidence:'high'},
              {name:'spinach', confidence:'high'},
              {name:'mystery jar', confidence:'low'}];""")
            pg.click("#fd-clear-fridge"); pg.wait_for_timeout(200)
            pg.set_input_files("#fd-photo", [
                {"name": "a.jpg", "mimeType": "image/jpeg", "buffer": jpeg()},
                {"name": "b.jpg", "mimeType": "image/jpeg", "buffer": jpeg()}])
            pg.wait_for_timeout(1800)
            note = pg.inner_text("#fd-photo-note")
            ok("2 photos" in note, "it reads both photos: " + note[:110])
            ok("unsure" in note and "mystery jar" in note,
               "and names what it was unsure about instead of hiding it")
            ok(pg.eval_on_selector_all("#fd-shots img.shot", "e => e.length") == 2,
               "your photos are shown back to you")
            ok(pg.evaluate("window.__imgs") == 1, "one image per call, not all of them at once")
            names = pg.eval_on_selector_all("#fd-items .fname", "e => e.map(x => x.textContent)")
            ok(any("tomato" in x for x in names), "and the food landed in the list: %s" % names[:4])
            ok(not any("mystery" in x for x in names), "the unsure one was not added")

            ok(not errs, "no console errors: %s" % errs[:3])
            b.close()
    finally:
        srv.kill()
    print("%d checks" % n)
    print("FRIDGE FEEDBACK PASS")

def jpeg():
    from PIL import Image
    import io
    im = Image.new("RGB", (900, 700), (210, 215, 205))
    buf = io.BytesIO(); im.save(buf, "JPEG")
    return buf.getvalue()

main()
