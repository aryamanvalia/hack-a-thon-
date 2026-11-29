
(function(){
  var KEYS = ["home", "food", "claims", "pdf", "energy", "lend", "pack", "read", "c-food", "c-packaging", "c-consumables", "c-energy", "c-lending"];
  function show(raw){
    var key = String(raw || "").split("/")[0];
    if(KEYS.indexOf(key) < 0) key = "home";
    document.querySelectorAll("section.view").forEach(function(s){ s.hidden = s.id !== "view-" + key; });
    var mark = CAT_OF[key] || key;   // a tool lights up the category it belongs to
    document.querySelectorAll(".navtools button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-go") === mark); });
    document.title = key === "home" ? "Efficiency Tools" : (TOOL_TITLES[key] + " \u00b7 Efficiency Tools");
    window.scrollTo({top:0, behavior:"instant"});
  }
  var TOOL_TITLES = {"food": "Fridge Planner", "claims": "Green Claim Checker", "pdf": "PDF Page Saver", "energy": "Battery Power Meter", "lend": "LendLoop", "pack": "Best Way to Pack It", "read": "Writeups", "c-food": "Food", "c-packaging": "Packaging", "c-consumables": "Consumables", "c-energy": "Energy", "c-lending": "Lending"};
  var CAT_OF = {"food": "c-food", "claims": "c-packaging", "pdf": "c-consumables", "energy": "c-energy", "lend": "c-lending", "pack": "c-packaging"};
  function go(key){
    if(key === "home"){ if(location.hash) location.hash = ""; else show("home"); return; }
    location.hash = key;
  }
  document.addEventListener("click", function(e){
    var t = e.target.closest("[data-go]");
    if(t){ e.preventDefault(); go(t.getAttribute("data-go")); }
  });
  window.addEventListener("hashchange", function(){ show((location.hash || "").replace(/^#/, "") || "home"); });
  show((location.hash || "").replace(/^#/, "") || "home");
})();
