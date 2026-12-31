from browser_wait import wait_until
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

# Observe actual HTTP transfers, including the installing worker's requests.
changed=[]
math_requests=[]
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory='dist',**kwargs)
    def log_message(self,*args):
        pass
    def do_GET(self):
        # Multiple synthetic releases can share the HTTP Last-Modified second.
        # Always serve the worker bytes for the current fixture.
        if self.path=='/sw.js':
            del self.headers['If-Modified-Since']
        if '/vendor/mathlive/' in self.path or '/vendor/tex-svg.js' in self.path:
            math_requests.append(self.path)
        if '/packs/content/' in self.path:
            changed.append(self.path)
        super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
import base64, hashlib, json
from playwright.sync_api import sync_playwright
root=Path('dist')
paths=[root/'index.html',root/'version.json',root/'sw.js']
bank=root/'packs/content/tw-gsat-math-a'
paths.extend([bank/'manifest.json',bank/'solution-tw-gsat-math-a-115-q01.json'])
original={p:p.read_bytes() for p in paths}
old=json.loads(original[paths[1]])['version']
new='learncore-'+('1'*16 if old!='learncore-'+'1'*16 else '2'*16)
def digest(b): return 'sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()
try:
    # Test-only old worker. Fail one persistent write without exhausting host storage.
    put="await content.put(key(path), response.clone());"
    assert original[paths[2]].decode().count(put)==1
    paths[2].write_text(original[paths[2]].decode().replace(put, """
      if(path.includes('/tw-gsat-math-a/question-') && !self.quotaInjected){
        self.quotaInjected=true;
        throw new DOMException('Simulated quota', 'QuotaExceededError');
      }
      """+put))
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox'])
        page=b.new_context().new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        wait_until(page, "navigator.serviceWorker.controller !== null",timeout=120000)
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        page.evaluate("localStorage.setItem('learncore:update-test','preserved')")
        assert page.locator('meta[name=learncore-version]').get_attribute('content')==old
        def manual_check():
            page.get_by_role('navigation').get_by_text('設定').click()
            page.get_by_text('關於 LearnCore',exact=True).click()
            page.get_by_role('button',name='檢查更新',exact=True).click()
        page.evaluate('''()=>{
          const original=ServiceWorkerRegistration.prototype.update;
          ServiceWorkerRegistration.prototype.update=()=>new Promise(()=>{});
          window.resumeUpdate=()=>{ServiceWorkerRegistration.prototype.update=original};
        }''')
        manual_check()
        page.get_by_text('檢查中…',exact=True).wait_for()
        page.get_by_text('檢查逾時。',exact=False).wait_for(timeout=22000)
        page.evaluate('window.resumeUpdate()')
        page.get_by_role('button',name='檢查更新',exact=True).click()
        page.get_by_text('已是最新版本',exact=True).wait_for()
        # Cache a full, pre-split pack. After the SW upgrade, use it offline.
        page.goto(f'http://127.0.0.1:{server.server_port}/packs/gsat-math-b.json')
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.get_by_role('navigation').get_by_text('設定').click()
        page.locator('.bank-list .browse-card').filter(has_text='數學 A').first.click()
        page.get_by_text('下載此科供離線練習').click()
        page.get_by_text('儲存空間不足',exact=False).wait_for(timeout=60000)
        assert page.get_by_text('清除此科離線內容').is_visible()
        partial=page.evaluate("""async()=>{
          const cache=await caches.open('learncore-content:'+location.origin+'/');
          return (await cache.keys()).map(req=>new URL(req.url).pathname)
            .filter(path=>path.includes('/tw-gsat-math-a/') && !path.endsWith('manifest.json'));
        }""")
        assert len(partial)==2, partial
        # Discard all in-page progress; the reopened view must recover from cache keys.
        page.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        page.reload()
        page.get_by_role('navigation').get_by_text('設定').click()
        page.locator('.bank-list .browse-card').filter(has_text='數學 A').first.click()
        page.get_by_text('部分可用',exact=True).wait_for()
        assert page.evaluate("navigator.locks===undefined")
        changed.clear()
        page.get_by_text('下載此科供離線練習').click()
        page.get_by_text('已下載，可離線練習').wait_for(timeout=60000)
        assert not set(partial).intersection(changed)
        shared_bytes=sum(file.stat().st_size for file in (root/'vendor/mathlive').rglob('*') if file.is_file())+(root/'vendor/tex-svg.js').stat().st_size
        page.get_by_text(f'各科共用公式工具 · 約 {shared_bytes / 1048576:.1f} MiB（已下載，清除單科時保留）',exact=True).wait_for()
        def solution_keys():
            return page.evaluate("""async file=>{
              const cache=await caches.open('learncore-content:'+location.origin+'/');
              return (await cache.keys()).map(req=>req.url).filter(url=>url.includes('/'+file+'?hash='));
            }""", paths[4].name)
        first_keys=solution_keys()
        assert len(first_keys)==1
        # Simulate eviction after a completed download, then reopen and repair only the missing file.
        page.evaluate('''async url=>{
          const cache=await caches.open('learncore-content:'+location.origin+'/');
          if(!await cache.delete(url))throw Error('missing fixture');
          const shared=(await cache.keys()).find(req=>req.url.includes('/vendor/mathlive/LICENSE.txt?hash='));
          if(!shared || !await cache.delete(shared))throw Error('missing shared fixture');
        }''',first_keys[0])
        page.reload()
        page.get_by_role('navigation').get_by_text('設定').click()
        page.locator('.bank-list .browse-card').filter(has_text='數學 A').first.click()
        page.get_by_text('部分可用',exact=True).wait_for()
        missing_kib=(root/'vendor/mathlive/LICENSE.txt').stat().st_size / 1024
        page.get_by_text(f'尚需下載 {missing_kib:.1f} KiB',exact=False).wait_for()
        math_requests.clear()
        changed.clear()
        page.get_by_text('下載此科供離線練習').click()
        page.get_by_text('已下載，可離線練習').wait_for(timeout=60000)
        assert math_requests==['/vendor/mathlive/LICENSE.txt'], math_requests
        assert solution_keys()==first_keys
        assert [path for path in changed if '/tw-gsat-math-a/' in path]==['/packs/content/tw-gsat-math-a/'+paths[4].name],changed
        print('Evicted solution repaired without fetching intact content')
        # Corruption with the same key and byte count must not reach the ordinary reader.
        changed.clear()
        result=page.evaluate('''async url=>{
          const cache=await caches.open('learncore-content:'+location.origin+'/');
          const bytes=new Uint8Array(await (await cache.match(url)).arrayBuffer());
          bytes[0]^=1;
          await cache.put(url,new Response(bytes));
          const read=async()=> (await fetch(url.split('?')[0])).text();
          return [...await Promise.all([read(),read()]),await (await cache.match(url)).text()];
        }''',first_keys[0])
        assert result==[original[paths[4]].decode()]*3
        assert changed==['/packs/content/tw-gsat-math-a/'+paths[4].name], changed
        print('Same-size cache corruption repaired on read with one transfer')
        other=page.context.new_page()
        other.goto(page.url)
        for name in ['歷屆','學測歷屆','數學 A','115 學年度','開始練習']:
            other.get_by_text(name,exact=True).click()
        other.get_by_role('button',name='跳過').wait_for()
        changed.clear()
        # Publish a second consistent release, leaving the old active cache intact.
        index=original[paths[0]].replace(old.encode(),new.encode())
        paths[0].write_bytes(index)
        paths[1].write_text(json.dumps({'version':new}))
        sw=original[paths[2]].decode().replace(old,new).replace(digest(original[paths[0]]),digest(index))
        solution=json.loads(original[paths[4]])
        solution['solution']+=' [更新驗證]'
        solution['solutionVersion']=hashlib.sha256(solution['solution'].encode()).hexdigest()
        content=json.dumps(solution,ensure_ascii=False).encode()
        paths[4].write_bytes(content)
        manifest=json.loads(original[paths[3]])
        for f in manifest['files']:
            if f['path'].endswith(paths[4].name):
                f.update(size=len(content),integrity=digest(content))
        paths[3].write_text(json.dumps(manifest))
        for path in paths[3:]:
            sw=sw.replace(digest(original[path]),digest(path.read_bytes()))
        # Simulate a pre-split shell that still owns the only copy of math B.
        page.evaluate("""async old=>{
          const scope=location.origin+'/';
          const shell=await caches.open('learncore:'+scope+':'+old);
          const content=await caches.open('learncore-content:'+scope);
          const previous=(await content.keys()).find(req=>req.url.includes('/packs/gsat-math-b.json?hash='));
          await shell.put(scope+'packs/gsat-math-b.json',await content.match(previous));
          await content.delete(previous);
          const tools=(await content.keys()).filter(req=>req.url.includes('/vendor/tex-svg.js')||req.url.includes('/vendor/mathlive/'));
          if(tools.length<3) throw Error('offline tools missing');
          for(const req of tools){
            await shell.put(req.url.split('?')[0],await content.match(req));
            await content.delete(req);
          }
        }""",old)
        math_requests.clear()
        migration_put='await content.put(key(path), response);'
        assert sw.count(migration_put)==1
        paths[2].write_text(sw.replace(migration_put,"throw new DOMException('Simulated migration quota','QuotaExceededError');"))
        result=page.evaluate("""async ()=>{
          const reg=await navigator.serviceWorker.ready;
          return new Promise((resolve,reject)=>{
            reg.addEventListener('updatefound',()=>{
              const worker=reg.installing;
              worker.addEventListener('statechange',()=>{
                if(['installed','redundant'].includes(worker.state)) resolve(worker.state);
              });
            },{once:true});
            reg.update().catch(reject);
          });
        }""")
        assert result=='redundant', result
        assert page.evaluate("""async old=>{
          const scope=location.origin+'/';
          const shell=await caches.open('learncore:'+scope+':'+old);
          return !!(await shell.match(scope+'packs/gsat-math-b.json'));
        }""",old)
        assert solution_keys()==first_keys
        print('Quota failure retained the old shell. Retrying installation.')
        paths[2].write_text(sw)
        page.evaluate("async()=>await (await navigator.serviceWorker.ready).update().then(()=>true)")
        wait_until(page, "async()=>!!(await navigator.serviceWorker.ready).waiting",timeout=30000)
        page.reload()
        page.get_by_text('有新版本可以使用',exact=True).wait_for(timeout=120000)
        assert page.locator('meta[name=learncore-version]').get_attribute('content')==old
        page.get_by_role('button',name='稍後',exact=True).click()
        assert page.locator('.update-banner').count()==0
        manual_check()
        page.get_by_text('有新版本可以使用',exact=True).wait_for()
        page.get_by_role('button',name='稍後',exact=True).click()
        page.reload()
        page.get_by_text('有新版本可以使用',exact=True).wait_for(timeout=120000)
        page.get_by_role('button',name='更新',exact=True).click()
        page.get_by_text('請先關閉其他 LearnCore 分頁，再按更新',exact=True).wait_for()
        # A change after the waiting worker has prepared its manifest must not undo the download.
        for action in ['download','remove']:
            result=page.evaluate("""action=>new Promise(resolve=>{
                const channel=new MessageChannel();
                channel.port1.onmessage=event=>resolve(event.data);
                navigator.serviceWorker.controller.postMessage({type:action,id:'tw-gsat-math-a'},[channel.port2]);
            })""",action)
            assert result=={'updating':True}, result
        assert other.locator('meta[name=learncore-version]').get_attribute('content')==old
        assert len(solution_keys())==2 and first_keys[0] in solution_keys()
        other.locator('.choice[data-id="2"]').click()
        other.get_by_text('確認答案',exact=True).click()
        wait_until(other, "!document.querySelector('.practice-footer button').disabled")
        learning_state='''async()=>{
          const {historyRows,refreshProgress,progress}=await import('./src/learning.js');
          await refreshProgress();
          return {events:await historyRows(),progress:[...progress.entries()],
            session:JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'))};
        }'''
        before_update=other.evaluate(learning_state)
        assert before_update['session']['results']==[True]
        assert len(before_update['events'])==len(before_update['progress'])==1
        assert before_update['events'][0]['ok'] is True
        other.locator('.solution-body h3').wait_for()
        assert '[更新驗證]' not in other.locator('.solution-body').inner_text()
        other.close()
        page.get_by_role('button',name='更新',exact=True).click()
        page.locator(f'meta[name="learncore-version"][content="{new}"]').wait_for(state="attached",timeout=120000)
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        assert page.evaluate("localStorage.getItem('learncore:update-test')")=='preserved'
        assert page.evaluate(learning_state)==before_update
        wait_until(page, """async file=>{
          const cache=await caches.open('learncore-content:'+location.origin+'/');
          return (await cache.keys()).filter(req=>req.url.includes('/'+file+'?hash=')).length===1;
        }""",arg=paths[4].name)
        assert first_keys[0] not in solution_keys()
        page.context.set_offline(True)
        page.reload()
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        assert page.locator('meta[name=learncore-version]').get_attribute('content')==new
        assert page.evaluate(learning_state)==before_update
        dialogs=[]
        def replace_attempt(dialog):
            dialogs.append(dialog.message)
            dialog.accept()
        page.once('dialog',replace_attempt)
        assert {url.split('/')[-1] for url in changed}=={paths[3].name,paths[4].name},changed
        for name in ['歷屆','學測歷屆','數學 A','115 學年度','開始練習']:
            page.get_by_text(name,exact=True).click()
        page.get_by_role('button',name='跳過').click()
        page.locator('.question mjx-container').first.wait_for()
        page.get_by_role('button',name='手寫草稿 / 公式').click()
        page.locator('.scratch math-field').wait_for()
        assert not math_requests,math_requests
        assert len(dialogs)==1 and '未完成' in dialogs[0], dialogs
        page.get_by_text('[更新驗證]',exact=False).wait_for()
        # Keep image decoding pending to cover immediate skip on a slow device.
        page.add_init_script("HTMLImageElement.prototype.decode = () => new Promise(() => {})")
        page.reload()
        for name in ['歷屆','學測歷屆','數學 B','112 學年度','開始練習']:
            page.get_by_text(name,exact=True).click()
        page.locator('.question img').first.wait_for(state='attached')
        page.locator('.answer-controls[hidden]').wait_for(state='attached')
        page.get_by_role('button',name='跳過').click()
        page.locator('.solution-body h3').wait_for()
        b.close()
        print('Manual PWA update, later/reopen, persistence and offline regression passed')
finally:
    server.shutdown()
    server.server_close()
    for path,data in original.items(): path.write_bytes(data)
