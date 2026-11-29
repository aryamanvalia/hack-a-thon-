const E = require('./claims_engine.js');
let n = 0;
function ok(c, m){ n++; if(!c){ console.error('FAIL: ' + m); process.exit(1); } }
function verdicts(text, j){ const r = E.check(text, j || 'both'); const o = {}; r.claims.forEach(c => { o[c.rule] = c.verdict; }); return o; }
function one(text, rule, j){ const r = E.check(text, j || 'both'); return r.claims.filter(c => c.rule === rule)[0]; }

// ---------- the vague words ----------
ok(one('Eco-friendly shampoo.', 'generic').verdict === 'fail', 'eco-friendly alone fails');
ok(one('100% Natural.', 'generic').verdict === 'fail', '"100% natural" is not rescued by the number');
ok(one('A sustainable choice.', 'generic').verdict === 'fail', 'sustainable alone fails');
ok(one('Our eco-friendly bottle is 30% recycled plastic.', 'generic').verdict === 'qualify',
   'a vague word beside a real claim is downgraded, not excused');
ok(!one('Cleans tough stains in one wash.', 'generic'), 'an everyday "cleans" is not a green claim');
ok(!one('Clean, crisp lager.', 'generic'), 'a word with an everyday meaning needs a green sentence around it');
ok(one('A clean formula with a lower carbon footprint.', 'generic'), 'the same word in a green sentence is a claim');
ok(one('Eco-friendly.', 'generic').extra.indexOf('QR code') > 0, 'the ASCI point about QR codes is carried');

// ---------- recyclable ----------
ok(one('100% recyclable.', 'recyclable').verdict === 'qualify', 'unqualified recyclable needs a qualifier');
ok(one('Recyclable where facilities exist.', 'recyclable').verdict === 'qualify', 'still needs to say which part');
ok(one('Bottle recyclable where facilities exist.', 'recyclable').verdict === 'ok', 'part plus access is fine');
ok(one('Carton may not be recyclable in your area.', 'recyclable').verdict === 'ok', 'the FTC wording passes');
ok(/60%/.test(one('Recyclable.', 'recyclable').why), 'the 60% threshold is quoted');

// ---------- degradable ----------
ok(one('Biodegradable.', 'degradable').verdict === 'fail', 'unqualified biodegradable fails');
ok(one('Oxo-biodegradable bag.', 'degradable').verdict === 'fail', 'oxo-degradable always fails');
ok(/fragments/.test(one('Oxo-degradable film.', 'degradable').why), 'and says why: it fragments');
ok(one('Biodegrades in 180 days.', 'degradable').verdict === 'proof', 'a timeframe without evidence still needs proof');
ok(one('Biodegrades within 180 days, certified to IS 17088.', 'degradable').verdict === 'ok', 'time plus certification passes');
ok(/one year/.test(one('Biodegradable.', 'degradable').why), 'the one-year rule is quoted');

// ---------- compostable ----------
ok(one('Compostable pouch.', 'compostable').verdict === 'qualify', 'compostable alone needs qualifying');
ok(one('Home compostable.', 'compostable').verdict === 'proof', 'home composting still needs certification');
ok(one('Industrially compostable, certified OK Compost.', 'compostable').verdict === 'ok', 'kind plus certification passes');

// ---------- recycled content ----------
ok(one('Made from recycled material.', 'recycled').verdict === 'qualify', 'needs a figure');
ok(one('Made from 30% recycled plastic.', 'recycled').verdict === 'qualify', 'a figure without a component still needs the component');
ok(one('Bottle made from 30% recycled plastic.', 'recycled').verdict === 'ok', 'figure plus component passes');

// ---------- free-of ----------
ok(one('Chemical-free formula.', 'freeof').verdict === 'fail', 'chemical-free is impossible');
ok(/water included/.test(one('Chemical free.', 'freeof').why), 'and the reason is given plainly');
ok(one('Non-toxic.', 'freeof').verdict === 'proof', 'non-toxic needs evidence');
ok(/environment/.test(one('Non-toxic.', 'freeof').why), 'and must cover the environment, not only people');
ok(one('Paraben-free.', 'freeof').verdict === 'proof', 'a real substance claim is checked');
ok(!one('Sugar-free, gluten-free biscuits.', 'freeof'), 'diet claims are not greenwashing and are left alone');
ok(!one('Hassle-free returns.', 'freeof'), 'nor is a convenience claim');
ok(!one('Plastic-free pack.', 'freeof'), 'plastic-free has its own rule and is not double-counted');
ok(one('Plastic-free pack.', 'plasticfree').verdict === 'proof', 'and that rule fires');

// ---------- carbon, refill, comparisons, promises ----------
ok(one('Carbon neutral.', 'carbon').verdict === 'proof', 'carbon neutral needs disclosure');
ok(/two years/.test(one('Carbon offset.', 'carbon').why), 'the two-year offset rule is quoted');
ok(one('Refillable.', 'refillable').verdict === 'proof', 'refillable needs a route');
ok(one('Greener than before.', 'comparative').verdict === 'qualify', 'a comparison needs the amount');
ok(one('10% less plastic than our 2024 bottle.', 'comparative').verdict === 'ok', 'amount plus basis passes');
ok(one('Net zero by 2030.', 'aspirational').verdict === 'proof', 'a promise needs a plan');
ok(!one('Available by 2030 in every store.', 'aspirational'), 'a non-green future statement is not a green claim');

// ---------- symbols ----------
ok(one('Green Dot.', 'seal').verdict === 'note', 'the Green Dot is explained, not condemned');
ok(/fee/.test(one('Green Dot', 'seal').why), 'and what it actually means is stated');
ok(!one('Green Dot', 'generic'), 'the word green inside Green Dot is not a vague claim');
ok(one('PET 1', 'resin').verdict === 'note', 'a resin code is identification only');
ok(!one('My pet rabbit', 'resin'), 'lower-case pet is not a resin code');
ok(one('Certified by EcoLabel.', 'seal').verdict === 'proof', 'a seal must say what it was given for');

// ---------- puffery is left alone ----------
ok(one('The best shampoo in the world.', 'puffery').verdict === 'exempt', 'puffery is exempt');
ok(/hyperbole/.test(one('Simply the best.', 'puffery').why), 'and the exemption is quoted');

// ---------- claims that fight each other ----------
let c1 = E.check('Compostable and recyclable pouch.', 'both');
ok(c1.conflicts.length === 1, 'compostable plus recyclable is a conflict');
ok(/two different bins/.test(c1.conflicts[0].t), 'and it is explained in plain words');
ok(E.check('Biodegradable. Recyclable.', 'both').conflicts.length === 1, 'degradable plus recyclable too');
ok(E.check('Plastic-free. PET 1', 'both').conflicts.length >= 1, 'plastic-free beside a resin code');
ok(E.check('Recyclable bottle.', 'both').conflicts.length === 0, 'one claim on its own is no conflict');

// ---------- whose rules ----------
let inOnly = E.check('Recyclable.', 'in').claims[0];
ok(inOnly.sources.indexOf('ftc') < 0, 'under India, no FTC source is cited');
ok(inOnly.sources.length > 0, 'but an Indian rule still covers it');
let usOnly = E.check('Cruelty-free.', 'us').claims[0];
ok(usOnly.verdict === 'note' && /no rule in this tool/.test(usOnly.why),
   'a claim only Indian rules cover is not ruled on under US law, and says so');
ok(E.check('Recyclable.', 'us').claims[0].sources.indexOf('ccpa') < 0, 'under the US, no Indian source is cited');
ok(E.check('Recyclable.', 'both').claims[0].sources.length >= 2, 'both shows both');

// ---------- scope ----------
ok(E.check('Eco-friendly. Recyclable. Biodegradable.', 'both').scope.length > 0, 'nothing says which part: flagged');
ok(E.check('Recyclable bottle.', 'both').scope === '', 'naming the part clears it');

// ---------- whole labels ----------
const shampoo = '100% Natural & Eco-Friendly. Bottle made from 30% recycled plastic. Recyclable. Carbon neutral by 2030. Green Dot. PET 1.';
let r = E.check(shampoo, 'both');
ok(r.counts.fail === 2, 'the shampoo label has two unsayable claims, got ' + r.counts.fail);
ok(r.counts.ok === 1, 'and one that is fine');
ok(r.counts.note === 2, 'and two symbols explained');
ok(/claims found/.test(E.headline(r)), 'the headline counts them');
ok(E.rewrite(r).length > 0, 'a replacement label is offered');
ok(E.rewrite(r).join(' ').indexOf('Eco-Friendly') < 0, 'and it drops what cannot be said');

const good = 'Bottle made from 30% recycled plastic. Bottle recyclable where facilities exist. Cap is not recyclable: please bin it.';
let g = E.check(good, 'both');
ok(g.counts.fail === 0 && g.counts.qualify === 0, 'an honest label raises nothing, got ' + JSON.stringify(g.counts));
ok(/Nothing here breaks a rule/.test(E.headline(g)), 'and says so: ' + E.headline(g));

const plain = 'Shampoo for dry hair. 400 ml. Apply, lather, rinse. Store below 30 degrees.';
ok(E.check(plain, 'both').empty, 'an ordinary label with no green claims comes back empty');
ok(/No environmental claims/.test(E.headline(E.check(plain, 'both'))), 'and says that too');

// ---------- housekeeping ----------
ok(JSON.stringify(E.check(shampoo, 'both')) === JSON.stringify(E.check(shampoo, 'both')), 'same text, same answer every time');
Object.keys(E.CSRC).forEach(k => ok(/^https:\/\//.test(E.CSRC[k].url) && E.CSRC[k].title, 'source ' + k + ' has a real link'));
E.RULES.forEach(rule => {
  ok(rule.id && rule.label && rule.find && typeof rule.decide === 'function', 'rule ' + rule.id + ' is complete');
  ok(rule.find.flags.indexOf('g') >= 0, 'rule ' + rule.id + ' scans the whole text');
});
E.check(shampoo, 'both').claims.forEach(c => {
  ok(c.why && c.why.length > 20, c.rule + ' explains itself');
  ok(c.verdict === 'ok' || c.verdict === 'exempt' || c.verdict === 'note' || c.fix, c.rule + ' says what to do instead');
  ok(E.V[c.verdict], c.rule + ' has a known verdict');
});
ok(E.check('', 'both').empty, 'empty input is handled');
ok(E.check('   \n  ', 'both').empty, 'whitespace too');
let longText = 'Eco-friendly. '.repeat(400);
ok(E.check(longText, 'both').claims.length === 1, 'the same claim repeated is reported once');

console.log(n + ' checks');
console.log('CLAIM ENGINE PASS');
