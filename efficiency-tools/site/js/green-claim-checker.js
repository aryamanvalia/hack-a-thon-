(function(){
  var PFX = "gcc-";
  var ROOT = document.getElementById("tool-claims");
  // "#thing" means "#gcc-thing" inside this tool, so the tools cannot reach each other
  function fix(sel){
    return String(sel).replace(/#([A-Za-z][\w-]*)/g, function(_, id){ return "#" + PFX + id; })
                      .replace(/\[name="([^"]+)"\]/g, function(_, n){ return '[name="' + PFX + n + '"]'; });
  }
  // elements a tool builds at runtime keep their plain ids, so fall back to those.
  // Every lookup stays inside this tool's root either way, so tools cannot collide.
  var $ = function(s){ return ROOT.querySelector(fix(s)) || ROOT.querySelector(s); };
  var $$ = function(s){ var a = ROOT.querySelectorAll(fix(s)); if(!a.length) a = ROOT.querySelectorAll(s); return [].slice.call(a); };
  function $id(id){ return document.getElementById(PFX + id) || ROOT.querySelector("#" + id); }
// ==ENGINE-START==  pure logic, no DOM. Every verdict carries the rule it came from.
var CSRC = {
  ccpa: {short:"CCPA 2024", body:"Central Consumer Protection Authority, India",
    title:"Guidelines for Prevention and Regulation of Greenwashing or Misleading Environmental Claims, 2024 (issued 15 October 2024)",
    url:"https://consumeraffairs.nic.in/sites/default/files/file-uploads/latestnews/Draft%20Guidline%20with%20approval.pdf"},
  asci: {short:"ASCI", body:"Advertising Standards Council of India",
    title:"ASCI Guidelines for Advertisements making Environmental/Green Claims",
    url:"https://www.ascionline.in/wp-content/uploads/2024/01/PR-Guidelines-for-Enviormental-Green-Claims-Final.pdf"},
  ftc:  {short:"FTC", body:"US Federal Trade Commission",
    title:"Green Guides, 16 CFR Part 260 (Environmental Claims: Summary of the Green Guides)",
    url:"https://ftc.gov/business-guidance/resources/environmental-claims-summary-green-guides"},
  un:   {short:"UN", body:"United Nations",
    title:"Sustainable Development Goal 12, target 12.8: relevant information and awareness for sustainable development",
    url:"https://sdgs.un.org/goals/goal12"}
};

// verdicts, strongest first
var V = {
  fail:   {rank:4, label:"Not sayable as written", kind:"bad"},
  qualify:{rank:3, label:"Needs a qualifier",      kind:"warn"},
  proof:  {rank:2, label:"Needs evidence on the pack", kind:"warn"},
  ok:     {rank:1, label:"Fine as written",        kind:"ok"},
  note:   {rank:0, label:"Not what people think",  kind:"info"},
  exempt: {rank:0, label:"Not a claim",            kind:"info"}
};

// words that say WHICH part of the thing a claim is about
var PART = /\b(bottle|cap|lid|sleeve|label|carton|box|film|wrapper|pouch|tray|pump|sachet|packaging|pack|container|liner|inner|outer|tube|jar|bag|carton board|paperboard|cardboard|shrink|seal|straw|spoon|cutlery|contents|product|formula)\b/i;

function quals(s){
  return {
    part: PART.test(s),
    pct: /\d+(\.\d+)?\s*(%|per\s?cent)/i.test(s),
    where: /(where facilities exist|where available|check locally|may not be recycl|not recycl\w* in your|kerbside|curbside|recycling facilities|collection point|drop[- ]off|store drop)/i.test(s),
    home: /\bhome\b/i.test(s),
    industrial: /\b(industrial(ly)?|commercial(ly)?|municipal|in[-\s]vessel)\b/i.test(s),
    cert: /(certifi\w+|accredited|iso\s?\d{3,}|is\s?\d{4,}|cpcb|fsc|tuv|t[uü]v|ok\s?compost|din\s?certco|bpi|seedling logo|licen[cs]e\s?(no|number))/i.test(s),
    time: /\b\d+\s*(day|days|week|weeks|month|months|year|years)\b/i.test(s),
    link: /(qr\s?code|scan\b|www\.|https?:|visit\s|see\s+(our\s+)?(website|pack))/i.test(s),
    basis: /\b(than|compared (to|with)|versus|vs\.?|previous|earlier|our old)\b/i.test(s),
    plan: /\b(plan|roadmap|milestone|how we|steps)\b/i.test(s),
    year: /\b20[2-5]\d\b/.test(s),
    cond: /\b(in|within|under)\s+\d+\s*(day|days|week|weeks|month|months|year|years)\b/i.test(s)
  };
}

// ---------- the rule table ----------
// Each rule finds a kind of claim and decides on it. decide() returns {v, why, fix, src, extra}
var RULES = [
  {
    id:"generic", label:"Vague green word",
    find:/\b(eco[-\s]?friendly|ecofriendly|environment(ally)?[-\s]friendly|earth[-\s]friendly|planet[-\s]friendly|kind to the (planet|earth)|good for the (planet|earth|environment)|green(?!\s*(dot|punkt))|clean|natural|sustainable|eco|pure|responsible|conscious)\b/gi,
    decide:function(c){
      // words with an everyday meaning are only a green claim in a green sentence
      var rest = c.sentence.replace(c.match, " ");
      if(/^(clean|pure|responsible|conscious)$/i.test(c.match.trim()) &&
         !/(environment|planet|earth|eco|green|sustainab|carbon|plastic|recycl|climate|organic|biodegrad|compost|waste|emission|footprint|ingredient)/i.test(rest)) return null;
      // a vague word is only acceptable when a specific, checkable attribute sits beside it.
      // "100%" is not one of those: a percentage of nothing checkable is still nothing checkable.
      var specific = /(recycl|compost|biodegrad|refill|reused?|renewable|solar|wind|FSC|certified)/i.test(c.sentence);
      if(specific && (c.q.part || c.q.cert)) return {v:"qualify",
        why:"The vague word is doing the work here even though a specific claim sits next to it. The specific claim is what should be on the pack; the vague one adds nothing a buyer can check.",
        fix:"Drop the vague word and lead with the specific claim.", src:["ccpa", "ftc"]};
      return {v:"fail",
        why:"A general environmental claim with nothing to check. India's guidelines list terms like clean, green, eco-friendly, natural and sustainable as ones that may not be used without adequate qualifiers, substantiation and disclosure. The FTC says an unqualified general benefit claim is deceptive because it suggests every environmental benefit at once, and is difficult to substantiate, if not impossible.",
        fix:"Replace it with one specific, measurable attribute: what, which part, how much.",
        src:["ccpa", "ftc", "asci"],
        extra:"ASCI adds that a disclaimer, a QR code or a website link cannot rescue an absolute claim like this. The claim itself has to change."}
    }
  },
  {
    id:"recyclable", label:"Recyclable",
    find:/\b(100\s*%\s*)?recyclab(le|ility)\b|\bplease recycle\b|\brecycle me\b/gi,
    decide:function(c){
      if(c.q.where && c.q.part) return {v:"ok",
        why:"It says which part, and it warns that collection depends on where you live. That is what the rule asks for.", fix:"", src:["ftc", "ccpa"]};
      if(!c.q.where) return {v:"qualify",
        why:"An unqualified recyclable claim is only safe where recycling facilities reach at least 60% of the people the product is sold to. Below that it has to be qualified, and the weaker the access the stronger the wording has to be.",
        fix:"Add where it can actually be recycled, for example “may not be recyclable in your area”" + (c.q.part ? "." : ", and name the part: the bottle, the cap, the sleeve."),
        src:["ftc", "ccpa"]};
      return {v:"qualify",
        why:"It warns about facilities but does not say which part of the pack is recyclable. A bottle, its sleeve and its pump are three different answers.",
        fix:"Name the component the claim is about.", src:["ccpa", "asci"]};
    }
  },
  {
    id:"degradable", label:"Biodegradable or degradable",
    find:/\b(oxo[-\s]?)?(bio[-\s]?degradable|degradable|biodegrades?|breaks? down naturally|returns? to nature)\b/gi,
    decide:function(c){
      var oxo = /oxo/i.test(c.match);
      if(oxo) return {v:"fail",
        why:"Oxo-degradable plastic fragments into smaller pieces rather than breaking down completely, so the claim does not describe what happens to it.",
        fix:"Remove the claim.", src:["ftc", "ccpa"]};
      if(c.q.cond && c.q.cert) return {v:"ok",
        why:"It gives a timeframe and points at evidence, which is what an unqualified claim is missing.", fix:"", src:["ftc", "ccpa"]};
      return {v:c.q.cond ? "proof" : "fail",
        why:"An unqualified degradable claim needs proof that the whole thing breaks down and returns to nature within a reasonably short period after the way it is normally thrown away — the FTC treats one year as the limit for solid waste. Anything heading to landfill, an incinerator or a recycling plant will not do that, so it cannot carry the claim unqualified.",
        fix:"Say in what conditions and in what time, and point to the test behind it — or drop the claim.",
        src:["ftc", "ccpa"]};
    }
  },
  {
    id:"compostable", label:"Compostable",
    find:/\bcompostab(le|ility)\b|\bcompost at home\b/gi,
    decide:function(c){
      if((c.q.home || c.q.industrial) && c.q.cert) return {v:"ok",
        why:"It says which kind of composting and names a certification. That is the shape the rule asks for.", fix:"", src:["ftc", "ccpa"]};
      if(c.q.home || c.q.industrial) return {v:"proof",
        why:"It says which kind of composting but points at no certification. India's guidelines require claims of this kind to be backed by credible certification, reliable scientific evidence or independent verification.",
        fix:"Add the certification and its number.", src:["ccpa", "asci"]};
      return {v:"qualify",
        why:"Compostable has to be qualified when the thing cannot be composted at home safely and promptly, or when industrial facilities are not available to most buyers. Most of India has no industrial composting collection, so an unqualified claim will mislead.",
        fix:"Say home or industrial, name the certification, and say what to do with it.",
        src:["ftc", "ccpa"]};
    }
  },
  {
    id:"recycled", label:"Recycled content",
    find:/\b(\d+(\.\d+)?\s*%\s*)?(post[-\s]?consumer|pre[-\s]?consumer|recycled(\s+(content|material|plastic|paper|pet|rpet))?)\b|\brPET\b/gi,
    decide:function(c){
      if(c.q.pct && c.q.part) return {v:"ok",
        why:"It gives a figure and says which part it applies to.", fix:"", src:["ftc", "ccpa"]};
      if(c.q.pct) return {v:"qualify",
        why:"The figure is there but not what it applies to. A pack that is 30% recycled overall and one whose bottle is 30% recycled are different things.",
        fix:"Say which component the percentage is for.", src:["ftc", "ccpa"]};
      return {v:"qualify",
        why:"A recycled claim counts only material diverted from the waste stream, and a partly recycled product has to say how much.",
        fix:"State the percentage and the component, for example “bottle made from 30% recycled plastic”.", src:["ftc", "ccpa"]};
    }
  },
  {
    id:"freeof", label:"Free-of claim",
    find:/\b(free[-\s]?of\s+\w+|[\w]+[-\s]free|no\s+(added\s+)?(chemicals?|plastics?|toxins?)|non[-\s]?toxic|cruelty[-\s]?free)\b/gi,
    decide:function(c){
      var m = c.match.toLowerCase();
      if(/plastic/.test(m)) return null;                     // its own rule handles that one
      // a diet or comfort claim is not an environmental claim: do not cry wolf over sugar-free
      var SUBST = /(chemical|toxin|toxic|bpa|phthalate|paraben|sulph?ate|microplastic|palm oil|pfas|lead|mercury|formaldehyde|ammonia|bleach|dye|silicone|cruelty|pesticide|petroleum|solvent|aerosol|cfc)/i;
      if(/[-\s]free\b/.test(m) && !SUBST.test(m)) return null;
      if(/chemical[-\s]?free|free[-\s]?of\s+chemicals|no\s+chemicals/.test(m)) return {v:"fail",
        why:"Everything is made of chemicals, water included, so the claim cannot be true of any product.",
        fix:"Name the specific substance that is absent.", src:["ftc", "asci"]};
      if(/non[-\s]?toxic|toxin[-\s]?free/.test(m)) return {v:"proof",
        why:"Non-toxic needs competent and reliable scientific evidence that the product is safe for people and for the environment, not just for people.",
        fix:"Point to the evidence, or narrow the claim to the substance you mean.", src:["ftc", "ccpa"]};
      if(/cruelty[-\s]?free/.test(m)) return {v:"proof",
        why:"India's guidelines name cruelty-free as a term that may not be used without adequate qualifiers, substantiation and disclosure.",
        fix:"Name the standard and who certified it.", src:["ccpa"]};
      return {v:"proof",
        why:"A free-of claim holds only if there is no more than a trace of the substance, it was not deliberately added, and nothing with a similar risk was used in its place. Boasting that something is absent when it was never used in that kind of product is itself misleading.",
        fix:"Keep it only if the substance is normally present in products like this, and say what replaced it.",
        src:["ftc", "asci"]};
    }
  },
  {
    id:"plasticfree", label:"Plastic-free",
    find:/\bplastic[-\s]?free\b|\bno plastic\b|\bzero plastic\b/gi,
    decide:function(c){
      return {v:"proof",
        why:"This one is usually about the whole pack when it is only true of one part. Linings, windows, laminates, tapes and labels are the usual exceptions.",
        fix:"Say which part is plastic-free, and what the rest is made of.", src:["ccpa", "asci"]};
    }
  },
  {
    id:"carbon", label:"Carbon claim",
    find:/\b(carbon[-\s]?neutral|net[-\s]?zero|climate[-\s]?(positive|neutral)|carbon[-\s]?negative|carbon[-\s]?offsets?|co2[-\s]?neutral|zero emissions?)\b/gi,
    decide:function(c){
      if(c.q.cert && c.q.link) return {v:"proof",
        why:"Carbon claims rest on accounting nobody can see from the pack. They are allowed where the evidence is disclosed and genuinely reachable, and this one at least points somewhere.",
        fix:"Make sure the disclosure says what is counted and what is only offset.", src:["ccpa", "ftc"]};
      return {v:"proof",
        why:"India's guidelines name carbon-neutral as a term needing qualifiers, substantiation and disclosure. The FTC adds that offsets need sound accounting, must not be sold twice, must disclose when the reduction is more than two years away, and cannot cover a reduction the law already required.",
        fix:"Say what is actually reduced and what is offset, who verified it, and where the figures are.",
        src:["ccpa", "ftc"]};
    }
  },
  {
    id:"refillable", label:"Refillable or reusable",
    find:/\b(refillable|reusable|refill pack|returnable)\b/gi,
    decide:function(c){
      return {v:"proof",
        why:"The claim only holds if a refill route actually exists for the buyer: a refill product on sale, or a collection and refill system.",
        fix:"Say where the refill comes from.", src:["ftc", "ccpa"]};
    }
  },
  {
    id:"comparative", label:"Comparison",
    find:/\b(greener|more eco|more sustainable|better for the (planet|environment)|less plastic|\d+(\.\d+)?\s*%\s*less|reduced plastic|lighter pack)\b/gi,
    decide:function(c){
      if(c.q.basis && (c.q.pct || c.q.part)) return {v:"ok",
        why:"It says how much less and what it is being compared with.", fix:"", src:["ftc", "asci", "ccpa"]};
      return {v:"qualify",
        why:"A comparison has to say what it is measured against — your own earlier pack or a competitor's — and by how much. India's guidelines require the comparison to rest on verifiable data that is disclosed, and to state exactly which aspects are compared.",
        fix:"Give the amount and the thing compared, for example “10% less plastic than our 2024 bottle”.",
        src:["ccpa", "ftc", "asci"]};
    }
  },
  {
    id:"aspirational", label:"Promise about the future",
    find:/\b(by\s+20[2-5]\d|committed to|we aim|aiming to|our goal|working towards|will be|pledge|journey to)\b/gi,
    decide:function(c){
      var green = /(zero|neutral|plastic|recycl|sustainab|emission|carbon|waste|green)/i.test(c.sentence);
      if(!green) return null;                      // a promise about something else is not our business
      if(c.q.plan || c.q.link) return {v:"proof",
        why:"A promise about the future is allowed where there is a clear, actionable plan behind it, and this one points at something.",
        fix:"Make sure the plan is the thing at the other end of that link.", src:["ccpa", "asci"]};
      return {v:"proof",
        why:"Aspirational claims may be made only when clear and actionable plans exist explaining how the target will be reached.",
        fix:"Point to the plan, with dates and steps.", src:["ccpa", "asci"]};
    }
  },
  {
    id:"seal", label:"Symbol or certification",
    find:/\b(green dot|der gr[uü]ne punkt|m[oö]bius|resin (code|identification)|recycling symbol|eco[-\s]?label|certified by|iso\s?14001|iso\s?14021|fsc|pefc|energy star|ecomark)\b/gi,
    decide:function(c){
      if(/green dot|gr[uü]ne punkt/i.test(c.match)) return {v:"note",
        why:"The Green Dot means a fee was paid into a packaging recovery scheme. It says nothing about whether this pack can be recycled, and buyers read it the other way.",
        fix:"Do not rely on it to carry a recyclability message.", src:["ftc", "asci"]};
      if(/m[oö]bius|resin|recycling symbol/i.test(c.match)) return {v:"note",
        why:"The triangle with a number is a resin identification code. It tells a sorter which plastic this is; it does not promise the thing is collected or recycled anywhere.",
        fix:"If you mean recyclable, say so properly and say where.", src:["ftc", "asci"]};
      return {v:"proof",
        why:"A seal has to make clear what it was given for, and the certifier has to be accredited by a national or international body. A seal that does not convey the basis of the certification is itself a problem.",
        fix:"Name the certifier and what they assessed.", src:["asci", "ftc"]};
    }
  },
  {
    id:"resin", label:"Resin code",
    find:/\b(PET|PETE|HDPE|PVC|LDPE|PP|PS|OTHER)\s*\b(?=[\s\d]|$)|♺|♳|♴|♵|♶|♷|♸|♹/g,
    decide:function(c){
      return {v:"note",
        why:"A resin code names the plastic. It is not a recyclability claim, and it is not a promise that anyone collects it.",
        fix:"Keep it — sorters need it — but do not let it stand in for a recycling instruction.", src:["ftc", "asci"]};
    }
  },
  {
    id:"puffery", label:"Puffery",
    find:/\b(the best|world'?s best|amazing|wonderful|loved by|nature'?s finest|purely delightful|simply the best)\b/gi,
    decide:function(c){
      return {v:"exempt",
        why:"Obvious hyperbole and puffery are excluded from the definition of greenwashing, as are green colour schemes and leafy pictures on their own.",
        fix:"", src:["ccpa"]};
    }
  }
];

// claims that cannot both be true of one item
var CONFLICTS = [
  {a:"compostable", b:"recyclable", t:"Compostable and recyclable on the same item send it to two different bins, and a compostable item in the recycling stream is a contaminant. Say which one you actually want people to do."},
  {a:"degradable", b:"recyclable", t:"Material designed to break down is a contaminant in a recycling stream. Claiming both tells the sorter and the buyer opposite things."},
  {a:"plasticfree", b:"resin", t:"A plastic-free claim sits next to a resin code on this label. One of them is wrong, or the claim is only about part of the pack and does not say so."},
  {a:"plasticfree", b:"recyclable", t:"If it is plastic-free, say what the material actually is, because the recycling route depends on it."}
];

function sentences(text){
  var parts = String(text || "").split(/(?:\r?\n|(?<=[.!?;])\s+)/);
  var out = [], at = 0, src = String(text || "");
  parts.forEach(function(p){
    var i = src.indexOf(p, at);
    if(i < 0) i = at;
    out.push({t:p, start:i});
    at = i + p.length;
  });
  return out.filter(function(s){ return s.t.trim().length; });
}

function check(text, juris){
  var jur = juris || "both", found = [], seen = {};
  var sents = sentences(text);
  sents.forEach(function(sn){
    RULES.forEach(function(rule){
      var re = new RegExp(rule.find.source, rule.find.flags);
      var m;
      while((m = re.exec(sn.t)) !== null){
        if(m[0] === ""){ re.lastIndex++; continue; }
        var key = rule.id + "|" + m[0].toLowerCase().trim();
        if(!m[0].trim()) continue;
        if(seen[key]) continue;                       // the same claim once, however often it is printed
        seen[key] = 1;
        var c = {match:m[0], sentence:sn.t, q:quals(sn.t), juris:jur};
        var d = rule.decide(c);
        if(!d) continue;
        var srcs = (d.src || []).filter(function(s){
          if(jur === "in") return s !== "ftc";
          if(jur === "us") return s !== "ccpa" && s !== "asci";
          return true;
        });
        if(!srcs.length && (d.v === "fail" || d.v === "qualify" || d.v === "proof")){
          // the only rule behind this verdict belongs to another country: say so instead of ruling
          srcs = (d.src || []);
          d = {v:"note", why:"In the place you chose, no rule in this tool covers this. " + d.why, fix:d.fix, src:srcs};
        }
        found.push({
          rule:rule.id, label:rule.label, text:m[0].trim(), sentence:sn.t.trim(),
          at:sn.start + m.index, verdict:d.v, why:d.why, fix:d.fix || "",
          sources:srcs, extra:d.extra || ""
        });
      }
    });
  });
  // claims that fight each other
  var ids = {};
  found.forEach(function(f){ if(f.verdict !== "exempt") ids[f.rule] = true; });
  var conflicts = CONFLICTS.filter(function(k){ return ids[k.a] && ids[k.b]; })
    .map(function(k){ return {t:k.t, a:k.a, b:k.b}; });
  // did anything say which part of the thing it is about?
  var anyPart = found.some(function(f){ return PART.test(f.sentence); });
  var scope = (!anyPart && found.some(function(f){ return f.verdict !== "exempt" && f.verdict !== "note"; }))
    ? "Nothing on this label says whether the claims are about the product, the packaging, or only part of it. Both Indian rulebooks require that to be clear, and it is where most misleading labels hide."
    : "";
  found.sort(function(a, b){ return V[b.verdict].rank - V[a.verdict].rank || a.at - b.at; });
  return {claims:found, conflicts:conflicts, scope:scope, counts:tally(found), juris:jur, empty:!found.length};
}

function tally(found){
  var t = {fail:0, qualify:0, proof:0, ok:0, note:0, exempt:0};
  found.forEach(function(f){ t[f.verdict]++; });
  t.total = found.length;
  t.problems = t.fail + t.qualify + t.proof;
  return t;
}

// a one-line summary that does not overstate what a text check can know
function headline(r){
  if(r.empty) return "No environmental claims found in this text.";
  var t = r.counts;
  if(!t.problems) return "Nothing here breaks a rule in this tool.";
  var bits = [];
  if(t.fail) bits.push(t.fail + " that cannot be said as written");
  if(t.qualify) bits.push(t.qualify + " missing a qualifier");
  if(t.proof) bits.push(t.proof + " needing evidence on the pack");
  return t.total + " claim" + (t.total > 1 ? "s" : "") + " found: " + bits.join(", ") + ".";
}

// the rule-written replacement label: only claims that survive, each with what it needs
function rewrite(r){
  var lines = [];
  r.claims.forEach(function(c){
    if(c.verdict === "ok") lines.push(c.sentence.trim());
    else if(c.verdict === "qualify" || c.verdict === "proof") lines.push("[" + c.label + "] " + c.fix);
  });
  return lines.filter(function(v, i, a){ return a.indexOf(v) === i; });
}
// ==ENGINE-END==
if(typeof module !== "undefined") module.exports = {check, headline, rewrite, quals, sentences, RULES, CSRC, V, CONFLICTS};

// ---------- UI ----------
(function(){
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  var AI = {sample:null, ctl:null, images:false}, DL = null;
  var state = {result:null, text:"", juris:"both"};
  try{ window.__claims = state; }catch(e){}

  var SAMPLES = {
    shampoo: "100% Natural & Eco-Friendly Shampoo\n" +
      "Our bottle is made from 30% recycled plastic.\n" +
      "Recyclable. Biodegradable formula.\n" +
      "Carbon neutral by 2030.\n" +
      "Green Dot · PET 1\n" +
      "The best shampoo in the world.",
    honest: "Bottle made from 30% recycled plastic.\n" +
      "Bottle recyclable where facilities exist.\n" +
      "Cap is not recyclable: please put it in the bin.\n" +
      "Refill pouches on sale at our stores.",
    snack: "Sustainably sourced. Plastic-free packaging.\n" +
      "Compostable wrapper. Sugar-free.\n" +
      "Kind to the planet.\n" +
      "Certified by EcoLabel."
  };

  function srcTag(k){
    var s = CSRC[k]; if(!s) return "";
    return '<a class="tag src" href="' + s.url + '" target="_blank" rel="noopener" title="' + esc(s.body + " — " + s.title) + '">' + esc(s.short) + '</a>';
  }
  function srcTags(list){ return (list || []).map(srcTag).join(""); }

  // ---------- running the check ----------
  function run(){
    var text = $("#label").value;
    state.text = text;
    state.juris = ($$('input[name="juris"]').filter(function(e){ return e.checked; })[0] || {value:"both"}).value;
    if(!text.trim()){ $("#out").hidden = true; $("#empty-note").hidden = false; return; }
    $("#empty-note").hidden = true;
    state.result = check(text, state.juris);
    render();
  }
  function render(){
    var r = state.result, t = r.counts;
    var h = '<h2 style="margin-top:0">' + esc(headline(r)) + '</h2>';
    if(!r.empty){
      h += '<div class="chips">' +
        chip(t.fail, "Cannot be said", "bad") + chip(t.qualify, "Needs a qualifier", "warn") +
        chip(t.proof, "Needs evidence", "warn") + chip(t.ok, "Fine", "ok") +
        chip(t.note, "Misread symbol", "info") + chip(t.exempt, "Puffery, not a claim", "info") + '</div>';
      h += '<div class="marked">' + marked(state.text, r.claims) + '</div>';
    }
    if(r.scope) h += '<div class="callout warn"><b>Which part is this about?</b> ' + esc(r.scope) + ' ' + srcTags(["ccpa", "asci"]) + '</div>';
    r.conflicts.forEach(function(c){
      h += '<div class="callout bad"><b>These two cannot both be right.</b> ' + esc(c.t) + '</div>';
    });
    h += groups(r.claims).map(card).join("");
    if(!r.empty) h += rewriteBlock(r);
    $("#out").innerHTML = h;
    $("#out").hidden = false;
    wire();
  }
  function chip(n, label, kind){
    if(!n) return "";
    return '<span class="chip ' + kind + '"><b>' + n + '</b> ' + esc(label) + '</span>';
  }
  // the same rule firing on several words gets one card, not one card each
  function groups(claims){
    var by = {}, order = [];
    claims.forEach(function(c){
      var k = c.rule + "|" + c.verdict;
      if(!by[k]){ by[k] = {rule:c.rule, verdict:c.verdict, label:c.label, why:c.why, fix:c.fix, extra:c.extra, sources:c.sources, texts:[]}; order.push(k); }
      if(by[k].texts.indexOf(c.text) < 0) by[k].texts.push(c.text);
    });
    return order.map(function(k){ return by[k]; });
  }
  function card(c){
    var v = V[c.verdict];
    return '<div class="claim ' + v.kind + '">' +
      '<div class="claim-top"><span class="pill2 ' + v.kind + '">' + esc(v.label) + '</span>' +
      '<span class="claim-label">' + esc(c.label) + (c.texts.length > 1 ? " · " + c.texts.length + " on this label" : "") + '</span></div>' +
      '<blockquote>' + c.texts.map(function(t){ return "“" + esc(t) + "”"; }).join("  ") + '</blockquote>' +
      '<p>' + esc(c.why) + ' ' + srcTags(c.sources) + '</p>' +
      (c.extra ? '<p class="hint">' + esc(c.extra) + '</p>' : '') +
      (c.fix ? '<p class="fix"><b>What would work:</b> ' + esc(c.fix) + '</p>' : '') +
      '</div>';
  }
  // the label with every claim underlined in its own colour
  function marked(text, claims){
    var spans = claims.slice().sort(function(a, b){ return a.at - b.at; });
    var out = "", at = 0;
    spans.forEach(function(c){
      if(c.at < at) return;                       // claims that overlap: mark the first only
      out += esc(text.slice(at, c.at));
      out += '<mark class="m-' + V[c.verdict].kind + '" title="' + esc(V[c.verdict].label) + ': ' + esc(c.label) + '">' + esc(text.substr(c.at, c.text.length)) + '</mark>';
      at = c.at + c.text.length;
    });
    out += esc(text.slice(at));
    return out.replace(/\n/g, "<br>");
  }
  function rewriteBlock(r){
    var lines = rewrite(r);
    var h = '<div class="card inner"><h3 style="margin-top:0">A label that would pass</h3>';
    if(!lines.length) h += '<p class="hint">Nothing here needs changing.</p>';
    else {
      h += '<p class="hint">Claims that already work are kept word for word. The rest are replaced by what the rule actually asks for, in square brackets, for you to fill in.</p>';
      h += '<pre id="rewrite-text">' + esc(lines.join("\n")) + '</pre>';
    }
    h += '<div class="actions">' +
      '<button type="button" class="btn" id="copy-rw">Copy it</button>' +
      '<button type="button" class="btn" id="report">Download the report</button>' +
      (AI.sample ? '<button type="button" class="btn" id="ai-rw">Ask AI to word it nicely</button><button type="button" class="btn sm" id="ai-rw-stop" hidden>Stop</button>' : '') +
      '</div><p class="hint" id="rw-note"></p><div id="ai-rw-out"></div></div>';
    return h;
  }
  function wire(){
    var cp = $("#copy-rw"); if(cp) cp.onclick = function(){
      var el = $("#rewrite-text");
      copy(el ? el.textContent : "", cp);
    };
    var rp = $("#report"); if(rp) rp.onclick = report;
    var ai = $("#ai-rw"); if(ai) ai.onclick = aiRewrite;
    var st = $("#ai-rw-stop"); if(st) st.onclick = function(){ if(AI.ctl) AI.ctl.abort(); };
  }
  function copy(text, btn){
    var old = btn.textContent;
    try{
      navigator.clipboard.writeText(text).then(function(){ btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = old; }, 1200); },
        function(){ selectIt(); });
    }catch(e){ selectIt(); }
    function selectIt(){
      var el = $("#rewrite-text"); if(!el) return;
      var rng = document.createRange(); rng.selectNodeContents(el);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rng);
      btn.textContent = "Selected: press copy";
      setTimeout(function(){ btn.textContent = old; }, 1800);
    }
  }

  // ---------- the report ----------
  function report(){
    var r = state.result;
    var when = new Date().toISOString().slice(0, 10);
    var css = "body{font:15px/1.55 system-ui,Segoe UI,Arial,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#1c2420}" +
      "h1{font-size:1.4rem}blockquote{margin:6px 0;padding:6px 10px;border-left:3px solid #999;background:#f6f5f0}" +
      ".c{border:1px solid #ddd;border-radius:10px;padding:10px 12px;margin:10px 0}" +
      ".bad{background:#fdeaea}.warn{background:#fff3d4}.ok{background:#e1f2e8}.info{background:#eef1ef}" +
      ".v{font-weight:700}.s{color:#555;font-size:.85rem}";
    var h = "<h1>Green claim check</h1><p class='s'>" + esc(when) + " · rules applied: " +
      (r.juris === "in" ? "India" : r.juris === "us" ? "United States" : "India and United States") + "</p>" +
      "<p><b>" + esc(headline(r)) + "</b></p>" +
      "<h2>The label</h2><blockquote>" + esc(state.text).replace(/\n/g, "<br>") + "</blockquote>";
    if(r.scope) h += "<div class='c warn'><b>Which part is this about?</b> " + esc(r.scope) + "</div>";
    r.conflicts.forEach(function(c){ h += "<div class='c bad'><b>Cannot both be right.</b> " + esc(c.t) + "</div>"; });
    h += "<h2>Claim by claim</h2>";
    groups(r.claims).forEach(function(c){
      h += "<div class='c " + V[c.verdict].kind + "'><p class='v'>" + esc(V[c.verdict].label) + " — " + esc(c.label) + "</p>" +
        "<blockquote>" + c.texts.map(esc).join("  ·  ") + "</blockquote><p>" + esc(c.why) + "</p>" +
        (c.extra ? "<p class='s'>" + esc(c.extra) + "</p>" : "") +
        (c.fix ? "<p><b>What would work:</b> " + esc(c.fix) + "</p>" : "") +
        "<p class='s'>Rule: " + c.sources.map(function(k){ return esc(CSRC[k].body) + ", " + esc(CSRC[k].title); }).join("; ") + "</p></div>";
    });
    var lines = rewrite(r);
    if(lines.length) h += "<h2>A label that would pass</h2><blockquote>" + esc(lines.join("\n")).replace(/\n/g, "<br>") + "</blockquote>";
    h += "<h2>What this check cannot do</h2><ul>" +
      "<li>It reads words, not evidence. It cannot tell you whether a claim is true, only whether it is sayable.</li>" +
      "<li>It cannot verify a certificate, a test report or a licence number.</li>" +
      "<li>It is not legal advice. Every verdict names the rule it came from, so you can read that rule yourself.</li></ul>" +
      "<p class='s'>Sources: " + Object.keys(CSRC).map(function(k){ return esc(CSRC[k].title) + " — " + esc(CSRC[k].url); }).join("<br>") + "</p>";
    var doc = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Green claim check</title><style>' + css + '</style></head><body>' + h + '</body></html>';
    var name = "green-claim-check-" + when + ".html";
    if(DL) DL.save({filename:name, data:doc}).catch(function(e){ $("#rw-note").textContent = dlErr(e); });
    else {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([doc], {type:"text/html"}));
      a.download = name; a.click();
    }
  }
  function dlErr(e){
    var c = e && e.code;
    if(c === "declined") return "You turned the download down.";
    if(c === "rate_limited") return "One save at a time. Try again in a moment.";
    return "It could not be saved here.";
  }

  // ---------- AI: reads a photo, and may suggest wording. It never decides a verdict. ----------
  function aiErr(e){
    var cc = e && e.code;
    if(cc && String(cc).indexOf("ocr") === 0) return window.EffOCR.why(e);
    if(window.EffAI && ["blocked","http","empty","not_json","bad_image","no_key"].indexOf(cc) >= 0)
      return window.EffAI.why(e);
    var c = e && e.code;
    if(c === "not_granted") return "You turned the AI helper down. Everything else still works.";
    if(c === "rate_limited") return "The AI helper is busy. Wait a moment and try again.";
    if(c === "cancelled") return "";
    return "The AI helper could not be reached. Type the words in instead.";
  }
  function shrink(file, maxPx){
    return new Promise(function(res, rej){
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function(){
        var s = Math.min(1, (maxPx || 1600) / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){ b ? res(b) : rej({code:"bad_image"}); }, "image/jpeg", 0.85);
      };
      img.onerror = function(){ URL.revokeObjectURL(url); rej({code:"bad_image"}); };
      img.src = url;
    });
  }
  /* Three possible ways to get the words off a packet, and you choose.
     Whichever runs, the verdicts afterwards are decided by the rules alone. */
  function readers(){
    /* your own key comes first once you have set one: you chose it on purpose */
    var out = [];
    if(window.EffAI && window.EffAI.on()) out.push({id:"gemini", label:"Your Gemini key (" + window.EffAI.modelName() + ")"});
    if(AI.sample && AI.images) out.push({id:"builtin", label:"Built-in reader (no setup)"});
    out.push({id:"ocr", label:"On-device OCR (no key, no service)"});
    return out;
  }
  function chosenReader(){
    var sel = $("#reader"), list = readers();
    var want = sel && sel.value;
    for(var i = 0; i < list.length; i++) if(list[i].id === want) return want;
    return list[0].id;
  }
  function renderReaders(){
    var row = $("#reader-row"), sel = $("#reader");
    if(!row || !sel) return;
    var list = readers(), keep = sel.value;
    sel.innerHTML = list.map(function(r){
      return '<option value="' + r.id + '">' + esc(r.label) + '</option>'; }).join("");
    if(list.some(function(r){ return r.id === keep; })) sel.value = keep;
    row.hidden = list.length < 2;
  }

  function readPhoto(file){
    if(!file) return;
    var note = $("#photo-note"), how = chosenReader();
    var bar = $("#ocr-bar");
    if(AI.ctl) AI.ctl.abort();
    AI.ctl = new AbortController();

    function landed(txt, who){
      txt = String(txt || "").trim();
      if(bar) bar.hidden = true;
      if(!txt){ note.textContent = "Nothing could be read from that photo. Try a closer, straighter shot."; return; }
      $("#label").value = txt;
      note.innerHTML = "<b>Read by " + esc(who) + ".</b> Check the words are right before you trust the " +
        "result \u2014 every reader misreads things, and the verdicts below are only as good as these words.";
      run();
    }
    function failed(e, who){
      if(bar) bar.hidden = true;
      note.innerHTML = '<span class="bad-text">' + esc(who + ": " + aiErr(e)) + "</span>";
    }

    if(how === "ocr"){
      note.textContent = "Reading the words on the pack, here in the page\u2026";
      if(bar){ bar.hidden = false; bar.firstChild.style.width = "0%"; }
      /* no shrinking first: the reader does its own scaling up, and starting from
         the full-size photo is the single biggest thing that improves OCR */
      Promise.resolve(file).then(function(blob){
        return window.EffOCR.read(blob, function(p){
          if(bar) bar.firstChild.style.width = Math.round(p * 100) + "%";
        });
      }).then(function(txt){ landed(txt, "on-device OCR"); },
              function(e){ failed(e, "OCR"); });
      return;
    }

    var PROMPT = "Copy out every word printed on this packaging, exactly as it appears, one line per line " +
      "of text. Do not translate, correct, summarise or explain anything, and add no words of your own. " +
      "If a word is unreadable, write [?] in its place.";
    note.textContent = "Reading the pack\u2026";

    if(how === "gemini"){
      shrink(file).then(function(blob){
        return window.EffAI.ask(PROMPT + " Reply as JSON: {\"text\":\"<the words, newline separated>\"}",
                                [blob], {signal:AI.ctl.signal});
      }).then(function(d){ landed(d && d.text, "your Gemini key"); },
              function(e){ failed(e, "Gemini"); });
      return;
    }

    if(!AI.sample){ note.textContent = "No reader is available here. Type the words in instead."; return; }
    shrink(file).then(function(blob){
      return AI.sample(PROMPT + " Reply with the words only.",
        {images:[blob], signal:AI.ctl.signal, modelTier:"default", cache:false});
    }).then(function(res){ landed(res && res.text, "the built-in reader"); },
            function(e){ failed(e, "The built-in reader"); });
  }

  // AI may reword the label. The rules then check its wording, and it is only shown if it passes.
  function aiRewrite(){
    if(!AI.sample) return;
    var r = state.result, note = $("#rw-note"), btn = $("#ai-rw");
    note.textContent = "Asking…"; btn.disabled = true; $("#ai-rw-stop").hidden = false;
    if(AI.ctl) AI.ctl.abort();
    AI.ctl = new AbortController();
    var facts = r.claims.filter(function(c){ return c.verdict !== "exempt"; }).map(function(c, i){
      return (i + 1) + '. "' + c.text + '" — ' + V[c.verdict].label + ". " + c.why + (c.fix ? " Needed: " + c.fix : "");
    }).join("\n");
    var prompt = "Rewrite this product label so every environmental claim would pass the rules below. " +
      "Keep the brand's meaning and tone. Do not invent facts: where the rule needs a number, a certification or a place, " +
      "leave a square-bracket blank such as [30%] or [certifier] for the company to fill in. " +
      "Do not add any claim that is not already on the label. Remove claims that cannot be fixed.\n\n" +
      "THE LABEL\n\"\"\"\n" + state.text.slice(0, 2000) + "\n\"\"\"\n\nWHAT EACH CLAIM NEEDS\n" + facts +
      "\n\nReply with only JSON: {\"label\":\"the rewritten label, newlines between lines\"}";
    AI.sample.json(prompt, {signal:AI.ctl.signal, modelTier:"default", cache:false}).then(function(d){
      var text = d && typeof d.label === "string" ? d.label.trim() : "";
      if(!text) throw {code:"empty"};
      // the AI's wording goes through the same rules as everything else.
      // A blank like [30%] is read as what it stands for, so a blank that holds a figure
      // counts as a figure, and a vague blank like [X] still fails.
      var re = check(text.replace(/\[([^\]]*)\]/g, "$1"), state.juris);
      var bad = re.counts.fail + re.counts.qualify;
      if(bad > 0){
        note.textContent = "The AI's version still breaks " + bad + " rule" + (bad > 1 ? "s" : "") + ", so it is not shown. The rule-written version above is the one to use.";
        $("#ai-rw-out").innerHTML = "";
      } else {
        note.textContent = "Checked against the same rules and it passes, reading each square bracket as the kind of thing it stands for. Fill those in with real values, and remember AI can make mistakes.";
        $("#ai-rw-out").innerHTML = '<pre class="ai-pre">' + esc(text) + '</pre>' +
          '<p class="hint">Written by AI, then checked by the rules on this page. ' +
          (re.counts.proof ? re.counts.proof + " claim" + (re.counts.proof > 1 ? "s" : "") + " in it still need evidence published somewhere you can point to." : "") + '</p>';
      }
    }).catch(function(e){
      var m = aiErr(e); if(m) note.textContent = m;
    }).then(function(){ btn.disabled = false; $("#ai-rw-stop").hidden = true; });
  }

  // ---------- the rulebook tab ----------
  function rulebook(){
    var h = RULES.map(function(rule){
      var probe = {match:"", sentence:"", q:quals(""), juris:"both"};
      return '<div class="rulerow"><b>' + esc(rule.label) + '</b><span class="hint"> · finds: ' + esc(String(rule.find).slice(1, 90)) + '…</span></div>';
    }).join("");
    $("#rulelist").innerHTML = h;
    $("#srclist").innerHTML = Object.keys(CSRC).map(function(k){
      var s = CSRC[k];
      return '<li><b>' + esc(s.body) + '</b> — <a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.title) + '</a></li>';
    }).join("");
  }

  // ---------- wiring ----------
  $("#check").onclick = run;
  $("#label").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.ctrlKey || e.metaKey)) run(); });
  $$('input[name="juris"]').forEach(function(e){ e.addEventListener("change", function(){ if(state.text.trim()) run(); }); });
  $$(".sample").forEach(function(b){
    b.onclick = function(){ $("#label").value = SAMPLES[b.getAttribute("data-s")]; run(); };
  });
  $("#clear").onclick = function(){ $("#label").value = ""; $("#out").hidden = true; state.text = ""; $("#photo-note").textContent = ""; };
  $("#photo").addEventListener("change", function(){ readPhoto(this.files[0]); });
  function useOwnKey(){
    /* with a key set, the AI rewrite works here too, not only on the published link.
       If the key is then forgotten, the stand-in has to go with it. */
    var on = !!(window.EffAI && window.EffAI.on());
    if(on && !AI.sample){
      AI.sample = window.EffAI.sampleShim(); AI.images = true; AI.fromKey = true;
      if(state.result) render();
    } else if(!on && AI.fromKey){
      AI.sample = null; AI.images = false; AI.fromKey = false;
      if(state.result) render();
    }
  }
  if(window.EffAI){
    window.EffAI.panel($("#ai-panel"));
    window.EffAI.onChange(function(){ useOwnKey(); renderReaders(); photoState(AI.images ? null : "x"); });
    useOwnKey();
  }
  renderReaders();
  $$(".tabs button").forEach(function(b){
    b.onclick = function(){
      $$(".tabs button").forEach(function(x){ x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      $$("section.tab").forEach(function(s){ s.hidden = s.id !== PFX + "tab-" + b.getAttribute("data-tab"); });
    };
  });
  rulebook();
  function photoState(why){
    var el = $("#photo-state");
    if(!el) return;
    renderReaders();
    if(window.EffAI && window.EffAI.on()){
      el.innerHTML = "<b>Reading is on</b>, through your own Gemini key (" +
        esc(window.EffAI.modelName()) + ")" +
        (AI.images ? ", with the built-in reader also available \u2014 pick one above." : ".") +
        " Whichever reads the pack, the verdicts are decided by the rules alone.";
      return;
    }
    el.innerHTML = why
      ? "<b>The built-in reader is not available here.</b> " + esc(why) +
        " You can still read a packet with <b>on-device OCR</b>, which needs no key and no service, or with " +
        "your own Gemini key \u2014 both are below. Or type the words in: that is all the checker reads."
      : "<b>Reading is on.</b> Take or choose a photo of the packet and its words are copied into the box " +
        "above for you to correct. The verdicts are decided by the rules, never by the AI.";
  }
  photoState("Still checking\u2026");
  if(!(window.claude && window.claude.use)) photoState("This copy is running outside Claude, so there is no built-in helper.");
  if(window.claude && window.claude.use){
    window.claude.use("downloads").then(function(d){ if(d) DL = d; }).catch(function(){});
    window.claude.use("sample").then(function(s){
      if(!s){ photoState("The AI helper is switched off for this page."); return; }
      AI.sample = s;
      return s.limits().then(function(l){
        AI.images = !!(l && l.images);
        photoState(AI.images ? null : "The helper here cannot be given pictures.");
        if(state.result) render();
      }, function(){ photoState("The helper would not say whether it can read pictures."); });
    }).catch(function(){ photoState("The AI helper could not be started."); });
  }
})();

})();
