from playwright.sync_api import sync_playwright
def fixture_pdf(year):
    # Original synthetic 8-page PDF, no exam content. Exercise PDF.js and IndexedDB.
    objects = [b'<< /Type /Catalog /Pages 2 0 R >>',
               b'<< /Type /Pages /Count 8 /Kids [' + b' '.join(str(4+2*i).encode()+b' 0 R' for i in range(8)) + b'] >>',
               b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
    for i in range(8):
        page=4+2*i
        objects.append(f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents {page+1} 0 R >>'.encode())
        stream=f'BT /F1 20 Tf 70 700 Td ({year} test page {i}) Tj ET 0 0 0 rg 70 100 455 500 re f'.encode()
        objects.append(f'<< /Length {len(stream)} >>\nstream\n'.encode()+stream+b'\nendstream')
    out=bytearray(b'%PDF-1.4\n')
    offsets=[0]
    for i,obj in enumerate(objects,1):
        offsets.append(len(out))
        out.extend(f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n')
    start=len(out)
    out.extend(f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode())
    for offset in offsets[1:]:
        out.extend(f'{offset:010} 00000 n \n'.encode())
    out.extend(f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n'.encode())
    return bytes(out)


import json
from pathlib import Path
qa=Path('qa-screenshots'); qa.mkdir(exist_ok=True)
def tap(page, text):
    page.get_by_text(text,exact=True).click()
def tab(page, text):
    page.get_by_role('navigation',name='主要導覽').get_by_role('button',name=text,exact=True).click()
def chapter(page, group, topic):
    tab(page,'練習')
    tap(page,'數學')
    tap(page,'數學 A')
    tap(page,group)
    tap(page,topic)
def year(page, n):
    tab(page,'歷屆')
    tap(page,'學測歷屆')
    tap(page,'數學 A')
    tap(page,str(n)+' 學年度')
def back(page):
    page.get_by_role('button',name='返回題庫',exact=True).click()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme='dark')
    page.goto('http://127.0.0.1:8765')
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    assert page.locator('.subject-tile').count()==6
    tap(page,'自然')
    page.get_by_text('分科物理',exact=True).wait_for()
    tap(page,'學測自然')
    page.get_by_text('地球科學',exact=True).wait_for()
    tab(page,'練習')
    tap(page,'社會')
    page.get_by_text('分科公民與社會',exact=True).wait_for()
    tap(page,'學測社會')
    page.get_by_text('公民與社會',exact=True).wait_for()
    tab(page,'練習')
    page.screenshot(path=str(qa/'00-subjects.png'),animations='disabled')
    tap(page,'國文')
    page.get_by_text('國文（國綜）',exact=True).first.wait_for()
    tab(page,'練習')
    tap(page,'數學')
    tap(page,'數學 A')
    page.screenshot(path=str(qa/'01-home.png'),animations='disabled')
    tap(page,'幾何與三角函數')
    page.screenshot(path=str(qa/'02-chapters.png'),animations='disabled')
    tab(page,'練習')
    assert page.locator('select').count()==0
    assert page.get_by_text('LearnCore',exact=True).count()==0
    assert page.evaluate("getComputedStyle(document.documentElement).backgroundColor") == 'rgb(242, 241, 237)'
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    tab(page,'設定')
    tap(page,'English')
    page.get_by_role('heading',name='Settings',exact=True).wait_for()
    page.get_by_role('navigation',name='Main navigation').get_by_role('button',name='Practice',exact=True).click()
    page.get_by_role('heading',name='Choose a subject',exact=True).wait_for()
    page.get_by_role('button',name='Mathematics',exact=False).click()
    page.get_by_text('數學 A',exact=True).click()
    page.get_by_text('Overall progress',exact=True).wait_for()
    page.get_by_role('navigation',name='Main navigation').get_by_role('button',name='Settings',exact=True).click()
    tap(page,'繁體中文')
    page.get_by_role('button',name='切換黑白主題').click()
    assert page.evaluate("getComputedStyle(document.documentElement).backgroundColor") == 'rgb(29, 39, 48)'
    page.reload()
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    tab(page,'設定')
    page.get_by_role('button',name='切換黑白主題').click()
    year(page,115)
    tap(page,'開始練習')
    page.get_by_text('115 學測・第 1 題').wait_for()
    assert page.get_by_role('button',name='確認答案').is_disabled()
    page.wait_for_function("document.querySelector('.question mjx-container') !== null || !document.querySelector('.question').textContent.includes(String.fromCharCode(36))")
    page.screenshot(path=str(qa/'03-practice.png'),animations='disabled')
    page.get_by_role('button',name='(2) 30 元').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.screenshot(path=str(qa/'04-result.png'),animations='disabled')
    page.get_by_role('button',name='手寫草稿 / 公式').click()
    assert page.locator('canvas[aria-label="手寫草稿"]').is_visible()
    page.wait_for_function("customElements.get('math-field') !== undefined")
    page.get_by_role('button',name='√',exact=True).click()
    page.wait_for_function("document.querySelector('math-field').value.includes('sqrt')")
    page.get_by_role('button',name='加入公式筆記').click()
    assert page.get_by_role('button',name='移除').is_visible()
    back(page)
    tab(page,'練習')
    tap(page,'數學')
    tap(page,'數學 A')
    tap(page,'繼續練習')
    page.get_by_text('115 學測・第 2 題').wait_for()
    back(page)
    chapter(page,'數與代數','多項式函數')
    tap(page,'114 學年度')
    page.get_by_role('button',name='跳過').click()
    page.get_by_role('button',name='下一題').click()
    for i,v in enumerate(['-','6','3'],1): page.get_by_label('答題格 '+str(i)).fill(v)
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    back(page)
    # All built-in questions, including former PDF-only items, work offline.
    year(page,111)
    assert page.locator('.overview-number').inner_text()=='20 題收錄 · 20 題可練習'
    tap(page,'完整試卷')
    for _ in range(2):
        page.get_by_role('button',name='跳過').click()
        page.get_by_role('button',name='下一題').click()
    page.get_by_text('111 學測・第 3 題').wait_for()
    assert page.locator('input[type=file]').count()==0
    assert page.locator('.question-figure svg circle').count()>10
    page.locator('.choice[data-id="5"]').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=60000)
    page.context.set_offline(True)
    page.reload()
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    year(page,112)
    tap(page,'完整試卷')
    for _ in range(2):
        page.get_by_role('button',name='跳過').click()
        page.get_by_role('button',name='下一題').click()
    page.get_by_text('112 學測・第 3 題').wait_for()
    assert page.locator('.question-figure svg circle').count()>10
    assert page.locator('input[type=file]').count()==0
    back(page)
    page.context.set_offline(False)
    chapter(page,'數與代數','不等式與可行區域')
    tap(page,'111 學年度')
    page.get_by_text('111 學測・第 7 題').wait_for()
    assert page.locator('.choice').count()==5
    assert page.locator('input[type=file]').count()==0
    page.locator('.choice[data-id="2"]').click()
    page.locator('.choice[data-id="4"]').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    assert page.locator('.choice[data-evaluation="correct"]').count()==2
    back(page)
    # Import invalid, preview valid, commit, reload, and practice nonnumeric option ids.
    tab(page,'設定')
    upload=page.get_by_label('匯入 JSON 或 ZIP 題庫')
    upload.set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{'})
    page.get_by_text('不是有效的 JSON 題庫').wait_for()
    pack=page.request.get('http://127.0.0.1:8765/packs/import-example.json').json()
    upload.set_input_files({'name':'sample.json','mimeType':'application/json','buffer':json.dumps(pack).encode()})
    page.get_by_role('button',name='確認匯入').wait_for()
    page.get_by_role('button',name='取消',exact=True).click()
    archive=page.request.get('http://127.0.0.1:8765/packs/import-example.zip').body()
    upload.set_input_files({'name':'sample.zip','mimeType':'application/zip','buffer':archive})
    page.get_by_role('button',name='確認匯入').wait_for()
    page.get_by_role('button',name='確認匯入').click()
    page.get_by_text('example-custom-bank · v1.0.0 · 1 題').wait_for()
    page.reload()
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    tap(page,'自訂題組')
    tap(page,'自訂科目')
    tap(page,'所有章節')
    tap(page,'基本運算')
    tap(page,'開始練習')
    assert page.locator('.choice-mark').all_text_contents()==['A','B']
    page.locator('.choice[data-id="b"]').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    tap(page,'下一題 →')
    page.get_by_role('heading',name='本次練習結束').wait_for()
    back(page)
    tab(page,'設定')
    tap(page,'內建題庫')
    tab(page,'練習')
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    assert page.request.get('http://127.0.0.1:8765/apple-touch-icon-v2.png').body()[:8]==b'\x89PNG\r\n\x1a\n'
    for width in (320,390,768):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    b.close()

# Fresh storage so the all-paper pass cannot mask navigation or history regressions.
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--no-sandbox'])
    try:
        page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto('http://127.0.0.1:8765/')
        page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=120000)
        page.context.set_offline(True)
        page.reload()
        page.get_by_role('heading', name='選擇科目', exact=True).wait_for()
        script = Path('tests/offline-collection.js').read_text(encoding='utf-8')
        result = page.evaluate('(' + script + ')()')
        assert result == {'exams': 30, 'graded': 1105, 'skipped': 10}, result
        assert not errors, errors
        print('Offline GSAT browser coverage', result)
    finally:
        browser.close()
