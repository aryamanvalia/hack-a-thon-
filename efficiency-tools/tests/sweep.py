"""A sweep for the small things: dead links, duplicate ids, overflow, console noise."""
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright

VIEWS = ["", "#c-food", "#c-packaging", "#c-consumables", "#c-energy", "#c-lending",
         "#read", "#read/method", "#read/dates", "#read/claims", "#read/paper",
         "#read/standby", "#read/borrow", "#read/planner", "#read/symbols",
         "#read/drawer", "#read/measure", "#read/trust",
         "#food", "#claims", "#pack", "#pdf", "#energy", "#lend"]

def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8810", "-d", "/tmp/plat"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    problems = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for w, h, tag in [(1280, 1000, "desktop"), (820, 1000, "tablet"), (390, 860, "phone")]:
                pg = b.new_page(viewport={"width": w, "height": h})
                errs = []
                pg.on("pageerror", lambda e: errs.append("js: " + str(e)))
                pg.on("console", lambda m: errs.append("console: " + m.text)
                      if m.type == "error" and "fonts.goog" not in m.text and "ERR_" not in m.text else None)
                for v in VIEWS:
                    pg.goto("http://localhost:8810/index.html" + v)
                    pg.wait_for_timeout(300)
                    sw = pg.evaluate("document.documentElement.scrollWidth")
                    if sw > w + 2:
                        problems.append("%s %s overflows: %d > %d" % (tag, v or "home", sw, w))
                    vis = pg.eval_on_selector_all("section.view:not([hidden])", "e => e.length")
                    if vis != 1:
                        problems.append("%s %s shows %d views" % (tag, v or "home", vis))
                if errs:
                    problems.append("%s console: %s" % (tag, errs[:3]))
                pg.close()

            pg = b.new_page(viewport={"width": 1280, "height": 1000})
            pg.goto("http://localhost:8810/index.html")
            pg.wait_for_timeout(600)

            # duplicate ids
            dup = pg.evaluate("""() => { const seen = {}, bad = [];
              document.querySelectorAll('[id]').forEach(e => {
                if(seen[e.id]) bad.push(e.id); seen[e.id] = 1; });
              return bad; }""")
            if dup: problems.append("duplicate ids: %s" % dup[:8])

            # labels pointing nowhere
            bad = pg.evaluate("""() => { const bad = [];
              document.querySelectorAll('label[for]').forEach(l => {
                if(!document.getElementById(l.htmlFor)) bad.push(l.htmlFor); });
              return bad; }""")
            if bad: problems.append("labels pointing at nothing: %s" % bad[:8])

            # every data-go target exists
            bad = pg.evaluate("""() => { const bad = [];
              document.querySelectorAll('[data-go]').forEach(e => {
                const k = e.dataset.go.split('/')[0];
                if(k !== 'home' && !document.getElementById('view-' + k)) bad.push(e.dataset.go); });
              return [...new Set(bad)]; }""")
            if bad: problems.append("buttons pointing at a view that does not exist: %s" % bad)

            # outside links must be https and have a target
            bad = pg.evaluate("""() => { const bad = [];
              document.querySelectorAll('a[href]').forEach(a => {
                const h = a.getAttribute('href');
                if(/^https?:/.test(h)){
                  if(!/^https:/.test(h)) bad.push(['not https', h]);
                  if(a.target !== '_blank') bad.push(['no new tab', h]);
                  if(a.target === '_blank' && !/noopener/.test(a.rel || '')) bad.push(['no noopener', h]);
                }});
              return bad.slice(0, 8); }""")
            if bad: problems.append("link problems: %s" % bad)

            # images need alt text
            bad = pg.evaluate("""() => [...document.querySelectorAll('img')]
              .filter(i => !i.alt).map(i => i.src.slice(0, 40))""")
            if bad: problems.append("images with no alt text: %s" % bad[:5])

            # buttons need a name
            bad = pg.evaluate("""() => [...document.querySelectorAll('button')]
              .filter(b => !(b.textContent || '').trim() && !b.getAttribute('aria-label') && !b.title)
              .map(b => b.className || b.id).slice(0, 6)""")
            if bad: problems.append("buttons with no label: %s" % bad)

            # the old name must be gone
            txt = pg.evaluate("() => document.body.innerText")
            if "Twelve" in txt: problems.append("the old site name is still on the page")

            # inputs that are not labelled at all
            bad = pg.evaluate("""() => [...document.querySelectorAll('input,select,textarea')]
              .filter(i => i.type !== 'hidden' && !i.getAttribute('aria-label') && !i.placeholder &&
                           !i.closest('label') &&
                           !document.querySelector('label[for="' + CSS.escape(i.id || '\\u0000') + '"]'))
              .map(i => i.id || i.className).slice(0, 8)""")
            if bad: problems.append("unlabelled fields: %s" % bad)

            b.close()
    finally:
        srv.kill()

    if problems:
        print("FOUND %d:" % len(problems))
        for x in problems: print(" -", x)
        sys.exit(1)
    print("SWEEP CLEAN")

main()
