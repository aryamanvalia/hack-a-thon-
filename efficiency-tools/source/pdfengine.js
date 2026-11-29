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
