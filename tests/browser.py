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

with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page.goto('http://127.0.0.1:8765')
    page.get_by_role('button',name='切換黑白主題').wait_for()
    page.emulate_media(color_scheme='light')
    assert page.evaluate("getComputedStyle(document.documentElement).backgroundColor") == "rgb(255, 255, 255)"
    page.get_by_role('button',name='切換黑白主題').click()
    assert page.evaluate("getComputedStyle(document.documentElement).backgroundColor") == "rgb(0, 0, 0)"
    page.reload()
    page.get_by_role('button',name='切換黑白主題').wait_for()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    page.get_by_role('button',name='切換黑白主題').click()
    assert page.evaluate("document.documentElement.dataset.theme") == "light"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_label('年份').select_option('115')
    page.get_by_label('章節').select_option('probability')
    page.get_by_role('button',name='開始練習').click()
    page.get_by_text('115 學測・第 1 題').wait_for()
    page.get_by_role('button',name='(2) 30 元').click()
    assert page.get_by_role('button',name='(2) 30 元').get_attribute('aria-pressed') == 'true'
    assert page.evaluate("getComputedStyle(document.querySelector('.choices button[aria-pressed=true]')).borderTopColor") == 'rgb(0, 0, 0)'
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.get_by_role('button',name='手寫草稿 / 公式').click()
    assert page.locator('canvas[aria-label="手寫草稿"]').is_visible()
    page.wait_for_function("customElements.get('math-field') !== undefined")
    page.get_by_role('button',name='√',exact=True).click()
    page.wait_for_function("document.querySelector('math-field').value.includes('sqrt')")
    page.get_by_role('button',name='加入公式筆記').click()
    assert page.get_by_role('button',name='移除').is_visible()
    page.get_by_role('button',name='返回題庫').click()
    assert page.get_by_text('已作答',exact=True).is_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.get_by_label('年份').select_option('114')
    page.get_by_label('章節').select_option('polynomial')
    page.get_by_label('題目形式').select_option('inline')
    page.get_by_role('button',name='開始練習').click()
    page.get_by_role('button',name='跳過').click()
    page.get_by_role('button',name='下一題').click()
    for i,v in enumerate(['-','6','3'],1): page.get_by_label('答題格 '+str(i)).fill(v)
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.get_by_role('button',name='返回題庫').click()
    page.get_by_label('年份').select_option('111')
    page.get_by_label('章節').select_option('statistics')
    page.get_by_label('題目形式').select_option('pdf')
    page.get_by_role('button',name='開始練習').click()
    page.get_by_text('111 學測・第 3 題').wait_for()
    upload=page.get_by_label('匯入 111 原卷 PDF')
    assert upload.is_visible()
    assert page.get_by_role('button',name='確認答案').is_disabled()
    assert not page.get_by_role('button',name='原卷選項 5').is_visible()
    upload.set_input_files({'name':'wrong-year.pdf','mimeType':'application/pdf','buffer':fixture_pdf(112)})
    page.get_by_text('匯入失敗：PDF 封面年份不符，請確認檔案').wait_for(timeout=30000)
    upload.set_input_files({'name':'synthetic-111.pdf','mimeType':'application/pdf','buffer':fixture_pdf(111)})
    page.get_by_text('已顯示原卷題目及必要共用題幹。').wait_for(timeout=30000)
    assert page.locator('canvas.paper-crop').count() >= 1
    assert page.locator('canvas.paper-crop').first.evaluate('(c) => c.width > 0 && c.height > 0 && c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((x,i) => i%4!==3 && x<200)')

    page.get_by_role('button',name='原卷選項 5').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=60000)
    page.context.set_offline(True)
    page.reload()
    page.get_by_role('button',name='開始練習').wait_for()
    page.get_by_label('年份').select_option('111')
    page.get_by_label('章節').select_option('statistics')
    page.get_by_label('題目形式').select_option('pdf')
    page.get_by_role('button',name='開始練習').click()
    page.get_by_text('已顯示原卷題目及必要共用題幹。').wait_for(timeout=30000)
    assert page.locator('canvas.paper-crop').first.is_visible()
    page.get_by_role('button',name='移除此年度本機 PDF').click()
    page.get_by_text('請下載官方原卷後匯入，即可在 App 內顯示每題及附圖，之後可離線使用。').wait_for()
    page.context.set_offline(False)
    # Adaptive schedule is persisted after answers and skips not-yet-due questions.
    page.get_by_role('button',name='返回題庫').click()
    page.get_by_label('年份').select_option('115')
    page.get_by_label('章節').select_option('probability')
    page.get_by_label('題目形式').select_option('inline')
    page.get_by_label('順序').select_option('adaptive')
    assert page.get_by_role('button',name='開始練習').is_disabled()
    page.get_by_text('本次安排 0 題（到期複習優先）').wait_for()
    assert page.evaluate("Object.values(JSON.parse(localStorage.getItem('learncore:review:v1'))).some(x => x.correct === 1 && x.dueAt > Date.now())")
    page.get_by_label('年份').select_option('111')
    page.get_by_label('章節').select_option('inequality')
    page.get_by_label('順序').select_option('exam')
    assert page.get_by_label('題目形式').input_value() == 'inline'
    page.get_by_role('button',name='開始練習').click()
    page.get_by_text('111 學測・第 7 題').wait_for()
    assert page.locator('.question').is_visible()
    assert page.locator('.choice').count() == 5
    assert not page.locator('.paper-import').is_visible()
    assert page.get_by_role('button',name='確認答案').is_disabled()
    page.locator('.choice[data-id="2"]').click()
    page.locator('.choice[data-id="4"]').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    assert page.locator('.choice[data-evaluation="correct"]').count() == 2
    assert page.get_by_role('button',name='下一題').is_visible()
    b.close()
