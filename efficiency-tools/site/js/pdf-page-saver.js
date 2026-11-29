(function(){
  var PFX = "pdf-";
  var ROOT = document.getElementById("tool-pdf");
  // "#thing" means "#pdf-thing" inside this tool, so the tools cannot reach each other
  function fix(sel){
    return String(sel).replace(/#([A-Za-z][\w-]*)/g, function(_, id){ return "#" + PFX + id; })
                      .replace(/\[name="([^"]+)"\]/g, function(_, n){ return '[name="' + PFX + n + '"]'; });
  }
  // elements a tool builds at runtime keep their plain ids, so fall back to those.
  // Every lookup stays inside this tool's root either way, so tools cannot collide.
  var $ = function(s){ return ROOT.querySelector(fix(s)) || ROOT.querySelector(s); };
  var $$ = function(s){ var a = ROOT.querySelectorAll(fix(s)); if(!a.length) a = ROOT.querySelectorAll(s); return [].slice.call(a); };
  function $id(id){ return document.getElementById(PFX + id) || ROOT.querySelector("#" + id); }
// ==ENGINE-START==  pure logic, no DOM, no libraries. Tested with node.
var SOURCES = {
  iu:     {short:"IU",      title:"Indiana University: Conserve paper when printing", url:"https://kb.iu.edu/d/aqez"},
  purdue: {short:"Purdue",  title:"Purdue IT: duplex printing standard (duplex is the default on supported printers)", url:"https://it.purdue.edu/endpoint-management/standards/duplex_printing_standard.php"},
  bristol:{short:"Bristol", title:"University of Bristol print services: understanding paper (gsm, 80 gsm standard)", url:"https://www.bristol.ac.uk/print-services/useful-information/understanding-paper/"}
};
var CALC = "calc";   // worked out by this page from your own file, not quoted from a source
var EYE  = "eye";    // measured from the on-screen preview of your file

// ---- thresholds (ours, stated openly) ----
// measured against COVERAGE (see classify: text on the page also counts): the share of the page's pixels that are not white.
// A page with a single line of text still covers far more than the blank limit,
// so nothing with writing on it can ever be called blank.
var BLANK = 0.0006;     // about 30 pixels of a 50,000-pixel preview
var NEAR  = 0.025;      // under 2.5% covered -> "almost empty"
var LIGHT = 0.10;       // under 10% covered -> "light"
var STRAY = 0.006;      // a last page this empty is a line or two that spilled over
var PT_PER_MM = 2.834645669;

function pct(x, dp){ var d = dp == null ? 1 : dp; return Math.round(x * Math.pow(10, d + 2)) / Math.pow(10, d); }
function r2(x){ return Math.round(x * 100) / 100; }

// ---- page range: "1-3, 7, 10-" (1-based, inclusive) ----
function parseRange(text, total){
  var t = String(text || "").trim();
  if(!t) return null;
  var keep = {}, parts = t.split(/[,\s]+/), ok = false;
  for(var i = 0; i < parts.length; i++){
    var s = parts[i]; if(!s) continue;
    var m = s.match(/^(\d*)\s*[-–]\s*(\d*)$/);
    if(m){
      var a = m[1] ? parseInt(m[1], 10) : 1, b = m[2] ? parseInt(m[2], 10) : total;
      if(isNaN(a) || isNaN(b)) return {error:"“" + s + "” is not a page range."};
      if(a > b){ var sw = a; a = b; b = sw; }
      if(a < 1) a = 1; if(b > total) b = total;
      if(a > total) continue;
      for(var k = a; k <= b; k++){ keep[k] = true; ok = true; }
    } else if(/^\d+$/.test(s)){
      var n = parseInt(s, 10);
      if(n >= 1 && n <= total){ keep[n] = true; ok = true; }
    } else {
      return {error:"“" + s + "” is not a page number."};
    }
  }
  if(!ok) return {error:"That range does not include any page in this file."};
  return {keep:keep};
}

// ---- one page's verdict from its measured ink ----
function classify(p){
  if(!p.measured) return {kind:"unknown", label:"Not previewed", why:"This page could not be previewed in your browser, so it is kept."};
  var c = p.cov == null ? p.ink : p.cov;
  // a page is only called blank when nothing was drawn AND it holds no text,
  // so a faint line that barely shows in the preview can never be mistaken for an empty page
  if(c < BLANK && !p.hasText) return {kind:"blank", label:"Blank", why:"Nothing was drawn on this page and it holds no text."};
  if(c < BLANK) return {kind:"near", label:"Almost empty", why:"Barely anything shows on this page, though it does hold text."};
  if(c < NEAR)  return {kind:"near", label:"Almost empty", why:"About " + pct(c) + "% of this page is covered."};
  if(c < LIGHT) return {kind:"light", label:"Light", why:"About " + pct(c) + "% of this page is covered."};
  return {kind:"full", label:"Full", why:"About " + pct(c) + "% of this page is covered."};
}

// ---- what to drop before anyone ticks anything ----
function autoDrop(pages){
  var drop = {}, notes = [], blanks = 0, trailing = 0;
  for(var i = 0; i < pages.length; i++){
    var c = classify(pages[i]);
    if(c.kind === "blank"){ drop[i] = "Blank page"; blanks++; }
  }
  // an almost-empty LAST page is usually a stray line that spilled over
  for(var j = pages.length - 1; j >= 0; j--){
    if(drop[j]) continue;
    var cj = classify(pages[j]);
    var cov = pages[j].cov == null ? pages[j].ink : pages[j].cov;
    if(cj.kind === "near" && cov < STRAY){ drop[j] = "Almost empty, and it is at the end"; trailing++; }
    break;
  }
  if(blanks) notes.push({t:"Dropped " + blanks + " blank page" + (blanks > 1 ? "s" : "") + ". Checking the page count before printing is standard advice.", s:["iu"]});
  if(trailing) notes.push({t:"Dropped the last page because almost nothing is on it. Untick it to keep it.", s:[EYE]});
  return {drop:drop, notes:notes};
}

// ---- layout: where each slot sits on one sheet ----
// page: {w,h} in points, already in the orientation the reader sees.
function layout(nUp, page, opts){
  var o = opts || {}, pad = o.pad == null ? 14 : o.pad, gut = o.gutter == null ? 10 : o.gutter;
  var w = page.w, h = page.h;
  if(nUp === 1){
    return {cols:1, rows:1, per:1, sheetW:r2(w), sheetH:r2(h), scale:1, turned:false,
            slots:[{x:0, y:0, w:w, h:h}]};
  }
  /* Which way up the sheet goes, and how the slots are divided, depends on the shape
     of YOUR pages. Assuming an upright A4 original is what squashed 16:9 slides into a
     narrow column. Every arrangement below keeps each page's own proportions exactly;
     we simply keep the one that lets the pages come out biggest. */
  if(o.booklet){
    /* A folded booklet stays on the sheet turned sideways, two across the fold. It is the
       arrangement people expect from a printer, and the one that reads right when folded. */
    var bw = h, bh = w;
    var bsW = (bw - 2 * pad - gut) / 2, bsH = bh - 2 * pad;
    return {cols:2, rows:1, per:2, sheetW:r2(bw), sheetH:r2(bh), turned:true,
            scale:Math.min(bsW / w, bsH / h),
            slots:[{x:pad, y:bh - pad - bsH, w:bsW, h:bsH},
                   {x:pad + bsW + gut, y:bh - pad - bsH, w:bsW, h:bsH}]};
  }
  var grids = nUp === 2 ? [[2, 1], [1, 2]] : [[2, 2], [4, 1], [1, 4]];
  var best = null;
  grids.forEach(function(g){
    [[w, h], [h, w]].forEach(function(sz){
      var cols = g[0], rows = g[1], sheetW = sz[0], sheetH = sz[1];
      var slotW = (sheetW - 2 * pad - (cols - 1) * gut) / cols;
      var slotH = (sheetH - 2 * pad - (rows - 1) * gut) / rows;
      if(slotW <= 1 || slotH <= 1) return;
      var scale = Math.min(slotW / w, slotH / h);
      if(!best || scale > best.scale + 1e-9){
        best = {cols:cols, rows:rows, sheetW:sheetW, sheetH:sheetH, slotW:slotW, slotH:slotH, scale:scale};
      }
    });
  });
  var slots = [];
  for(var r = 0; r < best.rows; r++){
    for(var c = 0; c < best.cols; c++){
      slots.push({x:pad + c * (best.slotW + gut),
                  y:best.sheetH - pad - (r + 1) * best.slotH - r * gut,
                  w:best.slotW, h:best.slotH});
    }
  }
  return {cols:best.cols, rows:best.rows, per:best.cols * best.rows,
          sheetW:r2(best.sheetW), sheetH:r2(best.sheetH), scale:best.scale,
          turned:(best.sheetW > best.sheetH) !== (w > h), slots:slots};
}

// ---- the whole plan ----
function plan(pages, keepFlags, opts){
  var o = opts || {};
  var nUp = [1, 2, 4].indexOf(o.nUp) >= 0 ? o.nUp : 1;
  var duplex = !!o.duplex, gsm = o.gsm > 0 ? o.gsm : 80, trim = !!o.trim;
  var kept = [], inkAll = 0, inkKept = 0, colourKept = 0, colourAll = 0, unknown = 0;
  for(var i = 0; i < pages.length; i++){
    var p = pages[i];
    inkAll += p.measured ? p.ink : 0;
    if(p.colour) colourAll++;
    if(keepFlags[i] !== false){
      kept.push(i);
      inkKept += p.measured ? p.ink : 0;
      if(p.colour) colourKept++;
      if(!p.measured) unknown++;
    }
  }
  var dom = dominantSize(pages, kept.length ? kept : null);
  var booklet = !!o.booklet, manual = !!o.manual, pairs = o.pairs || 0;
  var lay = layout(booklet ? 2 : nUp, dom, o);   // o carries .booklet, which forces two across the fold
  var units = o.unitCount == null ? kept.length : o.unitCount;
  var padded = booklet ? Math.ceil(units / 4) * 4 : units;
  var sides, sheetsAfter;
  if(booklet){ sides = padded / 2; sheetsAfter = padded / 4; duplex = true; }
  else { sides = Math.ceil(units / lay.per); sheetsAfter = duplex ? Math.ceil(sides / 2) : sides; }
  var sheetsBefore = pages.length;                         // as it is now: one page a sheet, one side
  var area = (dom.w / PT_PER_MM / 1000) * (dom.h / PT_PER_MM / 1000);   // m^2, same paper either way
  var massBefore = sheetsBefore * area * gsm, massAfter = sheetsAfter * area * gsm;
  var warn = [];
  if(booklet){
    warn.push({t:"Arranged as a folded booklet. The pages look jumbled on each sheet on purpose: print both sides, stack the sheets in the order they come out, fold the whole stack down the middle, and it reads straight through.", s:[CALC], kind:"info"});
    if(padded > units) warn.push({t:(padded - units) + " blank page" + (padded - units > 1 ? "s were" : " was") + " added at the end, because a folded booklet always comes in fours.", s:[CALC], kind:"info"});
  }
  if(manual) warn.push({t:"You will get two files. Print the first one, put the printed stack back in the paper tray, then print the second. Run the two-sheet test first to find out which way up your printer wants the stack.", s:[CALC], kind:"warn"});
  if(pairs) warn.push({t:pairs + " pair" + (pairs > 1 ? "s" : "") + " of part-full pages were stacked two to a sheet at close to full size. Only pages next to each other are paired, so the order never changes.", s:[EYE], kind:"info"});
  var tScale = o.textScale > 0 ? o.textScale : lay.scale;
  if(nUp > 1 || booklet || (o.textScale > 0 && o.textScale < 0.99)) warn.push({t:"Text will print at about " + Math.round(tScale * 100) + "% of its current height (" + nUp + " pages on a sheet). Print one sheet first and check you can read it.", s:[CALC], kind:"warn"});
  if(duplex && !manual) warn.push({t:"Two-sided needs a printer that can do it, or you have to put the paper back in yourself. Many campus and office printers already default to two-sided.", s:["purdue"], kind:"info"});
  if(trim) warn.push({t:"Trimming uses the ink found in the preview, with a margin left around it. Very faint marks may fall outside it, so check the result before a long print run.", s:[EYE], kind:"warn"});
  if(colourKept) warn.push({t:(colourKept === 1 ? "One of the pages you are keeping has colour on it." : colourKept + " of the pages you are keeping have colour on them.").replace(/\.$/, "") + ". Choosing greyscale or black-and-white in your printer's own dialog costs nothing and usually costs less to print.", s:[EYE], kind:"info"});
  if(unknown) warn.push({t:unknown + " page" + (unknown > 1 ? "s" : "") + " could not be previewed, so " + (unknown > 1 ? "they were" : "it was") + " kept and left untrimmed.", s:[CALC], kind:"info"});
  if(!kept.length) warn.push({t:"No pages are ticked, so there is nothing to make.", s:[CALC], kind:"bad"});
  return {
    kept:kept, count:kept.length, total:pages.length, nUp:nUp, duplex:duplex, trim:trim, gsm:gsm,
    booklet:booklet, manual:manual, units:units, padded:padded, pairs:pairs,
    layout:lay, sides:sides, sheetsBefore:sheetsBefore, sheetsAfter:sheetsAfter,
    sheetsSaved:sheetsBefore - sheetsAfter,
    textScale:tScale,
    savedPct: sheetsBefore ? Math.round((sheetsBefore - sheetsAfter) / sheetsBefore * 100) : 0,
    massBefore:r2(massBefore), massAfter:r2(massAfter), massSaved:r2(massBefore - massAfter),
    sheetArea:area, dom:dom,
    inkAll:inkAll, inkKept:inkKept,
    inkSavedPct: inkAll > 0 ? Math.round((inkAll - inkKept) / inkAll * 100) : 0,
    colourKept:colourKept, colourAll:colourAll, warn:warn
  };
}

function dominantSize(pages, only){
  var tally = {}, best = null, bestN = 0;
  var list = only || pages.map(function(_, i){ return i; });
  for(var i = 0; i < list.length; i++){
    var p = pages[list[i]]; if(!p) continue;
    var k = Math.round(p.w) + "x" + Math.round(p.h);
    tally[k] = (tally[k] || 0) + 1;
    if(tally[k] > bestN){ bestN = tally[k]; best = p; }
  }
  return best ? {w:best.w, h:best.h} : {w:595.28, h:841.89};
}

// paper names, for telling the person what sheet they are holding
function paperName(w, h){
  var mm = [w / PT_PER_MM, h / PT_PER_MM].sort(function(a, b){ return a - b; });
  var known = [["A3", 297, 420], ["A4", 210, 297], ["A5", 148, 210], ["Letter", 215.9, 279.4], ["Legal", 215.9, 355.6], ["Tabloid", 279.4, 431.8]];
  for(var i = 0; i < known.length; i++){
    if(Math.abs(mm[0] - known[i][1]) < 3 && Math.abs(mm[1] - known[i][2]) < 3) return known[i][0];
  }
  return Math.round(mm[0]) + " × " + Math.round(mm[1]) + " mm";
}

// where the ink actually sits, as a box in PDF points, with a margin left around it
function trimBox(p, padFrac, minW, minH){
  if(!p || !p.measured || !p.bbox || p.rot) return null;            // rotated pages are left alone
  var b = p.bbox;                                                   // 0..1 fractions, y from the top
  if(b.w >= 0.985 && b.h >= 0.985) return null;                     // nothing worth trimming
  if(b.w <= 0 || b.h <= 0) return null;
  var mW = minW == null ? 0.3 : minW, mH = minH == null ? 0.3 : minH;
  var padf = padFrac == null ? 0.035 : padFrac;
  var padX = padf * p.w, padY = padf * p.h;
  var left = Math.max(0, b.x * p.w - padX);
  var right = Math.min(p.w, (b.x + b.w) * p.w + padX);
  var top = Math.max(0, (1 - b.y - b.h) * p.h - padY);               // flip to PDF's bottom-up axis
  var bottom = Math.min(p.h, (1 - b.y) * p.h + padY);
  // never blow up a stray mark to fill the sheet
  if(right - left < 40 || bottom - top < 40) return null;
  if((right - left) < mW * p.w || (bottom - top) < mH * p.h) return null;
  if((right - left) / p.w > 0.97 && (bottom - top) / p.h > 0.97) return null;
  return {left:r2(left), bottom:r2(top), right:r2(right), top:r2(bottom), w:r2(right - left), h:r2(bottom - top)};
}

// how to put one page on a sheet, allowing for a page the file says to rotate
function place(x, y, w, h, s, rot){
  var r = ((rot || 0) % 360 + 360) % 360;
  if(r === 90)  return {x:x, y:y + w * s, rotate:-90, width:w * s, height:h * s};
  if(r === 180) return {x:x + w * s, y:y + h * s, rotate:180, width:w * s, height:h * s};
  if(r === 270) return {x:x + h * s, y:y, rotate:90, width:w * s, height:h * s};
  return {x:x, y:y, rotate:0, width:w * s, height:h * s};
}
// the size the reader sees, once the file's own rotation is applied
function seen(w, h, rot){
  var r = ((rot || 0) % 360 + 360) % 360;
  return (r === 90 || r === 270) ? {w:h, h:w} : {w:w, h:h};
}

// ---- units: what goes in one slot. A pair is two part-full pages stacked on one. ----
// Only pages next to each other are ever paired, so the reading order never changes.
function makeUnits(pages, kept, slot, o){
  var opt = o || {}, out = [], pairs = 0;
  if(!opt.pair){ for(var i = 0; i < kept.length; i++) out.push({kind:"single", a:kept[i]}); return {units:out, pairs:0}; }
  var pad = 12, gut = 10;
  var availW = slot.w - 2 * pad, halfH = (slot.h - 2 * pad - gut) / 2;
  var i2 = 0;
  while(i2 < kept.length){
    var A = pages[kept[i2]], B = i2 + 1 < kept.length ? pages[kept[i2 + 1]] : null;
    var ba = contentBox(A), bb = contentBox(B);
    if(B && ba && bb){
      // pair only when BOTH pages come out at least as large as they would have been on their own
      var sa = Math.min(availW / ba.w, halfH / ba.h), sb = Math.min(availW / bb.w, halfH / bb.h);
      var oa = Math.min(slot.w / A.w, slot.h / A.h), ob = Math.min(slot.w / B.w, slot.h / B.h);
      if(sa >= oa * 0.95 && sb >= ob * 0.95){
        out.push({kind:"pair", a:kept[i2], b:kept[i2 + 1], boxA:ba, boxB:bb, sa:sa, sb:sb});
        pairs++; i2 += 2; continue;
      }
    }
    out.push({kind:"single", a:kept[i2]}); i2++;
  }
  return {units:out, pairs:pairs};
}
// the box the ink sits in. Generous limits: a page may well use only a thin band.
function contentBox(p){
  if(!p) return null;
  if(p.bbox && p.bbox.h > 0.52) return null;        // uses more than half the height: nothing to gain
  return trimBox(p, 0.03, 0.25, 0.04);
}
// the two halves of a slot, for a pair
function pairRects(slot){
  var pad = 12, gut = 10, w = slot.w - 2 * pad, h = (slot.h - 2 * pad - gut) / 2;
  return [{x:slot.x + pad, y:slot.y + slot.h - pad - h, w:w, h:h},
          {x:slot.x + pad, y:slot.y + pad, w:w, h:h}];
}

// ---- booklet: fold the stack down the middle and it reads in order ----
// Returns the sides, each side holding two slots: [left, right]. null means a blank slot.
function bookletSides(n){
  var N = Math.ceil(n / 4) * 4, sides = [];
  for(var s = 0; s < N / 4; s++){
    sides.push([idx(N - 2 * s), idx(2 * s + 1)]);          // front of this sheet
    sides.push([idx(2 * s + 2), idx(N - 2 * s - 1)]);      // back of the same sheet
  }
  function idx(oneBased){ return oneBased <= n ? oneBased - 1 : null; }
  return sides;
}

// ---- lay the units out on sides, whatever the mode ----
function impose(unitCount, mode){
  var m = mode || {};
  if(m.booklet) return bookletSides(unitCount);
  var per = m.nUp || 1, sides = [];
  for(var i = 0; i < unitCount; i += per){
    var row = [];
    for(var k = 0; k < per; k++) row.push(i + k < unitCount ? i + k : null);
    sides.push(row);
  }
  return sides;
}

// ---- printing both sides by hand: one file of fronts, one of backs ----
// reverseBacks matches a printer that hands the stack back the other way up.
// A side that would be blank is still included, so sheet 3's back stays on sheet 3.
function manualSplit(sideCount, reverseBacks){
  var fronts = [], backs = [];
  for(var i = 0; i < sideCount; i += 2){
    fronts.push(i);
    backs.push(i + 1 < sideCount ? i + 1 : null);
  }
  if(reverseBacks) backs = backs.slice().reverse();          // a blank first back must stay: it keeps the sheets lined up
  else { while(backs.length && backs[backs.length - 1] === null) backs.pop(); }
  return {fronts:fronts, backs:backs};
}

var WINOK = {};
"‘’‚“”„†‡•…‰‹›€™ŒœŠšŸŽžƒˆ˜–—".split("").forEach(function(c){ WINOK[c] = 1; });
function toWinAnsi(s){
  var out = "", dropped = 0, kept = 0;
  for(var i = 0; i < s.length; i++){
    var c = s[i], n = s.charCodeAt(i);
    if(n === 9){ out += " "; continue; }
    if(n < 32){ continue; }
    if((n >= 32 && n <= 126) || (n >= 160 && n <= 255) || WINOK[c]){ out += c; kept++; }
    else { dropped++; }
  }
  return {text:out, dropped:dropped, kept:kept};
}

// ==ENGINE-END==
if(typeof module !== "undefined") module.exports = {toWinAnsi, STRAY, parseRange, classify, autoDrop, layout, plan, makeUnits, contentBox, pairRects, bookletSides, impose, manualSplit, dominantSize, paperName, trimBox, place, seen, SOURCES, BLANK, NEAR, LIGHT, pct};

// ---------- UI ----------
(function(){
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  var PDFJS = window.pdfjsLib || null, LIB = window.PDFLib || null;
  var state = {name:"", bytes:null, pages:[], keep:{}, auto:{}, rendered:false, busy:false, cancel:false, built:null};

  try{ window.__pdfsaver = state; }catch(e){}   // lets anyone inspect what was measured
  function tagHTML(s){
    var a = Array.isArray(s) ? s : (s ? [s] : []);
    return a.map(function(k){
      if(k === CALC) return '<span class="tag calc" title="Worked out on this page from your own file. Not quoted from a source.">Our arithmetic</span>';
      if(k === EYE) return '<span class="tag calc" title="Measured from the preview of your file in this browser. It is an estimate, not a printer measurement.">Measured here</span>';
      var src = SOURCES[k]; if(!src) return "";
      return '<a class="tag src" href="' + src.url + '" target="_blank" rel="noopener" title="' + esc(src.title) + '">' + esc(src.short) + '</a>';
    }).join("");
  }

  // ---------- reading the file ----------
  function pick(file){
    if(!file) return;
    if(!/\.pdf$/i.test(file.name) && file.type !== "application/pdf"){ fail("That is not a PDF. Choose a file ending in .pdf."); return; }
    state.name = file.name.replace(/\.pdf$/i, "");
    $("#drop-note").textContent = file.name + " · " + (file.size > 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(file.size / 1024)) + " KB");
    file.arrayBuffer().then(function(buf){ state.bytes = new Uint8Array(buf); return analyse(); }).catch(function(e){ fail(readErr(e)); });
  }
  function readErr(e){
    var n = e && (e.name || e.code) || "", m = (e && e.message) || "";
    if(/Password/i.test(n) || /password/i.test(m)) return "This PDF is locked with a password. Open it in a PDF reader, save a copy without the password, and try that.";
    if(/Invalid|corrupt|structure/i.test(m)) return "This file could not be read as a PDF. It may be damaged.";
    return "This file could not be read. " + (m ? "(" + m + ")" : "");
  }
  function fail(msg){
    state.busy = false; $("#busy").hidden = true; $("#work").hidden = true; $("#grid-card").hidden = true;
    $("#drop-err").hidden = false; $("#drop-err").textContent = msg;
  }

  function analyse(){
    $("#drop-err").hidden = true; $("#work").hidden = true; $("#grid-card").hidden = true;
    $("#busy").hidden = false; state.busy = true; state.cancel = false;
    state.pages = []; state.keep = {}; state.built = null;
    // sizes and rotation come from pdf-lib, so the tool still works if nothing can be drawn
    return LIB.PDFDocument.load(state.bytes.slice(0), {ignoreEncryption:true, updateMetadata:false}).then(function(doc){
      var ps = doc.getPages();
      if(!ps.length) throw new Error("This PDF has no pages.");
      state.pages = ps.map(function(pg, i){
        var sz = pg.getSize(), rot = pg.getRotation().angle || 0, sn = seen(sz.width, sz.height, rot);
        return {i:i, w:sn.w, h:sn.h, rawW:sz.width, rawH:sz.height, rot:rot, ink:0, cov:0, hasText:false, measured:false, colour:false, bbox:null, thumb:null};
      });
      progress(0);
      return LIB.PDFDocument.create().then(function(d){ return d.embedFont(LIB.StandardFonts.Helvetica); })
        .then(function(f){ state.font = f; }, function(){ state.font = null; })
        .then(render);
    }).then(function(){
      state.busy = false; $("#busy").hidden = true;
      var a = autoDrop(state.pages);
      state.auto = a; state.keep = {};
      Object.keys(a.drop).forEach(function(k){ state.keep[k] = false; });
      drawGrid(); update();
      $("#work").hidden = false; $("#grid-card").hidden = false;
      $("#work").scrollIntoView({behavior:"smooth", block:"start"});
    }).catch(function(e){ fail(readErr(e)); });
  }
  function progress(n){
    var t = state.pages.length;
    $("#bar-fill").style.width = (t ? (n / t * 100) : 0) + "%";
    $("#bar-text").textContent = t ? ("Looking at page " + Math.min(n + 1, t) + " of " + t + "…") : "Opening the file…";
  }
  // render every page small, to see where the ink is
  function render(){
    if(!PDFJS){ note("This browser could not load the page previewer, so blank pages are not found for you and margins cannot be trimmed. Everything else still works."); return Promise.resolve(); }
    return PDFJS.getDocument({data:state.bytes.slice(0), isEvalSupported:false, disableFontFace:false}).promise.then(function(pdf){
      var cvs = document.createElement("canvas"), ctx = cvs.getContext("2d", {willReadFrequently:true});
      function one(n){
        if(n >= state.pages.length || state.cancel) return Promise.resolve();
        progress(n);
        return pdf.getPage(n + 1).then(function(page){
          var vp = page.getViewport({scale:1}), s = Math.min(300 / vp.width, 380 / vp.height);
          var v = page.getViewport({scale:s});
          cvs.width = Math.max(8, Math.ceil(v.width)); cvs.height = Math.max(8, Math.ceil(v.height));
          ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cvs.width, cvs.height); ctx.restore();
          return page.render({canvasContext:ctx, viewport:v, background:"#ffffff"}).promise.then(function(){
            return page.getTextContent().then(function(tc){
              state.pages[n].lines = linesFrom(tc);
              state.pages[n].hasText = state.pages[n].lines.length > 0;
            }, function(){ state.pages[n].hasText = false; state.pages[n].lines = []; });
          }).then(function(){
            measure(state.pages[n], ctx, cvs);
            state.pages[n].thumb = cvs.toDataURL("image/jpeg", 0.72);
            page.cleanup();
          });
        }).catch(function(){ /* one bad page must not stop the rest */ })
          .then(function(){ return new Promise(function(r){ setTimeout(r, 0); }); })
          .then(function(){ return one(n + 1); });
      }
      return one(0).then(function(){ state.rendered = true; });
    }).catch(function(e){
      note("The pages could not be previewed here (" + ((e && e.message) || "unknown reason") + "), so blank pages are not found for you and margins cannot be trimmed. Choosing pages, pages per sheet and two-sided all still work.");
    });
  }
  function note(t){ var el = $("#render-note"); el.hidden = false; el.textContent = t; }
  // put the text items back into lines, in reading order
  function linesFrom(tc){
    if(!tc || !tc.items) return [];
    var rows = [];
    tc.items.forEach(function(it){
      if(!it.str) return;
      var t = it.transform || [1, 0, 0, 1, 0, 0], y = t[5], x = t[4];
      var row = null;
      for(var i = rows.length - 1; i >= 0 && i >= rows.length - 5; i--){ if(Math.abs(rows[i].y - y) < 2.5){ row = rows[i]; break; } }
      if(!row){ row = {y:y, items:[]}; rows.push(row); }
      row.items.push({x:x, s:it.str, w:it.width || 0});
    });
    rows.sort(function(a, b){ return b.y - a.y; });
    return rows.map(function(r){
      r.items.sort(function(a, b){ return a.x - b.x; });
      var out = "";
      for(var i = 0; i < r.items.length; i++){
        var it = r.items[i];
        if(i > 0){
          var prev = r.items[i - 1], gap = it.x - (prev.x + prev.w);
          if(gap > 1 && !/\s$/.test(out) && !/^\s/.test(it.s)) out += " ";
        }
        out += it.s;
      }
      return out.replace(/\s+/g, " ").trim();
    }).filter(function(s){ return s.length > 0; });
  }
  // ink coverage, colour and the box the ink sits in
  function measure(p, ctx, cvs){
    var d = ctx.getImageData(0, 0, cvs.width, cvs.height).data, n = cvs.width * cvs.height;
    var ink = 0, cov = 0, colour = 0, minX = cvs.width, minY = cvs.height, maxX = -1, maxY = -1;
    for(var i = 0, px = 0; i < d.length; i += 4, px++){
      var r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if(a < 250){ r = r * a / 255 + 255 * (1 - a / 255); g = g * a / 255 + 255 * (1 - a / 255); b = b * a / 255 + 255 * (1 - a / 255); }
      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if(lum < 250){ ink += (255 - lum) / 255; }
      if(lum < 245){ cov++; }
      if(lum < 238){
        var x = px % cvs.width, y = (px - x) / cvs.width;
        if(x < minX) minX = x; if(x > maxX) maxX = x; if(y < minY) minY = y; if(y > maxY) maxY = y;
        if(Math.max(r, g, b) - Math.min(r, g, b) > 28) colour++;
      }
    }
    p.ink = ink / n;
    p.cov = cov / n;
    p.colour = colour > n * 0.002;
    p.measured = true;
    p.bbox = maxX >= 0 ? {x:minX / cvs.width, y:minY / cvs.height, w:(maxX - minX + 1) / cvs.width, h:(maxY - minY + 1) / cvs.height} : null;
  }

  // ---------- options ----------
  function opts(){
    var dup = ($$('input[name="dup"]').filter(function(e){ return e.checked; })[0] || {value:"printer"}).value;
    var booklet = $("#booklet").checked, words = $("#words").checked && state.rendered;
    return {
      nUp: booklet ? 2 : parseInt(($$('input[name="nup"]').filter(function(e){ return e.checked; })[0] || {value:1}).value, 10),
      booklet: booklet,
      pair: $("#pair").checked && state.rendered && !words,
      words: words,
      fontSize: parseFloat($("#fsize").value) || 10,
      duplex: dup !== "none" || booklet,
      manual: dup === "hand" || (booklet && dup === "none"),
      reverseBacks: $("#flip-rev").checked,
      trim: $("#trim").checked && state.rendered && !words,
      gsm: parseFloat($("#gsm").value) || 80
    };
  }

  // ---------- working out what goes where ----------
  function fit(cw, ch, rot, rect){
    var sn = seen(cw, ch, rot);
    var s = Math.min(rect.w / sn.w, rect.h / sn.h);
    var x = rect.x + (rect.w - sn.w * s) / 2, y = rect.y + (rect.h - sn.h * s) / 2;
    return {pos:place(x, y, cw, ch, s, rot), s:s};
  }
  // every piece of paper-ink that one unit puts in one slot
  function partsOf(unit, slot, o, dom){
    if(unit.kind === "text"){
      var f = fit(dom.w, dom.h, 0, slot);
      return [{text:unit.a, cw:dom.w, ch:dom.h, rot:0, pos:f.pos, s:f.s}];
    }
    if(unit.kind === "pair"){
      var r = pairRects(slot), out = [];
      [[unit.a, unit.boxA, r[0]], [unit.b, unit.boxB, r[1]]].forEach(function(x){
        var pgi = x[0], box = x[1], rect = x[2];
        var f = fit(box.w, box.h, 0, rect);
        out.push({page:pgi, box:box, cw:box.w, ch:box.h, rot:0, pos:f.pos, s:f.s});
      });
      return out;
    }
    var pg = state.pages[unit.a], box = o.trim ? trimBox(pg) : null;
    var cw = box ? box.w : pg.rawW, ch = box ? box.h : pg.rawH, rot = box ? 0 : pg.rot;
    var g = fit(cw, ch, rot, slot);
    return [{page:unit.a, box:box, cw:cw, ch:ch, rot:rot, pos:g.pos, s:g.s}];
  }
  function compose(o){
    var base = plan(state.pages, state.keep, o), dom = base.dom, kept = base.kept;
    var lay = layout(o.booklet ? 2 : o.nUp, dom, o), slot = lay.slots[0];
    var units, pairs = 0, textPages = null;
    if(o.words){
      textPages = wordsPages(kept, o.fontSize, dom);
      units = textPages.map(function(_, i){ return {kind:"text", a:i}; });
    } else {
      var mk = makeUnits(state.pages, kept, slot, {pair:o.pair});
      units = mk.units; pairs = mk.pairs;
    }
    var sides = impose(units.length, {nUp:o.booklet ? 2 : o.nUp, booklet:o.booklet});
    var worst = 1, placed = [];
    sides.forEach(function(row, si){
      row.forEach(function(u, k){
        if(u == null) return;
        partsOf(units[u], lay.slots[k], o, dom).forEach(function(part){
          if(part.s < worst) worst = part.s;
          placed.push({side:si, part:part});
        });
      });
    });
    var p = plan(state.pages, state.keep, Object.assign({}, o, {
      unitCount:units.length, pairs:pairs, textScale:units.length ? worst : 1
    }));
    return {plan:p, units:units, sides:sides, lay:lay, dom:dom, placed:placed, textPages:textPages};
  }

  // ---------- words only ----------
  function textWidth(s, size){
    try{ if(state.font) return state.font.widthOfTextAtSize(s, size); }catch(e){}
    return s.length * size * 0.5;
  }
  function wrap(line, size, maxW){
    if(textWidth(line, size) <= maxW) return [line];
    var words = line.split(" "), out = [], cur = "";
    words.forEach(function(w){
      var t = cur ? cur + " " + w : w;
      if(textWidth(t, size) <= maxW){ cur = t; return; }
      if(cur){ out.push(cur); cur = w; }
      else {                                        // one very long word: cut it
        var piece = "";
        for(var i = 0; i < w.length; i++){
          if(textWidth(piece + w[i], size) > maxW){ out.push(piece); piece = w[i]; }
          else piece += w[i];
        }
        cur = piece;
      }
    });
    if(cur) out.push(cur);
    return out;
  }
  // the kept pages' words, poured into as few pages as they need
  function wordsPages(kept, size, dom){
    var margin = 54, lead = size * 1.35;
    var maxW = dom.w - 2 * margin, perPage = Math.max(5, Math.floor((dom.h - 2 * margin) / lead));
    var pages = [], cur = [], dropped = 0, keptChars = 0, withText = 0;
    function push(l){ if(cur.length >= perPage){ pages.push(cur); cur = []; } cur.push(l); }
    kept.forEach(function(idx, n){
      var lines = state.pages[idx].lines || [];
      if(lines.length) withText++;
      if(n > 0 && lines.length) push({mark:true, t:"page " + (idx + 1)});
      lines.forEach(function(raw){
        var c = toWinAnsi(raw);
        dropped += c.dropped; keptChars += c.kept;
        if(!c.text.trim()) return;
        wrap(c.text, size, maxW).forEach(function(w){ push({t:w}); });
      });
    });
    if(cur.length) pages.push(cur);
    state.words = {dropped:dropped, kept:keptChars, withText:withText, perPage:perPage, margin:margin, lead:lead, size:size};
    return pages;
  }
  function wordsProblem(){
    var w = state.words;
    if(!w) return null;
    if(!w.withText) return "None of the pages you kept hold text that can be pulled out. They are probably scans or pictures, and words-only mode cannot read those.";
    if(w.kept + w.dropped > 0 && w.dropped / (w.kept + w.dropped) > 0.1)
      return "Most of this text is not in the Latin alphabet (" + Math.round(w.dropped / (w.kept + w.dropped) * 100) + "% of the characters), and the fonts built into a PDF cannot set it. Words-only mode would throw that text away, so it is switched off for this file.";
    return null;
  }
  function makeTextDoc(textPages, dom, o){
    return LIB.PDFDocument.create().then(function(doc){
      return doc.embedFont(LIB.StandardFonts.Helvetica).then(function(font){
        return doc.embedFont(LIB.StandardFonts.HelveticaOblique).then(function(ital){
          var w = state.words, size = w.size, lead = w.lead, m = w.margin;
          textPages.forEach(function(lines){
            var page = doc.addPage([dom.w, dom.h]), y = dom.h - m;
            lines.forEach(function(l){
              if(l.mark){
                page.drawText(l.t, {x:m, y:y - size * 0.8, size:size * 0.85, font:ital, color:LIB.rgb(0.45, 0.45, 0.45)});
                page.drawLine({start:{x:m + textWidth(l.t, size * 0.85) + 8, y:y - size * 0.5}, end:{x:dom.w - m, y:y - size * 0.5}, thickness:0.4, color:LIB.rgb(0.78, 0.78, 0.78)});
              } else {
                page.drawText(l.t, {x:m, y:y - size * 0.8, size:size, font:font, color:LIB.rgb(0.07, 0.09, 0.08)});
              }
              y -= lead;
            });
          });
          return doc;
        });
      });
    });
  }

  function update(){
    var o = opts(), r = compose(o), p = r.plan;
    state.plan = p; state.compose = r; state.built = null;
    var dl = $("#dl-row"); if(dl){ dl.hidden = true; dl.innerHTML = ""; }   // an old file must not look like this one
    var paper = paperName(p.dom.w, p.dom.h);
    var h = '<div class="bigrow">' +
      '<div class="big"><small>Sheets of paper</small><strong>' + p.sheetsBefore + ' <span class="arrow">\u2192</span> ' + p.sheetsAfter + '</strong></div>' +
      '<div class="big ' + (p.savedPct > 0 ? "good" : "") + '"><small>Fewer sheets</small><strong>' + Math.max(0, p.savedPct) + '%</strong></div>' +
      '<div class="big"><small>Paper (' + paper + ', ' + p.gsm + ' gsm)</small><strong>' + Math.round(p.massBefore) + ' g <span class="arrow">\u2192</span> ' + Math.round(p.massAfter) + ' g</strong></div>' +
      '</div>';
    var how = p.count + ' of ' + p.total + ' pages kept';
    if(o.words && r.textPages) how += ', poured into ' + r.textPages.length + ' page' + (r.textPages.length > 1 ? 's' : '') + ' of plain words';
    if(p.pairs) how += ', ' + p.pairs + ' pair' + (p.pairs > 1 ? 's' : '') + ' stacked';
    how += p.booklet ? ', folded as a booklet' : (p.nUp > 1 ? ', ' + p.nUp + ' to a sheet' : '');
    how += p.duplex ? (p.manual ? ', both sides printed by hand' : ', printed on both sides') : ', printed on one side';
    h += '<p class="hint">' + how + '. Sheet weight is the sheet area times the paper weight you set. ' + tagHTML([CALC, "bristol"]) + '</p>';
    if(p.inkAll > 0 && p.inkSavedPct > 0) h += '<p class="hint">The pages you dropped carried about <b>' + p.inkSavedPct + '%</b> of the ink in this file. ' + tagHTML([EYE]) + '</p>';
    if(o.words){
      var prob = wordsProblem();
      if(prob) h += '<div class="callout bad">' + esc(prob) + '</div>';
      else h += '<div class="callout warn">Words only: every picture, table, colour and piece of layout is left behind, and the text is reset in one plain font. Words written <i>inside</i> pictures and diagrams come through as stray lines. Read it before you hand it to anyone. ' + tagHTML([CALC]) +
        (state.words && state.words.dropped ? ' <b>' + state.words.dropped + '</b> character' + (state.words.dropped > 1 ? 's' : '') + ' could not be set in the built-in font and were dropped.' : '') + '</div>';
    }
    h += p.warn.map(function(w){ return '<div class="callout ' + (w.kind || "info") + '">' + esc(w.t) + tagHTML(w.s) + '</div>'; }).join("");
    var steps = [];
    if(p.manual) steps.push('Print <b>file 1</b>, put the printed stack back in the paper tray the way the test showed you, then print <b>file 2</b>.');
    else if(p.duplex) steps.push('Choose <b>two-sided, flip on the ' + (p.booklet ? "short" : "long") + ' edge</b>. If the backs come out upside down, use the other edge. ' + tagHTML(["purdue"]));
    else steps.push('Choose <b>one-sided</b>.');
    steps.push('Set scale to <b>100% or \u201cActual size\u201d</b>, not \u201cFit to page\u201d' + ((p.nUp > 1 || p.booklet) ? ' \u2014 the pages are already placed two to a sheet, so leave your printer\u2019s own \u201cpages per sheet\u201d at 1' : '') + '.');
    if(p.colourKept && !o.words) steps.push('Choose <b>greyscale or black and white</b> unless you need the colour on ' + p.colourKept + ' page' + (p.colourKept > 1 ? 's' : '') + '.');
    if(p.booklet) steps.push('Keep the sheets in the order they come out, <b>fold the whole stack down the middle</b>, and staple the fold if you want.');
    steps.push('Print <b>one sheet first</b> and look at it before printing the rest. ' + tagHTML(["iu"]));
    h += '<h3>When you print it</h3><ol class="steps print-steps">' + steps.map(function(s){ return '<li>' + s + '</li>'; }).join("") + '</ol>';
    h += '<div class="actions"><button type="button" class="btn primary" id="build">Make the PDF</button><span class="hint" id="build-note"></span></div>';
    $("#summary").innerHTML = h;
    $("#build").onclick = build;
    $$(".pcard").forEach(function(c){
      var i = parseInt(c.getAttribute("data-i"), 10);
      c.classList.toggle("off", state.keep[i] === false);
      var cb = c.querySelector("input"); if(cb) cb.checked = state.keep[i] !== false;
    });
    $("#kept-count").textContent = p.count + " of " + p.total + " pages kept";
  }

  // ---------- the page grid ----------
  function drawGrid(){
    var notes = (state.auto.notes || []).map(function(n){ return '<div class="callout ok">' + esc(n.t) + tagHTML(n.s) + '</div>'; }).join("");
    $("#auto-notes").innerHTML = notes;
    $("#grid").innerHTML = state.pages.map(function(p){
      var c = classify(p), why = state.auto.drop[p.i];
      return '<div class="pcard' + (state.keep[p.i] === false ? ' off' : '') + '" data-i="' + p.i + '" title="' + esc(c.why) + '">' +
        '<label class="pchk"><input type="checkbox" ' + (state.keep[p.i] === false ? '' : 'checked') + '><span>' + (p.i + 1) + '</span></label>' +
        (p.thumb ? '<img src="' + p.thumb + '" alt="Page ' + (p.i + 1) + '" loading="lazy">' : '<div class="nothumb">no preview</div>') +
        '<div class="pmeta"><span class="pill2 k-' + c.kind + '">' + c.label + '</span>' + (p.colour ? '<span class="pill2 col">Colour</span>' : '') +
        (p.measured ? '<span class="pink">' + pct(p.cov) + '%</span>' : '') + '</div>' +
        (why ? '<div class="pwhy">' + esc(why) + '</div>' : '') + '</div>';
    }).join("");
    $$("#grid .pcard").forEach(function(c){
      c.addEventListener("click", function(e){
        var i = parseInt(c.getAttribute("data-i"), 10);
        if(e.target.tagName !== "INPUT"){ e.preventDefault(); state.keep[i] = !(state.keep[i] === false) ? false : true; }
        else { state.keep[i] = e.target.checked; }
        update();
      });
    });
  }

  // ---------- building the new PDF ----------
  function build(){
    var b = $("#build"), note = $("#build-note");
    var o = opts();
    if(!state.plan || !state.plan.count){ note.textContent = "Tick at least one page first."; return; }
    if(o.words){
      var prob = wordsProblem();
      if(prob){ note.textContent = prob; return; }
    }
    b.disabled = true; note.textContent = "Making it…";
    var c = compose(o), p = c.plan, lay = c.lay;
    var srcPromise = o.words ? makeTextDoc(c.textPages, c.dom, o)
                             : LIB.PDFDocument.load(state.bytes.slice(0), {ignoreEncryption:true});
    srcPromise.then(function(src){
      var srcPages = src.getPages();
      var plain = !o.booklet && !o.words && p.nUp === 1 && !o.trim && !p.pairs;
      return LIB.PDFDocument.create().then(function(out){
        if(plain){
          return out.copyPages(src, p.kept).then(function(copied){
            copied.forEach(function(pg){ out.addPage(pg); });
            return out;
          });
        }
        // one embed per piece drawn, in the order they are drawn
        var pages = c.placed.map(function(q){ return srcPages[q.part.text != null ? q.part.text : q.part.page]; });
        var boxes = c.placed.map(function(q){
          var bx = q.part.box;
          return bx ? {left:bx.left, bottom:bx.bottom, right:bx.right, top:bx.top} : undefined;
        });
        return out.embedPages(pages, boxes).then(function(embs){
          var sheets = [];
          for(var s = 0; s < c.sides.length; s++) sheets.push(out.addPage([lay.sheetW, lay.sheetH]));
          c.placed.forEach(function(q, k){
            var pos = q.part.pos;
            sheets[q.side].drawPage(embs[k], {x:pos.x, y:pos.y, width:pos.width, height:pos.height, rotate:LIB.degrees(pos.rotate)});
          });
          return out;
        });
      });
    }).then(function(out){
      if(!o.manual){
        stamp(out, p);
        return out.save({useObjectStreams:true}).then(function(bytes){
          return [{bytes:bytes, filename:fname(o, ""), label:"Download the PDF"}];
        });
      }
      var split = manualSplit(c.sides.length, o.reverseBacks);
      return half(out, split.fronts, lay, p).then(function(f){
        return half(out, split.backs, lay, p).then(function(bk){
          return [{bytes:f, filename:fname(o, "-1-fronts"), label:"1 — download the fronts"},
                  {bytes:bk, filename:fname(o, "-2-backs"), label:"2 — download the backs"}];
        });
      });
    }).then(function(files){
      var total = files.reduce(function(a, f){ return a + f.bytes.length; }, 0) / 1024;
      note.innerHTML = "Done: " + p.sheetsAfter + " sheet" + (p.sheetsAfter > 1 ? "s" : "") +
        (files.length > 1 ? ", two files" : "") + ", " + (total > 1024 ? (total / 1024).toFixed(1) + " MB" : Math.round(total) + " KB") + ".";
      offer(files);
      b.disabled = false;
    }).catch(function(e){
      note.textContent = "It could not be made: " + ((e && e.message) || "unknown error") + ".";
      b.disabled = false;
    });
  }
  function fname(o, extra){
    return state.name + (o.booklet ? "-booklet" : o.words ? "-words-only" : "-fewer-sheets") + extra + ".pdf";
  }
  function stamp(doc, p){
    doc.setTitle(state.name + (p.booklet ? " (booklet)" : " (fewer sheets)"));
    doc.setProducer("PDF Page Saver"); doc.setCreator("PDF Page Saver");
  }
  // copy some of the sides into their own file, keeping a blank where a side has nothing on it
  function half(out, list, lay, p){
    return LIB.PDFDocument.create().then(function(doc){
      var real = list.filter(function(i){ return i != null; });
      return doc.copyPages(out, real).then(function(copied){
        var at = 0;
        list.forEach(function(i){
          if(i == null) doc.addPage([lay.sheetW, lay.sheetH]);
          else doc.addPage(copied[at++]);
        });
        stamp(doc, p);
        return doc.save({useObjectStreams:true});
      });
    });
  }

  // ---------- the two-sheet test, so nobody guesses which way the stack goes ----------
  function testPrint(){
    var note = $("#test-note"), o = opts();
    note.textContent = "Making the test…";
    var dom = (state.plan && state.plan.dom) || {w:595.28, h:841.89};
    var lay = layout(o.booklet ? 2 : o.nUp, dom, o);
    function sheetDoc(labels){
      return LIB.PDFDocument.create().then(function(doc){
        return doc.embedFont(LIB.StandardFonts.HelveticaBold).then(function(f){
          labels.forEach(function(txt){
            var pg = doc.addPage([lay.sheetW, lay.sheetH]);
            if(txt == null) return;                                   // a sheet with nothing on this side
            pg.drawText("TOP OF THE SHEET", {x:40, y:lay.sheetH - 56, size:14, font:f, color:LIB.rgb(0.45, 0.45, 0.45)});
            pg.drawText(txt, {x:40, y:lay.sheetH / 2, size:34, font:f, color:LIB.rgb(0.1, 0.1, 0.1)});
          });
          doc.setTitle("Two-sheet test");
          return doc.save({useObjectStreams:true});
        });
      });
    }
    var split = manualSplit(4, o.reverseBacks);
    var backLabels = split.backs.map(function(i){ return i == null ? null : "BACK of sheet " + (i / 2 + 1); });
    sheetDoc(["FRONT of sheet 1", "FRONT of sheet 2"]).then(function(f){
      return sheetDoc(backLabels).then(function(b){
        note.innerHTML = "Print file 1, put the stack back in the tray, then print file 2. Sheet 1 should say FRONT of sheet 1 on one side and BACK of sheet 1 on the other, both the same way up. If the backs are on the wrong sheets, change the setting above and test again.";
        offer([{bytes:f, filename:"test-1-fronts.pdf", label:"1 — test fronts"},
               {bytes:b, filename:"test-2-backs.pdf", label:"2 — test backs"}], "#test-row");
      });
    }).catch(function(e){ note.textContent = "The test could not be made: " + ((e && e.message) || "unknown error"); });
  }

  var DL = null;
  function offer(files, where){
    var row = $(where || "#dl-row"); row.hidden = false; row.innerHTML = "";
    files.forEach(function(f, n){
      var a = document.createElement(DL ? "button" : "a");
      a.className = "btn" + (n === 0 ? " primary" : ""); a.textContent = f.label;
      if(DL){ a.onclick = function(){ DL.save({filename:f.filename, data:f.bytes}).catch(function(err){ $("#build-note").textContent = dlErr(err); }); }; }
      else {
        a.href = URL.createObjectURL(new Blob([f.bytes], {type:"application/pdf"}));
        a.setAttribute("download", f.filename); a.target = "_blank";
      }
      row.appendChild(a);
      var open = document.createElement("a");
      open.className = "btn sm"; open.textContent = files.length > 1 ? "open " + (n + 1) : "Open it in a new tab";
      open.href = URL.createObjectURL(new Blob([f.bytes], {type:"application/pdf"}));
      open.target = "_blank"; open.rel = "noopener";
      row.appendChild(open);
    });
  }

  function dlErr(e){
    var c = e && e.code;
    if(c === "declined") return "You turned the download down. The button is still here.";
    if(c === "too_large") return "The file is too big to save here. Open it in a new tab instead.";
    if(c === "rate_limited") return "One save at a time. Wait a moment and press it again.";
    return "It could not be saved here. Open it in a new tab instead.";
  }

  // ---------- wiring ----------
  var inp = $("#file");
  inp.addEventListener("change", function(){ pick(this.files[0]); });
  var dz = $("#drop");
  ["dragenter","dragover"].forEach(function(ev){ dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.add("over"); }); });
  ["dragleave","drop"].forEach(function(ev){ dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.remove("over"); }); });
  dz.addEventListener("drop", function(e){ if(e.dataTransfer.files && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });
  $("#cancel").onclick = function(){ state.cancel = true; };
  $$('input[name="nup"], input[name="dup"]').forEach(function(e){ e.addEventListener("change", syncOpts); });
  ["booklet","pair","words","fsize","flip-rev","trim","gsm"].forEach(function(id){ var el = $("#" + id); if(el) el.addEventListener("change", syncOpts); });
  $("#test-print").onclick = testPrint;
  function syncOpts(){
    var o = opts();
    $$('input[name="nup"]').forEach(function(e){ e.disabled = $("#booklet").checked; });
    $("#nup-note").hidden = !$("#booklet").checked;
    $("#pair").disabled = $("#words").checked;
    $("#trim").disabled = $("#words").checked;
    $("#fsize-row").hidden = !$("#words").checked;
    $("#hand-row").hidden = !o.manual;
    if(state.pages.length) update();
  }
  syncOpts();
  $("#range").addEventListener("change", applyRange);
  $("#range-go").onclick = applyRange;
  function applyRange(){
    var r = parseRange($("#range").value, state.pages.length);
    var msg = $("#range-msg");
    if(!r){ msg.textContent = ""; return; }
    if(r.error){ msg.textContent = r.error; msg.className = "hint bad-text"; return; }
    msg.textContent = ""; msg.className = "hint";
    state.pages.forEach(function(p){ state.keep[p.i] = !!r.keep[p.i + 1]; });
    update();
  }
  function clearRangeMsg(){ var m = $("#range-msg"); m.textContent = ""; m.className = "hint"; }
  $("#all-on").onclick = function(){ state.pages.forEach(function(p){ state.keep[p.i] = true; }); $("#range").value = ""; clearRangeMsg(); update(); };
  $("#all-off").onclick = function(){ state.pages.forEach(function(p){ state.keep[p.i] = false; }); clearRangeMsg(); update(); };
  $("#auto-again").onclick = function(){ state.keep = {}; Object.keys(state.auto.drop).forEach(function(k){ state.keep[k] = false; }); $("#range").value = ""; clearRangeMsg(); update(); };
  $("#start-over").onclick = function(){
    state.pages = []; state.bytes = null; state.built = null;
    $("#work").hidden = true; $("#grid-card").hidden = true; $("#dl-row").hidden = true;
    $("#drop-note").textContent = ""; $("#render-note").hidden = true; inp.value = "";
    window.scrollTo({top:0, behavior:"smooth"});
  };
  $$(".tabs button").forEach(function(b){
    b.onclick = function(){
      $$(".tabs button").forEach(function(x){ x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      $$("section.tab").forEach(function(s){ s.hidden = s.id !== PFX + "tab-" + b.getAttribute("data-tab"); });
    };
  });
  // thresholds, written where anyone can read them
  $("#thresh").innerHTML = "A page counts as <b>blank</b> under " + (BLANK * 100).toFixed(2) + "% covered, <b>almost empty</b> under " + (NEAR * 100) + "%, and <b>light</b> under " + (LIGHT * 100) + "%. Only a <i>last</i> page under " + (STRAY * 100).toFixed(1) + "% covered, about a line or two, is unticked for you.";
  if(!LIB){ fail("The PDF tools could not be loaded. Check your connection and reload the page."); $("#drop").hidden = true; }
  if(window.claude && window.claude.use){
    window.claude.use("downloads").then(function(d){ if(d) DL = d; }).catch(function(){});
  }
})();

})();
