from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page.goto('http://127.0.0.1:8765')
    page.get_by_role('button',name='開始練習').click()
    page.get_by_role('button',name='2').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.get_by_role('button',name='下一題').click()
    page.get_by_role('button',name='√').click()
    assert page.locator('#answer').input_value()=='√()'
    page.get_by_role('button',name='草稿').click()
    assert page.locator('canvas').is_visible()
    page.reload()
    page.get_by_text('已作答 1 題').wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    b.close()
