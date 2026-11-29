# Efficiency Tools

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
