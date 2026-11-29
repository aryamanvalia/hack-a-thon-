# -*- coding: utf-8 -*-
"""Write the site out as an ordinary folder of files, the way you would edit it.

    python3 make_project.py /tmp/efficiency-tools

Produces index.html with real <link> and <script src> tags, one file per tool,
the libraries alongside, and the source and tests that built it.
"""
import io, os, shutil, sys, zipfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_platform as bp
import platform_parts as P
import build_writeups

def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    io.open(path, "w", encoding="utf-8", newline="\n").write(text)

FILE_NAME = {"food":"fridge-planner", "claims":"green-claim-checker", "pdf":"pdf-page-saver",
             "energy":"battery-power-meter", "lend":"lendloop", "pack":"best-way-to-pack-it",
             "read":"writeups"}

def build(out):
    if os.path.isdir(out):
        shutil.rmtree(out)
    site = os.path.join(out, "site")

    # ---------- styles ----------
    css = P.BASE_CSS + "\n" + "\n".join(
        "/* ======== %s ======== */\n%s" % (t["key"], t["css"]) for t in bp.TOOLS)
    w(os.path.join(site, "css", "styles.css"), css)

    # ---------- scripts ----------
    w(os.path.join(site, "js", "ai-bridge.js"), bp.read("ai_bridge.js"))
    w(os.path.join(site, "js", "router.js"), bp.router_js())
    for t in bp.TOOLS:
        w(os.path.join(site, "js", FILE_NAME[t["key"]] + ".js"), t["js"])

    # ---------- libraries, kept locally so the page works offline ----------
    for name in ("pdf-lib.min.js", "pdf.min.js", "pdf.worker.min.js"):
        src = os.path.join("/tmp/plat/lib", name)
        if os.path.exists(src):
            os.makedirs(os.path.join(site, "lib"), exist_ok=True)
            shutil.copy(src, os.path.join(site, "lib", name))

    # ---------- the page ----------
    nav = "".join('<button type="button" data-go="c-%s">%s<span>%s</span></button>'
                  % (c[0], P.NAV_ICON[c[0]], c[1]) for c in bp.CATS)
    nav += '<button type="button" data-go="read">%s<span>Writeups</span></button>' % P.NAV_ICON["read"]
    views = "".join(
        '<section class="view tool" id="view-%s" hidden><div class="wrap-in">'
        '<div class="toolbar"><button type="button" class="backlink" data-go="%s">&larr; %s</button>'
        '<span class="pill mono">%s</span></div>'
        '<div id="tool-%s">%s</div></div></section>'
        % (t["key"], ("c-" + t["cat"]) if t.get("cat") else "home",
           bp.CATNAME.get(t.get("cat"), "Home"), t["nav"], t["key"], t["body"])
        for t in bp.TOOLS) + bp.cat_views()

    scripts = "".join('<script src="js/%s.js"></script>\n' % FILE_NAME[t["key"]] for t in bp.TOOLS)
    page = (
'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>''' + P.NAME + '''</title>
<meta name="description" content="''' + P.TAGLINE.replace('"', "'") + '''">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="css/styles.css">
<style>html{color-scheme:dark}body{margin:0}</style>
</head>
<body>

<div class="topbar"><div class="topbar-in">
<button type="button" class="brand" data-go="home">''' + bp.LOGO + '<b>' + P.NAME + '''<span class="dot">.</span></b></button>
<nav class="navtools">''' + nav + '''</nav>
</div></div>

<div class="wrap">
<section class="view" id="view-home">''' + bp.home() + '''</section>
''' + views + '''
<footer class="site">Built for DAIS HackEd 2026 &middot; SDG 12. Every tool states what it cannot know.</footer>
</div>

<script src="lib/pdf-lib.min.js"></script>
<script src="lib/pdf.min.js"></script>
<script>try{ if(window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = "lib/pdf.worker.min.js"; }catch(e){}</script>
<script src="js/router.js"></script>
<script src="js/ai-bridge.js"></script>
''' + scripts + '''</body>
</html>
''')
    w(os.path.join(site, "index.html"), page)

    # ---------- the source it was built from ----------
    src_files = [
      "build_platform.py", "platform_parts.py", "build_claims.py", "build_energy.py",
      "build_lendloop.py", "build_pdfsaver.py", "build_writeups.py", "build_pack.py",
      "make_project.py",
      "fridge_engine.js", "fridge_ui.js", "claims_engine.js", "claims_ui.js",
      "pdfengine.js", "pdf-page-saver-ui.js", "energy_engine.js", "energy_ui.js",
      "lendloop_engine.js", "lendloop_ui.js", "writeups_ui.js", "ai_bridge.js",
      "pack_engine.js", "pack_ui.js", "pack_css.css", "pack_body.html",
      "fridge_data2.json", "recipes_full.json", "fridge_expected.json",
    ]
    for f in src_files:
        s = os.path.join(HERE, f)
        if os.path.exists(s):
            os.makedirs(os.path.join(out, "source"), exist_ok=True)
            shutil.copy(s, os.path.join(out, "source", f))

    tests = ["plattest.py", "foodtest.py", "fbtest.py", "aitest.py", "keytest.py", "lltest.py",
             "ratiotest.py", "booktest.py", "pdftest.py", "gcctest.py", "etest.py", "sweep.py",
             "ptest.js", "ctest.js", "etest.js", "lltest.js", "paritytest.js"]
    for f in tests:
        s = os.path.join(HERE, f)
        if os.path.exists(s):
            os.makedirs(os.path.join(out, "tests"), exist_ok=True)
            shutil.copy(s, os.path.join(out, "tests", f))

    w(os.path.join(out, "README.md"), README)
    w(os.path.join(out, ".vscode", "settings.json"),
      '{\n  "liveServer.settings.root": "/site",\n  "files.eol": "\\n"\n}\n')
    return site

README = """# Efficiency Tools

Six tools and eleven writeups for **SDG 12 — responsible consumption and production**.
Built for DAIS HackEd 2026.

Every tool measures something you already have — your fridge, a packet, a PDF, your
laptop battery, your building — and states plainly what it cannot know.

## Open it

Unzip, open this folder in VS Code, then open `site/index.html` in a browser.

Opening the file directly works. For the best results use the **Live Server** extension
(right-click `site/index.html` -> *Open with Live Server*): a couple of browser features
behave better over http:// than over file://.

Nothing needs installing and there is no build step to run the site.

## What is where

    site/
      index.html                 the whole page: home, five categories, six tools, writeups
      css/styles.css             one stylesheet, built from the parts in source/
      js/router.js               shows one view at a time, driven by the address bar hash
      js/ai-bridge.js            the two optional readers: your own Gemini key, and OCR
      js/fridge-planner.js       one file per tool; each is engine + interface in a closure
      js/green-claim-checker.js
      js/pdf-page-saver.js
      js/battery-power-meter.js
      js/lendloop.js
      js/best-way-to-pack-it.js
      js/writeups.js
      lib/                       pdf-lib and pdf.js, kept locally so the page works offline

    source/                      the Python that assembles the page, and the original
                                 engines, interfaces and data each tool is written from
    tests/                       the test suites (see below)

## How the page is put together

Each tool was written as a standalone page. `source/build_platform.py` merges them:

* every `id`, `for` and `name` in a tool's HTML gets that tool's prefix (`fd-`, `gcc-`,
  `pdf-`, `bpm-`, `ll-`, `pk-`, `wu-`), so two tools can both have a `#photo`;
* each tool's script runs in its own closure, where `$` and `$$` are scoped to that
  tool's root element and rewrite `#id` selectors to the prefixed form at runtime.

So not one line of a tool's own logic had to change to live beside the others.

To rebuild after editing anything in `source/`:

    cd source
    python3 build_platform.py out.html standalone.html --local
    python3 make_project.py ../rebuilt

## The two optional readers

Neither is needed. Every tool's own rules work without them.

* **Your own Gemini key** — typed into the page, kept in that browser's local storage,
  sent only to Google. It is never written into any file here. Used for reading a fridge
  photo, reading a packet, and the packing tool's AI features.
* **On-device OCR** — Tesseract, loaded from a CDN and run inside the page. No key and no
  service. Good on flat, sharp, straight-on printing; poor on curved bottles and stylised
  type. It needs an internet connection the first time, to fetch its language data.

AI never decides anything. It reads a photo or drafts wording; the code makes every
judgement and re-checks what the AI wrote.

## Tests

    cd tests
    node ptest.js            # pdf engine
    node ctest.js            # green claim engine
    node etest.js            # energy engine
    node lltest.js           # lending engine
    node paritytest.js       # the fridge planner against the original Python, output by output

    pip install playwright && playwright install chromium
    python3 plattest.py      # the whole page: routing, categories, no id collisions
    python3 sweep.py         # dead links, duplicate ids, overflow at three widths
    python3 keytest.py       # your own key and the OCR preprocessing
    python3 fbtest.py        # the fridge feedback loop
    python3 lltest.py        # lending, end to end

The browser tests serve `/tmp/plat`, which `build_platform.py --local` writes. Point them
at wherever you build to.

## What this project refuses to print

Three numbers you would expect to find, and the reason each is missing:

* **carbon saved per borrow** — needs the emissions of that exact model, how long it would
  have lasted, and whether you would really have bought one. We know none of the three.
* **trees saved per sheet** — species, age, yield and recycled content move the answer by
  more than double, so sheets and grams are reported instead.
* **"standby is 10% of your bill"** — the studies behind it range from roughly 7% to 13%,
  in different countries and decades. The tool measures your own laptop instead.
"""

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/efficiency-tools"
    site = build(out)
    base = os.path.basename(out)
    zp = out + ".zip"
    if os.path.exists(zp): os.remove(zp)
    n = 0
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for root, dirs, files in os.walk(out):
            for f in sorted(files):
                full = os.path.join(root, f)
                z.write(full, os.path.join(base, os.path.relpath(full, out)))
                n += 1
    print("%d files -> %s (%.1f MB)" % (n, zp, os.path.getsize(zp) / 1e6))
