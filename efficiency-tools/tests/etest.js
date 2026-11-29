const E = require('./energy_engine.js');
let n=0; function ok(c,m){ n++; if(!c){ console.error('FAIL: '+m); process.exit(1);} }
function near(a,b,tol){ return Math.abs(a-b) <= tol; }

// ---- by hand ----
let r = E.manualRate(80, 70, 60);                       // 10 points in an hour
ok(near(r.rate,10,0.001), '10 points in an hour is 10 points an hour');
ok(near(r.lo,9,0.001) && near(r.hi,11,0.001), 'a whole point of rounding over one hour');
let r30 = E.manualRate(80, 75, 30);                     // same rate, half the time
ok(near(r30.rate,10,0.001), 'same rate over half an hour');
ok(r30.hi - r30.lo > r.hi - r.lo, 'a shorter run gives a wider range');
ok(E.manualRate(70, 80, 60).error, 'a rising battery is caught');
ok(/charging/.test(E.manualRate(70,80,60).error), 'and explained as charging');
ok(E.manualRate(80, 79, 1).error, 'a one-minute run is refused');
ok(/at least 3 minutes/.test(E.manualRate(80,79,1).error), 'with the reason');
ok(E.manualRate(80, 80, 30).error, 'no movement at all is refused');
ok(E.manualRate(80, 70, 0).error, 'zero time is refused');
ok(E.manualRate(-5, 10, 30).error && E.manualRate(105, 10, 30).error, 'readings outside 0-100 are refused');
ok(E.manualRate('x', 10, 30).error, 'nonsense is refused');

// ---- automatically ----
const t0 = 1700000000000;
let samples = [{t:t0, level:0.80}, {t:t0+1800000, level:0.75}];   // 5 points in half an hour
let a = E.autoRate(samples);
ok(near(a.rate,10,0.001), 'transitions give 10 points an hour');
ok(a.hi - a.lo < E.manualRate(80,75,30).hi - E.manualRate(80,75,30).lo, 'and a tighter range than reading by hand');
ok(E.autoRate([{t:t0,level:0.8}]).error, 'one sample is not a measurement');
ok(/few minutes/.test(E.autoRate([]).error), 'and it says to wait');
ok(E.autoRate([{t:t0,level:0.8},{t:t0+60000,level:0.81}]).error, 'a rising level is caught');

// ---- watts ----
let w = E.watts(E.manualRate(80,70,60), 50);            // 10%/h of 50 Wh = 5 W
ok(near(w.w,5,0.01), '10 percent an hour of a 50 Wh battery is 5 W, got '+w.w);
ok(near(w.lo,4.5,0.01) && near(w.hi,5.5,0.01), 'the range carries through');
ok(E.watts(E.manualRate(80,70,60), 2).error, 'an impossible battery size is refused');
ok(E.watts(E.manualRate(80,70,60), 999).error, 'and so is a silly one');
ok(E.watts(E.manualRate(80,80,60), 50).error, 'an error in the reading carries through');

// a real-looking case: 60 Wh laptop, 22% in 70 minutes -> about 11.3 W
let real = E.watts(E.manualRate(76,54,70), 60);
ok(near(real.w,11.3,0.2), 'a realistic laptop run, got '+real.w);
ok(E.quality(real).k === 'good' || E.quality(real).k === 'fair', 'and a usable quality label');

// ---- how much to trust it ----
// what decides the error is how many battery points you burned, not how long you sat there
let spread = m => (m.hi - m.lo) / m.w;
ok(Math.abs(spread(E.watts(E.manualRate(80,70,60),50)) - spread(E.watts(E.manualRate(80,70,240),50))) < 0.001,
   'the same drop over a different time gives the same spread');
ok(spread(E.watts(E.manualRate(90,70,60),50)) < spread(E.watts(E.manualRate(80,70,60),50)),
   'a bigger drop gives a tighter answer');
ok(Math.abs(spread(E.watts(E.manualRate(80,60,90),50)) - 2/20) < 0.001, 'the spread is two over the drop');
ok(E.quality(E.watts(E.manualRate(90,60,120),50)).k === 'good', '30 points is a good measurement');
ok(E.quality(E.watts(E.manualRate(80,70,60),50)).k === 'fair', '10 points is fair');
ok(E.quality(E.watts(E.manualRate(80,76,20),50)).k === 'rough', '4 points is rough');
// reading the level changes beats reading the indicator by hand, for the same drop
let autoS = [{t:t0, level:0.80},{t:t0+3600000, level:0.70}];
ok(spread(E.watts(E.autoRate(autoS),50)) < spread(E.watts(E.manualRate(80,70,60),50)) / 3,
   'the automatic reading is several times tighter for the same drop');
ok(E.quality({error:'x'}) === null, 'no quality label for a failed reading');

// ---- the year ----
let p = E.project(w, 6, 8);                              // 5 W, 6 h a day, 8 a unit
ok(near(p.kwhYear, 5*6*365/1000, 0.01), 'units a year, got '+p.kwhYear);
ok(near(p.costYear, p.kwhYear*8, 0.01), 'cost follows the price');
ok(near(p.costMonth, p.costYear/12, 0.01), 'and the month is the year over twelve');
ok(p.kwhLo < p.kwhYear && p.kwhYear < p.kwhHi, 'the range survives the projection');
let pl = E.project(w, 6, 8, 15);
ok(near(pl.kwhYear, p.kwhYear*1.15, 0.01), 'charger losses are added on top when asked for');
ok(near(pl.wallW, 5.8, 0.1), 'and the wall figure is shown, got '+pl.wallW);
ok(E.project(w, 30, 8).error, 'more than 24 hours a day is refused');
ok(E.project(w, 6, -1).error, 'a negative price is refused');
ok(E.project({error:'x'}, 6, 8).error, 'an error carries through');

// ---- comparing two runs ----
let bright = E.watts(E.manualRate(90,70,60), 50);        // 10 W
let dim    = E.watts(E.manualRate(90,78,60), 50);        // 6 W
let c = E.compare(bright, dim, 6, 8);
ok(near(c.dw,4,0.01), 'four watts between them, got '+c.dw);
ok(c.pct === 40, 'which is 40 percent, got '+c.pct);
ok(c.real, 'and the ranges do not overlap, so it is a real difference');
ok(c.dcost > 0 && near(c.dcost, 4*6*365/1000*8, 0.01), 'the money follows, got '+c.dcost);
let close1 = E.watts(E.manualRate(90,80,60), 50);        // 10 W
let close2 = E.watts(E.manualRate(90,79.5,60), 50);      // 10.25 W
let c2 = E.compare(close1, close2, 6, 8);
ok(!c2.real && /too close to call/.test(c2.note), 'two runs within the slop are called too close');
ok(E.compare(null, dim, 6, 8) === null, 'comparing with nothing gives nothing');

// ---- plain language ----
ok(/fan/.test(E.sizeIt({w:30})), '30 W is about a fan');
ok(/bulb/.test(E.sizeIt({w:10})), '10 W is about a bulb');
ok(E.sizeIt({error:'x'}) === '', 'nothing to say about a failed reading');

// ---- sources ----
Object.keys(E.ESRC).forEach(k => ok(/^https:\/\//.test(E.ESRC[k].url) && E.ESRC[k].title, 'source '+k));

// ================= usage log =================
let log = [{day:'2026-11-20',hours:4,src:'typed'},{day:'2026-11-21',hours:6,src:'report'},{day:'2026-11-22',hours:8,src:'page'}];
let u = E.usageSummary(log);
ok(near(u.hours,6,0.001), 'the average of 4, 6 and 8 is 6');
ok(u.days===3 && !u.weak, 'three days is no longer "barely an average"');
ok(u.bestKind==='report', 'the best source present is named');
ok(E.usageSummary([{day:'d',hours:5,src:'typed'}]).weak, 'one day is weak');
ok(/Only 1 day/.test(E.usageSummary([{day:'d',hours:5,src:'typed'}]).note), 'and says so');
ok(E.usageSummary([])===null && E.usageSummary(null)===null, 'an empty log gives nothing rather than zero');
// the same day twice keeps the better-sourced figure
let dup = E.usageSummary([{day:'d1',hours:2,src:'typed'},{day:'d1',hours:9,src:'report'}]);
ok(dup.days===1 && near(dup.hours,9,0.001), 'a day told twice keeps the screen-time report, got '+dup.hours);
let dup2 = E.usageSummary([{day:'d1',hours:9,src:'report'},{day:'d1',hours:2,src:'typed'}]);
ok(near(dup2.hours,9,0.001), 'whichever order they arrive in');
ok(E.usageSummary([{day:'d',hours:30,src:'typed'}])===null, 'more than 24 hours a day is thrown out');
ok(E.usageSummary([{day:'d',hours:-1,src:'typed'}])===null, 'and so is a negative');
// only the most recent days count
let many = []; for(let i=0;i<40;i++) many.push({day:'2026-10-'+String(i+1).padStart(2,'0'), hours:(i<20?1:10), src:'typed'});
ok(E.usageSummary(many).days===14, 'only the last fortnight is averaged');
ok(near(E.usageSummary(many).hours,10,0.001), 'and it is the recent days, not the old ones');
ok(near(E.pageHours(3600000),1,0.001), 'page time converts to hours');

// ================= between two visits =================
let vd = E.visitDrain({t:0,level:0.80},{t:3*3600000,level:0.62}, 50);
ok(near(vd.w,3,0.01), '18 points of 50 Wh over 3 hours is 3 W, got '+vd.w);
ok(near(vd.wh,9,0.01), 'and 9 watt-hours used');
ok(vd.lo < vd.w && vd.w < vd.hi, 'with a range around it');
ok(E.visitDrain({t:0,level:0.5},{t:3600000,level:0.7},50).error, 'a higher battery means it was charged');
ok(/charged/.test(E.visitDrain({t:0,level:0.5},{t:3600000,level:0.7},50).error), 'and says so');
ok(E.visitDrain({t:0,level:0.8},{t:40*3600000,level:0.5},50).error, 'too long a gap is refused');
ok(E.visitDrain({t:0,level:0.80},{t:3600000,level:0.795},50).error, 'half a point is too little');
ok(E.visitDrain({t:0,level:0.8},{t:3600000,level:0.7},0).error, 'no battery size, no answer');
ok(E.visitDrain(null,{t:1,level:0.5},50).error, 'nothing to compare with is handled');

// ================= things to try =================
ok(E.TRIALS.length >= 5, 'there are experiments to run');
E.TRIALS.forEach(t => ok(t.id && t.label && t.how && t.why, 'trial '+t.id+' is complete'));
ok(E.trialById('bright').label === 'Screen at a third', 'trials can be looked up');
ok(E.trialById('nope') === null, 'and an unknown one gives nothing');
ok(/OLED/.test(E.trialById('dark').why), 'dark mode explains when it does nothing');

// ================= ranking and advice =================
let heavy = E.watts(E.manualRate(90,70,60), 50);  heavy.label='bright';  heavy.trial='video';
let light = E.watts(E.manualRate(90,78,60), 50);  light.label='dim';     light.trial='bright';
let rank = E.rankRuns([light, heavy], 6, 8);
ok(rank.base === heavy, 'the hungriest run is the baseline');
ok(rank.rows.length === 1 && near(rank.rows[0].dw,4,0.01), 'and the others are measured against it');
ok(rank.rows[0].real, 'a clear difference is marked real');
ok(E.rankRuns([heavy], 6, 8) === null, 'one run cannot be ranked');

let a0 = E.advice([], 6, 8, 0, null);
ok(a0.length===1 && /Measure one ordinary run/.test(a0[0].t), 'with nothing measured, it says what to do first');
let a1 = E.advice([heavy], 6, 8, 0, null);
ok(a1.some(x => /change one thing/.test(x.t)), 'with one run, it asks for a second');
let a2 = E.advice([heavy, light], 6, 8, 0, null);
ok(a2.some(x => x.kind==='win' && /units a year/.test(x.t)), 'with two, it reports the measured saving');
ok(a2.some(x => x.trial), 'and suggests something not yet tried');
let idle = E.watts(E.manualRate(90,86,60), 50); idle.trial='idle'; idle.label='idle';
ok(E.advice([heavy, light, idle], 6, 8, 0, null).some(x => /floor/.test(x.t)), 'an idle run becomes the floor');
let rough = E.watts(E.manualRate(90,88,20), 50); rough.label='rough';
ok(E.advice([rough], 6, 8, 0, null).some(x => /too few battery points/.test(x.t)), 'a rough run is called out');
let close = E.watts(E.manualRate(90,69.5,60), 50); close.label='almost the same';
ok(E.advice([heavy, close], 6, 8, 0, null).some(x => /not by more than the measurement error/.test(x.t)),
   'two runs within the slop are not sold as a saving');
ok(E.advice([heavy, light], 6, 8, 0, null).some(x => /typed guess/.test(x.t)), 'it asks for real usage days');
ok(!E.advice([heavy, light], 6, 8, 0, u).some(x => /typed guess/.test(x.t)), 'and stops once they exist');
ok(E.advice([heavy,light], 6, 8, 0, E.usageSummary([{day:'d',hours:5,src:'typed'}])).some(x => /barely an average/.test(x.t)),
   'a thin log is flagged');

// ================= the bill =================
let br = E.billRates({units:320, amount:3100});
ok(near(br.avg, 3100/320, 0.001), 'the average rate is the total over the units');
ok(br.marginal === null, 'with no slab rate there is no marginal rate');
ok(br.using === 'average', 'so the average is what gets used');
ok(br.notes.some(x => /overstates/.test(x.t)), 'and it warns the average overstates a saving');
ok(br.notes.some(x => /telescopic/.test(x.t)), 'and explains what to copy off the bill');
let bm = E.billRates({units:320, amount:3100, slabRate:10.29, perUnit:1.83, dutyPct:16});
ok(near(bm.marginal, (10.29+1.83)*1.16, 0.001), 'the marginal rate adds per-unit charges then duty, got '+bm.marginal);
ok(bm.using === 'marginal' && bm.use === bm.marginal, 'and the marginal rate is the one used');
ok(bm.marginal > bm.avg, 'which here is dearer than the average, as a slab bill should be');
ok(E.billRates({}).use == null, 'an empty bill gives no rate at all');
ok(E.billRates({units:0, amount:100}).avg === null, 'zero units is refused rather than dividing by zero');
ok(E.billRates({units:320, amount:3100, slabRate:10.29}).marginal === 10.29, 'extras are optional');

// ================= appliances =================
ok(E.APPLIANCES.length >= 8, 'there is a list of common appliances');
E.APPLIANCES.forEach(a => ok(a.id && a.label && a.w > 0 && a.note, 'appliance '+a.id+' is complete'));
ok(/compressor/.test(E.applianceById('fridge').note), 'the fridge explains its duty cycle');
ok(/star label/.test(E.applianceById('ac').note), 'the AC points at the star label');
ok(E.applianceById('nope') === null, 'an unknown appliance gives nothing');

let re = E.rowEnergy({w:70, hours:8, count:3}, 30);
ok(near(re.kwh, 70*8*3*30/1000, 0.001), 'three fans for eight hours over thirty days, got '+re.kwh);
ok(E.rowEnergy({w:0, hours:5}).error, 'no watts, no answer');
ok(E.rowEnergy({w:70, hours:30}).error, 'more than 24 hours a day is refused');
ok(E.rowEnergy({w:70, hours:-1}).error, 'and so are negative hours');

let tot = E.applianceTotals([{w:1500,hours:6,count:1,typical:true},{w:70,hours:8,count:3,typical:false},{w:9,hours:5,count:6}], 14);
ok(near(tot.kwh, 270+50.4+8.1, 0.01), 'the list adds up, got '+tot.kwh);
ok(near(tot.cost, tot.kwh*14, 0.01), 'and is priced at the rate given');
ok(tot.rows[0].kwh >= tot.rows[1].kwh, 'biggest first');
ok(tot.typical === 1 && tot.typicalShare > 0.7, 'it knows how much of the total is still a typical figure');
ok(E.applianceTotals([{w:0,hours:5}], 14).rows[0].error, 'a bad row is reported, not silently dropped');
ok(E.applianceTotals([], 14).kwh === 0, 'an empty list is zero, not an error');
ok(E.applianceTotals([{w:100,hours:1}], NaN).rows[0].cost === null, 'with no rate there is no cost, rather than a wrong one');

// ================= what the list explains =================
ok(E.billShare(160, 320).pct === 50, 'half the bill explained');
ok(/explains 50%/.test(E.billShare(160, 320).t), 'and says so');
ok(E.billShare(300, 320).t.indexOf('nearly all') > 0, 'nearly all is recognised');
ok(E.billShare(400, 320).over, 'a list bigger than the bill is caught');
ok(/too high/.test(E.billShare(400, 320).t), 'and blamed on the likely culprits');
ok(E.billShare(100, 0) === null && E.billShare(100, null) === null, 'with no bill there is nothing to compare');

// ================= using it better =================
ok(E.PRACTICES.length >= 6, 'there are practices listed');
E.PRACTICES.forEach(p => ok(p.id && p.label && p.t && p.kind, 'practice '+p.id+' is complete'));
ok(E.PRACTICES.some(p => p.kind === 'life'), 'some are about the laptop lasting longer, not watts');
ok(E.PRACTICES.some(p => p.kind === 'honest'), 'and one admits it cannot be measured here');
ok(/cannot measure/.test(E.PRACTICES.filter(p => p.id === 'charger')[0].t), 'the charger one says so plainly');
ok(/80%/.test(E.PRACTICES.filter(p => p.id === 'charge')[0].t), 'the charge limit is concrete');
ok(!E.PRACTICES.some(p => /\d+\s*%\s*(less|saving|saved)/i.test(p.t)), 'no practice claims a percentage saving we never measured');

// ================= what the appliance list says =================
let lt = E.applianceTotals([{id:'ac',label:'Air conditioner',w:1500,hours:6,count:1,typical:true},
                            {id:'laptop',label:'Laptop',w:5,hours:6,count:1,typical:false},
                            {id:'router',label:'Wi-Fi router',w:8,hours:24,count:1,typical:true}], 14);
let la = E.listAdvice(lt, 14);
ok(la.some(x => /Air conditioner.*9[0-9]%/.test(x.t)), 'the biggest item and its share are named: '+(la[0]&&la[0].t));
ok(la[0].cost > 0 && la[0].costUnit === 'a month', 'the money is left for the page to format, with its unit');
ok(la.some(x => /one hour a day less/.test(x.t)), 'and one hour less beats switching the laptop off');
ok(la.some(x => /all day/.test(x.t)), 'things left on all day are pointed out');
ok(la.some(x => /typical wattages/.test(x.t)), 'and a list built on typical figures is flagged');
ok(E.listAdvice(E.applianceTotals([], 14), 14).length === 0, 'an empty list says nothing');
ok(E.listAdvice(null, 14).length === 0, 'and neither does nothing at all');
// where the laptop IS the biggest thing, it does not tell you to look elsewhere
let lt2 = E.applianceTotals([{id:'laptop',label:'Laptop',w:50,hours:8,count:1}], 14);
ok(!E.listAdvice(lt2, 14).some(x => /one hour a day less/.test(x.t)), 'no misleading comparison when the laptop is the biggest');
ok(E.listAdvice(lt2, 14)[0].t.indexOf('100%') > 0, 'and the share is right');

console.log(n+' checks');
console.log('ENERGY ENGINE PASS');
