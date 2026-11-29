import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))

STYLE = """<style>
:root{
  --bg:#f6f5f0; --surface:#ffffff; --text:#1c2420; --muted:#56635b; --line:#d9d7cd;
  --accent:#1d6b47; --accent-ink:#ffffff; --accent-soft:#e3f1e9;
  --warn:#7a4f00; --warn-bg:#fff3d4; --bad:#962b2b; --bad-bg:#fdeaea; --ok:#14573a; --ok-bg:#e1f2e8;
  --info:#3c4a52; --info-bg:#eceff1; --focus:#0b57d0;
}
@media (prefers-color-scheme:dark){
  :root:not([data-theme="light"]){
    --bg:#111613; --surface:#19201c; --text:#e7ede8; --muted:#a3b0a7; --line:#2d3830;
    --accent:#62c796; --accent-ink:#0a1510; --accent-soft:#17291f;
    --warn:#f0c46c; --warn-bg:#2b2311; --bad:#f2a0a0; --bad-bg:#2d1919; --ok:#8fdcb4; --ok-bg:#152a1f;
    --info:#b9c6cc; --info-bg:#1b2328; --focus:#8ab4f8; color-scheme:dark;
  }
}
:root[data-theme="dark"]{
  --bg:#111613; --surface:#19201c; --text:#e7ede8; --muted:#a3b0a7; --line:#2d3830;
  --accent:#62c796; --accent-ink:#0a1510; --accent-soft:#17291f;
  --warn:#f0c46c; --warn-bg:#2b2311; --bad:#f2a0a0; --bad-bg:#2d1919; --ok:#8fdcb4; --ok-bg:#152a1f;
  --info:#b9c6cc; --info-bg:#1b2328; --focus:#8ab4f8; color-scheme:dark;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding-block:20px 40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
h1{font-size:1.6rem;margin:0 0 4px;letter-spacing:-.01em}
h2{font-size:1.15rem;margin:16px 0 6px}
h3{font-size:1rem;margin:14px 0 6px}
p{margin:6px 0 10px}
.sub{color:var(--muted);margin:0 0 10px}
.hint{font-size:.88rem;color:var(--muted);margin:2px 0 8px}
.pill-row{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px}
.pill{font-size:.76rem;border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:999px;padding:3px 10px}
nav.tabs{display:flex;gap:6px;margin:16px 0 14px;border-bottom:1px solid var(--line)}
nav.tabs button{appearance:none;background:none;border:0;border-bottom:2px solid transparent;color:var(--muted);font:inherit;font-weight:600;padding:8px 12px;cursor:pointer;border-radius:8px 8px 0 0}
nav.tabs button.on{color:var(--accent);border-bottom-color:var(--accent)}
nav.tabs button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.card+.card{margin-top:12px}
.card.inner{background:var(--bg);margin-top:14px}
textarea{width:100%;min-height:150px;font:inherit;line-height:1.5;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);resize:vertical}
.btn{appearance:none;font:inherit;font-weight:600;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
.btn:hover{border-color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn.sm{padding:5px 9px;font-size:.85rem}
.btn:disabled{opacity:.55;cursor:default}
.btn:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}
.radio-row{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:4px 0 10px}
.radio-row label{cursor:pointer}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
.chip{font-size:.8rem;border-radius:999px;padding:3px 10px;border:1px solid var(--line);background:var(--bg)}
.chip.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.chip.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.chip.ok{background:var(--ok-bg);color:var(--ok);border-color:var(--ok)}
.chip.info{background:var(--info-bg);color:var(--info)}
.marked{white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:10px 0;font-size:.95rem;overflow-wrap:anywhere}
mark{background:none;padding:0 1px;border-bottom:2px solid}
mark.m-bad{border-color:var(--bad);color:var(--bad)}
mark.m-warn{border-color:var(--warn);color:var(--warn)}
mark.m-ok{border-color:var(--ok);color:var(--ok)}
mark.m-info{border-color:var(--muted);color:var(--muted)}
.claim{border:1px solid var(--line);border-left-width:4px;border-radius:10px;padding:10px 14px;margin:10px 0;background:var(--surface)}
.claim.bad{border-left-color:var(--bad)}.claim.warn{border-left-color:var(--warn)}
.claim.ok{border-left-color:var(--ok)}.claim.info{border-left-color:var(--muted)}
.claim-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.claim-label{color:var(--muted);font-size:.85rem}
.claim blockquote{margin:8px 0;font-weight:600}
.claim p{margin:6px 0}
.fix{background:var(--accent-soft);border-radius:8px;padding:6px 10px}
.pill2{font-size:.75rem;border-radius:999px;padding:2px 9px;border:1px solid var(--line);font-weight:650}
.pill2.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.pill2.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.pill2.ok{background:var(--ok-bg);color:var(--ok);border-color:var(--ok)}
.pill2.info{background:var(--info-bg);color:var(--info)}
.callout{border-radius:10px;padding:9px 12px;margin:10px 0;border:1px solid var(--line);font-size:.93rem;background:var(--bg)}
.callout.warn{background:var(--warn-bg);color:var(--warn);border-color:var(--warn)}
.callout.bad{background:var(--bad-bg);color:var(--bad);border-color:var(--bad)}
.tag{display:inline-block;font-size:.72rem;line-height:1;border-radius:6px;padding:3px 6px;margin-left:5px;vertical-align:1px;text-decoration:none;white-space:nowrap}
a.tag.src{background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent)}
pre{white-space:pre-wrap;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit;overflow-wrap:anywhere}
pre.ai-pre{border-style:dashed}
ul.list{padding-left:20px}ul.list li{margin:5px 0}
.rulerow{padding:5px 0;border-bottom:1px dashed var(--line)}
footer{color:var(--muted);font-size:.85rem;margin-top:26px;border-top:1px solid var(--line);padding-top:12px}
input[type=file]{font:inherit;max-width:100%}
</style>"""

BODY = """
<div class="wrap">
  <header>
    <h1>Green Claim Checker</h1>
    <p class="sub">Put the words off a packet in, and find out which of its green claims are actually allowed to be there.</p>
    <div class="pill-row">
      <span class="pill">Fixed rules, not opinions</span>
      <span class="pill">Every verdict names the rule it came from</span>
      <span class="pill">Your text stays in this tab unless you use the photo reader</span>
    </div>
  </header>

  <nav class="tabs" role="tablist">
    <button data-tab="check" class="on" role="tab" aria-selected="true">Check a label</button>
    <button data-tab="rules" role="tab" aria-selected="false">The rulebook</button>
  </nav>

  <section class="tab" id="tab-check">
    <div class="card">
      <h2 style="margin-top:0">The words on the pack</h2>
      <textarea id="label" placeholder="Type or paste every green-sounding line from the packaging, one per line.&#10;&#10;100% Natural &amp; Eco-Friendly&#10;Bottle made from 30% recycled plastic&#10;Recyclable"></textarea>
      <div class="actions">
        <button type="button" class="btn primary" id="check">Check it</button>
        <button type="button" class="btn sm sample" data-s="shampoo">Try a shampoo bottle</button>
        <button type="button" class="btn sm sample" data-s="snack">Try a snack wrapper</button>
        <button type="button" class="btn sm sample" data-s="honest">Try an honest label</button>
        <button type="button" class="btn sm" id="clear">Clear</button>
      </div>
      <p class="hint" id="empty-note" hidden>Put some words in first.</p>
      <div id="photo-row" style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">
        <label class="hint" for="photo"><b>Or photograph the pack.</b> AI copies out the words and nothing else. It never decides a verdict, and the photo is sent to Claude to be read.</label>
        <input type="file" id="photo" accept="image/*" capture="environment">
        <div class="ocrbar" id="ocr-bar" hidden><i></i></div>
        <p class="hint" id="photo-note"></p>
        <div class="reader-row" id="reader-row" hidden>
          <label for="reader">Read the photo with</label>
          <select id="reader"></select>
        </div>
        <p class="hint" id="photo-state"><b>Photo reading:</b> checking whether it is available here&hellip;</p>
        <div id="ai-panel"></div>
        <p class="hint"><b>On-device OCR</b> needs no key and no service: it loads a reader into this page
        and looks at the picture here. It needs an internet connection the first time, to fetch its language
        data, and it cannot run on the published link &mdash; which has its own reader anyway.
        <b>It is the weakest of the three</b>: it reads flat, sharp, straight-on printing well, and struggles
        with curved bottles, shiny foil, white-on-colour and stylised type. Fill the frame with the block of
        text you care about and it does much better. Whatever comes out, read it before you trust the
        verdicts &mdash; the checker only ever judges the words in the box.</p>
      </div>
      <h3>Whose rules</h3>
      <div class="radio-row">
        <label><input type="radio" name="juris" value="both" checked> Both</label>
        <label><input type="radio" name="juris" value="in"> India</label>
        <label><input type="radio" name="juris" value="us"> United States</label>
      </div>
      <p class="hint">India's guidelines carry the legal weight here; the US Green Guides carry the hard numbers, like the 60% rule for recyclable claims. Choosing one country hides the other's rules rather than pretending they apply.</p>
    </div>
    <div class="card" id="out" hidden></div>
  </section>

  <section class="tab" id="tab-rules" hidden>
    <div class="card">
      <h2 style="margin-top:0">What this checks</h2>
      <p>Thirteen families of claim, each with its own rule, verdict and fix. The checker looks at the words beside a claim to decide whether it is properly qualified: a named component, a percentage, a condition, a timeframe, a certification, or a warning about where recycling exists.</p>
      <div id="rulelist"></div>
      <h3>The verdicts</h3>
      <ul class="list">
        <li><b>Not sayable as written</b> &mdash; no qualifier can rescue it; the claim itself has to change.</li>
        <li><b>Needs a qualifier</b> &mdash; allowed, but only with the specific words the rule asks for.</li>
        <li><b>Needs evidence on the pack</b> &mdash; allowed where the proof is disclosed and reachable by the buyer.</li>
        <li><b>Fine as written</b> &mdash; nothing in these rules is against it.</li>
        <li><b>Not what people think</b> &mdash; a symbol that buyers read as a promise it never made.</li>
        <li><b>Not a claim</b> &mdash; obvious hyperbole and puffery, which the Indian guidelines exclude on purpose. A checker that flagged those would be crying wolf.</li>
      </ul>
      <h3>The one place the rulebooks disagree</h3>
      <p>India's guidelines let you put the supporting disclosure behind a QR code or a link. ASCI says a QR code or a link cannot rescue an absolute claim like &ldquo;eco-friendly&rdquo; &mdash; the claim itself has to change. So a pack can satisfy one and fail the other, and this tool says so rather than inventing a single answer.</p>
      <h3>What it cannot do</h3>
      <ul class="list">
        <li><b>It reads words, not evidence.</b> It cannot tell you whether a claim is true, only whether it is sayable. A pack can pass every rule here and still be lying.</li>
        <li><b>It cannot check a certificate.</b> If the label cites a certification number, the tool takes its word for it.</li>
        <li><b>It is not legal advice</b>, and it is not the regulator. Every verdict names the rule behind it so you can read that rule yourself.</li>
        <li><b>It only reads what you give it.</b> Claims made in an advertisement, on a website or by a shop assistant are covered by the same rules and are not in front of the tool.</li>
        <li><b>English only, for now.</b> The patterns are English words.</li>
      </ul>
      <h3>Where the rules come from</h3>
      <ul class="list" id="srclist"></ul>
      <h3>Why this is SDG 12</h3>
      <p>Target 12.8 asks that people everywhere have the relevant information for sustainable living, and a false claim on a pack is that target failing at the point of sale. A wrong &ldquo;recyclable&rdquo; also sends the pack to the wrong bin, and a contaminated load gets rejected, so a bad claim makes more waste than no claim at all.</p>
    </div>
  </section>

  <footer>
    Built for SDG 12, responsible consumption and production. Verdicts come from published guidance, linked on every card. Not legal advice.
  </footer>
</div>
"""

def build(frag_path, standalone_path):
    eng = open(os.path.join(HERE, "claims_engine.js"), encoding="utf-8").read()
    ui = open(os.path.join(HERE, "claims_ui.js"), encoding="utf-8").read()
    frag = ('<title>Green Claim Checker</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
            + STYLE + "\n" + BODY + "\n<script>\n" + eng + "\n" + ui + "\n</script>\n")
    open(frag_path, "w", encoding="utf-8").write(frag)
    full = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>html{color-scheme:light}img{max-width:100%}[hidden]{display:none!important}</style>'
            '</head><body style="margin:0">' + frag + "</body></html>")
    open(standalone_path, "w", encoding="utf-8").write(full)
    return len(frag)

if __name__ == "__main__":
    print("built", build(sys.argv[1], sys.argv[2]), "bytes ->", sys.argv[1])
