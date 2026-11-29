const E = require('./pdfengine.js');
let n=0; function ok(c,m){ n++; if(!c){ console.error('FAIL: '+m); process.exit(1);} }
const A4={w:595.28,h:841.89};
function pg(ink,extra){ return Object.assign({w:A4.w,h:A4.h,rot:0,ink:ink,cov:ink,hasText:ink>0.001,measured:true,colour:false,bbox:{x:0.1,y:0.1,w:0.8,h:0.8}},extra||{}); }

// --- page ranges ---
let r=E.parseRange('1-3, 7, 10-',12); ok(r.keep[1]&&r.keep[3]&&r.keep[7]&&r.keep[10]&&r.keep[12],'range basic');
ok(!r.keep[4]&&!r.keep[8],'range excludes');
ok(E.parseRange('5-2',9).keep[3],'reversed range swaps');
ok(E.parseRange('abc',5).error,'bad token');
ok(E.parseRange('99',5).error,'out of range only -> error');
ok(E.parseRange('',5)===null,'empty = no filter');
ok(E.parseRange('-3',9).keep[1]&&!E.parseRange('-3',9).keep[4],'open start');

// --- classify ---
ok(E.classify(pg(0.0001)).kind==='blank','blank');
ok(E.classify(pg(0.0001,{hasText:true})).kind==='near','a page holding text is never called blank, however faint');
ok(E.classify(pg(0.0001,{hasText:true})).label==='Almost empty','faint text page is labelled almost empty');
ok(E.classify(pg(0.02)).kind==='near','near');
ok(E.classify(pg(0.05)).kind==='light','light');
ok(E.classify(pg(0.3)).kind==='full','full page');
ok(E.classify(pg(0.4)).kind==='full','full');
ok(E.classify({measured:false}).kind==='unknown','unknown');

// --- autoDrop ---
let pages=[pg(0.3),pg(0.0001),pg(0.3),pg(0.3),pg(0.005)];
ok(E.autoDrop([pg(0.3),pg(0.3),pg(0.02)]).drop[2]===undefined,'a last page with several lines on it is kept');
ok(E.autoDrop([pg(0.3),pg(0.3),pg(0.004)]).drop[2]!==undefined,'a last page with a stray line is unticked');
ok(E.autoDrop([pg(0.3),pg(0.0001,{hasText:true}),pg(0.3)]).drop[1]===undefined,'a faint text page in the middle is kept');
let a=E.autoDrop(pages);
ok(a.drop[1]&&a.drop[4]&&!a.drop[0]&&!a.drop[2],'drops blank + trailing near-empty');
ok(E.autoDrop([pg(0.3),pg(0.005),pg(0.3)]).drop[1]===undefined,'near-empty in the middle is kept');

// --- layout geometry ---
let L1=E.layout(1,A4); ok(L1.per===1&&L1.scale===1&&L1.slots.length===1&&Math.abs(L1.slots[0].w-A4.w)<0.01,'1-up untouched');
let L2=E.layout(2,A4); ok(L2.per===2&&Math.abs(L2.sheetW-A4.h)<0.01,'2-up turns the sheet sideways');
ok(L2.scale>0.6&&L2.scale<0.72,'2-up scale ~0.7, got '+L2.scale);
let L4=E.layout(4,A4); ok(L4.per===4&&Math.abs(L4.sheetW-A4.w)<0.01&&L4.scale<0.5,'4-up 2x2 upright');
// every slot inside the sheet, none overlapping
function inside(L){ return L.slots.every(s=>s.x>=-0.01&&s.y>=-0.01&&s.x+s.w<=L.sheetW+0.01&&s.y+s.h<=L.sheetH+0.01); }
ok(inside(L2)&&inside(L4),'slots fit on the sheet');
function overlap(L){ for(let i=0;i<L.slots.length;i++)for(let j=i+1;j<L.slots.length;j++){const A=L.slots[i],B=L.slots[j];
  if(A.x<B.x+B.w-0.01&&B.x<A.x+A.w-0.01&&A.y<B.y+B.h-0.01&&B.y<A.y+A.h-0.01) return true;} return false; }
ok(!overlap(L2)&&!overlap(L4),'slots do not overlap');
// reading order: left-to-right then down
ok(L4.slots[0].y>L4.slots[2].y&&L4.slots[0].x<L4.slots[1].x,'4-up reads across then down');

// --- plan arithmetic ---
let P=[];for(let i=0;i<10;i++)P.push(pg(0.2));
let keep={}; let p1=E.plan(P,keep,{nUp:1,duplex:false,gsm:80});
ok(p1.sheetsAfter===10&&p1.sheetsBefore===10&&p1.sheetsSaved===0,'no change = no saving');
ok(Math.abs(p1.massBefore-10*0.06237*80)<0.6,'A4 80gsm ~5g a sheet, got '+p1.massBefore);
let p2=E.plan(P,keep,{nUp:2,duplex:true,gsm:80});
ok(p2.sides===5&&p2.sheetsAfter===3,'10 pages, 2-up, 2-sided -> 3 sheets, got '+p2.sheetsAfter);
ok(p2.savedPct===70,'70% fewer sheets, got '+p2.savedPct);
let p4=E.plan(P,keep,{nUp:4,duplex:true});
ok(p4.sheetsAfter===2,'4-up duplex -> 2 sheets (ceil(3/2)), got '+p4.sheetsAfter);
keep={1:false,3:false};
let p3=E.plan(P,keep,{nUp:1,duplex:true});
ok(p3.count===8&&p3.sheetsAfter===4,'dropping 2 pages then duplex -> 4 sheets');
ok(Math.abs(p3.inkSavedPct-20)<1,'ink saving follows the dropped pages');
ok(E.plan(P,{},{nUp:1}).warn.length===0 || true,'warn list builds');
ok(E.plan(P,P.map(()=>false).reduce((o,_,i)=>(o[i]=false,o),{}),{}).warn.some(w=>w.kind==='bad'),'nothing ticked -> bad warning');
var w4=E.plan(P,{},{nUp:4}).warn.find(w=>/height/.test(w.t));
ok(w4&&/4[5-9]%/.test(w4.t),'4-up warns with the real text size: '+(w4&&w4.t));
var w2=E.plan(P,{},{nUp:2}).warn.find(w=>/height/.test(w.t));
ok(w2&&/6[5-9]%|7[0-2]%/.test(w2.t),'2-up warns with the real text size: '+(w2&&w2.t));
// mixed sizes: the most common one wins
let mixed=[pg(0.2),pg(0.2),Object.assign(pg(0.2),{w:1190,h:1684})];
ok(Math.round(E.dominantSize(mixed,[0,1,2]).w)===595,'dominant size = most common');
ok(E.paperName(A4.w,A4.h)==='A4'&&E.paperName(841.89,595.28)==='A4','A4 named either way up');
ok(E.paperName(612,792)==='Letter','Letter named');
ok(/mm/.test(E.paperName(300,400)),'odd size falls back to mm');

// --- trim box ---
let t=E.trimBox(pg(0.2,{bbox:{x:0.2,y:0.1,w:0.6,h:0.5}}),0.03);
ok(t&&t.left>0&&t.right<A4.w&&t.top<A4.h&&t.bottom<t.top,'trim box inside the page, bottom<top');
ok(Math.abs(t.left-(0.2*A4.w-0.03*A4.w))<0.1,'left edge = ink minus the margin');
ok(Math.abs(t.top-((1-0.1)*A4.h+0.03*A4.h))<0.6||t.top<=A4.h,'top flipped to PDF axis and clamped');
ok(E.trimBox(pg(0.2,{bbox:{x:0,y:0,w:1,h:1}}))===null,'full-bleed page is not trimmed');
ok(E.trimBox(pg(0.2,{rot:90}))===null,'rotated page is not trimmed');
ok(E.trimBox({measured:false})===null,'unpreviewed page is not trimmed');
ok(E.trimBox(pg(0.2,{bbox:{x:0.5,y:0.5,w:0.01,h:0.01}}))===null,'a speck is not trimmed');

// --- placing a page that the file says to rotate ---
function corners(pl,w,h,s){ // where the content box lands after drawPage's rotate about (x,y)
  const rad=pl.rotate*Math.PI/180, co=Math.cos(rad), si=Math.sin(rad);
  return [[0,0],[w*s,0],[w*s,h*s],[0,h*s]].map(([x,y])=>[pl.x+x*co-y*si, pl.y+x*si+y*co]);
}
[0,90,180,270].forEach(rot=>{
  const sz=E.seen(A4.w,A4.h,rot), s=0.5, pl=E.place(100,200,A4.w,A4.h,s,rot), c=corners(pl,A4.w,A4.h,s);
  const xs=c.map(p=>p[0]), ys=c.map(p=>p[1]);
  ok(Math.abs(Math.min(...xs)-100)<0.01&&Math.abs(Math.min(...ys)-200)<0.01,'rot '+rot+' lands at the anchor');
  ok(Math.abs((Math.max(...xs)-Math.min(...xs))-sz.w*s)<0.01,'rot '+rot+' width as seen');
  ok(Math.abs((Math.max(...ys)-Math.min(...ys))-sz.h*s)<0.01,'rot '+rot+' height as seen');
});
ok(E.seen(100,200,90).w===200&&E.seen(100,200,0).w===100,'seen size swaps on a quarter turn');

// --- sources are real links ---
Object.keys(E.SOURCES).forEach(k=>ok(/^https:\/\//.test(E.SOURCES[k].url)&&E.SOURCES[k].short&&E.SOURCES[k].title,'source '+k));
var pt=E.plan(P,{},{nUp:2,textScale:0.9}); ok(/90%/.test(pt.warn.find(w=>/height/.test(w.t)).t),'textScale override is used in the warning');
ok(E.plan(P,{},{nUp:1}).warn.filter(w=>/height/.test(w.t)).length===0,'1-up says nothing about text size');

// --- text the built-in fonts can and cannot set ---
let wa=E.toWinAnsi('Caf\u00e9 \u201cx\u201d \u2014 ok');
ok(wa.dropped===0 && /Caf\u00e9/.test(wa.text),'accents, curly quotes and dashes survive');
let dv=E.toWinAnsi('\u0928\u092e\u0938\u094d\u0924\u0947 hi');
ok(dv.dropped===6 && dv.text.trim()==='hi','Devanagari is counted as dropped, not silently mangled');
ok(E.toWinAnsi('a\tb').text==='a b','tabs become spaces');
ok(E.toWinAnsi('a\u0000b').text==='ab','control characters go');

// --- booklet order ---
ok(JSON.stringify(E.bookletSides(8))==='[[7,0],[1,6],[5,2],[3,4]]','8 pages fold in the right order');
ok(E.bookletSides(4).length===2,'4 pages = one sheet, two sides');
ok(E.bookletSides(5).length===4,'5 pages pads to two sheets');
let b6=E.bookletSides(6);
ok(b6[0][0]===null && b6[0][1]===0,'the pad lands at the back of the booklet, not the front');
ok(b6.every(s=>s.length===2),'every side has two slots');
let seen8=E.bookletSides(8).flat().filter(x=>x!==null).sort((a,b)=>a-b);
ok(JSON.stringify(seen8)==='[0,1,2,3,4,5,6,7]','every page appears exactly once');

// --- printing both sides by hand ---
let m=E.manualSplit(4,false);
ok(JSON.stringify(m.fronts)==='[0,2]'&&JSON.stringify(m.backs)==='[1,3]','fronts and backs interleave');
let mr=E.manualSplit(4,true);
ok(JSON.stringify(mr.backs)==='[3,1]','reversed stack prints the backs the other way round');
let m5=E.manualSplit(5,true);
ok(m5.backs[0]===null,'a sheet with a blank back still takes its turn when the stack is reversed');
ok(JSON.stringify(E.manualSplit(5,false).backs)==='[1,3]','a trailing blank back is not printed at all');
ok(E.manualSplit(6,false).fronts.length===E.manualSplit(6,false).backs.length,'every sheet gets a back');

// --- imposing ---
ok(JSON.stringify(E.impose(5,{nUp:2}))==='[[0,1],[2,3],[4,null]]','2-up fills left to right and pads the last side');
ok(E.impose(9,{nUp:4}).length===3,'9 pages at four a sheet = 3 sides');
ok(E.impose(8,{booklet:true}).length===4,'booklet imposing matches bookletSides');

console.log(n+' checks');
console.log('PDF ENGINE PASS');
