"""スマホ幅のブラウザーで開き、練習・2つ選ぶ問題・範囲・模擬試験・要点・引き継ぎ・オフライン起動まで通るか確かめる。

使い方: pip install playwright && playwright install chromium
        python3 tests/smoke.py            （CHROME_PATH で使うブラウザーを指定できる）
"""
import functools, http.server, os, socketserver, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = functools.partial(Quiet, directory=ROOT)
server = socketserver.TCPServer(("127.0.0.1", 0), handler)
port = server.server_address[1]
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://localhost:{port}/"
SHOTS = os.environ.get("SHOTS")  # 画面写真を保存するフォルダ（README用）

failed = []
def check(cond, msg):
    print(("  OK  " if cond else "  NG  ") + msg)
    if not cond: failed.append(msg)

def shot(page, name, full=False):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        page.screenshot(path=os.path.join(SHOTS, name + ".png"), full_page=full)

# 横にはみ出している要素を探す（文字切れ）
OVERFLOW = """(sel)=>{const r=document.querySelector(sel),bad=[];const W=document.documentElement.clientWidth;
 r.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&b.right>W+1&&!e.closest('.tblwrap'))bad.push(e.className+':'+e.textContent.trim().slice(0,20));});return bad.slice(0,5);}"""

def answer_current(page, correct=True):
    q = page.evaluate("({a:set[idx].a})")
    a = q["a"] if isinstance(q["a"], list) else [q["a"]]
    if not correct:
        n = page.locator("#quiz .choice").count()
        a = [i for i in range(n) if i not in a][:len(a)]
    for i in a:
        page.click(f'#quiz .choice[data-i="{i}"]')
    if len(a) == 2:
        page.click("#go2")

with sync_playwright() as p:
    opts = {"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}
    browser = p.chromium.launch(**opts)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(url)
    check(page.locator(".fbox").count() == page.evaluate("FIELDS.length"), "学習ホームに全分野が並ぶ")
    check(page.locator(".sm-row").count() == 3, "3科目のメーターが並ぶ")
    check("あと" in page.inner_text(".hero"), "試験までの残り日数が出る")
    check(page.evaluate(OVERFLOW, "#home") == [], "ホームに横のはみ出しがない")
    page.evaluate("navigator.serviceWorker.ready")
    time.sleep(1)
    shot(page, "home-empty")

    # 今日の学習を最後まで解く（正解と不正解をまぜる）
    page.click("text=今日の学習を始める")
    n = page.evaluate("set.length")
    check(n >= 10, f"今日の学習が {n} 問出る")
    for i in range(n):
        answer_current(page, correct=(i % 4 != 0))
        if i == 1: shot(page, "answer")
        page.click("#nx")
    check("結果" in page.inner_text("#quiz"), "今日の学習の結果が出る")

    # 2つ選ぶ問題
    page.evaluate("set=Q.filter(q=>Array.isArray(q.a)).slice(0,2);idx=0;correct=0;missed=[];hits=[];last={mode:'k'};go('quiz');render()")
    check(page.locator("#go2").is_disabled(), "2つ選ぶ問題は2つ選ぶまで解答できない")
    answer_current(page)
    check("正解" in page.inner_text("#fb"), "2つ選ぶ問題を正しく答えると正解")

    # ドリル（計算の表がある問題を含む）
    page.evaluate("go('home')")
    page.click("text=計算・暗記ドリル10問")
    for i in range(10):
        if i == 0: shot(page, "drill")
        answer_current(page)
        page.click("#nx")
    check("10 / 10" in page.inner_text("#quiz"), "ドリル10問を全問正解すると 10/10")

    # 3科目それぞれの10問
    for sid in ["it", "sys", "med"]:
        page.evaluate(f"start({{mode:'mix',sid:'{sid}',n:10}})")
        ok = page.evaluate(f"set.every(q=>q.s==='{sid}')")
        check(ok and page.evaluate("set.length") == 10, f"{sid} の10問はその科目だけから出る")
        for i in range(10):
            answer_current(page, correct=(i != 3))
            page.click("#nx")

    # 推定得点が出る（各分野5問ずつ解いた状態にする）
    page.evaluate("""FIELDS.forEach(f=>{for(let i=0;i<6;i++)S.log.push([f.id,i%5?1:0]);});save();go('home')""")
    check(page.locator(".sm-row.pass").count() == 3, "各分野8割の正答なら3科目とも目安に届く")
    shot(page, "home")
    page.emulate_media(color_scheme="dark"); page.evaluate("go('home')"); shot(page, "home-dark"); page.emulate_media(color_scheme="light")

    # 間違いだけ・チェック
    w = page.evaluate("cntWr(lists({}))")
    check(w > 0, f"間違えた問題が {w} 問たまる")
    page.evaluate("start({mode:'wrong'})")
    page.click("#quiz .mark")
    check(page.evaluate("markedList({}).length") == 1, "☆でチェックできる")
    answer_current(page); page.click("#nx")
    check(page.evaluate("cntWr(lists({}))") < w, "間違いは正解すると外れる")

    # 範囲と要点
    page.click('.tab[data-v="topics"]')
    check(page.locator(".trow").count() == page.evaluate("TOPICS.length"), "範囲に全項目が並ぶ")
    shot(page, "topics")
    page.locator(".trow").first.click()
    check("要点" in page.inner_text("#topic"), "項目を開くと要点が出る")
    page.click('.tab[data-v="notes"]')
    for sid in ["it", "sys", "med"]:
        page.evaluate(f"nsub='{sid}';notes()")
        check(page.locator("details.note").count() == page.evaluate(f"TOPICS.filter(t=>FIELD[t.f].s==='{sid}').length"), f"要点（{sid}）に全項目が並ぶ")
    page.locator("details.note summary").first.click()
    check(page.evaluate(OVERFLOW, "#notes") == [], "要点に横のはみ出しがない")
    shot(page, "notes")

    # 模擬試験：情報処理技術系 50問を全問正解 → 100点、途中で閉じても再開できる
    page.click('.tab[data-v="mockhome"]')
    shot(page, "mockhome")
    page.click("#mockhome .mbtn >> nth=0")
    M = page.evaluate("({n:S.cur.qs.length,s:[...new Set(S.cur.qs.map(x=>mq(x).s))],ms:S.cur.ms})")
    check(M["n"] == 50 and M["s"] == ["it"] and M["ms"] == 60 * 60000, "情報処理の模試は50問・60分・その科目だけ")
    ids = page.evaluate("S.cur.qs.filter(x=>x.kid!==undefined).map(x=>x.kid)")
    check(len(ids) == len(set(ids)), "模試の中で同じ問題が重ならない")
    shot(page, "mock")
    for i in range(50):
        if i == 20:
            page.reload(); page.click('.tab[data-v="mockhome"]'); page.click("text=続きから")
            check(page.evaluate("S.cur.idx") == 20, "閉じても続きから再開できる")
        a = page.evaluate("(()=>{const q=mq(S.cur.qs[S.cur.idx]);return [].concat(q.a)})()")
        for k in a: page.evaluate(f"mockPick({k})")
        if i < 49: page.evaluate("mockGo(S.cur.idx+1)")
    page.click("text=問題の一覧・提出"); page.click("#msub"); page.click("#msub")
    t = page.inner_text("#mock")
    check("100" in t and "目安に到達" in t, "全問正解で100点・目安に到達")
    shot(page, "mock-result")

    # 3科目通しは160問・210分、ミニは30問
    page.evaluate("mockStart('all')")
    M = page.evaluate("({n:S.cur.qs.length,ms:S.cur.ms,order:S.cur.qs.map(x=>mq(x).s)})")
    o = M["order"]
    check(M["n"] == 160 and M["ms"] == 210 * 60000 and o[0] == "it" and o[50] == "sys" and o[110] == "med", "3科目通しは160問・210分で本番の順")
    page.evaluate("S.cur=null;save();mockStart('mini')")
    check(page.evaluate("S.cur.qs.length") == 30, "ミニ模試は30問")
    page.evaluate("S.cur=null;save();go('mockhome')")

    # 試験日の変更と記録の引き継ぎ
    page.evaluate("go('settings')")
    page.fill("#exd", "2027-08-29"); page.click("#exs")
    check("2027/08/29" in page.inner_text(".hero"), "試験日を変えられる")
    page.evaluate("go('settings')")
    page.click("#bk")
    code = page.input_value("#bkt")
    solved = page.evaluate("Object.keys(S.st).length")
    page.evaluate("S={};initS();save()")
    page.fill("#bkt", code); page.click("#rd"); page.click("#rd")
    check(page.evaluate("Object.keys(S.st).length") == solved and solved > 0, f"コードで記録（{solved}問）を戻せる")

    # 通信を切っても起動して解ける
    ctx.set_offline(True)
    page.reload()
    page.click("text=ミックス10問")
    check(page.locator("#quiz .choice").count() == 5, "オフラインでも起動して解ける")
    ctx.set_offline(False)

    check(not errors, "画面のエラーがない" + ("：" + " / ".join(errors[:3]) if errors else ""))
    browser.close()

server.shutdown()
print("\n" + (f"失敗 {len(failed)} 件" if failed else "すべて OK"))
raise SystemExit(1 if failed else 0)
