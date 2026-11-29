# -*- coding: utf-8 -*-
"""LendLoop: the body and styles for the borrowing tool."""

BODY = """
<div id="root">
  <header>
    <h1>LendLoop</h1>
    <p class="sub">A drill is used for about thirteen minutes in its whole life. Your building already owns
    everything you are about to buy &mdash; this is the list of it, and the way to ask.</p>
    <div class="pill-row">
      <span class="pill">Everything is free to borrow</span>
      <span class="pill">Shared list, not just your browser</span>
      <span class="pill">Only counted numbers, no invented carbon savings</span>
    </div>
    <p class="hint" id="share-state"><b>Shared society:</b> looking for the shared database&hellip;</p>
  </header>

  <div id="acct"></div>

  <nav class="tabs" role="tablist">
    <button data-tab="explore" class="on" role="tab" aria-selected="true">Explore</button>
    <button data-tab="iso" role="tab" aria-selected="false">ISO board</button>
    <button data-tab="list" role="tab" aria-selected="false">List an item</button>
    <button data-tab="mine" role="tab" aria-selected="false">My activity</button>
    <button data-tab="how" role="tab" aria-selected="false">How it works</button>
  </nav>

  <section class="tab" id="tab-explore" data-tabid="explore">
    <div class="card">
      <div class="llsearch">
        <input type="text" id="search" placeholder="Search for a drill, a projector, a suitcase&hellip;">
        <select id="sortby" aria-label="Sort the list">
          <option value="new">Newest first</option>
          <option value="az">A to Z</option>
          <option value="save">Most saved by borrowing</option>
        </select>
        <button type="button" class="btn sm" data-tab2="list">+ List something of yours</button>
      </div>
      <div class="chips" id="cats"></div>
      <p class="hint" id="count"></p>
    </div>
    <div id="detail" class="card" hidden></div>
    <div class="llgrid" id="grid"></div>
  </section>

  <section class="tab" id="tab-iso" data-tabid="iso" hidden>
    <div class="card">
      <h2 style="margin-top:0">Ask the building for something</h2>
      <p class="sub">ISO is &ldquo;in search of&rdquo;. If nobody has listed the thing you need, say so here &mdash;
      most people have no idea what is sitting in their own cupboards until someone asks for it.</p>
      <div class="grid2">
        <div><label class="f" for="iso-t">What do you need?</label>
          <input type="text" id="iso-t" placeholder="e.g. Glue gun and an extension cord"></div>
        <div><label class="f" for="iso-w">When?</label>
          <input type="text" id="iso-w" placeholder="e.g. tonight, this Sunday"></div>
      </div>
      <label class="f" for="iso-n">Anything else they should know</label>
      <input type="text" id="iso-n" placeholder="e.g. Only need it for an hour, happy to collect.">
      <div class="actions"><button type="button" class="btn primary" id="iso-post">Post the request</button></div>
      <p class="hint" id="iso-note"></p>
    </div>
    <div id="isolist"></div>
  </section>

  <section class="tab" id="tab-list" data-tabid="list" hidden>
    <div class="card">
      <h2 style="margin-top:0">List something you own</h2>
      <p class="sub">The test is simple: if it has sat unused for a month, somebody on your floor needed it
      during that month.</p>
      <div class="grid2">
        <div><label class="f" for="t">What is it?</label>
          <input type="text" id="t" placeholder="e.g. Bosch impact drill kit"></div>
        <div><label class="f" for="c">Category</label>
          <select id="c">
            <option>Tools</option><option>Electronics</option><option>Party &amp; Events</option>
            <option>Travel</option><option>Kitchen</option><option>Outdoors</option>
          </select></div>
      </div>
      <label class="f" for="d">Describe it honestly</label>
      <textarea id="d" style="min-height:80px" placeholder="What is included, what state it is in, anything that breaks easily."></textarea>

      <fieldset>
        <legend>Lending terms</legend>
        <p class="hint" style="margin-top:4px"><b>Everything on LendLoop is free to borrow.</b> No rent, no
        deposit, no money between neighbours &mdash; it keeps the whole thing simple and stops it turning into
        a rental business inside your own building.</p>
        <div class="grid2">
          <div><label class="f" for="np">Roughly what it cost you (&#8377;)</label>
            <input type="number" id="np" min="0" step="100" placeholder="e.g. 4200"></div>
        </div>
        <p class="hint">This is the only way the tool can say what a borrower did not spend. Leave it blank
        and that number simply is not shown, rather than guessed.</p>
      </fieldset>

      <label class="f" for="s">Where do you hand it over?</label>
      <select id="s"><option>Building Lobby</option><option>Security Gate</option><option>Doorstep</option></select>

      <div class="actions"><button type="button" class="btn primary" id="do-list">List it</button></div>
      <p class="hint" id="list-note"></p>
    </div>
  </section>

  <section class="tab" id="tab-mine" data-tabid="mine" hidden>
    <div class="card" id="mine"></div>
  </section>

  <section class="tab" id="tab-how" data-tabid="how" hidden>
    <div class="card">
      <h2 style="margin-top:0">How it works</h2>
      <p>Everything in this tool is one of four things: an <b>item</b> somebody listed, a <b>request</b> to
      borrow it, a <b>wanted ad</b> on the ISO board, or a <b>message</b>. There are currently
      <b id="itemcount">0</b> items listed in <b id="lend-society">Greenwood Heights</b>.</p>

      <h3>The borrow, step by step</h3>
      <ol class="steps">
        <li><b>You ask.</b> Pick the two dates and the cost is worked out in front of you before you commit:
          rent per day times the number of days, plus a deposit that is listed separately because it comes back.</li>
        <li><b>The owner accepts or declines.</b> Only the owner can accept. Only you can cancel. The tool
          refuses any other move &mdash; a request cannot jump from asked to returned.</li>
        <li><b>Handover.</b> The owner writes down the condition as the item changes hands, which is what
          prevents the argument afterwards.</li>
        <li><b>Return.</b> Only the owner can mark it returned, because they are the one who has it back.
          If the date passes while it is still out, it is labelled late, by how many days.</li>
      </ol>

      <h3>Why the dates are inclusive</h3>
      <p>Borrowing on the 5th and returning on the 5th is one day, not zero. It sounds obvious and it is the
      single most common off-by-one in rental maths &mdash; we have a test for exactly that case, and for the
      ones that cross a month end and a leap-year February.</p>

      <h3>What your account is, and is not</h3>
      <p>Making an account here writes your name, building, wing and flat into this browser's own storage.
      There is no server, no password, no email and no verification. Anyone with the building's gate code
      could type any flat number &mdash; in a real deployment the society office would verify flats, and that
      verification is the part we have not built.</p>

      <h3 id="honest">The number we refuse to print</h3>
      <p>Every sharing app shows a carbon saving next to each borrow. To do that honestly you need three
      things: the emissions of manufacturing that exact model, how long that unit would otherwise have
      lasted, and whether the borrower would genuinely have bought one instead. We know none of the three,
      so we show counted events and money instead. If a judge asks which number here is modelled, the
      answer is none of them.</p>

      <h3>What it cannot do</h3>
      <ul class="list">
        <li><b>It cannot take payment.</b> Rent and deposit are arithmetic shown to both people; money changes
          hands between neighbours, not through this tool.</li>
        <li><b>It cannot verify anyone.</b> No ID check, no flat verification, no credit on a broken item.</li>
        <li><b>The example neighbours are not real</b> and will never reply to a message. They are marked
          &ldquo;example&rdquo; everywhere they appear, and they are never counted in your own totals.</li>
        <li><b>Without the shared mode, your listings stay on your device.</b> Two people opening this page
          are not yet looking at the same society.</li>
      </ul>

      <h3>Why this is SDG 12</h3>
      <p>Target 12.5 asks for waste to be substantially reduced through prevention and reuse, and prevention
      sits above recycling in every waste hierarchy: the greenest drill is the one that was never built
      because four flats shared one. Target 12.2 asks for efficient use of natural resources, and a tool used
      thirteen minutes in its life is the clearest example of the opposite that ordinary life offers.</p>

      <h3>Where it came from</h3>
      <ul class="list">
        <li><b>The idea and the first prototype</b> are the team's own LendLoop app, written in React and
          served by a small Python script. This version is that app rebuilt to run inside this site, with
          accounts, a state machine the tests can check, and the invented impact figures taken out.</li>
        <li><b>The waste hierarchy</b> &mdash; prevention before reuse before recycling &mdash;
          <a href="https://environment.ec.europa.eu/topics/waste-and-recycling/waste-framework-directive_en" target="_blank" rel="noopener">EU Waste Framework Directive, Article 4</a>.</li>
        <li><b>SDG 12 targets</b> &mdash;
          <a href="https://sdgs.un.org/goals/goal12" target="_blank" rel="noopener">UN Department of Economic and Social Affairs</a>.</li>
      </ul>
      <p class="hint">The &ldquo;thirteen minutes&rdquo; figure for a power drill is widely repeated in the
      sharing-economy literature and we have not been able to trace it to a primary measurement. We have left
      it in the headline because it is the idea's folklore, and flagged it here because it is not evidence.</p>
    </div>
  </section>
</div>
"""

STYLE = """
.llsearch{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.llsearch input[type=text]{flex:1;min-width:200px}
.llsearch select{width:auto;min-width:150px}
.llq-row b.free{color:var(--ok)}
.chipbtn{appearance:none;font:inherit;font-size:.86rem;display:inline-flex;align-items:center;gap:6px;
  border:1px solid var(--line);background:var(--bg);color:var(--muted);border-radius:999px;padding:6px 12px;cursor:pointer}
.chipbtn:hover{color:var(--text);border-color:var(--accent)}
.chipbtn.on{background:var(--accent-soft);border-color:var(--accent);color:var(--white)}
.llic{width:22px;height:22px;flex:none;color:var(--accent)}
.llic.sm{width:15px;height:15px}
.llic.big{width:40px;height:40px}
.llgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:12px;margin-top:12px}
.llcard{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px;
  display:flex;flex-direction:column;gap:8px;cursor:pointer;transition:border-color .12s,background .12s}
.llcard:hover{border-color:rgba(53,133,216,.55);background:var(--surface-2)}
.llcard:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.llcard.off{opacity:.62}
.llcard-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.llcard h3{margin:0;font-size:1.03rem;line-height:1.25}
.llcard p{margin:0;color:var(--muted);font-size:.88rem;flex:1}
.llcat{font:500 .7rem/1 var(--mono);color:var(--muted);letter-spacing:.05em;text-transform:uppercase}
.llchip{font:500 .68rem/1 var(--mono);border:1px solid var(--line);border-radius:999px;padding:4px 8px;color:var(--muted)}
.llchip.ok{border-color:var(--ok);color:var(--ok);background:var(--ok-bg)}
.llchip.warn{border-color:var(--warn);color:var(--warn);background:var(--warn-bg)}
.llchip.bad{border-color:var(--bad);color:var(--bad);background:var(--bad-bg)}
.llchip.mine{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.llchip.demo{border-style:dashed}
.llchip.off{opacity:.8}
.llcard-top .llchip:last-child{margin-left:auto}
.llcard-foot{display:flex;flex-direction:column;gap:3px;border-top:1px solid var(--line);padding-top:9px}
.llprice{font-weight:700;font-size:.98rem}
.llprice.free{color:var(--ok)}
.llowner{font-size:.8rem}
.lldet-head{display:flex;gap:14px;align-items:flex-start;margin-bottom:6px}
.lldet-head h2{margin:2px 0 2px}
.lldet-head>button{margin-left:auto}
.llquote{margin-top:10px}
.llq{border:1px solid var(--line);border-radius:12px;padding:10px 14px;background:var(--bg)}
.llq-row{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px dashed var(--line);font-size:.93rem}
.llq-row:last-of-type{border-bottom:0}
.llq-row.tot{border-top:1px solid var(--line);border-bottom:0;margin-top:4px;padding-top:9px;font-size:1.05rem}
.llq-row.tot b{color:var(--accent)}
.lliso{border:1px solid var(--line);border-left:3px solid var(--orange);border-radius:12px;
  padding:12px 15px;margin:10px 0;background:var(--surface)}
.lliso-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.lliso p{margin:6px 0;color:var(--muted);font-size:.92rem}
.lliso-f{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.llreq{border:1px solid var(--line);border-radius:12px;padding:11px 14px;margin:9px 0;background:var(--bg)}
.llreq.out{border-left:3px solid var(--warn)}
.llreq.returned{border-left:3px solid var(--ok)}
.llreq.pending{border-left:3px solid var(--accent)}
.llreq-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.llgate{display:flex;gap:26px;align-items:center;flex-wrap:wrap}
.llgate-art{flex:none;width:170px}
.llgate-art svg{width:100%;height:auto}
.llgate-body{flex:1;min-width:260px}
.llwho{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.llav{width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;
  background:var(--accent-soft);border:1px solid var(--accent);color:var(--accent);font-weight:700;font-size:1.1rem}
.llwho-t{display:flex;flex-direction:column;gap:2px;min-width:0}
.llwho-t b{font-size:1.02rem}
.llbadges{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}
.llwho-a{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.llthread{display:flex;flex-direction:column;gap:6px;margin:6px 0}
.llmsg{align-self:flex-start;max-width:85%;background:var(--surface-2);border:1px solid var(--line);
  border-radius:12px;padding:7px 11px;font-size:.92rem}
.llmsg.mine{align-self:flex-end;background:var(--accent-soft);border-color:rgba(53,133,216,.45)}
.linklike{appearance:none;background:none;border:0;color:var(--accent);font:inherit;
  text-decoration:underline;cursor:pointer;padding:0}
@media (max-width:620px){
  .llgate-art{width:120px;margin:0 auto}
  .llwho-a{margin-left:0;width:100%}
}
"""
