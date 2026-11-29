# -*- coding: utf-8 -*-
"""Five writeups, one behind each tool. Every figure here is sourced or flagged."""

def art_food():
    return """<svg viewBox="0 0 320 120" fill="none" aria-hidden="true" class="wuart">
  <rect x="18" y="16" width="88" height="88" rx="9" fill="var(--surface-2)" stroke="var(--line)" stroke-width="2"/>
  <path d="M18 58h88" stroke="var(--line)" stroke-width="2"/>
  <circle cx="98" cy="48" r="3" fill="var(--muted)"/><circle cx="98" cy="70" r="3" fill="var(--muted)"/>
  <rect x="30" y="28" width="22" height="18" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
  <rect x="58" y="30" width="16" height="16" rx="8" fill="none" stroke="var(--accent)" stroke-width="1.4"/>
  <rect x="30" y="70" width="34" height="20" rx="3" fill="none" stroke="var(--orange)" stroke-width="1.4"/>
  <g stroke="var(--line)" stroke-width="2">
    <path d="M140 30h160M140 60h160M140 90h110"/></g>
  <rect x="140" y="22" width="70" height="16" rx="4" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1.4"/>
  <rect x="140" y="52" width="104" height="16" rx="4" fill="var(--warn-bg)" stroke="var(--warn)" stroke-width="1.4"/>
  <rect x="140" y="82" width="48" height="16" rx="4" fill="var(--bad-bg)" stroke="var(--bad)" stroke-width="1.4"/>
</svg>"""

def art_claims():
    return """<svg viewBox="0 0 320 120" fill="none" aria-hidden="true" class="wuart">
  <rect x="24" y="14" width="76" height="92" rx="10" fill="var(--surface-2)" stroke="var(--line)" stroke-width="2"/>
  <path d="M40 38h44M40 52h30M40 66h40M40 80h24" stroke="var(--muted)" stroke-width="3" stroke-linecap="round"/>
  <path d="M40 52h30" stroke="var(--bad)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="196" cy="56" r="34" fill="none" stroke="var(--accent)" stroke-width="2.4"/>
  <path d="M220 80l24 24" stroke="var(--accent)" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M184 56l8 8 16-18" stroke="var(--orange)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M268 30v60" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 5"/>
  <rect x="280" y="40" width="26" height="40" rx="4" fill="none" stroke="var(--muted)" stroke-width="1.6"/>
</svg>"""

def art_paper():
    return """<svg viewBox="0 0 320 120" fill="none" aria-hidden="true" class="wuart">
  <g stroke="var(--line)" stroke-width="2" fill="var(--surface-2)">
    <rect x="16" y="26" width="58" height="76" rx="5"/><rect x="28" y="18" width="58" height="76" rx="5"/>
    <rect x="40" y="10" width="58" height="76" rx="5"/></g>
  <path d="M52 28h34M52 40h34M52 52h22" stroke="var(--muted)" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M120 56h40" stroke="var(--orange)" stroke-width="2.6"/>
  <path d="M152 48l10 8-10 8" stroke="var(--orange)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="180" y="18" width="122" height="84" rx="6" fill="var(--surface-2)" stroke="var(--accent)" stroke-width="2"/>
  <path d="M241 18v84" stroke="var(--accent)" stroke-width="1.6" stroke-dasharray="5 4"/>
  <path d="M194 34h32M194 46h32M194 58h20M254 34h32M254 46h32M254 58h20"
        stroke="var(--muted)" stroke-width="2.2" stroke-linecap="round"/>
</svg>"""

def art_energy():
    return """<svg viewBox="0 0 320 120" fill="none" aria-hidden="true" class="wuart">
  <rect x="20" y="30" width="110" height="62" rx="7" fill="var(--surface-2)" stroke="var(--line)" stroke-width="2"/>
  <rect x="32" y="42" width="86" height="38" rx="4" fill="none" stroke="var(--accent)" stroke-width="1.6"/>
  <path d="M68 48l-10 16h12l-6 14 16-18H68l6-12Z" fill="var(--orange)"/>
  <path d="M150 92V58M178 92V44M206 92V70M234 92V34M262 92V62M290 92V78"
        stroke="var(--accent)" stroke-width="9" stroke-linecap="round"/>
  <path d="M142 92h156" stroke="var(--line)" stroke-width="2"/>
  <path d="M142 50h156" stroke="var(--orange)" stroke-width="1.6" stroke-dasharray="4 5"/>
</svg>"""

def art_lend():
    return """<svg viewBox="0 0 320 120" fill="none" aria-hidden="true" class="wuart">
  <rect x="18" y="22" width="76" height="82" rx="7" fill="var(--surface-2)" stroke="var(--line)" stroke-width="2"/>
  <rect x="226" y="22" width="76" height="82" rx="7" fill="var(--surface-2)" stroke="var(--line)" stroke-width="2"/>
  <g fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3">
    <rect x="30" y="34" width="22" height="16" rx="3"/><rect x="60" y="34" width="22" height="16" rx="3"/>
    <rect x="30" y="60" width="22" height="16" rx="3"/><rect x="60" y="60" width="22" height="16" rx="3"/>
    <rect x="238" y="34" width="22" height="16" rx="3"/><rect x="268" y="34" width="22" height="16" rx="3"/>
    <rect x="238" y="60" width="22" height="16" rx="3"/><rect x="268" y="60" width="22" height="16" rx="3"/></g>
  <path d="M104 50h110" stroke="var(--orange)" stroke-width="2.4" stroke-dasharray="5 5"/>
  <path d="M214 76H104" stroke="var(--ok)" stroke-width="2.4" stroke-dasharray="5 5"/>
  <path d="M206 44l10 6-10 6" stroke="var(--orange)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M112 70l-10 6 10 6" stroke="var(--ok)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="160" cy="26" r="11" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/>
  <path d="M155 26.4l3.4 3.4L166 23" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>"""


W = []

W.append(dict(
  key="dates", cat="food", nav="Food dates", tool="food", toolname="Fridge Planner",
  title="Best before is not a deadline",
  stand="Two phrases on a packet mean completely different things. Confusing them is one of the "
        "largest single causes of food thrown away at home.",
  art=art_food(),
  html="""
<p>There are two dates used on packaged food in India, and only one of them is about safety.</p>

<h3>What the regulation actually says</h3>
<p>FSSAI defines a <b>use by date</b> &mdash; also written as <i>recommended last consumption date</i> or
<i>expiry date</i> &mdash; as the end of the estimated period under the stated storage conditions, after which
the food probably no longer has the qualities consumers expect, and after which it <b>shall not be sold</b>.</p>
<p><b>Best before</b> is defined differently: it is the end of the period during which the food
<i>remains fully marketable</i> under the stated storage conditions. Past it, the food may be perfectly
edible, and the regulation does not bar its sale &mdash; what it bars is selling food that has become unsafe,
whatever the date on it says.</p>
<div class="pull"><b>Use by</b> is a safety line. <b>Best before</b> is a quality promise. A shop may legally
sell you a packet past its best-before date; it may not sell you one past its use-by date.</div>

<h3>Why this costs so much food</h3>
<p>Treated as if both were safety deadlines, a best-before date turns a tin of perfectly good food into
rubbish on a particular morning. Across a kitchen and a year that is a lot of unopened packets. And the
waste is concentrated exactly where a date label has least to say: dry goods, tins, rice, pasta and spices,
which do not become dangerous on a schedule.</p>
<p>The global scale is measured. UNEP's Food Waste Index Report 2024 counted <b>1.05 billion tonnes</b> of
food wasted in 2022, with <b>60%</b> of it in households, which works out at roughly a billion edible meals a
day. What that report cannot tell you is how much of your own share is date confusion rather than forgotten
leftovers, so we will not pretend to split it.</p>

<h3>What to do instead</h3>
<ul class="list">
  <li><b>Use by:</b> believe it. It is on the foods where getting it wrong makes you ill &mdash; meat, fish,
    ready meals, some dairy.</li>
  <li><b>Best before:</b> judge the food, not the label. Look, smell, taste a little. Flour and rice go stale
    and eventually rancid, which you can smell; they do not turn dangerous overnight.</li>
  <li><b>Once it is open, the printed date stops applying.</b> Both dates assume the pack is sealed and stored
    as stated. An opened carton of milk left out all afternoon is past its real deadline whatever is printed
    on it.</li>
  <li><b>The freezer stops the clock.</b> Freezing before the date buys you months, and is the cheapest
    intervention in the kitchen.</li>
</ul>

<h3>Where this connects to the tool</h3>
<p>The Fridge Planner asks for a <i>days left</i> number rather than a date, and weights its meal choices so
that whatever is closest to going off gets cooked first. That is deliberately not the same thing as reading a
label: it is your judgement of your own food, which is the only input that is actually reliable.</p>
""",
  sources=[
    ("FSSAI, definitions of &ldquo;use by date&rdquo; and &ldquo;best before&rdquo; under the FSS (Packaging and Labelling) Regulations",
     "https://fssai.gov.in/faqs/?p=2464"),
    ("UNEP, Food Waste Index Report 2024 &mdash; key messages",
     "https://wedocs.unep.org/bitstream/handle/20.500.11822/45275/Food-Waste-Index-2024-key-messages.pdf?sequence=8"),
  ],
  caveat="The FSSAI wording above is taken from the authority's own published FAQ. Regulations are amended; "
         "for anything that matters legally, read the current compendium rather than this page."))

W.append(dict(
  key="claims", cat="packaging", nav="Green claims", tool="claims", toolname="Green Claim Checker",
  title="&ldquo;Eco-friendly&rdquo; is not a compliment, it is a regulated claim",
  stand="Three rulebooks govern the green words on a packet, they do not fully agree, and almost nobody "
        "reading the packet knows any of them exist.",
  art=art_claims(),
  html="""
<p>A green claim on packaging is not marketing fluff that regulators ignore. In India it sits under consumer
protection law; in the United States it sits under the Federal Trade Commission's Green Guides. The question
a regulator asks is never &ldquo;is this nice?&rdquo; but &ldquo;is this <i>sayable</i>, as written, with
these exact qualifying words beside it?&rdquo;</p>

<h3>The three rulebooks</h3>
<ul class="list">
  <li><b>India, CCPA 2024.</b> The Central Consumer Protection Authority's Guidelines for Prevention and
    Regulation of Greenwashing and Misleading Environmental Claims. These carry the legal weight here.</li>
  <li><b>India, ASCI.</b> The Advertising Standards Council of India's self-regulatory code on environmental
    claims, which in places is stricter than the statutory guidelines.</li>
  <li><b>United States, FTC Green Guides.</b> Not law in India, but the source of most of the hard numbers
    that everyone else quotes &mdash; including the rule that a plain &ldquo;recyclable&rdquo; claim needs
    recycling facilities available to a substantial majority of consumers.</li>
</ul>

<div class="pull">The rulebooks disagree in one visible place: India's guidelines allow the supporting detail
to sit behind a QR code or a link. ASCI's position is that a QR code cannot rescue an absolute claim such as
&ldquo;eco-friendly&rdquo; &mdash; the claim itself has to change.</div>

<h3>The traps that catch honest brands</h3>
<ul class="list">
  <li><b>The Green Dot.</b> The two-arrows-in-a-circle mark means a fee was paid into a packaging recovery
    scheme. It is not a promise that the pack is recyclable, and it is read as one by almost everybody.</li>
  <li><b>The resin code.</b> The number inside the triangle identifies the plastic. It says nothing about
    whether anyone near you will take it.</li>
  <li><b>Absolute claims.</b> &ldquo;100% natural&rdquo;, &ldquo;eco-friendly&rdquo;, &ldquo;green&rdquo; on
    their own are usually unsayable rather than merely unqualified, because no qualifier makes them specific
    enough.</li>
  <li><b>Part-of-pack claims.</b> &ldquo;Made from recycled plastic&rdquo; when only the bottle qualifies and
    the cap does not. The rule is to name the component.</li>
  <li><b>Puffery.</b> Obvious hyperbole is explicitly not treated as a claim. A checker that flagged
    &ldquo;the world's happiest soap&rdquo; would be crying wolf, and the Indian guidelines say so.</li>
</ul>

<h3>Why a wrong claim makes more waste than no claim</h3>
<p>A pack wrongly labelled recyclable goes into the recycling bin. Enough wrong packs and the load is
contaminated, and a contaminated load gets rejected at the sorting facility &mdash; so a bad claim can send
more material to landfill than silence would have. This is the quiet reason the rules are strict about a word
that sounds harmless.</p>

<h3>Where this connects to the tool</h3>
<p>The Green Claim Checker reads the words you give it against thirteen families of claim and tells you which
rulebook each verdict came from, with a link to the rule. It cannot tell you whether a claim is <i>true</i>
&mdash; only whether it is allowed to be printed. A pack can pass every rule in the tool and still be lying
about what is inside it.</p>
""",
  sources=[
    ("Central Consumer Protection Authority, Guidelines for Prevention and Regulation of Greenwashing, 2024",
     "https://consumeraffairs.nic.in/"),
    ("US Federal Trade Commission, Green Guides",
     "https://www.ftc.gov/news-events/topics/truth-advertising/green-guides"),
  ],
  caveat="This is a summary for students, not legal advice, and the tool is not the regulator. Every verdict "
         "in the checker names the rule it came from so you can read the rule yourself."))

W.append(dict(
  key="paper", cat="consumables", nav="Paper and print", tool="pdf", toolname="PDF Page Saver",
  title="A sheet of A4 weighs 4.99 grams, and you can do the rest of the arithmetic",
  stand="Printing is the one place in this project where the saving is pure geometry, so nothing has to be "
        "estimated at all.",
  art=art_paper(),
  html="""
<p>A4 is 210&nbsp;mm by 297&nbsp;mm, which is 0.06237&nbsp;m&sup2;. Ordinary office paper is sold by grammage
&mdash; grams per square metre. At 80&nbsp;gsm, one sheet weighs 0.06237 &times; 80 =
<b>4.99&nbsp;grams</b>. At 70&nbsp;gsm it is 4.37&nbsp;g; at 100&nbsp;gsm, 6.24&nbsp;g.</p>
<p>That is the whole model. No averages, no assumptions about your country or your printer. If you know how
many sheets and what grammage, you know the mass, exactly.</p>

<div class="pull">Everything printing-related that is worth doing is a rearrangement problem, and
rearrangement problems have exact answers.</div>

<h3>The four moves, in order of how much they save</h3>
<ol class="steps">
  <li><b>Do not print the pages you do not need.</b> Cover sheets, blank separators, the appendix nobody
    reads, the trailing page with one line on it. This is unbounded: it can be most of the document.</li>
  <li><b>Print on both sides.</b> Exactly half the sheets, with zero loss of anything. If your printer will
    not do it itself, print the odd pages, flip the stack, print the even ones &mdash; which is only fiddly
    because the page order has to be worked out, and that is arithmetic a computer should be doing for you.</li>
  <li><b>Put two pages on a sheet.</b> Another exact halving. Combined with double-sided that is four pages
    per sheet, a quarter of the paper, and the text is still comfortably readable for most documents.</li>
  <li><b>Trim the margins, or drop the pictures.</b> Diminishing returns and real losses &mdash; a trimmed
    margin cannot be annotated, and words-only throws away every diagram. Worth it for a draft, not for
    something you are handing in.</li>
</ol>

<h3>The part that is genuinely hard</h3>
<p>A booklet is not just two pages per sheet. To fold a stack in half and have it read straight through, the
pages have to be reordered into an <i>imposition</i>: for a 16-page booklet the first sheet carries pages 16
and 1 on the front and 2 and 15 on the back. Get it wrong and you have ruined the paper you were trying to
save, which is a particularly annoying failure mode.</p>

<h3>What the number on a &ldquo;trees saved&rdquo; badge is doing</h3>
<p>Converting sheets to trees requires a species, an age, a yield per tonne and an assumption about recycled
content. Those choices change the answer by more than a factor of two, which is why this project reports
<b>sheets and grams</b> &mdash; both exact &mdash; and stops there.</p>

<h3>Where this connects to the tool</h3>
<p>The PDF Page Saver opens your actual file in your browser, measures the ink coverage of every page to find
the ones that are blank or nearly blank, and then does the imposition arithmetic for whichever layout you
pick. The before-and-after numbers it shows are your file's, not a typical file's.</p>
""",
  sources=[
    ("ISO 216, the A-series paper sizes (A4 = 210 &times; 297 mm)",
     "https://www.iso.org/standard/36631.html"),
  ],
  caveat="The grammage of the paper in your tray is printed on the ream wrapper. If you do not know it, "
         "80 gsm is the usual office default, and the tool lets you change it."))

W.append(dict(
  key="standby", cat="energy", nav="Standby power", tool="energy", toolname="Battery Power Meter",
  title="The standby number everybody quotes, and why we will not print one",
  stand="&ldquo;Standby is 10% of your electricity bill&rdquo; is repeated everywhere. Chasing it to a "
        "primary source is instructive.",
  art=art_energy(),
  html="""
<p>Devices that look off are often not off. A television waiting for a remote, a set-top box, a phone charger
with nothing attached, a laptop brick, a microwave showing a clock &mdash; each draws a small continuous
power, and continuous is the operative word: a 2&nbsp;W draw left alone for a year is about 17.5&nbsp;kWh,
because 2 &times; 8766 hours = 17,532&nbsp;Wh.</p>

<h3>Chasing the famous figure</h3>
<p>The number usually quoted is that standby accounts for around a tenth of household electricity. Tracing it
back, the figures in the literature are a <b>range, not a constant</b>: work by Alan Meier at Lawrence
Berkeley National Laboratory put it at up to 10% of household consumption before standby regulations
existed, a French study found 7% of residential consumption, and other studies have reported figures around
13%. The International Energy Agency's One Watt Initiative &mdash; the policy response, which pushed
manufacturers towards a one-watt standby ceiling &mdash; is usually cited alongside these, but the headline
residential percentage is not a single IEA measurement.</p>

<div class="pull">So the honest statement is: somewhere between roughly 7% and 13% in the studies that exist,
measured in different countries, in different years, mostly before modern standby limits. Not &ldquo;10% of
your bill&rdquo;.</div>

<h3>Why your own number is different from all of them</h3>
<p>Standby depends on how many devices you own, how old they are, and whether they were sold under a
regulation that capped standby draw. A 2006 television and a 2024 television are not in the same
conversation. Any single national figure applied to your flat is a guess wearing a lab coat.</p>

<h3>What is actually worth doing</h3>
<ul class="list">
  <li><b>Find the always-on devices</b>, not the occasionally-used ones. A device drawing 3&nbsp;W all year
    costs more than one drawing 300&nbsp;W for ten minutes a week.</li>
  <li><b>Switch at the socket</b> for anything with a standby light you never use.</li>
  <li><b>Ignore the phone charger folklore.</b> A modern charger with nothing plugged in draws a tiny
    fraction of a watt. It is not where your bill is.</li>
  <li><b>Measure before you change anything.</b> The number you can act on is yours.</li>
</ul>

<h3>Where this connects to the tool</h3>
<p>The Battery Power Meter measures what your own laptop draws by timing how fast its battery actually falls,
and it shows the measurement error beside the result. Where the difference between two settings is smaller
than that error, it says so &mdash; &ldquo;too close to call&rdquo; &mdash; instead of printing a saving it
cannot support. The bill reader then prices your measured watts at the rate from your own bill, rather than a
national average tariff.</p>
""",
  sources=[
    ("One Watt Initiative &mdash; summary of the standby-power literature and the IEA policy response",
     "https://en.wikipedia.org/wiki/One_Watt_Initiative"),
    ("Meier et al., &ldquo;One watt initiative: a global effort to reduce leaking electricity&rdquo;, Lawrence Berkeley National Laboratory",
     "https://www.osti.gov/biblio/795944"),
  ],
  caveat="We have deliberately not reduced the 7&ndash;13% range to a single headline figure. The studies "
         "behind it are from different countries and different decades, and most predate the standby limits "
         "that the One Watt Initiative led to."))

W.append(dict(
  key="borrow", cat="lending", nav="Borrowing", tool="lend", toolname="LendLoop",
  title="Thirteen minutes, and the trouble with the statistic that proves it",
  stand="The strongest argument for borrowing does not need a carbon figure, which is lucky, because the "
        "carbon figure is not available.",
  art=art_lend(),
  html="""
<p>The sharing-economy line everyone knows is that a power drill is used for about thirteen minutes in its
entire life. It is a good line. We have not been able to trace it to a primary measurement, and we say so on
the tool itself, because a project that calls out other people's unsourced numbers does not get to keep its
own.</p>

<div class="pull">What survives without the statistic is the plain version: most of the things in most flats
are idle almost always, and idle things were still manufactured.</div>

<h3>Why prevention sits above recycling</h3>
<p>The waste hierarchy, written into the EU Waste Framework Directive and echoed in waste policy almost
everywhere, puts options in a fixed order: <b>prevention</b> first, then preparing for <b>re-use</b>, then
recycling, then recovery, then disposal. Recycling is fourth from the top, not first. A drill that was never
manufactured because four flats shared one is prevention &mdash; the only move on the list that avoids the
whole cost rather than reducing the tail of it.</p>

<h3>The three things that stop people borrowing</h3>
<ul class="list">
  <li><b>Not knowing who has one.</b> This is the easy problem and the one software can actually solve: a
    list, and a way to ask.</li>
  <li><b>Not wanting to owe a favour.</b> A stated price &mdash; even a small one &mdash; turns an awkward
    favour into a clean transaction. A refundable deposit does the same for the risk of breaking it.</li>
  <li><b>Not knowing what state it was in.</b> Almost every argument about a borrowed thing is about whether
    the scratch was already there. Writing the condition down at handover is unglamorous and ends most of
    them.</li>
</ul>

<h3>The number we refuse to print</h3>
<p>Every sharing app shows a carbon saving beside each borrow. To calculate one honestly you need three
things: the manufacturing emissions of that exact model, how long that unit would otherwise have lasted, and
whether the borrower would genuinely have bought one instead of doing without. None of the three is knowable
from inside an app, and the third &mdash; the counterfactual &mdash; is the one that quietly decides the
answer. If the borrower would have asked a friend anyway, the real saving is zero.</p>
<p>So LendLoop counts events and money: items listed, times borrowed, times lent, days out, and the owner's
own stated price minus the rent actually paid. Every one of those is something that happened, not something
modelled.</p>

<h3>Where this connects to the tool</h3>
<p>LendLoop is a building-sized lending library: an account tied to your flat, listings that are free or
priced per day with a refundable deposit, a board for asking when nobody has listed what you need, and a
borrow that cannot skip a step &mdash; asked, accepted, handed over, returned.</p>
""",
  sources=[
    ("EU Waste Framework Directive, Article 4: the waste hierarchy",
     "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-framework-directive_en"),
    ("UN DESA, Sustainable Development Goal 12 and its targets",
     "https://sdgs.un.org/goals/goal12"),
  ],
  caveat="The thirteen-minute drill figure is repeated widely and sourced nowhere we could find. Treat it as "
         "folklore that happens to point in the right direction, not as evidence."))


W.append(dict(
  key="method", cat="all", nav="Reading a number", tool="food", toolname="Fridge Planner",
  title="How to tell a real number from a poster number",
  stand="The single most useful habit in sustainability is asking where a figure came from. Most of them "
        "cannot survive the question.",
  art=art_claims(),
  html="""
<p>Every tool on this site had to answer the same question before it was allowed to print anything:
<b>where did that come from?</b> There are only four honest answers, and they are worth learning to tell
apart, because almost every green claim you meet is one of them wearing another's clothes.</p>

<h3>The four kinds of number</h3>
<ol class="steps">
  <li><b>Measured.</b> Something was counted or timed in front of you. Your file has 48 pages. Your battery
    fell 9% in 22 minutes. These can be wrong, but they can be checked, and they change when your situation
    changes.</li>
  <li><b>Calculated.</b> Measured things put through arithmetic you can follow. A4 at 80 gsm weighs
    0.210 &times; 0.297 &times; 80 = 4.99 g. Nothing is hidden in it.</li>
  <li><b>Sourced.</b> Somebody else measured it, and you can go and read how. 1.05 billion tonnes of food
    wasted in 2022, from UNEP's Food Waste Index. You are trusting a named report, not a poster.</li>
  <li><b>Modelled.</b> A chain of assumptions with a number at the end. &ldquo;This borrow saved 4.2 kg of
    CO&#8322;.&rdquo; The answer depends entirely on assumptions you were never shown, and often moves by
    more than a factor of two when a reasonable person changes one of them.</li>
</ol>

<div class="pull">A modelled number is not a lie. It becomes one the moment it is printed in the same
typeface as a measured one.</div>

<h3>The three questions</h3>
<ul class="list">
  <li><b>What would have happened otherwise?</b> This is the counterfactual, and it silently decides most
    environmental claims. A borrowed drill only saves a drill if you would have bought one.</li>
  <li><b>What is the error?</b> A saving of 3% from a method accurate to &plusmn;8% is not a saving. It is
    noise with a decimal point.</li>
  <li><b>Who chose the boundary?</b> &ldquo;Zero emissions at the tailpipe&rdquo; is true and useless. Every
    footprint figure stops counting somewhere, and where it stops is a choice.</li>
</ul>

<h3>What that forced on this site</h3>
<p>Three numbers you would expect to see here are deliberately missing: carbon per borrow, trees per sheet,
and a single percentage for standby power. Each one is missing for a reason you can read on the tool itself.
It is a worse poster and a better answer.</p>
<p>It also forced the error bars. The battery meter shows the spread on its own measurement and calls a
difference inside it <i>too close to call</i>, which is a sentence no marketing department has ever
written.</p>
""",
  sources=[("UNEP, Food Waste Index Report 2024 \u2014 an example of a sourced figure, with its method published",
            "https://wedocs.unep.org/bitstream/handle/20.500.11822/45275/Food-Waste-Index-2024-key-messages.pdf?sequence=8")],
  caveat="This piece is method, not measurement. The four categories are our own way of sorting claims, not "
         "a standard anybody else uses."))

W.append(dict(
  key="planner", cat="food", nav="How the planner thinks", tool="food", toolname="Fridge Planner",
  title="Why the planner asks how many days, not what the label says",
  stand="A meal planner that invents recipes is a party trick. One that refuses to suggest what you cannot "
        "cook is a tool.",
  art=art_food(),
  html="""
<p>The Fridge Planner is a greedy algorithm with one rule: never suggest a dish it cannot actually make from
what you typed. Everything interesting follows from taking that rule seriously.</p>

<h3>What it does, step by step</h3>
<ol class="steps">
  <li><b>Reads your list</b> and turns each line into an ingredient plus an optional quantity, resolving the
    name you used against the names it knows \u2014 aloo is potato, dahi is curd, brinjal is eggplant.</li>
  <li><b>Finds every cookable dish.</b> A dish is cookable only when every one of its ingredients is in your
    list, apart from cupboard staples like salt and oil.</li>
  <li><b>Fills each meal slot</b> with whichever cookable dish uses up the most that is not already spoken
    for, weighted by how soon things expire.</li>
  <li><b>Leaves a slot empty</b> rather than filling it with something you cannot cook.</li>
  <li><b>Prints what nothing uses.</b> That list is the actual output.</li>
</ol>

<div class="pull">The useful answer is not &ldquo;here is dinner&rdquo;. It is &ldquo;these four things will
be thrown away unless you do something&rdquo; \u2014 found on Tuesday instead of Saturday.</div>

<h3>Why days-left and not a date</h3>
<p>Printed dates are about sealed packets stored as the manufacturer assumed. Once a packet is open, or the
fridge has been warm, the date on it is describing a different situation from yours. Asking how many days
<i>you</i> think something has left moves the judgement to the only place it can be made accurately: the
person who can smell it.</p>

<h3>The things it will not do</h3>
<ul class="list">
  <li><b>It will not invent a recipe</b> to use up what is left. A plausible-sounding method for ingredients
    nobody has cooked together is exactly the sort of thing a language model is good at producing and bad at
    being right about.</li>
  <li><b>It will not give nutrition figures.</b> Calories depend on quantities it does not have.</li>
  <li><b>It will not repeat a dish</b>, or put two of the same kind of food back to back.</li>
  <li><b>It treats your diet as a hard limit</b>, not a preference, and it reads dish <i>names</i> as well as
    ingredients \u2014 so an omelette is caught as containing egg even when the recipe line does not say so.</li>
</ul>

<h3>How we know the port is right</h3>
<p>The planner began as the team's Python program. Rewriting it to run in a browser is exactly the kind of
change that quietly breaks one case in twenty. So both versions were run side by side over nine different
fridges and diets, and all twenty-seven outputs \u2014 meals, portions and the unused list \u2014 were compared
item by item. They match exactly, and that check runs again every time the site is rebuilt.</p>
""",
  sources=[("FSSAI, what &ldquo;use by&rdquo; and &ldquo;best before&rdquo; actually mean",
            "https://fssai.gov.in/faqs/?p=2464")],
  caveat="The recipe book is a built-in set written for this tool, not a tested cookbook. The methods are "
         "plain home cooking and are labelled as such wherever they appear."))

W.append(dict(
  key="symbols", cat="packaging", nav="The symbols", tool="claims", toolname="Green Claim Checker",
  title="Three symbols on your packaging, and what each one does not mean",
  stand="The marks people trust most on a packet are the three that promise least.",
  art=art_claims(),
  html="""
<p>Packaging carries a small vocabulary of symbols that shoppers read as promises. Two of the three most
common ones promise nothing about whether the pack can be recycled where you live, and the third promises
less than it appears to.</p>

<h3>The Green Dot</h3>
<p>Two interlocking arrows in a circle. It means the company paid into a packaging recovery organisation in
a country that runs one. It is a <b>receipt for a fee</b>. It says nothing about the material, nothing about
whether the pack is recyclable, and nothing about whether anyone near you collects it. It is probably the
single most misread mark in a supermarket.</p>

<h3>The resin code</h3>
<p>A number from 1 to 7 inside a triangle of arrows. The number identifies the plastic \u2014 1 is PET, 2 is
HDPE, 5 is polypropylene, 7 is &ldquo;other&rdquo;. It is an <b>identification code for sorters</b>, not a
recyclability claim. The triangle around it does the damage: it borrows the shape of the recycling symbol and
is read as one.</p>

<div class="pull">A pack wrongly believed recyclable goes in the recycling bin, contaminates the load, and the
load gets rejected. A bad claim can send more material to landfill than no claim at all.</div>

<h3>The Mobius loop</h3>
<p>A plain triangle of three folded arrows, with no number. This one does mean recyclable \u2014 but under the
US Green Guides an unqualified recyclable claim is only proper where recycling facilities are available to a
substantial majority of consumers where the product is sold. With a percentage inside it, it means that
share of <i>recycled content</i>, which is a completely different statement about a completely different end
of the product's life.</p>

<h3>What a qualified claim looks like</h3>
<ul class="list">
  <li><b>Name the component.</b> &ldquo;Bottle is recyclable. Cap is not \u2014 please bin it.&rdquo;</li>
  <li><b>Name the condition.</b> &ldquo;Recyclable where facilities exist.&rdquo;</li>
  <li><b>Name the number.</b> &ldquo;Made from 30% recycled plastic.&rdquo;</li>
  <li><b>Do not rely on a QR code to rescue an absolute claim.</b> India's guidelines allow supporting detail
    behind a link; ASCI's position is that a link cannot save &ldquo;eco-friendly&rdquo; \u2014 the words
    themselves have to change.</li>
</ul>
""",
  sources=[("US Federal Trade Commission, Green Guides \u2014 recyclable claims and qualifications",
            "https://www.ftc.gov/news-events/topics/truth-advertising/green-guides"),
           ("Central Consumer Protection Authority, Guidelines for Prevention and Regulation of Greenwashing, 2024",
            "https://consumeraffairs.nic.in/")],
  caveat="Symbol rules differ by country and change. The checker names the rulebook behind every verdict so "
         "you can read the rule rather than take our word for it."))

W.append(dict(
  key="drawer", cat="consumables", nav="Single-use", tool="pdf", toolname="PDF Page Saver",
  title="The waste hierarchy, applied to a school desk drawer",
  stand="Recycling is fourth on the official list of five. Almost every campaign you have seen is about the "
        "fourth one.",
  art=art_paper(),
  html="""
<p>The waste hierarchy is written into European waste law and echoed in waste policy almost everywhere. It
puts five options in a fixed order of preference: <b>prevention</b>, then <b>preparing for re-use</b>, then
<b>recycling</b>, then <b>other recovery</b>, then <b>disposal</b>. Recycling is fourth from the top. The
poster in most school corridors is about recycling.</p>

<div class="pull">Prevention means the thing was never made. Nothing else on the list can match that,
because everything else happens after the manufacturing has already been paid for.</div>

<h3>The drawer, in hierarchy order</h3>
<ul class="list">
  <li><b>Printed handouts.</b> Prevention is not printing the pages nobody reads. Re-use is printing on the
    back. Recycling is the bin. The first move is worth more than the other two together, and it is the only
    one that costs nothing.</li>
  <li><b>Pens.</b> A refillable pen is prevention; a disposable one recycled is still a barrel of plastic
    made. The hierarchy says buy the refill.</li>
  <li><b>Folders and files.</b> Almost always prevention-by-reuse: last year's folder with the label peeled
    off is identical to this year's.</li>
  <li><b>Water bottles.</b> The bottle you already own beats every bottle you could buy, including the
    expensive metal one, until the one you own breaks.</li>
</ul>

<h3>Why consumables are the hardest category</h3>
<p>Food has a date on it and electricity has a bill. Consumables have neither. Nobody is counting the sheets
in the printer tray, so nobody notices the number going up \u2014 which is why the PDF tool's entire design is
to count your own sheets before you print and tell you the number.</p>

<h3>The arithmetic worth remembering</h3>
<p>One A4 sheet at 80 gsm weighs 4.99 g. A class of thirty, printing a ten-page handout single-sided, uses
300 sheets \u2014 about 1.5 kg of paper. Printing it double-sided and two pages to a sheet makes it 75
sheets, 374 g, with nothing lost but the margins. That is not a modelled saving: it is the same document,
rearranged, and you can count the sheets in your hand.</p>
""",
  sources=[("EU Waste Framework Directive, Article 4: the waste hierarchy",
            "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-framework-directive_en"),
           ("ISO 216, the A-series paper sizes", "https://www.iso.org/standard/36631.html")],
  caveat="The drawer examples are reasoning from the hierarchy, not measurements of a real school. The paper "
         "arithmetic is exact; the advice around it is judgement."))

W.append(dict(
  key="measure", cat="energy", nav="Measuring power", tool="energy", toolname="Battery Power Meter",
  title="Why we time your battery instead of looking up your laptop",
  stand="The number printed on a power brick is the most it can deliver, not what your machine is using.",
  art=art_energy(),
  html="""
<p>Ask the internet how much a laptop uses and you get a range from 20 to 100 watts, which is another way of
saying nobody knows about yours. The figure depends on the screen brightness, what is running, whether the
battery is charging, and how old the machine is. So the tool does not look it up. It measures.</p>

<h3>The method</h3>
<ol class="steps">
  <li><b>Read the battery percentage</b> and the clock.</li>
  <li><b>Wait</b>, while you use the machine normally.</li>
  <li><b>Read both again.</b> The percentage fallen, times the battery's capacity in watt-hours, divided by
    the hours elapsed, is the average power in watts.</li>
</ol>
<p>That is the whole calculation, and every term in it either came from your own machine or from you.</p>

<div class="pull">The nameplate on the charger is a maximum, like the top speed on a speedometer. It tells
you what the brick can supply, not what the laptop is drawing while you read this.</div>

<h3>Where the error comes from, and why it is shown</h3>
<p>Battery percentage is reported in whole numbers, and sometimes in steps of more than one. If the reading
falls from 71% to 62% the true fall is somewhere between about 8% and 10%, so a measurement over a short
window carries real uncertainty. The tool works that spread out and shows it, which has one important
consequence: <b>when two settings differ by less than the error, it says the difference is too close to
call</b> instead of awarding a saving it cannot support.</p>
<p>Longer runs shrink the error, so the tool asks for a few minutes rather than thirty seconds, and tells you
when a run was too short to mean anything.</p>

<h3>And the bill</h3>
<p>Watts become money only at your tariff, and tariffs vary by state, by slab and by meter. There is no
national rate worth using. So the second half of the tool reads the numbers off your own bill \u2014
including the difference between your average rate and your marginal rate, which is the one that actually
applies to the next unit you use.</p>
<p>We considered looking the tariff up from your location and dropped it. Coordinates do not determine a
tariff: two flats in one building can be on different slabs, and the slab depends on how much you have
already used this cycle. A looked-up number would have been confident and wrong.</p>
""",
  sources=[("One Watt Initiative \u2014 background on standby power and why single figures travel badly",
            "https://en.wikipedia.org/wiki/One_Watt_Initiative")],
  caveat="The battery reading comes from your browser and is not available everywhere. Where it is missing "
         "the tool falls back to a stopwatch and says so, rather than filling the gap with a typical value."))

W.append(dict(
  key="trust", cat="lending", nav="Trust", tool="lend", toolname="LendLoop",
  title="What a lending library needs that software cannot supply",
  stand="The hard part of borrowing was never the list. It was being willing to knock on the door.",
  art=art_lend(),
  html="""
<p>Building the list of what a building owns is a weekend's work. Getting people to use it is the actual
problem, and most of it is not a software problem at all.</p>

<h3>The four things that stop a borrow</h3>
<ul class="list">
  <li><b>Not knowing who has one.</b> The only one software fixes outright. A searchable list, and a board
    for asking when nothing is listed.</li>
  <li><b>Not wanting to owe a favour.</b> This is why LendLoop makes everything free rather than priced.
    A price turns a neighbourly act into a transaction, and a transaction between two flats on the same
    corridor is more awkward than the favour was.</li>
  <li><b>Not knowing what state it was in.</b> Almost every argument about a borrowed thing is whether the
    scratch was already there. Writing the condition down at handover is unglamorous and ends most of them.</li>
  <li><b>Not knowing who is at the door.</b> This one software cannot fix, and pretending otherwise is the
    dishonest part of most sharing apps.</li>
</ul>

<div class="pull">LendLoop shows a name and a flat number. It has not checked either. In a real building the
society office would verify flats, and that verification is the part we did not build.</div>

<h3>What we deliberately left out</h3>
<ul class="list">
  <li><b>Payments.</b> No rent, no deposit, no money moving through the tool at all.</li>
  <li><b>Ratings as a trust score.</b> A five-star average over three borrows is noise presented as
    judgement, and it punishes newcomers hardest.</li>
  <li><b>A carbon figure.</b> It would need the emissions of that exact model, how long the unit would have
    lasted, and whether you would have bought one. We know none of the three.</li>
</ul>

<h3>What the software does carry</h3>
<p>A borrow cannot skip a step: asked, accepted, handed over, returned. Only the owner accepts; only the
owner marks it returned, because they are the one who has it back. The dates are inclusive, so a thing
borrowed and returned on the same day is one day, not zero. And if the return date passes while the item is
still out, it is labelled late, by how many days, to whoever is holding it.</p>
<p>None of that creates trust. It just removes the four or five small frictions that stop trust being
used.</p>
""",
  sources=[("EU Waste Framework Directive, Article 4: prevention and re-use sit above recycling",
            "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-framework-directive_en"),
           ("UN DESA, Sustainable Development Goal 12 and its targets", "https://sdgs.un.org/goals/goal12")],
  caveat="There is no identity check in this prototype. Anybody can type any flat number, and nothing stops "
         "them. Treat the names in it as claims, not facts."))


def _one(w, first):
    srcs = "".join('<li><a href="%s" target="_blank" rel="noopener">%s</a></li>' % (u, t) for t, u in w["sources"])
    return (
      '<section class="tab wu" id="tab-%s" data-tabid="%s"%s>'
      '<article class="card">'
      '%s'
      '<span class="eyebrow">Writeup &middot; behind the %s</span>'
      '<h2 class="wuh">%s</h2>'
      '<p class="stand">%s</p>'
      '%s'
      '<h3>Sources</h3><ul class="list">%s</ul>'
      '<div class="callout"><b>What we are unsure about.</b> %s</div>'
      '<div class="actions"><button type="button" class="btn primary" data-go="%s">Open the %s &rarr;</button></div>'
      '</article></section>'
      % (w["key"], w["key"], "" if first else " hidden",
         w["art"], w["toolname"], w["title"], w["stand"], w["html"], srcs, w["caveat"],
         w["tool"], w["toolname"]))


BODY = (
  '<div id="root">'
  '<header>'
  '<h1>Writeups</h1>'
  '<p class="sub">Five short pieces, one behind each tool: what the rule actually says, where the famous '
  'number came from, and which figures we refuse to print because we would have to invent them.</p>'
  '<div class="pill-row"><span class="pill">Every figure sourced or flagged</span>'
  '<span class="pill">Each one ends at its tool</span></div>'
  '</header>'
  '<nav class="tabs" role="tablist">'
  + "".join('<button data-tab="%s"%s role="tab" aria-selected="%s">%s</button>'
            % (w["key"], ' class="on"' if i == 0 else "", "true" if i == 0 else "false", w["nav"])
            for i, w in enumerate(W))
  + '</nav>'
  + "".join(_one(w, i == 0) for i, w in enumerate(W))
  + '</div>')

STYLE = """
.wuart{width:100%;max-width:330px;height:auto;display:block;margin:0 0 14px;
  border:1px solid var(--line);border-radius:12px;background:var(--surface-2);padding:8px}
.wuh{font-size:clamp(1.3rem,3.4vw,1.8rem);line-height:1.15;margin:8px 0 10px;max-width:22ch}
.stand{font-size:1.05rem;color:var(--text);max-width:58ch;border-left:3px solid var(--orange);
  padding-left:14px;margin:0 0 18px}
.wu p,.wu li{max-width:66ch}
.wu h3{margin-top:22px}
.pull{border:1px solid var(--line);border-left:3px solid var(--accent);background:var(--surface-2);
  border-radius:10px;padding:12px 16px;margin:18px 0;font-size:1.02rem;max-width:62ch}
"""
