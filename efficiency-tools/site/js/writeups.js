(function(){
  var PFX = "wu-";
  var ROOT = document.getElementById("tool-read");
  // "#thing" means "#wu-thing" inside this tool, so the tools cannot reach each other
  function fix(sel){
    return String(sel).replace(/#([A-Za-z][\w-]*)/g, function(_, id){ return "#" + PFX + id; })
                      .replace(/\[name="([^"]+)"\]/g, function(_, n){ return '[name="' + PFX + n + '"]'; });
  }
  // elements a tool builds at runtime keep their plain ids, so fall back to those.
  // Every lookup stays inside this tool's root either way, so tools cannot collide.
  var $ = function(s){ return ROOT.querySelector(fix(s)) || ROOT.querySelector(s); };
  var $$ = function(s){ var a = ROOT.querySelectorAll(fix(s)); if(!a.length) a = ROOT.querySelectorAll(s); return [].slice.call(a); };
  function $id(id){ return document.getElementById(PFX + id) || ROOT.querySelector("#" + id); }

/* Writeups: five articles, one tab each. */
(function(){
"use strict";
var R = $("#root");
if(!R) return;

function show(name){
  $$(".tabs button").forEach(function(b){
    var on = b.getAttribute("data-tab") === name;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  });
  $$("section.tab").forEach(function(s){
    s.hidden = s.getAttribute("data-tabid") !== name;
  });
  var top = R.querySelector("header");
  if(top && top.scrollIntoView) top.scrollIntoView({block:"nearest"});
}

R.addEventListener("click", function(e){
  var b = e.target.closest ? e.target.closest(".tabs [data-tab]") : null;
  if(b) show(b.getAttribute("data-tab"));
});

/* deep link: #read/paper opens that writeup. The platform router handles the
   "read" part; the bit after the slash is ours, and only known keys are used. */
function fromHash(){
  try{
    var want = String(location.hash || "").split("/")[1] || "";
    want = want.replace(/[^a-z]/g, "");
    if(want && R.querySelector('[data-tabid="' + want + '"]')) show(want);
  }catch(e){}
}
window.addEventListener("hashchange", fromHash);
fromHash();
})();

})();
