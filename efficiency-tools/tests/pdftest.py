import subprocess, time, sys
from playwright.sync_api import sync_playwright

MOCK = """
window.__saved=[];
const downloads = { save: async (r) => { window.__saved.push({filename:r.filename, n:r.data.length}); window.__last=r.data; return {status:'saved'}; } };
window.claude = { use: async (n) => n==='downloads'?downloads:null };
"""

# look at a built PDF from inside the page: page count, sizes, and where the ink sits on sheet 1
PROBE = """
async (halves) => {
  const bytes = window.__last;
  const doc = await PDFLib.PDFDocument.load(bytes);
  const sizes = doc.getPages().map(p => ({w:Math.round(p.getSize().width), h:Math.round(p.getSize().height)}));
  const pdf = await pdfjsLib.getDocument({data: bytes.slice(0)}).promise;
  const page = await pdf.getPage(1);
  const v = page.getViewport({scale: Math.min(400/page.getViewport({scale:1}).width, 1.5)});
  const c = document.createElement('canvas'); c.width=Math.ceil(v.width); c.height=Math.ceil(v.height);
  const x = c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:x, viewport:v, background:'#ffffff'}).promise;
  const d = x.getImageData(0,0,c.width,c.height).data;
  const cells = [];
  const cols = halves[0], rows = halves[1];
  for(let i=0;i<cols*rows;i++) cells.push(0);
  let total=0;
  for(let p=0,i=0;i<d.length;i+=4,p++){
    const lum = 0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
    if(lum<238){
      const px=p%c.width, py=(p-px)/c.width;
      const cx=Math.min(cols-1,Math.floor(px/(c.width/cols))), cy=Math.min(rows-1,Math.floor(py/(c.height/rows)));
      cells[cy*cols+cx]++; total++;
    }
  }
  return {count: doc.getPageCount(), sizes, cells, total, w:c.width, h:c.height};
}
"""


# normalised ink grid for any region of any page, so output can be compared with its source
GRID = """
async (q) => {
  let bytes;
  if(q.src){ bytes = new Uint8Array(await (await fetch(q.src)).arrayBuffer()); }
  else { bytes = window.__last.slice(0); }
  const pdf = await pdfjsLib.getDocument({data: bytes}).promise;
  const page = await pdf.getPage(q.page);
  const base = page.getViewport({scale:1});
  const v = page.getViewport({scale: 500/base.width});
  const c = document.createElement('canvas'); c.width=Math.ceil(v.width); c.height=Math.ceil(v.height);
  const x = c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:x, viewport:v, background:'#ffffff'}).promise;
  const r = q.region || [0,0,1,1];
  const X0=Math.floor(r[0]*c.width), Y0=Math.floor(r[1]*c.height), X1=Math.ceil(r[2]*c.width), Y1=Math.ceil(r[3]*c.height);
  const d = x.getImageData(X0,Y0,X1-X0,Y1-Y0).data, W=X1-X0, H=Y1-Y0;
  const n=q.n||4, cells=new Array(n*n).fill(0); let tot=0;
  for(let p=0,i=0;i<d.length;i+=4,p++){
    const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
    if(lum<238){ const px=p%W, py=(p-px)/W;
      cells[Math.min(n-1,Math.floor(py/(H/n)))*n+Math.min(n-1,Math.floor(px/(W/n)))]++; tot++; }
  }
  return {cells: cells.map(v => tot ? v/tot : 0), tot, W, H, aspect: W/H};
}
"""

def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "-d", "/tmp/pdft"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    checks = 0
    def ok(c, m):
        nonlocal checks
        checks += 1
        if not c:
            print("FAIL:", m); srv.kill(); sys.exit(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(viewport={"width": 1200, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8766/index.html")
            pg.wait_for_timeout(500)

            # ---------- 1. read a mixed file ----------
            pg.set_input_files("#file", "/tmp/pdft/mixed.pdf")
            pg.wait_for_selector("#grid-card:not([hidden])", timeout=30000)
            ok(pg.is_hidden("#render-note"), "pages previewed fine: " + pg.inner_text("#render-note"))
            cards = pg.eval_on_selector_all(".pcard", "els => els.map(e => ({i:+e.dataset.i, off:e.classList.contains('off'), txt:e.innerText}))")
            ok(len(cards) == 9, "9 pages found, got %d" % len(cards))
            ok(all("Blank" in c["txt"] for c in cards if c["i"] in (2, 6)), "pages 3 and 7 read as blank")
            ok(cards[2]["off"] and cards[6]["off"], "blank pages unticked for you")
            ok(cards[8]["off"], "trailing almost-empty page unticked")
            ok(not cards[3]["off"] and "Almost empty" in cards[3]["txt"], "almost-empty page in the middle is kept")
            ok("Colour" in cards[4]["txt"], "colour page flagged")
            ok(not any("Colour" in c["txt"] for c in [cards[0], cards[1]]), "black text pages not called colour")
            ok(pg.eval_on_selector_all(".pcard img", "e => e.length") == 9, "every page has a thumbnail")
            ok("6 of 9" in pg.inner_text("#kept-count"), "kept count: " + pg.inner_text("#kept-count"))

            # ---------- 2. the sums ----------
            s = pg.inner_text("#summary")
            ok("9" in s and "→ 3" in s.replace("→", "→"), "9 sheets -> 3 with 6 pages two-sided: " + s[:120])
            ok("67%" in s, "67% fewer sheets, got: " + s[:160])
            ok("45 g" in s and "15 g" in s, "9 A4 sheets at 80gsm = 45 g, 3 = 15 g: " + s[:200])
            ok("A4" in s, "paper named A4")

            # ---------- 3. two pages a sheet ----------
            pg.check("#nup-2"); pg.wait_for_timeout(150)
            s = pg.inner_text("#summary")
            ok("→ 2" in s.replace("→", "→"), "6 pages, 2-up, two-sided -> 2 sheets: " + s[:120])
            ok("% of its current height" in s, "warns about real text height")
            ok("leave your printer" in s, "tells them not to double up in the printer dialog too")

            # ---------- 4. build it, and look inside ----------
            pg.click("#build"); pg.wait_for_selector("#dl-row:not([hidden])", timeout=20000)
            pg.click("#dl-row .btn.primary"); pg.wait_for_timeout(300)
            saved = pg.evaluate("window.__saved")
            ok(saved and saved[-1]["filename"].endswith(".pdf") and saved[-1]["n"] > 500, "a real pdf was saved: %s" % saved)
            r = pg.evaluate(PROBE, [2, 1])
            ok(r["count"] == 3, "6 pages 2-up = 3 sides in the file, got %d" % r["count"])
            ok(r["sizes"][0]["w"] > r["sizes"][0]["h"], "sheet turned sideways, got %s" % r["sizes"][0])
            ok(min(r["cells"]) > 0, "both halves of sheet 1 carry ink: %s" % r["cells"])
            ok(abs(r["cells"][0] - r["cells"][1]) < max(r["cells"]) * 0.75, "the two halves are comparable: %s" % r["cells"])

            # ---------- 5. a page the file says to rotate ----------
            pg.click("#all-off")
            pg.evaluate("""() => { document.querySelectorAll('.pcard').forEach(c => { if(['5','7'].indexOf(c.dataset.i)>=0) c.querySelector('input').click(); }); }""")
            pg.wait_for_timeout(200)
            ok("2 of 9" in pg.inner_text("#kept-count"), "two pages ticked: " + pg.inner_text("#kept-count"))
            pg.click("#build"); pg.wait_for_timeout(1200); pg.click("#dl-row .btn.primary"); pg.wait_for_timeout(300)
            r = pg.evaluate(PROBE, [2, 1])
            ok(r["count"] == 1, "two pages on one sheet, got %d" % r["count"])
            ok(min(r["cells"]) > r["total"] * 0.12, "the rotated page landed on the sheet with its neighbour: %s" % r["cells"])
            # the rotated page must land exactly as the reader sees it in the original
            src6 = pg.evaluate(GRID, {"src": "/mixed.pdf", "page": 6, "n": 4})
            out6 = pg.evaluate(GRID, {"page": 1, "region": [0.0, 0.0, 0.5, 1.0], "n": 4})
            diff = max(abs(a - b) for a, b in zip(src6["cells"], out6["cells"]))
            ok(diff < 0.035, "rotated page 6 lands with the same ink pattern as the original (worst cell %.3f)" % diff)
            ok(abs(src6["aspect"] - out6["aspect"]) < 0.25, "and with the same shape: %.2f vs %.2f" % (src6["aspect"], out6["aspect"]))
            src8 = pg.evaluate(GRID, {"src": "/mixed.pdf", "page": 8, "n": 4})
            out8 = pg.evaluate(GRID, {"page": 1, "region": [0.5, 0.0, 1.0, 1.0], "n": 4})
            ok(max(abs(a - b) for a, b in zip(src8["cells"], out8["cells"])) < 0.035, "second page lands right too")

            # an unrotated page too, as a control
            pg.click("#all-off")
            pg.evaluate("""() => { document.querySelectorAll('.pcard').forEach(c => { if(['0','1'].indexOf(c.dataset.i)>=0) c.querySelector('input').click(); }); }""")
            pg.wait_for_timeout(200); pg.click("#build"); pg.wait_for_timeout(1200); pg.click("#dl-row .btn.primary"); pg.wait_for_timeout(300)
            s1 = pg.evaluate(GRID, {"src": "/mixed.pdf", "page": 1, "n": 4})
            o1 = pg.evaluate(GRID, {"page": 1, "region": [0.0, 0.0, 0.5, 1.0], "n": 4})
            ok(max(abs(a - b) for a, b in zip(s1["cells"], o1["cells"])) < 0.035, "an upright page lands unchanged as well")

            # ---------- 6. trimming ----------
            pg.click("#all-off")
            pg.evaluate("""() => { document.querySelectorAll('.pcard').forEach(c => { if(c.dataset.i==='0') c.querySelector('input').click(); }); }""")
            pg.check("#nup-1"); pg.wait_for_timeout(150)
            pg.click("#build"); pg.wait_for_timeout(1000); pg.click("#dl-row .btn.primary"); pg.wait_for_timeout(300)
            plain = pg.evaluate(PROBE, [1, 1])
            pg.check("#trim"); pg.wait_for_timeout(200)
            ok("Trimming uses the ink" in pg.inner_text("#summary"), "trim warning shown")
            pg.click("#build"); pg.wait_for_timeout(1000); pg.click("#dl-row .btn.primary"); pg.wait_for_timeout(300)
            trimmed = pg.evaluate(PROBE, [1, 1])
            dens_p = plain["total"] / (plain["w"] * plain["h"])
            dens_t = trimmed["total"] / (trimmed["w"] * trimmed["h"])
            ok(dens_t > dens_p * 1.15, "trimmed page is denser with ink: %.4f vs %.4f" % (dens_t, dens_p))
            ok(trimmed["count"] == 1, "still one page")
            pg.uncheck("#trim")

            # ---------- 7. page ranges ----------
            pg.fill("#range", "1-2"); pg.click("#range-go"); pg.wait_for_timeout(200)
            ok("2 of 9" in pg.inner_text("#kept-count"), "range kept 2: " + pg.inner_text("#kept-count"))
            pg.fill("#range", "oops"); pg.click("#range-go"); pg.wait_for_timeout(150)
            ok("not a page number" in pg.inner_text("#range-msg"), "bad range explained")
            pg.click("#auto-again"); pg.wait_for_timeout(200)
            ok("6 of 9" in pg.inner_text("#kept-count"), "back to suggested")

            # ---------- 8. a real 27-page document ----------
            pg.click("#start-over"); pg.wait_for_timeout(200)
            pg.set_input_files("#file", "/tmp/pdft/manuals.pdf")
            pg.wait_for_selector("#grid-card:not([hidden])", timeout=60000)
            ok(pg.eval_on_selector_all(".pcard", "e => e.length") == 27, "27 pages")
            pg.check("#nup-2"); pg.wait_for_timeout(200)
            s = pg.inner_text("#summary")
            ok("→ 7" in s.replace("→", "→"), "27 pages, 2-up, two-sided -> 7 sheets: " + s[:120])
            pg.click("#build"); pg.wait_for_timeout(2500); pg.click("#dl-row .btn.primary"); pg.wait_for_timeout(400)
            r = pg.evaluate(PROBE, [2, 1])
            ok(r["count"] == 14, "27 pages 2-up = 14 sides, got %d" % r["count"])
            ok(min(r["cells"]) > 0, "both halves used on a real document: %s" % r["cells"])
            pg.screenshot(path="pdfsaver_wide.png", full_page=True)

            ok(not errs, "no console errors: %s" % errs[:3])
            b.close()

            # ---------- 9. phone width ----------
            pg2 = p.chromium.launch().new_page(viewport={"width": 390, "height": 840})
            pg2.add_init_script(MOCK)
            pg2.goto("http://localhost:8766/index.html")
            pg2.set_input_files("#file", "/tmp/pdft/mixed.pdf")
            pg2.wait_for_selector("#grid-card:not([hidden])", timeout=30000)
            sw = pg2.evaluate("document.documentElement.scrollWidth")
            ok(sw <= 392, "no sideways scroll on a phone: %d" % sw)
            pg2.screenshot(path="pdfsaver_phone.png", full_page=True)

            # ---------- 10. previews blocked: everything else still works ----------
            pg3 = p.chromium.launch().new_page()
            pg3.route("**/pdf.min.js", lambda r: r.abort())
            pg3.add_init_script(MOCK)
            pg3.goto("http://localhost:8766/index.html")
            pg3.wait_for_timeout(400)
            pg3.set_input_files("#file", "/tmp/pdft/mixed.pdf")
            pg3.wait_for_selector("#grid-card:not([hidden])", timeout=20000)
            ok(pg3.is_visible("#render-note"), "says previews are off")
            ok(pg3.eval_on_selector_all(".pcard", "e => e.length") == 9, "pages still listed without previews")
            ok("9 of 9" in pg3.inner_text("#kept-count"), "nothing dropped blind: " + pg3.inner_text("#kept-count"))
            pg3.check("#nup-2"); pg3.wait_for_timeout(150)
            pg3.click("#build"); pg3.wait_for_timeout(1500); pg3.click("#dl-row .btn.primary"); pg3.wait_for_timeout(300)
            sv = pg3.evaluate("window.__saved")
            ok(sv and sv[-1]["n"] > 500, "still builds a pdf with no previewer")
            cnt = pg3.evaluate("async () => (await PDFLib.PDFDocument.load(window.__last)).getPageCount()")
            ok(cnt == 5, "9 pages 2-up = 5 sides, got %s" % cnt)
    finally:
        srv.kill()
    print("%d checks" % checks)
    print("PDF SAVER BROWSER PASS")

main()
