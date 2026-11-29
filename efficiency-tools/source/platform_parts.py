# -*- coding: utf-8 -*-
NAME = "Efficiency Tools"
TAGLINE = ("Five tools and five writeups for SDG 12. Each tool measures something you already have \u2014 your fridge, your file, your battery, your building \u2014 and each one states plainly what it cannot know.")

HERO_ART = """<svg viewBox="0 0 420 300" fill="none" aria-hidden="true" class="heroart">
  <defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#3585D8" stop-opacity=".30"/>
    <stop offset="1" stop-color="#FF8A00" stop-opacity=".12"/></linearGradient></defs>
  <rect x="10" y="10" width="400" height="280" rx="18" fill="url(#hg)" opacity=".5"/>
  <!-- the fridge -->
  <rect x="34" y="42" width="92" height="124" rx="10" fill="#0B0D10" stroke="#1E2228" stroke-width="2"/>
  <path d="M34 98h92" stroke="#1E2228" stroke-width="2"/>
  <circle cx="117" cy="86" r="3" fill="#8A94A6"/><circle cx="117" cy="112" r="3" fill="#8A94A6"/>
  <rect x="46" y="56" width="26" height="18" rx="3" fill="rgba(53,133,216,.18)" stroke="#3585D8" stroke-width="1.4"/>
  <circle cx="94" cy="65" r="9" fill="none" stroke="#3585D8" stroke-width="1.4"/>
  <rect x="46" y="112" width="40" height="22" rx="3" fill="none" stroke="#FF8A00" stroke-width="1.4"/>
  <rect x="94" y="116" width="22" height="18" rx="3" fill="none" stroke="#3585D8" stroke-width="1.4"/>
  <!-- the packet -->
  <rect x="152" y="36" width="64" height="86" rx="9" fill="#0B0D10" stroke="#1E2228" stroke-width="2"/>
  <path d="M166 58h36M166 72h24M166 86h32" stroke="#8A94A6" stroke-width="3" stroke-linecap="round"/>
  <path d="M166 72h24" stroke="#FF8A00" stroke-width="3" stroke-linecap="round"/>
  <!-- the stack of paper -->
  <g stroke="#1E2228" stroke-width="2" fill="#0B0D10">
    <rect x="150" y="162" width="56" height="76" rx="6"/>
    <rect x="160" y="152" width="56" height="76" rx="6"/></g>
  <path d="M172 174h32M172 186h32M172 198h20" stroke="#8A94A6" stroke-width="2.4" stroke-linecap="round"/>
  <!-- the battery -->
  <rect x="244" y="46" width="118" height="54" rx="10" fill="#0B0D10" stroke="#1E2228" stroke-width="2"/>
  <rect x="254" y="56" width="62" height="34" rx="5" fill="rgba(53,133,216,.22)" stroke="#3585D8" stroke-width="1.5"/>
  <path d="M368 62v22" stroke="#1E2228" stroke-width="6" stroke-linecap="round"/>
  <path d="M286 58l-9 15h11l-6 13 15-17h-11l6-11Z" fill="#FF8A00"/>
  <!-- the two buildings, lending -->
  <rect x="244" y="132" width="52" height="106" rx="7" fill="#0B0D10" stroke="#1E2228" stroke-width="2"/>
  <rect x="316" y="118" width="52" height="120" rx="7" fill="#0B0D10" stroke="#1E2228" stroke-width="2"/>
  <g fill="rgba(53,133,216,.18)" stroke="#3585D8" stroke-width="1.2">
    <rect x="254" y="146" width="14" height="11" rx="2"/><rect x="274" y="146" width="14" height="11" rx="2"/>
    <rect x="254" y="168" width="14" height="11" rx="2"/><rect x="274" y="168" width="14" height="11" rx="2"/>
    <rect x="254" y="190" width="14" height="11" rx="2"/><rect x="274" y="190" width="14" height="11" rx="2"/>
    <rect x="326" y="132" width="14" height="11" rx="2"/><rect x="346" y="132" width="14" height="11" rx="2"/>
    <rect x="326" y="154" width="14" height="11" rx="2"/><rect x="346" y="154" width="14" height="11" rx="2"/>
    <rect x="326" y="176" width="14" height="11" rx="2"/><rect x="346" y="176" width="14" height="11" rx="2"/></g>
  <path d="M298 180h16" stroke="#FF8A00" stroke-width="2.2" stroke-dasharray="4 4"/>
  <!-- the measuring line through everything -->
  <path d="M24 262h372" stroke="#1E2228" stroke-width="2"/>
  <g stroke="#3585D8" stroke-width="3" stroke-linecap="round">
    <path d="M58 262v-12"/><path d="M118 262v-20"/><path d="M184 262v-9"/>
    <path d="M250 262v-24"/><path d="M316 262v-15"/><path d="M382 262v-28"/></g>
  <circle cx="382" cy="234" r="4.5" fill="#FF8A00"/>
</svg>"""

def _art(paths, accent="#3585D8"):
    return ('<svg viewBox="0 0 48 48" fill="none" stroke="%s" stroke-width="2" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % (accent, paths))

CARD_ART = {
  "fridge": _art('<rect x="12" y="6" width="24" height="36" rx="4"/><path d="M12 22h24"/>'
                 '<path d="M30 14v4M30 28v4"/>'),
  "claims": _art('<rect x="10" y="7" width="20" height="30" rx="3"/><path d="M15 16h10M15 22h7"/>'
                 '<circle cx="33" cy="31" r="8"/><path d="M39 37l4 4"/>', "#FF8A00"),
  "paper":  _art('<rect x="9" y="8" width="18" height="26" rx="3"/><rect x="21" y="14" width="18" height="26" rx="3"/>'
                 '<path d="M26 22h8M26 28h8"/>'),
  "energy": _art('<rect x="6" y="16" width="30" height="16" rx="4"/><path d="M40 21v6"/>'
                 '<path d="M20 19l-4 7h5l-3 6 7-8h-5l3-5Z" fill="#FF8A00" stroke="none"/>', "#3585D8"),
  "lend":   _art('<rect x="6" y="12" width="15" height="28" rx="3"/><rect x="27" y="8" width="15" height="32" rx="3"/>'
                 '<path d="M21 22h6M27 30h-6"/>'),
}

def _scene(inner):
    return ('<svg viewBox="0 0 300 170" fill="none" aria-hidden="true" class="catart">'
            '<rect x="2" y="2" width="296" height="166" rx="14" fill="#0B0D10" stroke="#1E2228" stroke-width="2"/>'
            + inner + '</svg>')

CAT_ART = {
 "food": _scene(
   '<rect x="26" y="26" width="82" height="118" rx="9" stroke="#1E2228" stroke-width="2"/>'
   '<path d="M26 82h82" stroke="#1E2228" stroke-width="2"/>'
   '<circle cx="99" cy="70" r="3" fill="#8A94A6"/><circle cx="99" cy="96" r="3" fill="#8A94A6"/>'
   '<rect x="38" y="40" width="24" height="16" rx="3" fill="rgba(53,133,216,.2)" stroke="#3585D8" stroke-width="1.3"/>'
   '<circle cx="86" cy="48" r="8" stroke="#3585D8" stroke-width="1.3"/>'
   '<rect x="38" y="96" width="34" height="20" rx="3" stroke="#FF8A00" stroke-width="1.3"/>'
   '<path d="M136 44h130M136 72h110M136 100h130M136 128h80" stroke="#1E2228" stroke-width="2"/>'
   '<rect x="136" y="36" width="54" height="16" rx="4" fill="rgba(78,208,138,.15)" stroke="#4ED08A" stroke-width="1.3"/>'
   '<rect x="136" y="64" width="86" height="16" rx="4" fill="rgba(255,180,84,.14)" stroke="#FFB454" stroke-width="1.3"/>'
   '<rect x="136" y="92" width="38" height="16" rx="4" fill="rgba(255,107,107,.14)" stroke="#FF6B6B" stroke-width="1.3"/>'),
 "packaging": _scene(
   '<rect x="28" y="34" width="72" height="100" rx="9" stroke="#1E2228" stroke-width="2"/>'
   '<path d="M44 58h40M44 76h26M44 94h34" stroke="#8A94A6" stroke-width="3" stroke-linecap="round"/>'
   '<path d="M44 76h26" stroke="#FF6B6B" stroke-width="3" stroke-linecap="round"/>'
   '<circle cx="176" cy="78" r="32" stroke="#3585D8" stroke-width="2.4"/>'
   '<path d="M199 101l20 20" stroke="#3585D8" stroke-width="3.4" stroke-linecap="round"/>'
   '<path d="M165 78l8 8 15-17" stroke="#FF8A00" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
   '<path d="M240 44l26 14v34l-26 14-26-14V58l26-14Z" stroke="#1E2228" stroke-width="2"/>'
   '<path d="M214 58l26 14 26-14M240 72v34" stroke="#1E2228" stroke-width="2"/>'),
 "consumables": _scene(
   '<g stroke="#1E2228" stroke-width="2">'
   '<rect x="26" y="44" width="60" height="82" rx="6"/><rect x="40" y="34" width="60" height="82" rx="6"/></g>'
   '<path d="M54 52h32M54 66h32M54 80h20" stroke="#8A94A6" stroke-width="2.6" stroke-linecap="round"/>'
   '<path d="M118 84h34" stroke="#FF8A00" stroke-width="2.6"/>'
   '<path d="M144 76l10 8-10 8" stroke="#FF8A00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
   '<rect x="168" y="38" width="106" height="92" rx="7" stroke="#3585D8" stroke-width="2"/>'
   '<path d="M221 38v92" stroke="#3585D8" stroke-width="1.5" stroke-dasharray="5 4"/>'
   '<path d="M180 56h28M180 70h28M180 84h18M234 56h28M234 70h28M234 84h18"'
   ' stroke="#8A94A6" stroke-width="2.3" stroke-linecap="round"/>'),
 "energy": _scene(
   '<rect x="26" y="52" width="104" height="56" rx="9" stroke="#1E2228" stroke-width="2"/>'
   '<rect x="38" y="64" width="62" height="32" rx="5" fill="rgba(53,133,216,.18)" stroke="#3585D8" stroke-width="1.5"/>'
   '<path d="M138 68v24" stroke="#1E2228" stroke-width="6" stroke-linecap="round"/>'
   '<path d="M70 66l-10 16h12l-7 14 17-19H70l6-11Z" fill="#FF8A00"/>'
   '<path d="M166 126V92M192 126V72M218 126V104M244 126V60M270 126V86"'
   ' stroke="#3585D8" stroke-width="10" stroke-linecap="round"/>'
   '<path d="M158 126h120" stroke="#1E2228" stroke-width="2"/>'
   '<path d="M158 80h120" stroke="#FF8A00" stroke-width="1.6" stroke-dasharray="4 5"/>'),
 "lending": _scene(
   '<rect x="26" y="34" width="72" height="100" rx="8" stroke="#1E2228" stroke-width="2"/>'
   '<rect x="202" y="26" width="72" height="108" rx="8" stroke="#1E2228" stroke-width="2"/>'
   '<g fill="rgba(53,133,216,.18)" stroke="#3585D8" stroke-width="1.2">'
   '<rect x="38" y="48" width="20" height="14" rx="3"/><rect x="66" y="48" width="20" height="14" rx="3"/>'
   '<rect x="38" y="74" width="20" height="14" rx="3"/><rect x="66" y="74" width="20" height="14" rx="3"/>'
   '<rect x="38" y="100" width="20" height="14" rx="3"/><rect x="66" y="100" width="20" height="14" rx="3"/>'
   '<rect x="214" y="40" width="20" height="14" rx="3"/><rect x="242" y="40" width="20" height="14" rx="3"/>'
   '<rect x="214" y="66" width="20" height="14" rx="3"/><rect x="242" y="66" width="20" height="14" rx="3"/>'
   '<rect x="214" y="92" width="20" height="14" rx="3"/><rect x="242" y="92" width="20" height="14" rx="3"/></g>'
   '<path d="M106 68h88" stroke="#FF8A00" stroke-width="2.4" stroke-dasharray="5 5"/>'
   '<path d="M194 100h-88" stroke="#4ED08A" stroke-width="2.4" stroke-dasharray="5 5"/>'
   '<path d="M186 62l10 6-10 6" stroke="#FF8A00" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
   '<path d="M114 94l-10 6 10 6" stroke="#4ED08A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
}

def _ni(paths):
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="nvi">%s</svg>' % paths)
NAV_ICON = {
  "food": _ni('<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M6 11h12M15 7v2M15 15v2"/>'),
  "packaging": _ni('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'),
  "consumables": _ni('<rect x="4" y="4" width="10" height="14" rx="2"/><rect x="10" y="7" width="10" height="14" rx="2"/>'),
  "energy": _ni('<rect x="2" y="8" width="16" height="9" rx="2.5"/><path d="M21 11v3"/><path d="M10 10l-2.2 3.4H10L9 17l3.2-4H10l.8-3Z" fill="currentColor" stroke="none"/>'),
  "lending": _ni('<rect x="3" y="6" width="7" height="15" rx="1.8"/><rect x="14" y="3" width="7" height="18" rx="1.8"/><path d="M10 11h4M14 16h-4"/>'),
  "read": _ni('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5a2.5 2.5 0 0 0 2.5-2.5v-13Z"/>'),
}

BASE_CSS = """
:root{
  --black:#000000; --white:#FFFFFF; --blue:#3585D8; --orange:#FF8A00;
  --bg:#000000; --surface:#0B0D10; --surface-2:#121519; --text:#FFFFFF;
  --muted:#8A94A6; --line:#1E2228;
  --accent:#3585D8; --accent-ink:#FFFFFF; --accent-soft:rgba(53,133,216,.14);
  --ai:#FF8A00; --ai-soft:rgba(255,138,0,.13);
  --warn:#FFB454; --warn-bg:rgba(255,138,0,.11);
  --bad:#FF6B6B;  --bad-bg:rgba(255,107,107,.10);
  --ok:#4ED08A;   --ok-bg:rgba(78,208,138,.10);
  --info:#9AA7B8; --info-bg:rgba(255,255,255,.05);
  --focus:#3585D8;
  --mono:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;
  --sans:"Inter",system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  color-scheme:dark;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.55 var(--sans);-webkit-font-smoothing:antialiased}
h1,h2,h3{letter-spacing:-.015em;font-weight:650}
code,kbd,.mono{font-family:var(--mono)}
a{color:var(--accent)}
::selection{background:rgba(53,133,216,.35)}

/* ---------- shell ---------- */
.topbar{position:sticky;top:0;z-index:20;background:rgba(0,0,0,.86);backdrop-filter:blur(8px);
  border-bottom:1px solid var(--line);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.topbar-in{max-width:1120px;margin:0 auto;display:flex;align-items:center;gap:14px;height:52px}
.brand{display:flex;align-items:center;gap:9px;background:none;border:0;padding:0;cursor:pointer;color:var(--text);font:inherit}
.brand .logo{width:20px;height:20px;flex:none}
.brand b{font-weight:700;letter-spacing:-.02em;font-size:1.02rem}
.brand .dot{color:var(--orange)}
.navtools{display:flex;gap:2px;margin-left:auto;overflow-x:auto;scrollbar-width:none}
.navtools::-webkit-scrollbar{display:none}
.navtools button{appearance:none;background:none;border:0;color:var(--muted);font:500 .86rem/1 var(--sans);
  padding:7px 10px;border-radius:7px;cursor:pointer;white-space:nowrap;
  display:inline-flex;align-items:center;gap:6px}
.nvi{width:15px;height:15px;flex:none;opacity:.85}
@media (max-width:700px){.navtools button span{display:none}.navtools button{padding:7px 8px}.nvi{width:18px;height:18px}}
.navtools button:hover{color:var(--text);background:rgba(255,255,255,.05)}
.navtools button.on{color:var(--white);background:var(--accent-soft);box-shadow:inset 0 0 0 1px rgba(53,133,216,.45)}
.navtools button:focus-visible,.brand:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.wrap{max-width:1120px;margin:0 auto;padding-block:22px 48px;
  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.tool .wrap-in{max-width:1040px}
footer.site{border-top:1px solid var(--line);color:var(--muted);font-size:.84rem;margin-top:34px;padding:16px 0 0}



/* every tool's tab strip scrolls rather than widening the page on a phone */
nav.tabs{overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
nav.tabs::-webkit-scrollbar{display:none}
nav.tabs button{white-space:nowrap;flex:0 0 auto}

/* the battery meter is two parallel jobs — measuring, and pricing — so give it two columns */
@media (min-width:1000px){
  #bpm-tab-meter{column-count:2;column-gap:12px}
  #bpm-tab-meter > .card{break-inside:avoid;page-break-inside:avoid;margin:0 0 12px}
  #bpm-tab-meter > .card + .card{margin-top:0}
}


/* ---------- the optional readers (your own key, and on-device OCR) ---------- */
.aikey{border:1px dashed var(--line);border-radius:10px;padding:8px 12px;margin:10px 0;background:var(--bg)}
.aikey summary{font-weight:600;font-size:.9rem;color:var(--muted);cursor:pointer}
.aikey[open] summary{color:var(--text);margin-bottom:6px}
.aistate{font:500 .74rem/1 var(--mono);color:var(--muted)}
.aistate.ok{color:var(--ok)}
.keystate{border-radius:10px;padding:9px 12px;margin:8px 0;font-size:.93rem;border:1px solid var(--line)}
.keystate.checking{color:var(--muted)}
.keystate.ok{background:var(--ok-bg);border-color:var(--ok);color:var(--ok)}
.keystate.bad{background:var(--warn-bg);border-color:var(--warn);color:var(--warn)}
.undo{appearance:none;font:inherit;font-size:.82rem;border:1px solid var(--accent);background:var(--accent-soft);
  color:var(--accent);border-radius:999px;padding:2px 9px;cursor:pointer;margin:2px}
.reader-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
.reader-row select{width:auto;min-width:190px}
.reader-row label{font-size:.86rem;color:var(--muted)}
.ocrbar{height:6px;border-radius:99px;background:var(--line);overflow:hidden;margin:6px 0}
.ocrbar i{display:block;height:100%;background:var(--accent);width:0;transition:width .15s linear}

/* ---------- categories ---------- */
.catart{width:100%;height:auto;display:block;border-radius:12px}
.cathero{border-bottom:1px solid var(--line);padding-top:10px}
.cathero h1{font-size:clamp(1.8rem,4.4vw,2.6rem);margin:10px 0 12px}
.cathero p{color:var(--muted);max-width:60ch;margin:0 0 10px}
.catwhat{color:var(--text)!important;border-left:3px solid var(--accent);padding-left:13px}
.links{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}
.lnk{display:flex;flex-direction:column;gap:3px;border:1px solid var(--line);border-radius:11px;
  padding:12px 14px;background:var(--surface);text-decoration:none;color:var(--text);transition:border-color .12s,background .12s}
.lnk:hover{border-color:var(--accent);background:var(--surface-2)}
.lnk b{font-size:.95rem}
.lnk span{color:var(--muted);font-size:.85rem}
.lnk em{font-style:normal;font:500 .7rem/1 var(--mono);color:var(--accent);letter-spacing:.05em;text-transform:uppercase}
.about{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;margin-top:8px}
.about p{color:var(--muted);max-width:60ch}
.about b{color:var(--text)}

/* ---------- home, rebuilt ---------- */
.hero{display:flex;gap:40px;align-items:center;flex-wrap:wrap}
.hero-t{flex:1 1 380px;min-width:0}
.hero-a{flex:0 1 420px;min-width:0}
.heroart{width:100%;height:auto;display:block}
.hero .actions{margin-top:20px}
.tcard .tart{display:block;width:34px;height:34px;margin-bottom:2px}
.tcard .tart svg{width:100%;height:100%}
.reads{display:grid;grid-template-columns:repeat(auto-fit,minmax(304px,1fr));gap:12px}
.rcard{appearance:none;text-align:left;font:inherit;color:var(--text);cursor:pointer;
  background:var(--surface);border:1px solid var(--line);border-left:3px solid var(--orange);
  border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;transition:border-color .12s,background .12s}
.rcard:hover{background:var(--surface-2);border-color:rgba(255,138,0,.6);border-left-color:var(--orange)}
.rcard:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.rcard .rnav{font:500 .7rem/1 var(--mono);color:var(--orange);letter-spacing:.07em;text-transform:uppercase}
.rcard b{font-size:.98rem;line-height:1.25}
.rcard span:last-child{color:var(--muted);font-size:.86rem}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:18px;margin-top:12px}
.kv{border-top:2px solid var(--line);padding-top:12px}
.kv b{display:block;font-size:.97rem;margin-bottom:5px}
.kv span{color:var(--muted);font-size:.89rem}
.refuse{margin-top:4px}
.refuse>p{max-width:70ch;color:var(--muted)}
@media (max-width:760px){ .hero{gap:18px} .hero-a{order:-1;flex:1 1 100%;max-width:420px} }

/* ---------- home ---------- */
.hero{padding:34px 0 28px;border-bottom:1px solid var(--line)}
.eyebrow{font:500 .76rem/1 var(--mono);color:var(--orange);letter-spacing:.08em;text-transform:uppercase}
.hero h1{font-size:clamp(2rem,5.2vw,3.1rem);margin:14px 0 10px;line-height:1.05;max-width:16ch}
.hero p{color:var(--muted);max-width:60ch;font-size:1.02rem;margin:0}
.hero .meta{display:flex;gap:18px;flex-wrap:wrap;margin-top:22px;font:500 .8rem/1 var(--mono);color:var(--muted)}
.hero .meta b{color:var(--white);font-weight:500}
.tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(304px,1fr));gap:12px;margin:26px 0 0}
.tcard{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:18px 18px 16px;
  text-align:left;cursor:pointer;color:var(--text);font:inherit;transition:border-color .12s,background .12s;display:flex;flex-direction:column;gap:8px}
.tcard:hover{border-color:rgba(53,133,216,.55);background:var(--surface-2)}
.tcard:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.tcard .num{font:500 .74rem/1 var(--mono);color:var(--muted)}
.tcard h3{margin:0;font-size:1.08rem}
.tcard p{margin:0;color:var(--muted);font-size:.9rem;flex:1}
.tcard .facts{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.tcard .fact{font:500 .7rem/1 var(--mono);color:var(--muted);border:1px solid var(--line);border-radius:5px;padding:4px 7px}
.tcard .go{color:var(--accent);font-weight:600;font-size:.86rem;display:flex;align-items:center;gap:6px}
.tcard.soon{opacity:.6;cursor:default}
.tcard.soon:hover{border-color:var(--line);background:var(--surface)}
.tcard.soon .go{color:var(--muted)}
.principles{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px;margin-top:14px}
.prin{border-left:2px solid var(--line);padding:2px 0 2px 12px}
.prin b{display:block;font-size:.92rem;margin-bottom:3px}
.prin.ai{border-left-color:var(--orange)}
.prin.blue{border-left-color:var(--accent)}
.prin span{color:var(--muted);font-size:.87rem}
.sectitle{font:500 .76rem/1 var(--mono);color:var(--muted);letter-spacing:.08em;text-transform:uppercase;margin:34px 0 12px}

/* ---------- tool page chrome ---------- */
.tool header h1{font-size:1.5rem;margin:0 0 6px}
.toolbar{display:flex;align-items:center;gap:10px;margin:0 0 14px;flex-wrap:wrap}
.backlink{appearance:none;background:none;border:1px solid var(--line);color:var(--muted);border-radius:7px;
  font:500 .82rem/1 var(--sans);padding:7px 10px;cursor:pointer}
.backlink:hover{color:var(--text);border-color:var(--accent)}
.pill{font:500 .72rem/1 var(--mono);border:1px solid var(--line);background:var(--surface);color:var(--muted);
  border-radius:999px;padding:5px 9px}
.pill.ai{border-color:rgba(255,138,0,.5);color:var(--orange);background:var(--ai-soft)}
.aibox,#gcc-photo-row{border-color:rgba(255,138,0,.4)!important}
.btn.ai,#gcc-ai-rw{border-color:rgba(255,138,0,.55);color:var(--orange)}
.btn.ai:hover,#gcc-ai-rw:hover{background:var(--ai-soft)}
"""

# the food tool, written in the same shape as the others
FOOD_BODY = """
  <header>
    <h1>Fridge Planner</h1>
    <p class="sub">Type what is actually in your fridge, or photograph it, and get meals that use it up &mdash; soonest to spoil first. The planner is the team's Python app, ported to run here.</p>
    <div class="pill-row">
      <span class="pill">Same rules as the Python app</span>
      <span class="pill"><span id="recipe-count">0</span> dishes &middot; <span id="cuisine-count">0</span> cuisines</span>
      <span class="pill ai">AI reads the photo, never the plan</span>
    </div>
  </header>

  <nav class="tabs" role="tablist">
    <button data-tab="fridge" class="on" role="tab" aria-selected="true">Plan meals</button>
    <button data-tab="how" role="tab" aria-selected="false">How it works</button>
  </nav>

  <section class="tab" id="tab-fridge">
    <div class="card">
      <div class="cardhead"><h2>1. What is in the fridge</h2><span class="hint" id="item-count"></span></div>
      <textarea id="fridge-text" style="min-height:84px" placeholder="tomato, 2 onions, 500g rice, curd, a dozen eggs, palak&#10;Hindi names work too: aloo, pyaz, tamatar, anda, doodh"></textarea>
      <div class="actions">
        <button type="button" class="btn primary" id="add">Add to the list</button>
        <button type="button" class="btn sm" id="sample">Fill an example fridge</button>
        <button type="button" class="btn sm" id="clear-fridge">Empty the list</button>
      </div>
      <p class="hint" id="add-note"></p>
      <div id="photo-row" class="aibox">
        <label class="f" for="photo"><b>Or just add a photo of the fridge.</b> Choose one, or drag it in,
        and the food in it is read and added to the list below for you to check. It never chooses a meal
        &mdash; the planner itself is fixed rules.</label>
        <input type="file" id="photo" accept="image/*" capture="environment" multiple>
        <p class="hint" id="ai-state"><b>Photo reading:</b> checking whether an AI helper is available&hellip;</p>
        <div class="shots" id="shots" hidden></div>
        <p class="hint" id="photo-note"></p>
        <div id="ai-panel"></div>
        <p class="hint">Up to four photos at a time &mdash; one per shelf works better than one of the whole fridge.
        Anything the AI is unsure about is named and left out, so you can add it yourself if it really is there.</p>
      </div>
      <div id="items" style="margin-top:12px"></div>
      <p class="hint">Put a number in <b>days left</b> for anything about to go off. The planner cooks those first &mdash; that is the whole point of it.</p>
    </div>

    <div class="card">
      <h2 style="margin-top:0">2. Who is eating</h2>
      <div class="grid2">
        <div><label class="f" for="household">How many people</label><input type="number" id="household" value="2" min="1" max="20" step="1"></div>
        <div><label class="f" for="appetite">Appetite</label>
          <select id="appetite"><option value="small">Small</option><option value="average" selected>Average</option><option value="large">Large</option></select></div>
        <div><label class="f" for="meals">Meals a day</label>
          <select id="meals"><option value="1">1 &mdash; dinner</option><option value="2">2 &mdash; lunch and dinner</option><option value="3" selected>3 &mdash; all three</option></select></div>
        <div><label class="f" for="diet">Diet</label>
          <select id="diet">
            <option value="">No restrictions</option>
            <option value="vegetarian">Vegetarian</option>
            <option value="eggetarian">Vegetarian, eggs fine</option>
            <option value="vegan">Vegan</option>
            <option value="pescatarian">Pescatarian</option>
            <option value="non-vegetarian">Non-vegetarian</option>
            <option value="custom:onion-garlic">No onion or garlic</option>
            <option value="custom:dairy">No dairy</option>
            <option value="custom:beef,pork">No beef or pork</option>
          </select></div>
        <div><label class="f" for="days">Days to plan</label><input type="number" id="days" value="3" min="1" max="7" step="1"></div>
        <div><label class="f" for="avoid">Anything to leave out</label><input type="text" id="avoid" placeholder="e.g. mushroom, okra"></div>
      </div>
      <label class="f" style="margin-top:12px">What do you feel like?</label>
      <div class="chiprow" id="cuisines"></div>
      <div class="actions"><button type="button" class="btn primary" id="plan-btn">Plan my meals</button></div>
      <p class="hint" id="plan-note"></p>
    </div>

    <div class="card" id="plan-out" hidden></div>
  </section>

  <section class="tab" id="tab-how" hidden>
    <div class="card">
      <h2 style="margin-top:0">How it works</h2>
      <p>It reads your list, works out which of its <b id="recipe-count-2">0</b> dishes can be cooked <i>entirely</i> from what you have, then fills each meal slot with whichever dish uses up the most that is not already spoken for &mdash; weighted by how soon things expire.</p>
      <h3>The rules it follows</h3>
      <ul class="list">
        <li><b>It only suggests what it can actually cook.</b> Every ingredient has to be in your list, apart from cupboard staples like salt, oil, soy sauce and garlic. If nothing fits a slot, the slot stays empty rather than inventing something.</li>
        <li><b>Soonest to spoil goes first.</b> A days-left number raises that item's weight, so dishes using it get picked earlier.</li>
        <li><b>No dish twice</b>, and it avoids two of the same kind of food back to back.</li>
        <li><b>Your diet is a hard limit</b>, not a preference. It also reads dish <i>names</i>, so an omelette is caught as containing egg even though the recipe lists onion and tomato.</li>
        <li><b>Cuisine is a filter, not a hint.</b> Pick some and it will only use those, and it tells you how many dishes that decision cost you.</li>
        <li><b>It knows <span id="syn-count">0</span> other names for things</b> &mdash; aloo is potato, dahi is curd, brinjal is eggplant, courgette is zucchini &mdash; so you can type the way you speak.</li>
        <li><b>"Red onion" counts as onion, but "flattened rice" is not rice</b>, because flattened rice is its own ingredient.</li>
      </ul>
      <h3>What it tells you that matters</h3>
      <p>The list of things <b>nothing cooks with</b>. That is the real output: those are the items that will be thrown away, found before they spoil rather than after. Under it, the one or two ingredients that would unlock the most extra dishes &mdash; worked out by re-running the same test with each one added, not guessed.</p>
      <h3>Telling it when it got the portions wrong</h3>
      <p>Under every meal there are four buttons: too much, just right, too little, and we did not cook it.
      They are not decoration. &ldquo;Too much&rdquo; and &ldquo;too little&rdquo; move the portion multiplier
      by 8% a time, clamped between &times;0.6 and &times;1.6 so one annoyed evening cannot wreck the maths.
      &ldquo;We did not cook it&rdquo; takes that dish out of the book until you put it back. Both survive a
      reload, and the panel under the plan shows exactly what your feedback has changed and lets you undo it.</p>
      <p>You can also just write what you thought in a sentence. The AI turns it into proposed changes &mdash;
      portion direction, dishes to drop, ingredients to avoid &mdash; and then <b>the code throws away every
      dish name that is not really in the recipe book</b> and tells you which ones it threw away. The AI
      suggests; it never edits your plan directly.</p>

      <h3>The photo</h3>
      <p>If the AI helper is available, it will list what it can see in a photo of your fridge and drop those into your list. It is told not to guess, and anything it is unsure about is left out and counted. <b>You check the list; the planner itself never uses AI.</b> Same rule as everywhere else here: AI reads, code decides.</p>
      <h3>The cuisines</h3>
      <p id="cuisine-list" class="hint"></p>
      <h3>What this version does not do</h3>
      <ul class="list">
        <li><b>It does not learn from your leftovers.</b> The Python app tracks how much was left on the plate and shrinks portions over time. That part needs a server, so it stayed behind.</li>
        <li><b>The methods are plain home cooking written for this tool</b>, not tested or standardised recipes. They tell you the shape of the dish, not exact quantities &mdash; quantities follow the portion number.</li>
        <li><b>The recipe book is small on purpose.</b> It is better at telling you what <i>will not</i> get used than at being a cookbook.</li>
      </ul>
      <h3>Why this is SDG 12</h3>
      <p>Target 12.3 asks for food waste per person to be halved by 2030. Most household waste is not thrown out on purpose &mdash; it is bought, forgotten, and found too late. This answers the one question that prevents that: what do I cook tonight so nothing is wasted.</p>
      <h3>Where it came from</h3>
      <ul class="list" id="srclist"></ul>
      <p class="hint">Ported from the team's own Python app. The port is checked against it: for nine different fridges and diets, the meals, the portions and the unused list come out identical.</p>
    </div>
  </section>
"""

FOOD_CSS = """
#fd-ai-state b{color:var(--text)}
#fd-photo-row.over{border-color:var(--orange)!important;background:var(--ai-soft)}

.shots{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
.shot{width:84px;height:84px;object-fit:cover;border-radius:9px;border:1px solid var(--line);display:block}
.fb{grid-column:1/-1;display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:5px 0 2px}
.fbl{font:500 .72rem/1 var(--mono);color:var(--muted);letter-spacing:.04em;text-transform:uppercase}
.fbl.done{color:var(--ok);text-transform:none;font-family:var(--sans);font-size:.84rem;letter-spacing:0}
.fbb{appearance:none;font:inherit;font-size:.78rem;border:1px solid var(--line);background:var(--bg);
  color:var(--muted);border-radius:999px;padding:4px 10px;cursor:pointer}
.fbb:hover{color:var(--text);border-color:var(--accent)}
.fbb.skip:hover{border-color:var(--warn);color:var(--warn)}
.fbbox{border-color:rgba(255,138,0,.35)}
.fbbox>p{max-width:62ch}
.big-fb{margin:12px 0 4px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.big-fb .fbb{font-size:.88rem;padding:6px 13px}
.callout.fbon{border-color:var(--orange);background:var(--ai-soft);color:var(--warn)}
.fbbox .undo{border-color:var(--warn);background:var(--warn-bg);color:var(--warn)}

.cardhead{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.cardhead h2{margin:0 0 6px}
.chiprow{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 2px}
.chipbtn{appearance:none;background:var(--bg);border:1px solid var(--line);color:var(--muted);
  font:500 .82rem/1 var(--sans);padding:7px 11px;border-radius:999px;cursor:pointer}
.chipbtn:hover{color:var(--text);border-color:var(--accent)}
.chipbtn.on{background:var(--accent-soft);border-color:var(--accent);color:var(--white)}
.frm{font:500 .66rem/1 var(--mono);color:var(--accent);border:1px solid rgba(53,133,216,.45);border-radius:999px;padding:3px 6px}
.tick{font:500 .66rem/1 var(--mono);color:var(--ok)}
.left{font:500 .66rem/1 var(--mono);color:var(--warn)}
.frow.spare{background:rgba(255,138,0,.05)}
.cz{font:500 .68rem/1 var(--mono);color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:3px 7px;margin-left:8px}
.method{grid-column:1/-1;margin-top:4px}
.method summary{color:var(--accent);font-size:.84rem;font-weight:600;padding:3px 0}
.method ol{margin:6px 0 2px;padding-left:20px;color:var(--muted);font-size:.9rem}
.method li{margin:3px 0}

.frow{display:grid;grid-template-columns:1fr 110px 92px 36px;gap:8px;align-items:center;
  border-bottom:1px dashed var(--line);padding:7px 0}
.frow.head{color:var(--muted);font:500 .74rem/1 var(--mono);letter-spacing:.04em;text-transform:uppercase;border-bottom-color:var(--line)}
.frow input{padding:5px 8px;font-size:.88rem}
.fname{font-weight:600;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.soon{font:500 .68rem/1 var(--mono);color:var(--orange);border:1px solid rgba(255,138,0,.5);
  background:var(--ai-soft);border-radius:999px;padding:3px 7px}
.frow.urgent .fname{color:var(--orange)}
@media (max-width:620px){.frow{grid-template-columns:1fr 1fr 70px 34px}.frow.head{display:none}}
.day{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:10px 0;background:var(--bg)}
.day h3{margin:0 0 8px;font:500 .76rem/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.meal{display:grid;grid-template-columns:92px 1fr auto 46px;gap:10px;align-items:baseline;padding:7px 0;border-top:1px solid var(--line)}
.meal:first-of-type{border-top:0}
.slot{font:500 .74rem/1 var(--mono);color:var(--accent);text-transform:uppercase;letter-spacing:.05em}
.dish{font-weight:600}
.uses{color:var(--muted);font-size:.86rem}
.portions{font:500 .8rem/1 var(--mono);color:var(--muted);text-align:right}
@media (max-width:620px){.meal{grid-template-columns:1fr auto}.slot{grid-column:1/-1}.uses{grid-column:1/-1}}
"""
