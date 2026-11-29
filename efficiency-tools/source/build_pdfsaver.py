import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
CDN_LIB = "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"
CDN_PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"
CDN_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"

STYLE = """<style>
:root{
  --bg:#f6f5f0; --surface:#ffffff; --text:#1c2420; --muted:#56635b; --line:#d9d7cd;
  --accent:#1d6b47; --accent-ink:#ffffff; --accent-soft:#e3f1e9;
  --warn:#7a4f00; --warn-bg:#fff3d4; --bad:#962b2b; --bad-bg:#fdeaea; --ok:#14573a; --ok-bg:#e1f2e8;
  --focus:#0b57d0;
}
@media (prefers-color-scheme:dark){
  :root:not([data-theme="light"]){
    --bg:#111613; --surface:#19201c; --text:#e7ede8; --muted:#a3b0a7; --line:#2d3830;
    --accent:#62c796; --accent-ink:#0a1510; --accent-soft:#17291f;
    --warn:#f0c46c; --warn-bg:#2b2311; --bad:#f2a0a0; --bad-bg:#2d1919; --ok:#8fdcb4; --ok-bg:#152a1f;
    --focus:#8ab4f8; color-scheme:dark;
  }
}
:root[data-theme="dark"]{
  --bg:#111613; --surface:#19201c; --text:#e7ede8; --muted:#a3b0a7; --line:#2d3830;
  --accent:#62c796; --accent-ink:#0a1510; --accent-soft:#17291f;
  --warn:#f0c46c; --warn-bg:#2b2311; --bad:#f2a0a0; --bad-bg:#2d1919; --ok:#8fdcb4; --ok-bg:#152a1f;
  --focus:#8ab4f8; color-scheme:dark;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{max-width:1060px;margin:0 auto;padding-block:20px 40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
h1{font-size:1.6rem;margin:0 0 4px;letter-spacing:-.01em}
h2{font-size:1.18rem;margin:18px 0 6px}
h3{font-size:1rem;margin:16px 0 6px}
p{margin:6px 0 10px}
.sub{color:var(--muted);margin:0 0 10px}
.hint{font-size:.88rem;color:var(--muted);margin:2px 0 8px}
.bad-text{color:var(--bad)}
.pill-row{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px}
.pill{font-size:.76rem;border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:999px;padding:3px 10px}
nav.tabs{display:flex;gap:6px;margin:16px 0 14px;border-bottom:1px solid var(--line)}
nav.tabs button{appearance:none;background:none;border:0;border-bottom:2px solid transparent;color:var(--muted);font:inherit;font-weight:600;padding:8px 12px;cursor:pointer;border-radius:8px 8px 0 0}
nav.tabs button.on{color:var(--accent);border-bottom-color:var(--accent)}
nav.tabs button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.card + .card{margin-top:12px}
.drop{border:2px dashed var(--line);border-radius:14px;background:var(--surface);padding:26px 18px;text-align:center}
.drop.over{border-color:var(--accent);background:var(--accent-soft)}
.drop input[type=file]{display:block;margin:10px auto 0;max-width:100%}
.btn{appearance:none;font:inherit;font-weight:600;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
.btn:hover{border-color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn:disabled,input:disabled + label{opacity:.55;cursor:default}
.btn.sm{padding:5px 9px;font-size:.85rem;font-weight:600}
.btn:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:14px}
.bar{height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin:10px 0 6px}
.bar i{display:block;height:100%;background:var(--accent);width:0;transition:width .15s linear}
.cols{display:grid;grid-template-columns:300px 1fr;gap:12px;align-items:start}
@media (max-width:760px){.cols{grid-template-columns:1fr}}
fieldset{border:1px solid var(--line);border-radius:12px;margin:0 0 12px;padding:10px 12px}
legend{font-weight:650;font-size:.92rem;padding:0 6px}
.radio,.check{display:flex;gap:8px;align-items:flex-start;margin:6px 0}
.radio label,.check label{cursor:pointer}
.radio small,.check small{display:block;color:var(--muted);font-size:.82rem}
input[type=text],input[type=number]{font:inherit;padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--text);width:100%;min-width:0}
.inline{display:flex;gap:8px;align-items:center}
.bigrow{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:2px 0 10px}
.big{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg)}
.big small{display:block;color:var(--muted);font-size:.8rem}
.big strong{font-size:1.25rem;line-height:1.2;display:block;margin-top:2px}
.big.good strong{color:var(--accent)}
.arrow{color:var(--muted);font-weight:400}
.callout{border-radius:10px;padding:9px 12px;margin:8px 0;border:1px solid var(--line);font-size:.93rem;background:var(--bg)}
.callout.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.callout.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.callout.ok{background:var(--ok-bg);color:var(--ok);border-color:var(--ok)}
.tag{display:inline-block;font-size:.72rem;line-height:1;border-radius:6px;padding:3px 6px;margin-left:5px;vertical-align:1px;text-decoration:none;white-space:nowrap}
a.tag.src{background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent)}
.tag.calc{background:var(--bg);color:var(--muted);border:1px dashed var(--muted)}
ol.steps{padding-left:20px;margin:6px 0}
ol.steps li{margin:6px 0}
ul.list{padding-left:20px;margin:6px 0}
ul.list li{margin:5px 0}
#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin-top:10px}
.pcard{border:1px solid var(--line);border-radius:10px;background:var(--bg);padding:6px;cursor:pointer;position:relative;text-align:center}
.pcard.off{opacity:.42;border-style:dashed}
.pcard img{width:100%;height:auto;display:block;border:1px solid var(--line);border-radius:6px;background:#fff}
.nothumb{aspect-ratio:1/1.414;display:grid;place-items:center;color:var(--muted);font-size:.75rem;border:1px dashed var(--line);border-radius:6px}
.pchk{display:flex;gap:5px;align-items:center;justify-content:flex-start;font-size:.8rem;font-weight:650;margin-bottom:4px}
.pmeta{display:flex;gap:4px;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:5px}
.pill2{font-size:.68rem;border-radius:99px;padding:1px 7px;border:1px solid var(--line);color:var(--muted)}
.pill2.k-blank{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.pill2.k-near{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.pill2.k-full{background:var(--accent-soft);color:var(--accent);border-color:var(--accent)}
.pill2.col{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.pink{font-size:.68rem;color:var(--muted)}
.pwhy{font-size:.7rem;color:var(--muted);margin-top:3px}
footer{color:var(--muted);font-size:.85rem;margin-top:26px;border-top:1px solid var(--line);padding-top:12px}
</style>"""

BODY = """
<div class="wrap">
  <header class="top">
    <h1>PDF Page Saver</h1>
    <p class="sub">Open a PDF, drop the pages nobody needs, and lay the rest out so the same reading takes fewer sheets of paper.</p>
    <div class="pill-row">
      <span class="pill">Your file never leaves this tab</span>
      <span class="pill">No AI: fixed rules and your own file</span>
      <span class="pill">Every number is measured or worked out here</span>
    </div>
  </header>

  <nav class="tabs" role="tablist">
    <button data-tab="tool" class="on" role="tab" aria-selected="true">Shrink a PDF</button>
    <button data-tab="how" role="tab" aria-selected="false">How it works</button>
  </nav>

  <section class="tab" id="tab-tool">
    <div class="drop" id="drop">
      <h2 style="margin-top:0">Choose a PDF, or drag one here</h2>
      <p class="hint" style="margin-bottom:0">It is read in your browser. Nothing is uploaded anywhere.</p>
      <input type="file" id="file" accept="application/pdf,.pdf" aria-label="Choose a PDF to shrink">
      <p class="hint" id="drop-note" style="margin-bottom:0"></p>
      <div class="callout bad" id="drop-err" hidden></div>
    </div>

    <div class="card" id="busy" hidden>
      <b>Reading your file</b>
      <div class="bar"><i id="bar-fill"></i></div>
      <p class="hint" id="bar-text" aria-live="polite">Opening the file…</p>
      <button type="button" class="btn" id="cancel">Stop looking at the pages</button>
    </div>

    <div class="callout warn" id="render-note" hidden></div>

    <div class="cols" id="work" hidden>
      <div>
        <div class="card">
          <h2 style="margin-top:0">Settings</h2>
          <fieldset>
            <legend>Pages on each sheet</legend>
            <div class="radio"><input type="radio" name="nup" id="nup-1" value="1" checked><label for="nup-1">One<small>Exactly as it is now</small></label></div>
            <div class="radio"><input type="radio" name="nup" id="nup-2" value="2"><label for="nup-2">Two<small>Side by side on a sheet turned sideways. Halves the sheets.</small></label></div>
            <div class="radio"><input type="radio" name="nup" id="nup-4" value="4"><label for="nup-4">Four<small>Two by two. A quarter of the sheets, and small text.</small></label></div>
            <p class="hint" id="nup-note" hidden>A booklet is always two to a sheet.</p>
            <div class="check" style="border-top:1px solid var(--line);padding-top:8px;margin-top:8px"><input type="checkbox" id="booklet"><label for="booklet">Fold into a booklet<small>Two to a sheet, in the order that makes the folded stack read straight through.</small></label></div>
            <div class="check"><input type="checkbox" id="pair"><label for="pair">Pair up part-full pages<small>Stacks two short pages on one sheet, but only when both come out at least as big as they would have been alone.</small></label></div>
          </fieldset>
          <fieldset>
            <legend>Printing both sides</legend>
            <div class="radio"><input type="radio" name="dup" id="dup-printer" value="printer" checked><label for="dup-printer">My printer does it<small>You pick two-sided in the print dialog.</small></label></div>
            <div class="radio"><input type="radio" name="dup" id="dup-hand" value="hand"><label for="dup-hand">I flip the stack myself<small>Two files: print one, turn the paper over, print the other.</small></label></div>
            <div class="radio"><input type="radio" name="dup" id="dup-none" value="none"><label for="dup-none">One side only<small>Uses twice the paper.</small></label></div>
            <div id="hand-row" hidden style="border-top:1px solid var(--line);padding-top:8px;margin-top:8px">
              <div class="check"><input type="checkbox" id="flip-rev" checked><label for="flip-rev">My printer hands the stack back the other way round<small>True for most printers that stack face down. If the backs land on the wrong sheets, untick this.</small></label></div>
              <button type="button" class="btn" id="test-print">Make a two-sheet test</button>
              <p class="hint" id="test-note"></p>
              <div class="actions" id="test-row" hidden></div>
            </div>
          </fieldset>
          <fieldset>
            <legend>Ink</legend>
            <div class="check"><input type="checkbox" id="trim"><label for="trim">Trim the white margins<small>Uses the ink found in the preview, with a margin left around it. Helps most with two or four to a sheet.</small></label></div>
            <div class="check"><input type="checkbox" id="words"><label for="words">Words only<small>Throws away every picture, colour and layout and reprints just the text, poured together. The biggest saving there is, and the most lost.</small></label></div>
            <div id="fsize-row" hidden>
              <label class="hint" for="fsize">Text size</label>
              <select id="fsize" style="font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--text)">
                <option value="8">8 pt, smallest</option>
                <option value="9">9 pt</option>
                <option value="10" selected>10 pt</option>
                <option value="11">11 pt</option>
                <option value="12">12 pt</option>
                <option value="14">14 pt, easy to read</option>
                <option value="16">16 pt, large print</option>
                <option value="18">18 pt</option>
                <option value="20">20 pt</option>
                <option value="24">24 pt, biggest</option>
              </select>
            </div>
            <label class="hint" for="gsm" style="margin-top:8px">Paper weight (gsm)</label>
            <div class="inline"><input type="number" id="gsm" value="80" min="40" max="300" step="5"><span class="hint" style="margin:0">80 gsm is standard office paper</span></div>
          </fieldset>
          <fieldset>
            <legend>Which pages</legend>
            <label class="hint" for="range">Keep only these pages</label>
            <div class="inline"><input type="text" id="range" placeholder="e.g. 1-3, 7, 10-"><button type="button" class="btn" id="range-go">Apply</button></div>
            <p class="hint" id="range-msg"></p>
            <div class="actions" style="margin-top:4px">
              <button type="button" class="btn" id="all-on">Tick all</button>
              <button type="button" class="btn" id="all-off">Untick all</button>
              <button type="button" class="btn" id="auto-again">Back to suggested</button>
            </div>
          </fieldset>
          <button type="button" class="btn" id="start-over">Use a different file</button>
        </div>
      </div>
      <div>
        <div class="card">
          <h2 style="margin-top:0">What you will print</h2>
          <div id="summary"></div>
          <div class="actions" id="dl-row" hidden></div>
        </div>
      </div>
    </div>

    <div class="card" id="grid-card" hidden style="margin-top:12px">
      <h2 style="margin-top:0">Your pages <span class="hint" id="kept-count" style="font-weight:400"></span></h2>
      <p class="hint">Click a page to keep or drop it. The percentage is how much of that page carries ink, measured from the preview.</p>
      <div id="auto-notes"></div>
      <div id="grid"></div>
    </div>
  </section>

  <section class="tab" id="tab-how" hidden>
    <div class="card">
      <h2 style="margin-top:0">How it works</h2>
      <p>Everything happens inside this tab. Your PDF is opened in the browser, drawn page by page at thumbnail size, and measured. Nothing is uploaded, and no AI is involved: the same file and the same settings always give the same result.</p>
      <h3>What it measures</h3>
      <ul class="list">
        <li><b>Ink on the page.</b> Each page is drawn small and every pixel is checked. The figure is the share of the page covered by non-white pixels, weighted by how dark they are. <span class="tag calc">Measured here</span></li>
        <li><b>Blank and almost-empty pages.</b> <span id="thresh"></span> Blank pages are unticked for you, and so is a last page with almost nothing on it. Everything else stays ticked, and you decide.</li>
        <li><b>Colour.</b> A page counts as colour if enough of its ink is not grey. Colour pages usually cost more to print, so they are flagged.</li>
        <li><b>Where the ink sits.</b> The box around the ink is what margin trimming uses, with a margin added back.</li>
      </ul>
      <h3>What it works out</h3>
      <ul class="list">
        <li><b>Sheets.</b> Pages you kept, divided by the pages on each sheet, then halved if you print on both sides. <span class="tag calc">Our arithmetic</span></li>
        <li><b>Paper weight.</b> The sheet's area in square metres times the paper weight in grams per square metre. 80 gsm is standard for black and white printing. <a class="tag src" href="https://www.bristol.ac.uk/print-services/useful-information/understanding-paper/" target="_blank" rel="noopener">Bristol</a></li>
        <li><b>Text size.</b> Shown as a real percentage of the current height, from the actual sizes of your pages and the slot each one has to fit.</li>
      </ul>
      <h3>Where the printing advice comes from</h3>
      <ul class="list">
        <li>Two-sided printing for long documents, previewing and checking the page count before printing, and printing final copies only. <a class="tag src" href="https://kb.iu.edu/d/aqez" target="_blank" rel="noopener">IU</a></li>
        <li>Many campus and office printers are set to print two-sided by default, for sustainability. <a class="tag src" href="https://it.purdue.edu/endpoint-management/standards/duplex_printing_standard.php" target="_blank" rel="noopener">Purdue</a></li>
      </ul>
      <h3>What it does not do</h3>
      <ul class="list">
        <li><b>It does not make the file smaller on disk.</b> It makes the <i>printout</i> smaller. Dropping pages usually shrinks the file too, but that is a side effect, and pages placed two to a sheet can take slightly more room.</li>
        <li><b>It does not convert colour to greyscale.</b> Doing that here would turn your text into a picture: blurrier, bigger and impossible to search. Your printer's own greyscale setting does it better and costs nothing.</li>
        <li><b>It does not choose two-sided for you.</b> No PDF can. It is a setting in the printer dialog, so the tool counts it and reminds you.</li>
        <li><b>It does not read your text.</b> It only looks at how dark each pixel is, so it cannot tell a page of notes from a page of references.</li>
        <li><b>It does not touch pages it could not draw</b>, including rotated pages when trimming. Those are kept whole.</li>
        <li><b>Password-protected PDFs are refused.</b> Save an unlocked copy first.</li>
      </ul>
      <h3>Check it yourself</h3>
      <p>Print one sheet before you print the rest. The ink figures are estimates from a thumbnail-sized drawing of your page, not a measurement of printer ink, and they are there to rank your pages, not to predict a cartridge.</p>
    </div>
  </section>

  <footer>
    Built for SDG 12, responsible consumption and production. Paper figures are arithmetic from your own file; printing advice is linked to its source.
  </footer>
</div>
"""

def build(frag_path, standalone_path, local_libs=False):
    eng = open(os.path.join(HERE, "pdfengine.js"), encoding="utf-8").read()
    ui = open(os.path.join(HERE, "pdf-page-saver-ui.js"), encoding="utf-8").read()
    lib, pjs, wkr = CDN_LIB, CDN_PDFJS, CDN_WORKER
    if local_libs:
        lib, pjs, wkr = "lib/pdf-lib.min.js", "lib/pdf.min.js", "lib/pdf.worker.min.js"
    scripts = ('<script src="%s"></script>\n<script src="%s"></script>\n' % (lib, pjs))
    boot = ('<script>\ntry{ if(window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = "%s"; }catch(e){}\n</script>\n' % wkr)
    inline = "<script>\n" + eng + "\n" + ui + "\n</script>\n"
    frag = ('<title>PDF Page Saver</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
            + STYLE + "\n" + BODY + "\n" + scripts + boot + inline)
    open(frag_path, "w", encoding="utf-8").write(frag)
    full = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>html{color-scheme:light}img{max-width:100%}[hidden]{display:none!important}</style>'
            '</head><body style="margin:0">' + frag + "</body></html>")
    open(standalone_path, "w", encoding="utf-8").write(full)
    return len(frag)

if __name__ == "__main__":
    n = build(sys.argv[1], sys.argv[2], local_libs=("--local" in sys.argv))
    print("built", n, "bytes ->", sys.argv[1])
