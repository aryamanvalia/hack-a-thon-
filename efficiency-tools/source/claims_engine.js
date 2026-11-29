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
