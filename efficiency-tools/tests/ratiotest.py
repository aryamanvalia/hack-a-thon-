"""Does a booklet keep each page's own proportions, whatever shape the pages are?

Each source page is a filled rectangle inset by a fixed margin, so the ink on the
output sheet has exactly the page's aspect ratio. If the imposer squashed or
stretched anything, the measured ratio moves.
"""
import subprocess, sys, time
from reportlab.pdfgen import canvas
from playwright.sync_api import sync_playwright

MOCK = """
window.__files={};
const downloads = { save: async (r) => { window.__files[r.filename]=r.data; return {status:'saved'}; } };
window.claude = { use: async (n) => n==='downloads'?downloads:null };
"""

# bounding box of the ink in a region, as fractions of that region
IBOX = """
async (q) => {
  const bytes = new Uint8Array(window.__files[q.file].slice(0));
  const pdf = await pdfjsLib.getDocument({data: bytes}).promise;
  const page = await pdf.getPage(q.page);
  const base = page.getViewport({scale:1});
  const v = page.getViewport({scale: 1100/base.width});
  const c = document.createElement('canvas'); c.width=Math.ceil(v.width); c.height=Math.ceil(v.height);
  const x = c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:x, viewport:v, background:'#ffffff'}).promise;
  const out = [];
  for(const r of q.regions){
    const X0=Math.floor(r[0]*c.width), Y0=Math.floor(r[1]*c.height);
    const W=Math.ceil(r[2]*c.width)-X0, H=Math.ceil(r[3]*c.height)-Y0;
    const d=x.getImageData(X0,Y0,W,H).data;
    let minX=W, minY=H, maxX=-1, maxY=-1, n=0;
    for(let p=0,i=0;i<d.length;i+=4,p++){
      const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
      if(lum<128){ const px=p%W, py=(p-px)/W;
        if(px<minX)minX=px; if(px>maxX)maxX=px; if(py<minY)minY=py; if(py>maxY)maxY=py; n++; }
    }
    out.push(maxX<0 ? null : {w:(maxX-minX+1)/c.width*(q.sheetW||1), h:(maxY-minY+1)/c.height*(q.sheetH||1)});
  }
  return {boxes: out, pages: pdf.numPages,
          sheet: {w: base.width, h: base.height}};
}
"""
LEFT, RIGHT = [0, 0, 0.5, 1], [0.5, 0, 1, 1]
TOP, BOTTOM = [0, 0, 1, 0.5], [0, 0.5, 1, 1]

def deck(path, w, h, n=8):
    c = canvas.Canvas(path, pagesize=(w, h))
    for i in range(n):
        m = 18
        c.setFillColorRGB(0.1, 0.1, 0.1)
        c.rect(m, m, w - 2 * m, h - 2 * m, stroke=0, fill=1)
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Helvetica-Bold", min(w, h) / 6)
        c.drawCentredString(w / 2, h / 2 - min(w, h) / 16, str(i + 1))
        c.showPage()
    c.save()
    return (w - 2 * m) / (h - 2 * m)

n = 0
def main():
    global n
    r169 = deck("/tmp/plat/slides169.pdf", 960, 540)
    r43 = deck("/tmp/plat/slides43.pdf", 720, 540)
    ra4 = deck("/tmp/plat/a4.pdf", 595, 842)
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8790", "-d", "/tmp/plat"],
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
            pg = b.new_page(viewport={"width": 1200, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "fonts.goog" not in m.text and "ERR_" not in m.text else None)
            pg.add_init_script(MOCK)
            pg.goto("http://localhost:8790/index.html#pdf")
            pg.wait_for_timeout(500)

            def run(fname, booklet=True, nup=None):
                pg.evaluate("window.__files={}")
                if pg.is_visible("#pdf-start-over"):
                    pg.click("#pdf-start-over"); pg.wait_for_timeout(250)
                pg.set_input_files("#pdf-file", "/tmp/plat/" + fname)
                pg.wait_for_selector("#pdf-grid-card:not([hidden])", timeout=60000)
                if booklet:
                    pg.check("#pdf-booklet")
                else:
                    pg.uncheck("#pdf-booklet")
                    pg.wait_for_timeout(250)
                    if nup:
                        pg.check("#pdf-nup-%d" % nup)
                pg.wait_for_timeout(300)
                pg.click("#view-pdf #build")
                pg.wait_for_selector("#pdf-dl-row:not([hidden])", timeout=40000)
                for btn in pg.query_selector_all("#pdf-dl-row .btn"):
                    btn.click(); pg.wait_for_timeout(120)
                pg.wait_for_timeout(200)
                return list(pg.evaluate("Object.keys(window.__files)"))

            def boxes(f, page, regions):
                return pg.evaluate(IBOX, {"file": f, "page": page, "regions": regions})

            # ---------- 16:9 slides, folded ----------
            f = run("slides169.pdf")
            ok(len(f) == 1, "one booklet file came out: %s" % f)
            r = boxes(f[0], 1, [LEFT, RIGHT])
            ok(r["sheet"]["w"] < r["sheet"]["h"],
               "a booklet keeps the familiar sheet, turned for the fold: %s" % r["sheet"])
            for side, box in zip(("left", "right"), r["boxes"]):
                ok(box is not None, "there is a slide on the %s of the fold" % side)
                got = box["w"] / box["h"] * r["sheet"]["w"] / r["sheet"]["h"]
                ok(abs(got - r169) / r169 < 0.03,
                   "the %s slide keeps its 16:9 shape: %.3f vs %.3f" % (side, got, r169))
            ok(r["boxes"][0]["w"] > 0.1, "the slide is still drawn at a usable size")

            # ---------- 4:3 slides, folded ----------
            f = run("slides43.pdf")
            r = boxes(f[0], 1, [LEFT, RIGHT])
            for side, box in zip(("left", "right"), r["boxes"]):
                got = box["w"] / box["h"] * r["sheet"]["w"] / r["sheet"]["h"]
                ok(abs(got - r43) / r43 < 0.03,
                   "the %s 4:3 slide keeps its shape: %.3f vs %.3f" % (side, got, r43))

            # ---------- upright A4 still behaves exactly as before ----------
            f = run("a4.pdf")
            r = boxes(f[0], 1, [LEFT, RIGHT])
            ok(abs(r["sheet"]["w"] - 842) < 2 and abs(r["sheet"]["h"] - 595) < 2,
               "an A4 booklet is still A4 landscape: %s" % r["sheet"])
            for side, box in zip(("left", "right"), r["boxes"]):
                got = box["w"] / box["h"] * r["sheet"]["w"] / r["sheet"]["h"]
                ok(abs(got - ra4) / ra4 < 0.03,
                   "the %s A4 page keeps its shape: %.3f vs %.3f" % (side, got, ra4))

            # ---------- 2-up, not folded: landscape slides stack instead ----------
            f = run("slides169.pdf", booklet=False, nup=2)
            r = boxes(f[0], 1, [TOP, BOTTOM])
            ok(r["sheet"]["h"] > r["sheet"]["w"],
               "two landscape slides go one above the other on an upright sheet: %s" % r["sheet"])
            for side, box in zip(("top", "bottom"), r["boxes"]):
                ok(box is not None, "there is a slide on the %s" % side)
                got = box["w"] / box["h"] * r["sheet"]["w"] / r["sheet"]["h"]
                ok(abs(got - r169) / r169 < 0.03,
                   "the %s slide keeps its shape: %.3f vs %.3f" % (side, got, r169))

            ok(not errs, "no console errors: %s" % errs[:3])
            b.close()
    finally:
        srv.kill()
    print("%d checks" % n)
    print("PAGE SHAPE PASS")

main()
