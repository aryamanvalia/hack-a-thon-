# -*- coding: utf-8 -*-
"""Merge the four tools into one platform page.

Each tool keeps its own code. Collisions are prevented two ways:
  * every id, for and name attribute in its HTML gets the tool's prefix;
  * its script runs inside its own closure, where $ and $$ are scoped to the
    tool's root element and rewrite "#id" selectors to the prefixed form at
    runtime, so not one line of the tool's own logic has to change.
"""
import io, os, re, sys, importlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import platform_parts as P

def read(name):
    return io.open(os.path.join(HERE, name), encoding="utf-8").read()

def inner_wrap(body):
    """The content of <div class="wrap">...</div>, without the site footer."""
    i = body.index('<div class="wrap">') + len('<div class="wrap">')
    j = body.rindex('</div>')
    out = body[i:j]
    out = re.sub(r'<footer>.*?</footer>', '', out, flags=re.S)
    return out.strip()

ATTR = re.compile(r'\b(id|for|name)="([^"]+)"')
def prefix_html(html, pfx):
    def sub(m):
        attr, val = m.group(1), m.group(2)
        return '%s="%s%s"' % (attr, pfx, val)
    return ATTR.sub(sub, html)

HEXCOL = re.compile(r'^(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$')
def prefix_css(css, pfx):
    # only id selectors need moving; class names are shared on purpose.
    # "#fff" and "#d9d7cd" are colours, not selectors, and must be left alone.
    def sub(m):
        name = m.group(1)
        if HEXCOL.match(name):
            return m.group(0)
        return '#' + pfx + name
    return re.sub(r'#([A-Za-z][\w-]*)', sub, css)

def strip_base(css):
    """Drop each tool's own palette and page frame: the platform owns those now."""
    css = css.replace("<style>", "").replace("</style>", "")   # they arrive as whole style blocks
    css = re.sub(r':root\s*\{.*?\}', '', css, count=1, flags=re.S)
    css = re.sub(r'@media\s*\(prefers-color-scheme:dark\)\s*\{.*?\n\}', '', css, count=1, flags=re.S)
    css = re.sub(r':root\[data-theme="dark"\]\s*\{.*?\}', '', css, count=1, flags=re.S)
    for rule in (r'\*\{box-sizing:border-box\}', r'body\{[^}]*\}', r'\.wrap\{[^}]*\}',
                 r'footer\{[^}]*\}', r'h1\{[^}]*\}'):
        css = re.sub(rule, '', css, count=1)
    return css.strip()

def wrap_js(engine, ui, pfx, root_id):
    """Put a tool's code in its own closure with scoped, prefixing selectors."""
    ui = ui.replace('  var $ = function(s){ return document.querySelector(s); };\n', '')
    ui = ui.replace('  var $$ = function(s){ return [].slice.call(document.querySelectorAll(s)); };\n', '')
    # the only place a tool compares against a bare element id
    ui = ui.replace('s.hidden = s.id !== "tab-" + b.getAttribute("data-tab");',
                    's.hidden = s.id !== PFX + "tab-" + b.getAttribute("data-tab");')
    ui = ui.replace('document.getElementById(', '$id(')
    ui = ui.replace('document.querySelectorAll(', '$$(')
    ui = ui.replace('document.querySelector(', '$(')
    head = (
        '(function(){\n'
        '  var PFX = "%s";\n'
        '  var ROOT = document.getElementById("%s");\n'
        '  // "#thing" means "#%sthing" inside this tool, so the tools cannot reach each other\n'
        '  function fix(sel){\n'
        '    return String(sel).replace(/#([A-Za-z][\\w-]*)/g, function(_, id){ return "#" + PFX + id; })\n'
        '                      .replace(/\\[name="([^"]+)"\\]/g, function(_, n){ return \'[name="\' + PFX + n + \'"]\'; });\n'
        '  }\n'
        '  // elements a tool builds at runtime keep their plain ids, so fall back to those.\n'
        '  // Every lookup stays inside this tool\'s root either way, so tools cannot collide.\n'
        '  var $ = function(s){ return ROOT.querySelector(fix(s)) || ROOT.querySelector(s); };\n'
        '  var $$ = function(s){ var a = ROOT.querySelectorAll(fix(s)); if(!a.length) a = ROOT.querySelectorAll(s); return [].slice.call(a); };\n'
        '  function $id(id){ return document.getElementById(PFX + id) || ROOT.querySelector("#" + id); }\n'
        % (pfx, root_id, pfx))
    return head + engine + "\n" + ui + "\n})();\n"

TOOLS = []
def add_tool(key, pfx, nav, title, body, css, engine, ui, extra_js="", cat=None):
    TOOLS.append(dict(key=key, pfx=pfx, nav=nav, title=title, cat=cat,
                      body=prefix_html(body, pfx), css=prefix_css(strip_base(css), pfx),
                      js=wrap_js(engine, ui + extra_js, pfx, "tool-" + key)))

# ---- 1. Food: the ported planner ----
add_tool("food", "fd-", "Food", "Fridge Planner", P.FOOD_BODY, P.FOOD_CSS,
         read("fridge_engine.js"), read("fridge_ui.js"),
         extra_js='\n(function(){ var el = $("#srclist"); if(el) el.innerHTML = Object.keys(FSRC).map(function(k){'
                  ' var s = FSRC[k]; return "<li><b>" + s.body + "</b> \\u2014 <a href=\\"" + s.url + "\\" target=\\"_blank\\" rel=\\"noopener\\">" + s.title + "</a></li>"; }).join(""); })();\n', cat="food")

# ---- 2. Plastic and packaging: the claim checker ----
import build_claims
add_tool("claims", "gcc-", "Packaging", "Green Claim Checker",
         inner_wrap(build_claims.BODY), build_claims.STYLE,
         read("claims_engine.js"), read("claims_ui.js"), cat="packaging")

# ---- 3. Paper and print: the PDF tool ----
import build_pdfsaver
add_tool("pdf", "pdf-", "Paper", "PDF Page Saver",
         inner_wrap(build_pdfsaver.BODY), build_pdfsaver.STYLE,
         read("pdfengine.js"), read("pdf-page-saver-ui.js"), cat="consumables")

# ---- 4. Energy: the power meter ----
import build_energy
add_tool("energy", "bpm-", "Energy", "Battery Power Meter",
         inner_wrap(build_energy.BODY), build_energy.STYLE,
         read("energy_engine.js"), read("energy_ui.js"),
         extra_js='\n(function(){ var el = $("#srclist"); if(el) el.innerHTML = Object.keys(ESRC).map(function(k){'
                  ' var s = ESRC[k]; return "<li><b>" + s.body + "</b> \\u2014 <a href=\\"" + s.url + "\\" target=\\"_blank\\" rel=\\"noopener\\">" + s.title + "</a></li>"; }).join(""); })();\n', cat="energy")

# ---- 5. Sharing: borrow instead of buy ----
import build_lendloop
add_tool("lend", "ll-", "Lending", "LendLoop", build_lendloop.BODY, build_lendloop.STYLE,
         read("lendloop_engine.js"), read("lendloop_ui.js"), cat="lending")

# ---- 6. Packaging: how to pack a thing so it survives ----
import build_pack
add_tool("pack", "pk-", "Packing", "Best Way to Pack It",
         build_pack.BODY, build_pack.STYLE, build_pack.ENGINE, build_pack.UI, cat="packaging")

# ---- 7. The writeups ----
import build_writeups
add_tool("read", "wu-", "Writeups", "Writeups", build_writeups.BODY, build_writeups.STYLE,
         "", read("writeups_ui.js"))


# ---- the five areas of SDG 12 this site covers ----
CATS = [
  ("food", "Food", "fridge",
   "Target 12.3 asks for food waste per person to be halved by 2030. Almost none of it is thrown out on "
   "purpose \u2014 it is bought, forgotten, and found too late.",
   "The tool here answers the one question that prevents it: what do I cook tonight so nothing is wasted."),
  ("packaging", "Packaging", "claims",
   "Target 12.8 asks that people have the information they need to consume responsibly. A false claim on a "
   "packet is that target failing at the point of sale \u2014 and a wrongly-labelled pack contaminates a "
   "recycling load, making more waste than no claim at all.",
   "One tool reads the words on a packet against the rules. The other works out how to pack something so it "
   "survives the journey without burying it in material."),
  ("consumables", "Consumables", "paper",
   "Paper, ink and the small things nobody counts. Target 12.2 asks for efficient use of natural resources, "
   "and printing is the rare case where the saving is pure geometry \u2014 the same document, rearranged.",
   "Drop the pages nobody reads, lay the rest out properly, and the same reading takes a fraction of the "
   "sheets. Every figure is measured from your own file."),
  ("energy", "Energy", "energy",
   "Electricity you cannot see is electricity nobody switches off. Most advice about it quotes a national "
   "average, which cannot tell you anything about your own machine.",
   "So this one measures: it times your own battery to find what your laptop really draws, shows the error "
   "on that measurement, and prices it at the rate from your own bill."),
  ("lending", "Lending", "lend",
   "Prevention sits above recycling in every waste hierarchy. The greenest drill is the one that was never "
   "built, because four flats shared one.",
   "A building-sized lending library: an account tied to your flat, everything free to borrow, and a board "
   "for asking when nobody has listed what you need."),
]

CATNAME = {c[0]: c[1] for c in CATS}

def cat_views():
    out = []
    for key, name, art, why, what in CATS:
        tools = [t for t in TOOLS if t.get("cat") == key]
        reads = [w for w in build_writeups.W if w["cat"] == key]
        tcards = "".join(
            '<button type="button" class="tcard" data-go="%s"><span class="tart">%s</span>'
            '<span class="num">Tool</span><h3>%s</h3><p>%s</p><span class="go">Open &rarr;</span></button>'
            % (t["key"], P.CARD_ART.get(CAT_TOOL_ART.get(t["key"], "fridge"), P.CARD_ART["fridge"]), t["title"], TOOL_BLURB[t["key"]])
            for t in tools)
        rcards = "".join(
            '<button type="button" class="rcard" data-go="read/%s"><span class="rnav">Writeup</span>'
            '<b>%s</b><span>%s</span></button>' % (w["key"], w["title"], w["stand"])
            for w in reads)
        out.append(
            '<section class="view" id="view-c-%s" hidden>'
            '<div class="toolbar"><button type="button" class="backlink" data-go="home">&larr; Home</button>'
            '<span class="pill mono">%s</span></div>'
            '<section class="hero cathero"><div class="hero-t">'
            '<span class="eyebrow">Category</span><h1>%s</h1><p>%s</p><p class="catwhat">%s</p>'
            '</div><div class="hero-a">%s</div></section>'
            '<p class="sectitle">Tool%s in this category</p><div class="tools">%s</div>'
            '<p class="sectitle">Reading</p><div class="reads">%s</div>'
            '</section>'
            % (key, name, name, why, what, P.CAT_ART[key],
               "s" if len(tools) != 1 else "", tcards, rcards))
    return "".join(out)

TOOL_BLURB = {
  "food":   "Type your fridge in, or photograph it. It plans meals that use it up, soonest to spoil first, "
            "and names what nothing will cook with.",
  "claims": "Paste the words off a packet. Every green claim comes back with a verdict, the rule behind it, "
            "and what it would need to be allowed.",
  "pack":   "Say what you are packing and how far it is going. Get the right amount of protection, with a "
            "size check and a step-by-step manual.",
  "pdf":    "Drop the pages nobody needs and lay the rest out so the same reading takes fewer sheets. "
            "Booklets, pairing, words-only.",
  "energy": "Measure what your laptop actually draws by timing its own battery, then price it at the rate "
            "off your own bill.",
  "lend":   "Your building already owns the thing you are about to buy. Make an account, list what sits "
            "idle, and borrow the rest \u2014 all of it free.",
}
CAT_TOOL_ART = {"food":"fridge", "claims":"claims", "pack":"claims", "pdf":"paper",
                "energy":"energy", "lend":"lend"}


LINKS = [
  ("The goal itself", "UN DESA &mdash; Goal 12 and its eleven targets",
   "The official text. 12.2 resource efficiency, 12.3 food waste, 12.5 waste prevention, 12.8 information.",
   "https://sdgs.un.org/goals/goal12"),
  ("The goal itself", "United Nations &mdash; Sustainable consumption and production",
   "The plain-language overview of what responsible consumption and production means.",
   "https://www.un.org/sustainabledevelopment/sustainable-consumption-production/"),
  ("The data", "Our World in Data &mdash; Responsible consumption and production",
   "Charts for each SDG 12 indicator, with the underlying data downloadable.",
   "https://ourworldindata.org/sdgs/responsible-consumption-production"),
  ("The data", "UNEP &mdash; Food Waste Index Report 2024",
   "Where the 1.05 billion tonnes figure on this site comes from, with its method.",
   "https://wedocs.unep.org/bitstream/handle/20.500.11822/45275/Food-Waste-Index-2024-key-messages.pdf?sequence=8"),
  ("The data", "UNEP &mdash; Goal 12",
   "The UN Environment Programme's own page on responsible consumption and production.",
   "https://sdgs.unep.org/goal-12"),
  ("The rules", "FSSAI &mdash; labelling and date marking",
   "What &ldquo;use by&rdquo; and &ldquo;best before&rdquo; legally mean on food sold in India.",
   "https://fssai.gov.in/faqs/?p=2464"),
  ("The rules", "Department of Consumer Affairs &mdash; greenwashing guidelines",
   "The CCPA 2024 guidelines on environmental claims, which the Green Claim Checker applies.",
   "https://consumeraffairs.nic.in/"),
  ("The rules", "US FTC &mdash; Green Guides",
   "The source of most of the hard numbers behind recyclable and compostable claims.",
   "https://www.ftc.gov/news-events/topics/truth-advertising/green-guides"),
  ("The rules", "European Commission &mdash; Waste Framework Directive",
   "Article 4 is the waste hierarchy: prevention, then re-use, then recycling.",
   "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-framework-directive_en"),
]

def home():
    cards = "".join(
        '<button type="button" class="tcard" data-go="c-%s">'
        '<span class="tart">%s</span><span class="num">%s</span><h3>%s</h3><p>%s</p>'
        '<span class="facts">%s</span><span class="go">Open &rarr;</span></button>'
        % (key, P.CARD_ART[art], "0%d" % (i + 1), name, why,
           "".join('<span class="fact">%s</span>' % f for f in
                   ([t["title"] for t in TOOLS if t.get("cat") == key] +
                    ["%d writeups" % len([w for w in build_writeups.W if w["cat"] == key])])))
        for i, (key, name, art, why, what) in enumerate(CATS))
    links = "".join(
        '<a class="lnk" href="%s" target="_blank" rel="noopener"><em>%s</em><b>%s</b><span>%s</span></a>'
        % (url, grp, title, desc) for grp, title, desc, url in LINKS)
    return """
  <section class="hero">
    <div class="hero-t">
      <span class="eyebrow">SDG 12 &middot; responsible consumption and production</span>
      <h1>Tools that measure, instead of telling you off.</h1>
      <p>%s</p>
      <div class="meta"><span><b>%d</b> tools</span><span><b>%d</b> writeups</span>
        <span><b>5</b> categories</span><span><b>0</b> uploads: it all runs in this tab</span></div>
      <div class="actions"><button type="button" class="btn primary" data-go="c-food">Start with food</button>
        <button type="button" class="btn" data-go="read">Read the writeups</button></div>
    </div>
    <div class="hero-a">%s</div>
  </section>

  <p class="sectitle">What this site is</p>
  <div class="about">
    <p><b>Five everyday places where things get wasted</b>, and a working tool for each one. Nothing here is a
    quiz, a pledge or a carbon badge. Each tool takes something you already have &mdash; your fridge, a packet,
    a PDF, your laptop battery, your building &mdash; measures it, and tells you what it found.</p>
    <p><b>Every number is measured, calculated or sourced</b>, and anything that would have to be modelled is
    left out and named. Three figures you would expect to see here are missing on purpose, each with its
    reason printed on the tool itself.</p>
    <p><b>Nothing is uploaded.</b> Your file, your fridge list and your bill stay in this browser tab. The only
    things that ever leave are a photo you explicitly hand to the photo reader, and a sentence you ask it to
    interpret.</p>
  </div>

  <p class="sectitle">What SDG 12 actually asks for</p>
  <div class="about">
    <p><b>Goal 12 is about consumption and production</b> &mdash; the quiet goal, with no flag and no famous
    number. Its targets are specific, and four of them shaped this site.</p>
    <p><b>12.2</b> use natural resources efficiently. <b>12.3</b> halve food waste per person by 2030.
    <b>12.5</b> substantially reduce waste through prevention, reduction, recycling and re-use.
    <b>12.8</b> make sure people everywhere have the information they need to live sustainably.</p>
    <p><b>12.8 is the one most often skipped</b>, and it is the one a website can actually do something about.
    A false claim on a packet, a date people misread, a number nobody can check: those are information
    failures, and they cause real waste. Most of this site is 12.8 in practice.</p>
  </div>

  <p class="sectitle">The five categories</p>
  <div class="tools">%s</div>

  <p class="sectitle">How every tool behaves</p>
  <div class="principles">
    <div class="prin blue"><b>Measured, not assumed</b><span>Every figure comes from your own file, packet, battery, bill or building &mdash; never a national average.</span></div>
    <div class="prin"><b>Sourced, or labelled</b><span>Each claim links to the rule or study behind it. Anything unsourced is marked as unsourced.</span></div>
    <div class="prin"><b>The error is shown</b><span>Where there is measurement slop, you see it &mdash; and a difference inside it is reported as too close to call.</span></div>
    <div class="prin ai"><b>AI never decides</b><span>It reads a photo or drafts wording. Code makes every judgement, and checks what the AI wrote.</span></div>
  </div>

  <p class="sectitle">What we refuse to print</p>
  <div class="card refuse">
    <p>Three numbers you would expect to find here, and the reason each one is missing. Leaving them out is the
    clearest difference between this and a poster.</p>
    <div class="grid3">
      <div class="kv"><b>Carbon saved per borrow</b><span>Needs the emissions of that exact model, how long it
        would have lasted, and whether you would really have bought one. We know none of the three.</span></div>
      <div class="kv"><b>Trees saved per sheet</b><span>Depends on species, age, yield and recycled content.
        Those four choices move the answer by more than double, so we report sheets and grams instead.</span></div>
      <div class="kv"><b>&ldquo;Standby is 10%% of your bill&rdquo;</b><span>The studies behind it range from
        roughly 7%% to 13%%, in different countries and decades. We measure your own laptop instead.</span></div>
    </div>
  </div>

  <p class="sectitle">Start here</p>
  <div class="reads">%s</div>

  <p class="sectitle">Where to read more</p>
  <p class="hint" style="max-width:66ch">These are the sources this site is built on, not a reading list we
  assembled afterwards. Every figure quoted anywhere in these tools traces back to one of them, or is marked
  as something we could not source.</p>
  <div class="links">%s</div>
""" % (P.TAGLINE, len([t for t in TOOLS if t.get("cat")]), len(build_writeups.W),
       P.HERO_ART, cards,
       "".join('<button type="button" class="rcard" data-go="read/%s"><span class="rnav">Method</span>'
               '<b>%s</b><span>%s</span></button>' % (w["key"], w["title"], w["stand"])
               for w in build_writeups.W if w["cat"] == "all"),
       links)

LOGO = ('<svg class="logo" viewBox="0 0 24 24" fill="none" aria-hidden="true">'
        '<rect x="1.5" y="1.5" width="21" height="21" rx="5" stroke="#3585D8" stroke-width="2"/>'
        '<path d="M7 12.4l3.4 3.4L17 9.2" stroke="#FF8A00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
        '</svg>')

def router_js():
    return """
(function(){
  var KEYS = %s;
  function show(raw){
    var key = String(raw || "").split("/")[0];
    if(KEYS.indexOf(key) < 0) key = "home";
    document.querySelectorAll("section.view").forEach(function(s){ s.hidden = s.id !== "view-" + key; });
    var mark = CAT_OF[key] || key;   // a tool lights up the category it belongs to
    document.querySelectorAll(".navtools button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-go") === mark); });
    document.title = key === "home" ? "%s" : (TOOL_TITLES[key] + " \\u00b7 %s");
    window.scrollTo({top:0, behavior:"instant"});
  }
  var TOOL_TITLES = %s;
  var CAT_OF = %s;
  function go(key){
    if(key === "home"){ if(location.hash) location.hash = ""; else show("home"); return; }
    location.hash = key;
  }
  document.addEventListener("click", function(e){
    var t = e.target.closest("[data-go]");
    if(t){ e.preventDefault(); go(t.getAttribute("data-go")); }
  });
  window.addEventListener("hashchange", function(){ show((location.hash || "").replace(/^#/, "") || "home"); });
  show((location.hash || "").replace(/^#/, "") || "home");
})();
""" % (repr(["home"] + [t["key"] for t in TOOLS] + ["c-" + c[0] for c in CATS]).replace("'", '"'),
       P.NAME, P.NAME,
       repr(dict([(t["key"], t["title"]) for t in TOOLS] +
                 [("c-" + c[0], c[1]) for c in CATS])).replace("'", '"'),
       repr({t["key"]: "c-" + t["cat"] for t in TOOLS if t.get("cat")}).replace("'", '"'))



def build(frag_path, standalone_path, local=False):
    LIB = "lib/pdf-lib.min.js" if local else "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"
    PJS = "lib/pdf.min.js" if local else "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"
    WKR = "lib/pdf.worker.min.js" if local else "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
    nav = "".join('<button type="button" data-go="c-%s">%s<span>%s</span></button>'
                  % (c[0], P.NAV_ICON[c[0]], c[1]) for c in CATS)
    nav += '<button type="button" data-go="read">%s<span>Writeups</span></button>' % P.NAV_ICON["read"]
    views = "".join(
        '<section class="view tool" id="view-%s" hidden><div class="wrap-in">'
        '<div class="toolbar"><button type="button" class="backlink" data-go="%s">&larr; %s</button>'
        '<span class="pill mono">%s</span></div>'
        '<div id="tool-%s">%s</div></div></section>'
        % (t["key"], ("c-" + t["cat"]) if t.get("cat") else "home",
           CATNAME.get(t.get("cat"), "Home"), t["nav"], t["key"], t["body"])
        for t in TOOLS)
    views += cat_views()
    css = P.BASE_CSS + "\n" + "\n".join("/* ---- %s ---- */\n%s" % (t["key"], t["css"]) for t in TOOLS)
    router = router_js()
    frag = (
        '<meta charset="utf-8">\n'
        '<title>' + P.NAME + '</title>\n'
        '<meta name="claude:viewport-fit-sides" content="cover">\n'
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">\n'
        '<style>' + css + '</style>\n'
        '<div class="topbar"><div class="topbar-in">'
        '<button type="button" class="brand" data-go="home">' + LOGO + '<b>' + P.NAME + '<span class="dot">.</span></b></button>'
        '<nav class="navtools">' + nav + '</nav>'
        '</div></div>\n'
        '<div class="wrap">\n'
        '<section class="view" id="view-home">' + home() + '</section>\n'
        + views +
        '\n<footer class="site">Built for DAIS HackEd 2026 &middot; SDG 12. Every tool states what it cannot know.</footer>\n'
        '</div>\n'
        '<script src="' + LIB + '"></script>\n'
        '<script src="' + PJS + '"></script>\n'
        '<script>try{ if(window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = "' + WKR + '"; }catch(e){}</script>\n'
        '<script>' + router + '</script>\n'
        '<script>' + read("ai_bridge.js") + '</script>\n'
        + "".join('<script>\n%s</script>\n' % t["js"] for t in TOOLS)
    )
    io.open(frag_path, "w", encoding="utf-8").write(frag)
    full = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>html{color-scheme:dark}img{max-width:100%}[hidden]{display:none!important}</style>'
            '</head><body style="margin:0">' + frag + '</body></html>')
    io.open(standalone_path, "w", encoding="utf-8").write(full)
    return len(frag)

if __name__ == "__main__":
    print("built", build(sys.argv[1], sys.argv[2], "--local" in sys.argv), "bytes ->", sys.argv[1])
