from pathlib import Path
import base64, hashlib, json
from playwright.sync_api import sync_playwright
root=Path('dist')
paths=[root/'index.html',root/'version.json',root/'sw.js']
original={p:p.read_bytes() for p in paths}
old=json.loads(original[paths[1]])['version']
new='learncore-'+('1'*16 if old!='learncore-'+'1'*16 else '2'*16)
def digest(b): return 'sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox'])
        page=b.new_page()
        page.goto('http://127.0.0.1:8765/')
        page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=120000)
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        page.evaluate("localStorage.setItem('learncore:update-test','preserved')")
        assert page.locator('meta[name=learncore-version]').get_attribute('content')==old
        # Publish a second consistent release, leaving the old active cache intact.
        index=original[paths[0]].replace(old.encode(),new.encode())
        paths[0].write_bytes(index)
        paths[1].write_text(json.dumps({'version':new}))
        sw=original[paths[2]].decode().replace(old,new).replace(digest(original[paths[0]]),digest(index))
        paths[2].write_text(sw)
        page.reload()
        page.get_by_text('有新版本可以使用',exact=True).wait_for(timeout=120000)
        assert page.locator('meta[name=learncore-version]').get_attribute('content')==old
        page.get_by_role('button',name='稍後',exact=True).click()
        assert page.locator('.update-banner').count()==0
        page.reload()
        page.get_by_text('有新版本可以使用',exact=True).wait_for(timeout=120000)
        page.get_by_role('button',name='更新',exact=True).click()
        page.wait_for_function("(v)=>document.querySelector('meta[name=learncore-version]')?.content===v",arg=new,timeout=120000)
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        assert page.evaluate("localStorage.getItem('learncore:update-test')")=='preserved'
        page.context.set_offline(True)
        page.reload()
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        assert page.locator('meta[name=learncore-version]').get_attribute('content')==new
        b.close()
        print('Manual PWA update, later/reopen, persistence and offline regression passed')
finally:
    for path,data in original.items(): path.write_bytes(data)
