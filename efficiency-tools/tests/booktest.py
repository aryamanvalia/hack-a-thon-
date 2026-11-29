import subprocess, time, sys
from playwright.sync_api import sync_playwright

MOCK = """
window.__files={};
const downloads = { save: async (r) => { window.__files[r.filename]=r.data; return {status:'saved'}; } };
window.claude = { use: async (n) => n==='downloads'?downloads:null };
"""

# Which numbered page is sitting in this part of the sheet? Each source page carries a filled
# square in its own cell of a 4x4 grid, so the ink tells us which page landed there.
MARK = """
async (q) => {
  const bytes = q.src ? new Uint8Array(await (await fetch(q.src)).arrayBuffer()) : window.__files[q.file].slice(0);
  const pdf = await pdfjsLib.getDocument({data: bytes}).promise;
  const page = await pdf.getPage(q.page);
  const base = page.getViewport({scale:1});
  const v = page.getViewport({scale: 700/base.width});
  const c = document.createElement('canvas'); c.width=Math.ceil(v.width); c.height=Math.ceil(v.height);
  const x = c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:x, viewport:v, background:'#ffffff'}).promise;
  const out = [];
  for(const r of q.regions){
    const X0=Math.floor(r[0]*c.width), Y0=Math.floor(r[1]*c.height), X1=Math.ceil(r[2]*c.width), Y1=Math.ceil(r[3]*c.height);
    const W=X1-X0, H=Y1-Y0, d=x.getImageData(X0,Y0,W,H).data;
    let minX=W, minY=H, maxX=-1, maxY=-1, n=0;
    for(let p=0,i=0;i<d.length;i+=4,p++){
      const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
      if(lum<128){ const px=p%W, py=(p-px)/W;
        if(px<minX)minX=px; if(px>maxX)maxX=px; if(py<minY)minY=py; if(py>maxY)maxY=py; n++; }
    }
    if(maxX<0 || n < W*H*0.004){ out.push(null); continue; }        // nothing here: a blank slot
    const cx=(minX+maxX)/2/W, cy=(minY+maxY)/2/H;
    out.push(Math.min(3,Math.floor(cy*4))*4 + Math.min(3,Math.floor(cx*4)) + 1);
  }
  return {marks: out, pages: pdf.numPages};
}
"""
LEFT, RIGHT, ALL = [0, 0, 0.5, 1], [0.5, 0, 1, 1], [0, 0, 1, 1]
TOP, BOTTOM = [0, 0, 1, 0.5], [0, 0.5, 1, 1]

checks = 0
def main():
    global checks
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8768", "-d", "/tmp/pdft"],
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
            pg = b.new_page(viewport={"width": 1200, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8768/index.html")
            pg.wait_for_timeout(400)

            def load(f):
                pg.evaluate("window.__files={}")
                if pg.is_visible("#start-over"):
                    pg.click("#start-over"); pg.wait_for_timeout(200)
                pg.set_input_files("#file", "/tmp/pdft/" + f)
                pg.wait_for_selector("#grid-card:not([hidden])", timeout=60000)
            def make():
                pg.evaluate("window.__files={}")
                pg.click("#build"); pg.wait_for_selector("#dl-row:not([hidden])", timeout=30000)
                for btn in pg.query_selector_all("#dl-row .btn.primary, #dl-row .btn:not(.sm)"):
                    btn.click(); pg.wait_for_timeout(120)
                pg.wait_for_timeout(200)
                return list(pg.evaluate("Object.keys(window.__files)"))
            def marks(file, page, regions):
                return pg.evaluate(MARK, {"file": file, "page": page, "regions": regions})

            # ================= the source marks read correctly =================
            load("marks.pdf")
            ok(pg.eval_on_selector_all(".pcard", "e => e.length") == 8, "8 marked pages")
            src = pg.evaluate(MARK, {"src": "/marks.pdf", "page": 3, "regions": [ALL]})
            ok(src["marks"] == [3], "the mark reader identifies source page 3, got %s" % src["marks"])

            # ================= 1. booklet, printer does both sides =================
            pg.check("#booklet"); pg.wait_for_timeout(250)
            s = pg.inner_text("#summary")
            ok("8" in s and "→ 2" in s.replace("→", "→"), "8 pages fold into 2 sheets: " + s[:90])
            ok("fold the whole stack down the middle" in s, "says to fold it")
            ok("short edge" in s, "tells them which edge to flip on")
            ok(pg.is_disabled("#nup-2"), "pages per sheet is fixed while folding a booklet")
            f = make()
            ok(len(f) == 1 and "booklet" in f[0], "one booklet file: %s" % f)
            got = [marks(f[0], i + 1, [LEFT, RIGHT])["marks"] for i in range(4)]
            ok(marks(f[0], 1, [ALL])["pages"] == 4, "4 printed sides")
            ok(got == [[8, 1], [2, 7], [6, 3], [4, 5]], "saddle-stitch order on every side, got %s" % got)

            # ================= 2. booklet with a page count that needs padding =================
            pg.evaluate("""() => { document.querySelectorAll('.pcard').forEach(c => { if(['6','7'].indexOf(c.dataset.i)>=0) c.querySelector('input').click(); }); }""")
            pg.wait_for_timeout(250)
            ok("blank page" in pg.inner_text("#summary"), "says blanks were added")
            f = make()
            got = [marks(f[0], i + 1, [LEFT, RIGHT])["marks"] for i in range(4)]
            ok(got == [[None, 1], [2, None], [6, 3], [4, 5]], "6 pages pad at the back of the booklet, got %s" % got)

            # ================= 3. booklet printed by hand, the two-file job =================
            pg.click("#all-on"); pg.wait_for_timeout(200)
            pg.check("#dup-hand"); pg.wait_for_timeout(250)
            ok(pg.is_visible("#hand-row"), "the by-hand options appear")
            ok("two files" in pg.inner_text("#summary"), "warns there will be two files")
            ok(pg.is_checked("#flip-rev"), "the common flip is the default")
            f = make()
            ok(len(f) == 2, "two files: %s" % f)
            fronts = [x for x in f if "fronts" in x][0]
            backs = [x for x in f if "backs" in x][0]
            fm = [marks(fronts, i + 1, [LEFT, RIGHT])["marks"] for i in range(2)]
            bm = [marks(backs, i + 1, [LEFT, RIGHT])["marks"] for i in range(2)]
            ok(marks(fronts, 1, [ALL])["pages"] == 2 and marks(backs, 1, [ALL])["pages"] == 2, "two sheets, two sides each")
            ok(fm == [[8, 1], [6, 3]], "fronts are the outside of each sheet, got %s" % fm)
            # the stack is handed back the other way round, so sheet 2's back prints first
            ok(bm == [[4, 5], [2, 7]], "backs come in reversed sheet order, got %s" % bm)
            # sheet 1 therefore carries 8|1 and 2|7 -> fold the stack and it reads 1,2,3,4,5,6,7,8
            ok(fm[0] == [8, 1] and bm[1] == [2, 7], "sheet 1 is the outer fold")
            ok(fm[1] == [6, 3] and bm[0] == [4, 5], "sheet 2 is the inner fold")

            # ================= 4. the other kind of printer =================
            pg.uncheck("#flip-rev"); pg.wait_for_timeout(250)
            f = make()
            backs = [x for x in f if "backs" in x][0]
            bm = [marks(backs, i + 1, [LEFT, RIGHT])["marks"] for i in range(2)]
            ok(bm == [[2, 7], [4, 5]], "with the stack kept in order the backs print in order, got %s" % bm)
            pg.check("#flip-rev")

            # ================= 5. the two-sheet test print =================
            pg.evaluate("window.__files={}")
            pg.click("#test-print"); pg.wait_for_timeout(1200)
            for btn in pg.query_selector_all("#test-row .btn"):
                btn.click(); pg.wait_for_timeout(120)
            tf = list(pg.evaluate("Object.keys(window.__files)"))
            ok(len(tf) == 2 and any("test-1" in x for x in tf) and any("test-2" in x for x in tf), "the test makes two files: %s" % tf)
            ok(pg.evaluate(MARK, {"file": [x for x in tf if "test-1" in x][0], "page": 1, "regions": [ALL]})["pages"] == 2, "test has two sheets")
            ok("put the stack back" in pg.inner_text("#test-note"), "the test explains what to do")

            # ================= 6. plain two-up by hand, no booklet =================
            pg.uncheck("#booklet"); pg.check("#nup-2"); pg.wait_for_timeout(250)
            f = make()
            fronts = [x for x in f if "fronts" in x][0]
            backs = [x for x in f if "backs" in x][0]
            fm = [marks(fronts, i + 1, [LEFT, RIGHT])["marks"] for i in range(2)]
            bm = [marks(backs, i + 1, [LEFT, RIGHT])["marks"] for i in range(2)]
            ok(fm == [[1, 2], [5, 6]], "fronts read straight through, got %s" % fm)
            ok(bm == [[7, 8], [3, 4]], "backs reversed to match the flipped stack, got %s" % bm)

            # ================= 7. pairing part-full pages =================
            load("short.pdf")
            ok(pg.eval_on_selector_all(".pcard", "e => e.length") == 6, "6 short pages")
            pg.check("#dup-printer"); pg.check("#nup-1"); pg.wait_for_timeout(200)
            before = pg.inner_text("#summary")
            ok("→ 3" in before.replace("→", "→"), "6 pages one-up two-sided = 3 sheets: " + before[:80])
            pg.check("#pair"); pg.wait_for_timeout(300)
            after = pg.inner_text("#summary")
            ok("3 pairs" in after, "all three pairs found: " + after[:200])
            ok("→ 2" in after.replace("→", "→"), "pairing drops it to 2 sheets: " + after[:90])
            ok("% of its current height" not in after, "nothing shrank, so no size warning: " + after[:200])
            f = make()
            r = pg.evaluate(MARK, {"file": f[0], "page": 1, "regions": [TOP, BOTTOM]})
            ok(r["pages"] == 3, "3 sides, got %s" % r["pages"])
            ok(r["marks"][0] is not None and r["marks"][1] is not None, "both halves of the sheet carry a page")
            # the text must not have been shrunk: compare its height with the source
            hs = pg.evaluate("""async () => {
              async function h(bytes, page, region){
                const pdf = await pdfjsLib.getDocument({data: bytes}).promise;
                const pg = await pdf.getPage(page);
                const base = pg.getViewport({scale:1}), v = pg.getViewport({scale: 700/base.width});
                const c=document.createElement('canvas'); c.width=Math.ceil(v.width); c.height=Math.ceil(v.height);
                const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
                await pg.render({canvasContext:x, viewport:v, background:'#ffffff'}).promise;
                const Y0=Math.floor(region[1]*c.height), Y1=Math.ceil(region[3]*c.height);
                const d=x.getImageData(0,Y0,c.width,Y1-Y0).data, W=c.width;
                let rows=[];
                for(let p=0,i=0;i<d.length;i+=4,p++){
                  const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
                  if(lum<200){ const py=Math.floor(p/W); rows[py]=(rows[py]||0)+1; }
                }
                const used=rows.map((v,i)=>v?i:-1).filter(i=>i>=0);
                // height of one line of text: total inked rows / number of runs
                let runs=1; for(let i=1;i<used.length;i++) if(used[i]-used[i-1]>1) runs++;
                return used.length/runs;
              }
              const srcBytes = new Uint8Array(await (await fetch('/short.pdf')).arrayBuffer());
              const outBytes = window.__files[Object.keys(window.__files)[0]].slice(0);
              return [await h(srcBytes,1,[0,0,1,1]), await h(outBytes,1,[0,0,1,0.5])];
            }""")
            ok(hs[1] >= hs[0] * 0.95, "a line of text is as tall as it was: %.2f vs %.2f" % (hs[1], hs[0]))
            # full pages must never be paired
            load("mixed.pdf")
            pg.check("#pair"); pg.wait_for_timeout(300)
            ok("pair" not in pg.inner_text("#summary").lower().split("when you print")[0].replace("pair up", ""),
               "nothing is paired when the pages are full: " + pg.inner_text("#summary")[:160])

            # ================= 8. words only =================
            load("manuals.pdf")
            pg.check("#nup-1"); pg.uncheck("#pair"); pg.wait_for_timeout(200)
            pg.check("#words"); pg.wait_for_timeout(600)
            s = pg.inner_text("#summary")
            ok("plain words" in s, "says how many pages of words: " + s[:200])
            ok("every picture, table, colour" in s or "every picture" in s, "warns what is lost")
            ok(pg.is_disabled("#trim"), "trimming is off once the layout is gone")
            import re
            m = re.search(r"poured into (\d+) page", s)
            ok(m, "the page count is shown")
            said = int(m.group(1))
            ok(said < 27, "27 pages of layout become fewer pages of words: %d" % said)
            f = make()
            got = pg.evaluate(MARK, {"file": f[0], "page": 1, "regions": [ALL]})
            ok(got["pages"] == said, "the file has the pages it promised: %d vs %d" % (got["pages"], said))
            ink = pg.evaluate("""async () => {
              const pdf = await pdfjsLib.getDocument({data: window.__files[Object.keys(window.__files)[0]].slice(0)}).promise;
              const pg = await pdf.getPage(1);
              const tc = await pg.getTextContent();
              return tc.items.map(i=>i.str).join(' ').slice(0,400);
            }""")
            ok(len(ink) > 150, "the words are really there and searchable: %r" % ink[:80])
            ok("Best Way to Pack It" in ink or "page" in ink, "it starts with the document's own words: %r" % ink[:60])
            # 10pt vs 12pt must change the page count
            pg.select_option("#fsize", "12"); pg.wait_for_timeout(500)
            m2 = re.search(r"poured into (\d+) page", pg.inner_text("#summary"))
            ok(m2 and int(m2.group(1)) >= said, "bigger text needs at least as many pages: %s vs %d" % (m2 and m2.group(1), said))
            # words only + booklet, the whole lot together
            pg.select_option("#fsize", "10"); pg.check("#booklet"); pg.check("#dup-hand"); pg.wait_for_timeout(500)
            f = make()
            ok(len(f) == 2, "words only, folded, printed by hand gives two files: %s" % f)
            tot = pg.evaluate(MARK, {"file": [x for x in f if "fronts" in x][0], "page": 1, "regions": [ALL]})["pages"]
            ok(tot >= 1, "and they have sheets in them")

            # a file with no text at all must be refused, not silently emptied
            load("nolines.pdf")
            pg.check("#words"); pg.wait_for_timeout(400)
            ok("cannot read those" in pg.inner_text("#summary"), "a scan is refused with a reason: " + pg.inner_text("#summary")[:200])
            pg.click("#build"); pg.wait_for_timeout(400)
            ok(pg.evaluate("Object.keys(window.__files).length") == 0, "and nothing is produced")
            pg.uncheck("#words"); pg.wait_for_timeout(300)
            ok(pg.is_visible("#build"), "the ordinary route still works on that file")

            ok(not errs, "no console errors: %s" % errs[:3])
            b.close()
    finally:
        srv.kill()
    print("%d checks" % checks)
    print("BOOKLET / PAIRING / WORDS PASS")

main()
