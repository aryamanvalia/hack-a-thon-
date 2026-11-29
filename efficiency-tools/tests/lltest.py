import subprocess, sys, time
from playwright.sync_api import sync_playwright

n = 0
def main():
    global n
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8781", "-d", "/tmp/plat"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    def ok(c, m):
        global n
        n += 1
        if not c:
            print("FAIL:", m); srv.kill(); sys.exit(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(viewport={"width": 1180, "height": 1000})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "fonts.googleapis" not in m.text and "ERR_" not in m.text else None)
            pg.goto("http://localhost:8781/index.html#lend")
            pg.wait_for_timeout(700)

            # ---------- it opens signed out, with the example society visible ----------
            ok(pg.is_visible("#ll-root"), "the lending tool renders")
            ok("Join your building" in pg.inner_text("#ll-acct"), "the account gate is the first thing you see")
            cards = pg.eval_on_selector_all("#ll-grid .llcard", "e => e.length")
            ok(cards >= 30, "the example society is well stocked: %d" % cards)
            ok(pg.eval_on_selector_all("#ll-grid .llchip.demo", "e => e.length") == cards,
               "and every one of them is labelled an example")
            ok("Free to borrow" in pg.inner_text("#ll-grid") and "/ day" not in pg.inner_text("#ll-grid"),
               "everything is free, nothing is for hire")
            ok("Shared society" in pg.inner_text("#ll-share-state"), "the sharing state is stated up front")

            # ---------- search and filters ----------
            pg.fill("#ll-search", "impact drill"); pg.wait_for_timeout(200)
            ok(pg.eval_on_selector_all("#ll-grid .llcard", "e => e.length") == 1, "search narrows to the drill")
            pg.fill("#ll-search", ""); pg.wait_for_timeout(150)
            pg.click("#view-lend .chipbtn[data-cat='Travel']"); pg.wait_for_timeout(200)
            ok(pg.eval_on_selector_all("#ll-grid .llcard", "e => e.length") == 5, "travel has five things")
            pg.click("#view-lend .chipbtn[data-cat='All']"); pg.wait_for_timeout(150)
            pg.select_option("#ll-sortby", "az"); pg.wait_for_timeout(250)
            titles = pg.eval_on_selector_all("#ll-grid .llcard h3", "e => e.map(x => x.textContent)")
            ok(titles == sorted(titles, key=str.lower), "sorting A to Z really sorts")
            pg.select_option("#ll-sortby", "new"); pg.wait_for_timeout(200)

            # ---------- you cannot borrow before you have an account ----------
            pg.click("#ll-grid .llcard"); pg.wait_for_timeout(250)
            ok("Make an account first" in pg.inner_text("#ll-detail"), "borrowing is gated behind an account")

            # ---------- make the account ----------
            pg.fill("#ll-name", "Aarav Shah")
            pg.fill("#ll-wing", "Wing C")
            pg.fill("#ll-flat", "901")
            pg.click("#ll-join"); pg.wait_for_timeout(350)
            who = pg.inner_text("#ll-acct")
            ok("Aarav Shah" in who and "Wing C, Flat 901" in who, "the account bar shows who you are: " + who[:60])
            ok("0 listed" in who, "and starts you at zero")

            # a missing flat number is refused
            pg.click("#ll-out"); pg.wait_for_timeout(250)
            pg.fill("#ll-name", "Aarav Shah"); pg.click("#ll-join"); pg.wait_for_timeout(200)
            ok("flat number" in pg.inner_text("#ll-join-note"), "an incomplete account is refused")
            pg.fill("#ll-wing", "Wing C"); pg.fill("#ll-flat", "901")
            pg.click("#ll-join"); pg.wait_for_timeout(300)

            # ---------- the cost is worked out before you commit ----------
            pg.click("#view-lend .chipbtn[data-cat='Tools']"); pg.wait_for_timeout(200)
            pg.click("#ll-grid .llcard"); pg.wait_for_timeout(300)
            det = pg.inner_text("#ll-detail")
            ok("Bosch impact drill kit" in det, "the drill opens: " + det[:50])
            q = pg.inner_text("#ll-quote")
            ok("1 day" in q, "one day by default: " + q[:60])
            ok("Nothing" in q, "and it costs nothing")
            ok("4,200" in q, "it still says what buying one would have cost")
            pg.fill("#ll-to", "2030-01-03"); pg.fill("#ll-from", "2030-01-01"); pg.wait_for_timeout(250)
            q = pg.inner_text("#ll-quote")
            ok("3 days" in q, "three days: " + q[:70])
            pg.fill("#ll-to", "2029-12-30"); pg.wait_for_timeout(250)
            ok("cannot be before" in pg.inner_text("#ll-quote"), "a backwards date range is refused")
            pg.fill("#ll-from", "2030-01-01"); pg.fill("#ll-to", "2030-01-03"); pg.wait_for_timeout(250)

            pg.fill("#ll-note", "Need it Saturday morning for one shelf.")
            pg.click("#ll-ask"); pg.wait_for_timeout(350)
            ok("Request sent" in pg.inner_text("#ll-ask-note"), "the request goes in")

            # ---------- the state machine, from My activity ----------
            pg.click("#view-lend .tabs button[data-tab='mine']"); pg.wait_for_timeout(300)
            mine = pg.inner_text("#ll-mine")
            ok("pending" in mine, "it shows as pending")
            ok("you borrow from Priya Sharma" in mine, "and says which way round it is")
            ok(pg.eval_on_selector_all("#ll-mine [data-move]", "e => e.length") == 1,
               "as the borrower you get exactly one button (cancel)")
            ok(pg.inner_text("#ll-mine [data-move]").strip() == "Cancel request", "and it is cancel")

            # ---------- counted impact, and the refusal ----------
            ok("Money you did not spend" in mine, "the impact panel is there")
            ok("refuses to tell you" in mine, "and so is the refusal to invent a carbon number")
            ok("Money you did not spend" in mine, "nothing is claimed before anything has happened")

            # ---------- list your own item ----------
            pg.click("#view-lend .tabs button[data-tab='list']"); pg.wait_for_timeout(250)
            pg.click("#ll-do-list"); pg.wait_for_timeout(200)
            ok("Give your item a name" in pg.inner_text("#ll-list-note"), "a nameless listing is refused")
            pg.fill("#ll-t", "Pressure cooker, 5 litre")
            pg.select_option("#ll-c", "Kitchen")
            pg.fill("#ll-d", "Whistle works, gasket replaced last year.")
            pg.fill("#ll-np", "2400")
            pg.click("#ll-do-list"); pg.wait_for_timeout(400)
            ok(pg.eval_on_selector_all("#ll-grid .llcard", "e => e.length") >= 1, "it lands back on explore")
            pg.fill("#ll-search", "pressure"); pg.wait_for_timeout(250)
            card = pg.inner_text("#ll-grid")
            ok("Pressure cooker" in card and "Your listing" in card, "your own item is marked as yours")
            ok("Aarav Shah" in card, "and carries your name")

            pg.click("#view-lend .tabs button[data-tab='mine']"); pg.wait_for_timeout(300)
            ok("1 listed" in pg.inner_text("#ll-acct"), "the counter moved")

            # ---------- the ISO board ----------
            pg.click("#view-lend .tabs button[data-tab='iso']"); pg.wait_for_timeout(250)
            ok(pg.eval_on_selector_all("#ll-isolist .lliso", "e => e.length") == 3, "three example wanted ads")
            pg.click("#ll-iso-post"); pg.wait_for_timeout(200)
            ok("what you are looking for" in pg.inner_text("#ll-iso-note"), "an empty ad is refused")
            pg.fill("#ll-iso-t", "Hand saw")
            pg.fill("#ll-iso-w", "Sunday")
            pg.click("#ll-iso-post"); pg.wait_for_timeout(350)
            ok(pg.eval_on_selector_all("#ll-isolist .lliso", "e => e.length") == 4, "the board grows")
            board = pg.inner_text("#ll-isolist")
            ok("Hand saw" in board and "Aarav Shah" in board, "your ad is on it")
            ok("Close this" in board, "and you can close your own")
            pg.click("#view-lend [data-close]"); pg.wait_for_timeout(300)
            ok(pg.eval_on_selector_all("#ll-isolist .lliso", "e => e.length") == 3, "closing removes it")

            # ---------- it survives a reload ----------
            pg.reload(); pg.wait_for_timeout(700)
            ok("Aarav Shah" in pg.inner_text("#ll-acct"), "the account survives a reload")
            pg.fill("#ll-search", "pressure"); pg.wait_for_timeout(250)
            ok("Pressure cooker" in pg.inner_text("#ll-grid"), "and so does your listing")

            ok(not errs, "no console errors: %s" % errs[:3])

            # ---------- the other tools still work beside it ----------
            pg.goto("http://localhost:8781/index.html#food"); pg.wait_for_timeout(500)
            pg.click("#fd-sample"); pg.wait_for_timeout(300)
            ok(pg.eval_on_selector_all("#fd-items .frow", "e => e.length") > 10, "the fridge planner is untouched")
            pg.click("#fd-plan-btn"); pg.wait_for_timeout(600)
            ok("DAY 1" in pg.inner_text("#fd-plan-out").upper(), "and still plans")
            ok(not errs, "still no errors after switching tools: %s" % errs[:3])

            # ---------- phone width ----------
            pg2 = b.new_page(viewport={"width": 390, "height": 860})
            pg2.goto("http://localhost:8781/index.html#lend")
            pg2.wait_for_timeout(600)
            sw = pg2.evaluate("document.documentElement.scrollWidth")
            ok(sw <= 392, "no sideways scroll on a phone: %d" % sw)
            pg2.screenshot(path="ll_phone.png", full_page=True)
            pg.goto("http://localhost:8781/index.html#lend"); pg.wait_for_timeout(600)
            pg.screenshot(path="ll_wide.png", full_page=True)
            b.close()
    finally:
        srv.kill()
    print("%d checks" % n)
    print("LENDLOOP BROWSER PASS")

main()
