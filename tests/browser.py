from browser_wait import wait_until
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


import json, hashlib
from pathlib import Path
qa=Path('qa-screenshots'); qa.mkdir(exist_ok=True)
def backup_payload(download):
    import zipfile
    with zipfile.ZipFile(download.value.path()) as z:
        assert z.namelist()==['LearnCore.json']
        return json.loads(json.loads(z.read('LearnCore.json'))['body'])

def tap(page, text):
    if text in ('覆蓋目前資料','下載上次還原前快照') and not page.get_by_text(text,exact=True).is_visible():
        page.get_by_text('進階還原選項',exact=True).click()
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
def check_learning_upgrade(browser):
    with browser.new_context(service_workers='block') as ctx:
        page=ctx.new_page()
        page.goto('http://127.0.0.1:8765/404.html')
        page.evaluate("""async()=>{
          const open=indexedDB.open('learncore-learning',2);
          open.onupgradeneeded=()=>{
            for(const key of ['events','progress','recovery'])open.result.createObjectStore(key,{keyPath:'id'});
            open.transaction.objectStore('events').add({id:'abcdef12:0',bank:'b',question:'q',revision:1,at:20,ok:true,credit:1});
          };
          window.held=await new Promise((resolve,reject)=>{open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error)});
        }""")
        second=ctx.new_page()
        second.goto('http://127.0.0.1:8765/')
        second.get_by_text('資料庫升級受阻',exact=False).wait_for(timeout=10000)
        page.evaluate('held.close()')
        second.reload()
        tab(second,'統計')
        result=second.evaluate("""async()=>{
          const {record,mergeEvents,historyRows,progress,refreshProgress}=await import('./src/learning.js');
          const [first]=await historyRows();
          if(!await record({...first,id:first.id+':abcd'}))throw Error('legacy collision');
          const newer={...first,id:'abcdef13:0:aaaa',at:30,ok:false,credit:0};
          await record(newer);
          if(!await record({...newer,id:'abcdef13:0'}))throw Error('reverse collision');
          const late={...first,id:'abcdef14:0:ffff',at:30};
          await record(late);
          await record({...first,id:'abcdef15:0',at:10});
          const key=JSON.stringify(['b','q']);
          const live=progress.get(key);
          const rows=await historyRows();
          await mergeEvents(rows.reverse(),{},true);
          progress.set('obsolete',{});
          await refreshProgress();
          if(progress.has('obsolete')||JSON.stringify(live.review)!==JSON.stringify(progress.get(key).review))throw Error('replay mismatch');
          const add=IDBObjectStore.prototype.add;
          IDBObjectStore.prototype.add=function(...args){
            const req=add.apply(this,args);
            if(this.name==='events')req.onsuccess=()=>this.transaction.abort();
            return req;
          };
          const next={...first,id:'abcdef16:0',at:40};
          let aborted=false;
          try{await record(next)}catch{aborted=true}finally{IDBObjectStore.prototype.add=add}
          if(!aborted || (await historyRows()).length!==4 || progress.get(key).review.attempts!==4)throw Error('abort leaked');
          await record(next);
          await record(next);
          return [(await historyRows()).length,progress.get(key).review.attempts,live.ok];
        }""")
        assert result==[5,5,True],result
    print('Blocked v2 upgrade, mixed IDs, replay, cache removal and late transaction abort passed')

def check_backup_share(browser):
    with browser.new_context(has_touch=True,is_mobile=True,viewport={'width':390,'height':844}) as ctx:
        page=ctx.new_page()
        page.add_init_script('''localStorage.setItem('learncore:backup-reminder-start',String(Date.now()-31*86400000));
          Object.defineProperties(navigator,{
            canShare:{value:data=>data.files[0].size>0},
            share:{value:async data=>{
              window.sharedFile=data.files[0].name;
              if(!window.acceptShare)throw new DOMException('cancel','AbortError');
            }}
          })''')
        page.goto('http://127.0.0.1:8765/')
        tab(page,'設定')
        page.get_by_text('· 建議備份',exact=True).click()
        tap(page,'下載備份')
        page.get_by_text('已取消分享。',exact=True).wait_for()
        assert page.evaluate("!localStorage.getItem('learncore:last-export') && window.sharedFile.endsWith('.zip')")
        page.evaluate('window.acceptShare=true')
        tap(page,'下載備份')
        page.get_by_text('已交給分享目標',exact=False).wait_for()
        assert page.get_by_text('· 建議備份',exact=True).is_visible()
        tap(page,'我已確認檔案存好了')
        assert not page.get_by_text('· 建議備份',exact=True).is_visible()
        assert page.evaluate("Date.now()-Number(localStorage.getItem('learncore:backup-reminder-start'))<60000")
    print('Backup reminder, share cancellation and accepted share passed')

def check_report_cancel(browser):
    with browser.new_context(has_touch=True,is_mobile=True,viewport={'width':390,'height':844}) as context:
        page=context.new_page()
        page.add_init_script('''Object.defineProperties(navigator,{
          canShare:{value:data=>!!data.files[0].size},
          share:{value:async data=>{
            window.downloadName=data.files[0].name;
            window.reportText=await data.files[0].text();
            throw new DOMException('cancel','AbortError');
          }}
        })''')
        page.goto('http://127.0.0.1:8765/')
        def cancel(label,description):
            tap(page,label)
            field=page.get_by_label('回報內容預覽')
            field.fill(description)
            button=page.get_by_role('button',name='下載 TXT')
            button.scroll_into_view_if_needed()
            before=page.evaluate('[history.state,scrollY]')
            button.click()
            wait_until(page,'value=>window.reportText?.includes(value)',arg=description)
            assert button.is_enabled() and field.input_value()==description
            assert page.evaluate('[history.state,scrollY]')==before
        tab(page,'設定')
        tap(page,'＋ 匯入題庫')
        for ext in ['json','zip']:
            sample=page.locator('.sample-links button').nth(int(ext=='zip'))
            sample.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            sample.click(trial=True)
            before=page.evaluate('[history.state,scrollY,location.href]')
            sample.click()
            wait_until(page,'name=>window.downloadName===name',arg='learncore-example.'+ext)
            wait_until(page,'()=>[...document.querySelectorAll(".sample-links button")].every(b=>!b.disabled)')
            assert page.evaluate('[history.state,scrollY,location.href]')==before,(before,page.evaluate('[history.state,scrollY,location.href]'))
        cancel('意見回饋','保留設定頁的文字')
        year(page,115)
        tap(page,'開始練習')
        page.get_by_role('button',name='跳過').click()
        page.locator('.solution-body h3').wait_for()
        cancel('回報題目或詳解問題','保留題目頁的文字')
        assert 'tw-gsat-math-a' in page.evaluate('window.reportText')
        assert '修訂版 ' in page.evaluate('window.reportText')
        assert page.locator('.session-count').inner_text()=='1 / 20'
    print('Cancelling native TXT export preserved both feedback forms and page position')

def check_bank_isolation(browser):
    with browser.new_context(service_workers='block') as context:
        page=context.new_page()
        page.set_default_timeout(8000)
        page.goto('http://127.0.0.1:8765/')
        page.evaluate('''async()=>{
          const {putBank}=await import('./src/bank-store.js');
          const pack=await (await fetch('./packs/import-example.json')).json();
          for(const id of ['bank-left','bank-right']) {
            pack.questions[0].content=id+' 的測試題';
            await putBank({...pack,id});
          }
        }''')
        page.reload()
        tab(page,'設定')
        for bank in ['bank-left','bank-right']:
            page.locator('.bank-row').filter(has_text=bank).wait_for()
        for bank,choice in [('bank-left','b'),('bank-right','a')]:
            tab(page,'練習')
            tap(page,'自訂題組')
            page.locator('.browse-card').filter(has_text=bank).click()
            for name in ['所有章節','基本運算','開始練習']:
                tap(page,name)
            page.get_by_text(bank+' 的測試題',exact=True).first.wait_for()
            page.locator('.choice[data-id="'+choice+'"]').click()
            tap(page,'確認答案')
            tap(page,'下一題 →')
            tap(page,'回看最後一題')
            page.locator('.review-dialog .solution-body h3').wait_for()
            tap(page,'關閉')
            back(page)
            page.reload()
        tab(page,'統計')
        page.get_by_text('累計作答 2 次 · 已完成 2 / 3871 題',exact=True).wait_for()
        assert page.locator('.stat-tile strong').all_text_contents()[:3]==['2','1','1']
        page.locator('.stat-tile').nth(2).click()
        page.locator('summary').filter(has_text='bank-right').filter(has_text='答錯').click()
        tap(page,'重新練習此題')
        page.get_by_text('bank-right 的測試題',exact=True).first.wait_for()
        assert page.evaluate('''async()=>{
          const {questionHistory}=await import('./src/learning.js');
          return Promise.all(['bank-left','bank-right'].map(async id=>
            (await questionHistory(id,'example-01')).map(e=>e.ok)));
        }''')==[[True],[False]]
        page.goto('http://127.0.0.1:8765/')
        page.evaluate("""async()=>{
          const {putBank}=await import('./src/bank-store.js');
          const pack=await (await fetch('./packs/import-example.json')).json();
          Object.assign(pack.subjects[0],{id:'math-a',name:'數學 A'});
          pack.questions[0].subject='math-a';
          pack.questions[0].source.family='gsat';
          await putBank({...pack,id:'local-math-a'});
        }""")
        page.reload()
        tab(page,'練習')
        tap(page,'數學')
        page.locator('.browse-card').filter(has_text='local-math-a').click()
        tap(page,'所有章節')
        page.get_by_text('基本運算',exact=True).first.wait_for()
        print('Identical question IDs remained independent across two same-name banks')

def check_reinstall(browser):
    with browser.new_context(service_workers='block') as context:
        page=context.new_page()
        page.on('dialog',lambda dialog: dialog.accept())
        page.goto('http://127.0.0.1:8765/')
        pack=page.request.get('http://127.0.0.1:8765/packs/import-example.json').json()
        pack['questions'][0]['solutionStatus']='reviewed'
        def install():
            tab(page,'設定')
            tap(page,'＋ 匯入題庫')
            page.get_by_label('匯入 JSON 或 ZIP 題庫').set_input_files(
                dict(name='custom.json',mimeType='application/json',buffer=json.dumps(pack).encode()))
            tap(page,'確認匯入')
            page.locator('.bank-row').filter(has_text=pack['version']).wait_for()
        def verify():
            page.reload()
            tab(page,'統計')
            page.get_by_text('累計作答 1 次 · 已完成 1 / 3870 題',exact=True).wait_for()
            assert page.locator('.stat-tile strong').nth(1).inner_text()=='1'
        install()
        page.locator('.bank-row .browse-card').first.click()
        assert '作者標示已複核 1 題' in page.locator('main').inner_text()
        assert 'LearnCore 未獨立複核' in page.locator('main').inner_text()
        assert 'AI 複核' not in page.locator('main').inner_text()
        with page.expect_download() as exported:
            tap(page,'匯出題庫')
        with open(exported.value.path(), encoding='utf-8') as stream:
            question=json.load(stream)['questions'][0]
            assert question['solutionStatus']=='reviewed'
            assert question['content'] and question['response']==pack['questions'][0]['response']
        tab(page,'練習')
        for name in ['自訂題組','自訂科目','所有章節','基本運算','開始練習']:
            tap(page,name)
        page.locator('.choice[data-id="b"]').click()
        tap(page,'確認答案')
        page.locator('.solution-body h3').wait_for()
        assert 'LearnCore 未獨立複核' in page.locator('.solution-body').inner_text()
        assert '答案已比對大考中心' not in page.locator('.solution-body').inner_text()
        tap(page,'下一題 →')
        tap(page,'回看最後一題')
        page.locator('.review-dialog .solution-body h3').wait_for()
        assert '題庫作者標示已複核，LearnCore 未獨立複核。' in page.locator('.review-dialog').inner_text()
        tap(page,'關閉')
        back(page)
        verify()
        pack['version']='1.1.0'
        pack['questions'][0]['revision']=2
        pack['questions'][0]['solution']='一加一等於二。'
        install()
        verify()
        tab(page,'設定')
        row=page.locator('.bank-row').filter(has_text='1.1.0')
        row.wait_for()
        assert row.get_by_role('button').count()==1
        row.locator('.browse-card').click()
        tap(page,'還原上一版')
        page.locator('.bank-row').filter(has_text='1.0.0').locator('.browse-card').click()
        assert not page.get_by_role('button',name='還原上一版').count()
        tap(page,'移除')
        page.get_by_text('尚無自訂題庫',exact=False).wait_for()
        page.reload()
        install()
        verify()
        pack['previousId']=pack['id']
        pack['id']='renamed-custom-bank'
        pack['version']='1.2.0'
        install()
        verify()
        state=page.evaluate("async()=>await (await import('./src/bank-store.js')).bankSnapshot()")
        assert [row['id'] for row in state['banks']]==[pack['previousId']]
        assert state['previous'][0]['version']=='1.1.0'
        page.reload()
        tab(page,'設定')
        assert page.evaluate('''async()=>{
          const {listBanks}=await import('./src/bank-store.js');
          const [pack]=await listBanks();
          return !pack.images && pack.questions.every(q=>!('content' in q || 'response' in q || 'solution' in q));
        }''')
        tab(page,'練習')
        for name in ['自訂題組','自訂科目','所有章節','基本運算','開始練習']:
            tap(page,name)
        page.locator('.choice[data-id="b"]').wait_for()
    print('Custom bank revision, removal, reinstall and ID rename retained one correct attempt')

def check_import_race(browser):
    with browser.new_context(service_workers='block') as ctx:
        page=ctx.new_page()
        page.goto('http://127.0.0.1:8765/')
        tab(page,'設定')
        tap(page,'＋ 匯入題庫')
        pack=page.request.get('http://127.0.0.1:8765/packs/import-example.json').json()
        candidate={**pack,'id':'new-name','previousId':pack['id'],'version':'2.0.0'}
        page.get_by_label('匯入 JSON 或 ZIP 題庫').set_input_files(
            dict(name='new.json',mimeType='application/json',buffer=json.dumps(candidate).encode()))
        page.get_by_text('驗證通過',exact=True).wait_for()
        other=ctx.new_page()
        other.goto(page.url)
        other.evaluate("async pack=>await (await import('./src/bank-store.js')).putBank(pack,undefined)",pack)
        tap(page,'確認匯入')
        page.get_by_text('題庫已變更，請重新匯入。',exact=True).wait_for()
        saved=page.evaluate("async()=>await (await import('./src/bank-store.js')).bankSnapshot()")
        assert [row['id'] for row in saved['banks']]==[pack['id']]
    print('Cross-tab rename conflict left the original bank intact')

def check_yearless_papers(browser):
    with browser.new_context(service_workers='block',viewport={'width':390,'height':844}) as ctx:
        page=ctx.new_page()
        page.goto('http://127.0.0.1:8765/')
        page.evaluate('''async()=>{
          const {putBank}=await import('./src/bank-store.js');
          const pack=await (await fetch('./packs/import-example.json')).json();
          pack.subjects[0].name='無年份練習';
          pack.questions=['a','b','c'].map(id=>({
            ...pack.questions[0],id,content:'確認卷別 '+id,
            source:{kind:'demo',exam:id==='c'?'片語':'單字',number:'1',examId:id}
          }));
          await putBank(pack);
        }''')
        page.reload()
        tab(page,'歷屆')
        tap(page,'自訂題組')
        tap(page,'無年份練習')
        for label in ['單字 (1)','片語']:
            page.get_by_text(label,exact=True).wait_for()
        tap(page,'單字 (2)')
        page.get_by_role('heading',name='單字 (2)',exact=True).wait_for()
        tap(page,'開始練習')
        page.get_by_text('確認卷別 b',exact=True).wait_for()
    print('Yearless papers kept unique labels and opened the selected second paper')

def check_mock_review(browser):
    with browser.new_context(service_workers='block',viewport={'width':390,'height':844},is_mobile=True,has_touch=True) as ctx:
        page=ctx.new_page()
        page.set_default_timeout(8000)
        page.goto('http://127.0.0.1:8765/')
        page.evaluate('''async()=>{
          const {putBank}=await import('./src/bank-store.js');
          const pack=await (await fetch('./packs/import-example.json')).json();
          for(const [subject,name] of [['science','自然'],['social','社會']]){
            pack.subjects[0].id=subject;
            pack.subjects[0].name='模考・'+name;
            pack.questions[0].subject=subject;
            Object.assign(pack.questions[0].source,{kind:'mock',exam:'模考',family:'gsat-mock',year:115});
            await putBank({...pack,id:'local-'+subject});
          }
        }''')
        page.reload()
        for name in ['自然','社會']:
            tab(page,'練習')
            tap(page,name)
            page.get_by_text('模考・'+name,exact=True).wait_for()
            assert 'local-' not in page.locator('main').inner_text()
        tab(page,'歷屆')
        tap(page,'模擬考歷屆')
        for name in ['自然','社會']:
            page.get_by_text('模考・'+name,exact=True).wait_for()
        year(page,115)
        tap(page,'開始練習')
        page.locator('.choice[data-id="2"]').click()
        tap(page,'確認答案')
        tap(page,'下一題 →')
        page.locator('.choice[data-id="1"]').click()
        tap(page,'上一題')
        page.get_by_text('115 學測・第 1 題',exact=True).wait_for()
        assert page.locator('.choice[data-id="2"]').get_attribute('aria-pressed')=='true'
        page.locator('.choice[data-id="3"]').click()
        tap(page,'確認答案')
        tap(page,'下一題 →')
        page.get_by_text('115 學測・第 2 題',exact=True).wait_for()
        assert page.locator('.choice[data-id="1"]').get_attribute('aria-pressed')=='true'
        assert page.evaluate("async()=> (await (await import('./src/learning.js')).historyRows()).map(e=>e.ok)")==[False]
        tap(page,'上一題')
        page.get_by_text('115 學測・第 1 題',exact=True).wait_for()
        assert page.locator('.choice[data-id="3"]').get_attribute('aria-pressed')=='true'
        page.locator('.choice[data-id="2"]').click()
        tap(page,'確認答案')
        tap(page,'下一題 →')
        page.get_by_text('115 學測・第 2 題',exact=True).wait_for()
        assert page.evaluate("async()=> (await (await import('./src/learning.js')).historyRows()).map(e=>e.ok)")==[True]
        tap(page,'跳過')
        tap(page,'下一題 →')
        page.get_by_text('115 學測・第 3 題',exact=True).wait_for()
        page.locator('.session-count').click()
        items=page.locator('.question-grid button')
        assert items.count()==3
        # Stress the real picker with 56 tiles without creating fake answer events.
        for width in (320,390):
            page.set_viewport_size({'width':width,'height':760})
            assert page.locator('.question-grid').evaluate("""grid=>{
              const current=grid.lastElementChild;
              const extras=[];
              for(let n=3;n<56;n++){
                const tile=grid.children[n%2].cloneNode(true);
                tile.firstChild.textContent=String(n);
                extras.push(tile);
                grid.insertBefore(tile,current);
              }
              grid.scrollTop=grid.scrollHeight;
              const bounds=grid.getBoundingClientRect();
              const last=current.getBoundingClientRect();
              const ok=grid.scrollTop>0 && grid.scrollWidth<=grid.clientWidth &&
                last.bottom<=bounds.bottom-5 && last.top>=bounds.top &&
                grid.previousElementSibling.getBoundingClientRect().bottom<=bounds.top+1 &&
                [...grid.children].every(tile=>{
                  const box=tile.getBoundingClientRect();
                  const label=tile.querySelector('small').getBoundingClientRect();
                  return label.bottom<=box.bottom-3 && label.top>=box.top &&
                    tile.scrollHeight<=tile.clientHeight+1;
                });
              extras.forEach(tile=>tile.remove());
              return ok;
            }""")
        items.first.click()
        page.get_by_text('115 學測・第 1 題',exact=True).wait_for()
        page.locator('.session-count').click()
        items.last.click()
        page.get_by_text('115 學測・第 3 題',exact=True).wait_for()
        tap(page,'上一題')
        page.get_by_text('115 學測・第 2 題',exact=True).wait_for()
        tap(page,'上一題')
        page.get_by_text('115 學測・第 1 題',exact=True).wait_for()

def check_fallbacks(browser):
    with browser.new_context(service_workers='block',viewport={'width':320,'height':640},
                             has_touch=True,reduced_motion='reduce',color_scheme='dark') as ctx:
        page=ctx.new_page()
        page.add_init_script('''for(const key of ['locks','share','canShare','storage']){
          Object.defineProperty(navigator,key,{value:undefined});
        }''')
        page.goto('http://127.0.0.1:8765/')
        tab(page,'設定')
        tap(page,'本機備份與還原')
        with page.expect_download() as saved:
            tap(page,'下載備份')
        assert backup_payload(saved)['events']==[]
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.on('dialog',lambda d:d.accept())
        page.locator('.info-row input[type=file]').set_input_files(saved.value.path())
        page.get_by_text('已停用合併與覆蓋還原',exact=False).wait_for()
        assert not page.evaluate("async()=>await (await import('./src/learning.js')).recoveryPending()")
        # Simulate a crash after local changes but before the learning transaction commits.
        page.evaluate("""async()=> {
          const {safetyCopy}=await import('./src/learning.js');
          const body=JSON.stringify({events:[],banks:[],previous:[],local:{}});
          const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
          const sha256=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
          await safetyCopy(new Blob([JSON.stringify({version:1,body,sha256})]));
          localStorage.setItem('learncore:theme','"dark"');
        }""")
        page.reload()
        page.get_by_role('heading',name='回復尚未完成').wait_for()
        with page.expect_download() as rescue:
            tap(page,'下載上次還原前快照')
        assert json.loads(json.loads(rescue.value.path().read_text())['body'])['local']=={}
        assert page.evaluate("localStorage.getItem('learncore:theme')")=='"dark"'
        assert page.evaluate("async()=>await (await import('./src/learning.js')).recoveryPending()")
        page.close()
        # Two simultaneous launches must share a single rollback.
        first,second=ctx.new_page(),ctx.new_page()
        for current in (first,second):
            current.goto('http://127.0.0.1:8765/',wait_until='commit')
        for current in (first,second):
            current.get_by_role('heading',name='選擇科目',exact=True).wait_for()
            assert current.evaluate("localStorage.getItem('learncore:theme')") is None
            assert not current.evaluate("async()=>await (await import('./src/learning.js')).recoveryPending()")
    print('No-lock recovery retained the snapshot and two protected tabs resumed safely')

def check_return_paths(browser):
    with browser.new_context(service_workers='block') as context:
        page=context.new_page()
        page.on('dialog', lambda d:d.accept())
        page.goto('http://127.0.0.1:8765/')
        tap(page,'自然')
        tap(page,'分科物理')
        # Touch browsers can dispatch clicks without automatically focusing the button.
        page.evaluate("document.addEventListener('mousedown',event=>event.preventDefault(),{once:true})")
        tap(page,'力學')
        page.get_by_text('運動學與相對運動',exact=True).wait_for()
        assert page.get_by_role('navigation').count()==1
        page.go_back()
        page.get_by_text('物理量與測量',exact=True).wait_for()
        wait_until(page,"document.activeElement.textContent.includes('力學') && document.activeElement.tagName==='BUTTON'")
        assert page.get_by_role('navigation').count()==1
        page.get_by_role('button',name='返回',exact=True).click()
        page.get_by_text('學測自然',exact=True).wait_for()
        year(page,115)
        tap(page,'開始練習')
        tap(page,'跳過')
        page.get_by_role('button',name='下一題',exact=True).click()
        page.get_by_text('115 學測・第 2 題').wait_for()
        back(page)
        year(page,114)
        page.evaluate('''()=>{
          const original=window.originalQuestionFetch=window.fetch;
          window.fetch=(url,...args)=>String(url).includes('/question-') ?
            new Promise(resolve=>{window.releaseQuestion=()=>resolve(original(url,...args))}) :
            original(url,...args);
        }''')
        tap(page,'開始練習')
        page.get_by_text('正在載入題目…').wait_for()
        page.go_back()
        page.get_by_text('繼續練習',exact=True).wait_for()
        page.evaluate('window.releaseQuestion()')
        page.evaluate('window.fetch=window.originalQuestionFetch')
        tap(page,'繼續練習')
        page.get_by_text('115 學測・第 2 題').wait_for()
    print('Outline back stack and interrupted replacement retained the original session')

def check_same_slot(browser):
    with browser.new_context() as context:
        first,second=context.new_page(),context.new_page()
        first.goto('http://127.0.0.1:8765/')
        year(first,115)
        tap(first,'開始練習')
        first.get_by_role('button',name='(2) 30 元').click()
        second.goto(first.url)
        tap(second,'數學')
        tap(second,'數學 A')
        tap(second,'繼續練習')
        second.locator('.choice[data-id="1"]').click()
        tap(first,'確認答案')
        wait_until(first, "!document.querySelector('.practice-footer button').disabled")
        tap(second,'確認答案')
        tap(second,'重新載入進度')
        tap(second,'數學')
        tap(second,'數學 A')
        tap(second,'繼續練習')
        second.get_by_text('115 學測・第 2 題').wait_for()
        assert second.evaluate('''async()=>{
          const {historyRows,progress,mergeEvents}=await import('./src/learning.js');
          const [local]=await historyRows();
          const other={...local,id:local.id.split(':').slice(0,2).join(':')+':abc12345',ok:false,credit:0};
          if(await mergeEvents([other],{})!==0) throw Error('duplicate slot merged');
          const rows=await historyRows();
          return [rows.length,rows[0].ok,[...progress.values()][0].review.attempts,
            JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a')).results];
        }''')==[1,True,1,[True]]
        # A normal first write from an older tab must not rewind a peer's skips.
        tap(first,'下一題 →')
        first.get_by_text('115 學測・第 2 題').wait_for()
        for _ in range(2):
            tap(second,'跳過')
            tap(second,'下一題 →')
        second.get_by_text('115 學測・第 4 題').wait_for()
        tap(first,'跳過')
        first.get_by_text('重新載入進度',exact=True).wait_for()
        assert first.evaluate("JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a')).pos")==3
    print('Two tabs retained one grade and stale skips did not rewind progress')

def check_concurrent_grades(browser):
    with browser.new_context(service_workers='block') as ctx:
        first,second=ctx.new_page(),ctx.new_page()
        first.goto('http://127.0.0.1:8765/')
        year(first,115)
        tap(first,'開始練習')
        first.locator('.choice[data-id="2"]').click()
        second.goto(first.url)
        for name in ['數學','數學 A','繼續練習']:
            tap(second,name)
        second.locator('.choice[data-id="1"]').click()
        # Hold the event store until both pages have journaled the same slot.
        first.evaluate('''()=>new Promise((resolve,reject)=>{
          const req=indexedDB.open('learncore-learning');
          req.onerror=()=>reject(req.error);
          req.onsuccess=()=>{
            const db=req.result;
            const tx=db.transaction('events','readwrite');
            tx.oncomplete=tx.onabort=()=>db.close();
            const deadline=performance.now()+10000;
            function hold(){
              tx.objectStore('events').get('gate').onsuccess=()=>{
                resolve();
                if(!window.releaseGrades && performance.now()<deadline) hold();
              };
            }
            hold();
          };
        })''')
        pending="Object.keys(localStorage).filter(k=>k.startsWith('learncore:pending:')).length"
        try:
            for page in [first,second]:
                tap(page,'確認答案')
            assert first.evaluate(pending)==2
        finally:
            first.evaluate('window.releaseGrades=true')
        wait_until(first,pending+'===0')
        assert sum(p.get_by_text('重新載入進度',exact=True).count() for p in (first,second))==1
        assert first.evaluate('''async()=>{
          const {historyRows,refreshProgress,progress}=await import('./src/learning.js');
          await refreshProgress();
          const rows=await historyRows();
          const summary=[...progress.values()][0];
          const session=JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'));
          return rows.length===1 && summary.review.attempts===1 && summary.ok===rows[0].ok &&
            session.pos===1 && session.results[0]===rows[0].ok;
        }''')
    print('Overlapping same-slot writes produced one event, grade and checkpoint')

def fail_next_session_write(page):
    page.evaluate('''()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith('learncore:session:v3:')){
          Storage.prototype.setItem=write;
          throw new DOMException('quota','QuotaExceededError');
        }
        return write.call(this,key,value)
      }
    }''')

def check_interrupted_correction(browser):
    with browser.new_context(service_workers='block') as ctx:
        page=ctx.new_page()
        page.goto('http://127.0.0.1:8765/')
        year(page,115)
        tap(page,'開始練習')
        page.locator('.choice[data-id="1"]').click()
        tap(page,'確認答案')
        tap(page,'下一題 →')
        page.get_by_text('115 學測・第 2 題').wait_for()
        tap(page,'上一題')
        page.locator('.choice[data-id="2"]').click()
        # Fail only the checkpoint after the corrected event is committed.
        page.evaluate('''()=>{
          const write=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){
            if(key.startsWith('learncore:session:v3:')) throw new DOMException('quota','QuotaExceededError');
            return write.call(this,key,value)
          };
        }''')
        tap(page,'確認答案')
        page.locator('#storage-warning').wait_for()
        state="JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'))"
        assert page.evaluate(state)['results']==[False]
        page.reload()
        tap(page,'數學')
        tap(page,'數學 A')
        # Storage may still be full during the first recovery attempt.
        fail_next_session_write(page)
        tap(page,'繼續練習')
        page.locator('#storage-warning').wait_for()
        assert page.evaluate(state)['results']==[False]
        assert not page.locator('.practice-screen').count()
        tap(page,'知道了')
        tap(page,'繼續練習')
        page.get_by_text('115 學測・第 2 題').wait_for()
        repaired=page.evaluate(state)
        assert repaired['results']==[True] and repaired['pos']==1
        # Fail the first edit, commit the peer's edit and then retry the first.
        peer=ctx.new_page()
        peer.goto(page.url)
        for label in ['數學','數學 A','繼續練習','上一題']:
            tap(peer,label)
        tap(page,'上一題')
        page.locator('.choice[data-id="1"]').click()
        peer.locator('.choice[data-id="3"]').click()
        page.evaluate('''()=>{
          const tx=IDBDatabase.prototype.transaction;
          IDBDatabase.prototype.transaction=function(stores,mode,...args){
            if(this.name==='learncore-learning' && mode==='readwrite'){
              IDBDatabase.prototype.transaction=tx;
              throw new DOMException('quota','QuotaExceededError')
            }
            return tx.call(this,stores,mode,...args)
          }
        }''')
        tap(page,'確認答案')
        page.get_by_text('重試儲存',exact=True).wait_for()
        tap(peer,'確認答案')
        tap(peer,'下一題 →')
        peer.get_by_text('115 學測・第 2 題').wait_for()
        rows="async()=>await (await import('./src/learning.js')).historyRows()"
        winner=peer.evaluate(rows)
        assert len(winner)==1 and winner[0]['ok'] is False
        tap(page,'重試儲存')
        page.get_by_text('重新載入進度',exact=True).wait_for()
        assert page.evaluate(rows)==winner
        assert page.evaluate(state)['results']==[False]
        assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('learncore:pending:'))")
    print('Interrupted correction repaired its checkpoint and a stale retry preserved the peer grade')

def check_large_bank(browser):
    with browser.new_context(service_workers='block') as context:
        page=context.new_page()
        page.goto('http://127.0.0.1:8765/')
        tab(page,'設定')
        tap(page,'＋ 匯入題庫')
        size=page.evaluate('''async()=>{
          const p=await (await fetch('./packs/import-example.json')).json();
          const q=p.questions[0];
          p.questions=Array.from({length:450},(_,i)=>({...q,id:'large-'+i,content:'大'.repeat(10000)}));
          const file=new File([JSON.stringify(p)],'large.json',{type:'application/json'});
          const dt=new DataTransfer();
          dt.items.add(file);
          const input=document.querySelector('.bank-pickers input:not([webkitdirectory])');
          input.files=dt.files;
          input.dispatchEvent(new Event('change'));
          return file.size;
        }''')
        assert size>12*1024*1024
        tap(page,'確認匯入')
        page.locator('.bank-list .browse-card').filter(has_text='自訂科目').wait_for()
        page.reload()
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        assert page.evaluate('''async()=>{
          const {getBank}=await import('./src/bank-store.js');
          const bank=await getBank('example-custom-bank');
          return [bank.questions.length,bank.questions.at(-1).content.length]
        }''')==[450,10000]
        previous_version=page.evaluate('''async()=>{
          const {getBank,putBank}=await import('./src/bank-store.js');
          const bank=await getBank('example-custom-bank');
          await putBank({...bank,version:'2.0.0'},bank);
          return bank.version;
        }''')
        assert previous_version=='1.0.0'
        tab(page,'設定')
        tap(page,'本機備份與還原')
        with page.expect_download(timeout=60000) as saved:
            tap(page,'下載備份')
        payload=backup_payload(saved)
        assert len(payload['banks'][0]['questions'])==450
        assert payload['previous'][0]['version']=='1.0.0'
        with browser.new_context(service_workers='block') as fresh:
            restored=fresh.new_page()
            restored.goto('http://127.0.0.1:8765/')
            restored.on('dialog',lambda d:d.accept())
            tab(restored,'設定')
            tap(restored,'本機備份與還原')
            restored.locator('.info-row input[type=file]').set_input_files(saved.value.path())
            restored.get_by_text('已新增 0 筆作答',exact=False).wait_for(timeout=60000)
            assert restored.evaluate('''async()=>{
              const {bankSnapshot}=await import('./src/bank-store.js');
              const {banks:[bank],previous:[old]}=await bankSnapshot();
              return [bank.questions.length,bank.questions.at(-1).content.length,bank.version,old.version,old.questions.length]
            }''')==[450,10000,'2.0.0','1.0.0',450]
        print('Large JSON import, IndexedDB reload, backup and restore passed',size)

def check_folder_import(browser):
    from pathlib import Path
    from tempfile import TemporaryDirectory
    from zipfile import ZipFile
    page=browser.new_page()
    page.goto('http://127.0.0.1:8765/')
    tab(page,'設定')
    tap(page,'＋ 匯入題庫')
    with TemporaryDirectory(dir='qa-screenshots') as folder:
        with ZipFile('dist/packs/import-example.zip') as archive:
            archive.extractall(folder)
        with page.expect_file_chooser() as chooser:
            tap(page,'選擇資料夾')
        chooser.value.set_files(str(Path(folder).resolve()))
        tap(page,'確認匯入')
        page.locator('.bank-list .browse-card').filter(has_text='自訂科目').wait_for()
    page.reload()
    tab(page,'設定')
    page.locator('.bank-list .browse-card').filter(has_text='自訂科目').wait_for()
    page.close()
    print('Extracted ZIP folder picker, preview, installation and reload passed')

def check_session_retry(browser):
    context=browser.new_context()
    page=context.new_page()
    page.goto('http://127.0.0.1:8765/')
    year(page,115)
    page.evaluate('''()=>{
      const write=Storage.prototype.setItem;
      window.failCheckpoint=true;
      Storage.prototype.setItem=function(key,value){
        if(window.failCheckpoint && key.startsWith('learncore:session:v3:')){
          window.failCheckpoint=false;
          throw new DOMException('quota','QuotaExceededError');
        }
        return write.call(this,key,value)
      }
    }''')
    tap(page,'開始練習')
    page.locator('#storage-warning').wait_for()
    assert not page.locator('.practice-screen').count()
    tap(page,'知道了')
    tap(page,'開始練習')
    page.get_by_role('button',name='(2) 30 元').wait_for()
    page.evaluate('window.failCheckpoint=true')
    tap(page,'跳過')
    page.locator('#storage-warning button').wait_for()
    page.evaluate("window.oldRetry=document.querySelector('#storage-warning button')")
    page.get_by_role('button',name='下一題',exact=True).click()
    page.get_by_text('115 學測・第 2 題').wait_for()
    tap(page,'跳過')
    page.locator('#storage-warning').wait_for(state='detached')
    page.evaluate('window.oldRetry.click()')
    checkpoint=page.evaluate("JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'))")
    assert checkpoint['pos']==2 and checkpoint['results']==[None,None]
    page.get_by_role('button',name='下一題',exact=True).click()
    page.get_by_text('115 學測・第 3 題').wait_for()
    page.evaluate('''()=>{
      const write=window.savedWrite=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith('learncore:session:v3:'))throw new DOMException('quota','QuotaExceededError')
        return write.call(this,key,value)
      }
    }''')
    tap(page,'跳過')
    leave=page.get_by_role('button',name='返回題庫',exact=True)
    page.once('dialog',lambda dialog:dialog.dismiss())
    leave.click()
    assert leave.is_visible()
    peer=page.context.new_page()
    peer.goto('http://127.0.0.1:8765/')
    newer={**checkpoint,'pos':3,'results':[None,None,None]}
    peer.evaluate("s=>localStorage.setItem('learncore:session:v3:tw-gsat-math-a',JSON.stringify(s))",newer)
    page.locator('#storage-warning').wait_for(state='detached')
    page.evaluate('()=>{Storage.prototype.setItem=window.savedWrite}')
    page.get_by_role('button',name='下一題',exact=True).click()
    page.get_by_text('練習進度已由其他分頁更新',exact=False).wait_for()
    page.once('dialog',lambda dialog:dialog.accept())
    leave.click()
    page.get_by_text('繼續練習',exact=True).wait_for()
    assert not page.locator('#storage-warning').count()
    assert page.evaluate("JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'))")==newer
    peer.close()
    context.close()

def check_answer_storage(browser):
    for journal_fails,skip_first,late_abort in ((False,False,False),(True,False,False),(True,True,False),(False,False,True)):
        context=browser.new_context()
        page=context.new_page()
        page.goto('http://127.0.0.1:8765/')
        year(page,115)
        tap(page,'開始練習')
        page.get_by_role('button',name='(2) 30 元').wait_for()
        page.evaluate("""([failJournal,lateAbort])=>{
          const write=Storage.prototype.setItem, transaction=IDBDatabase.prototype.transaction;
          const quota=()=>{throw new DOMException('test quota','QuotaExceededError')};
          Storage.prototype.setItem=function(key,value){
            if(window.allowOneCheckpoint && key.startsWith('learncore:session:')){
              window.allowOneCheckpoint=false;
              return write.call(this,key,value);
            }
            if(failJournal && (key.startsWith('learncore:pending:') || key.startsWith('learncore:session:'))) quota();
            return write.call(this,key,value);
          };
          IDBDatabase.prototype.transaction=function(stores,mode,...rest){
            if(!lateAbort && this.name==='learncore-learning' && mode==='readwrite') quota();
            return transaction.call(this,stores,mode,...rest);
          };
          if(lateAbort){
            const add=IDBObjectStore.prototype.add;
            IDBObjectStore.prototype.add=function(...args){
              const request=add.apply(this,args);
              if(this.name==='events' && this.transaction.db.name==='learncore-learning')
                request.addEventListener('success',()=>this.transaction.abort());
              return request;
            };
          }
          window.restoreStorage=()=>{
            // Session storage remains full until reload. Only IndexedDB recovers.
            IDBDatabase.prototype.transaction=transaction;
          };
        }""",[journal_fails,late_abort])
        if skip_first:
            tap(page,'跳過')
            advance=page.get_by_role('button',name='下一題',exact=True)
            advance.click()
            page.locator('#storage-warning button').wait_for()
            assert page.get_by_text('115 學測・第 1 題').is_visible()
            page.evaluate('window.allowOneCheckpoint=true')
            advance.click()
            page.get_by_text('115 學測・第 2 題').wait_for()
            page.locator('.choice[data-id="1"]').click()
        else:
            page.get_by_role('button',name='(2) 30 元').click()
        tap(page,'確認答案')
        page.get_by_text('作答資料庫寫入失敗' if late_abort else '儲存空間不足',exact=False).wait_for()
        if late_abort:
            assert page.get_by_role('button',name='下一題',exact=True).is_disabled()
            assert page.evaluate("""async()=>{
              const {historyRows,progress,refreshProgress}=await import('./src/learning.js');
              await refreshProgress();
              return [(await historyRows()).length,progress.size];
            }""")==[0,0]
        pending="Object.keys(localStorage).filter(k=>k.startsWith('learncore:pending:')).length"
        assert page.evaluate(pending)==int(not journal_fails)
        if not journal_fails:
            page.evaluate("async()=> (await import('./src/learning.js')).warning('其他通知')")
            tap(page,'知道了')
            tap(page,'重試儲存')
            page.get_by_text('已保留暫存',exact=False).wait_for()
            assert page.evaluate(pending)==1
        if journal_fails:
            advance=page.get_by_role('button',name='下一題',exact=True)
            assert advance.is_disabled()
            assert page.get_by_role('button',name='返回題庫').is_disabled()
            tap(page,'重試儲存')
            page.get_by_text('重試儲存',exact=True).wait_for()
            assert advance.is_disabled()
            page.evaluate('window.restoreStorage()')
            tap(page,'重試儲存')
            wait_until(page, "!document.querySelector('.practice-footer button').disabled")
            assert advance.is_enabled()
            assert page.evaluate("JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a')).pos")==int(skip_first)
        if late_abort:
            page.close()
            page=context.new_page()
            page.goto('http://127.0.0.1:8765/')
        else:
            page.reload()
        page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
        assert page.evaluate(pending)==0
        assert page.evaluate("""async()=>{
          const {historyRows,progress}=await import('./src/learning.js');
          const rows=await historyRows();
          return [rows.length,rows[0]?.ok,[...progress.values()][0]?.review.attempts];
        }""")==[1,True,1]
        tap(page,'數學')
        tap(page,'數學 A')
        tap(page,'繼續練習')
        page.get_by_text('115 學測・第 '+('3' if skip_first else '2')+' 題').wait_for()
        checkpoint=page.evaluate("JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'))")
        assert checkpoint['results']==([None,True] if skip_first else [True])
        assert checkpoint['pos']==len(checkpoint['results'])
        context.close()
    print('Answer quota recovery, late abort and repeated retry preserved one event and one attempt')

def check_index_isolation(browser):
    context=browser.new_context(service_workers='block')
    page=context.new_page()
    entries=json.loads(Path('dist/packs/index.json').read_text())
    english=next(e for e in entries if e['id']=='tw-gsat-english')
    english['questions'][0][2]=len(english['headers'])
    page.route('**/packs/index.json',lambda route:route.fulfill(json=entries))
    page.goto('http://127.0.0.1:8765/')
    page.get_by_text('部分題庫索引損壞',exact=False).wait_for()
    tap(page,'知道了')
    year(page,115)
    tap(page,'開始練習')
    page.get_by_role('button',name='(2) 30 元').wait_for()
    context.close()
    print('Corrupt English index isolated, math A still available')

def check_lazy_math(browser):
    context=browser.new_context(service_workers='block')
    page=context.new_page()
    attempts=[]
    def transient(route):
        attempts.append(route.request.url)
        if len(attempts)==1:
            route.fulfill(status=503,body='temporarily unavailable')
        else:
            route.continue_()
    page.route('**/packs/index.json',transient)
    page.route('**/vendor/tex-svg.js',lambda route:route.abort())
    page.route('**/vendor/mathlive/mathlive.min.js',lambda route:route.abort())
    page.goto('http://127.0.0.1:8765/')
    year(page,115)
    assert len(attempts)==2
    tap(page,'開始練習')
    page.get_by_text('公式暫以原文顯示，重試排版',exact=True).wait_for()
    page.unroute('**/vendor/tex-svg.js')
    tap(page,'公式暫以原文顯示，重試排版')
    page.locator('.question mjx-container').first.wait_for()
    page.get_by_role('button',name='手寫草稿 / 公式').click()
    page.get_by_placeholder('輸入 LaTeX').fill('x^2')
    tap(page,'加入公式筆記')
    page.locator('.formula-notes mjx-container').wait_for()
    context.close()
    print('Index retry, formula retry and plain LaTeX fallback passed')

def check_mixed_resume(browser):
    page=browser.new_page()
    page.goto('http://127.0.0.1:8765/')
    year(page,115)
    # Deterministic shuffle for this click only. The first block moves to the end.
    page.get_by_text('混合',exact=True).evaluate('''button=>{
        const random=Math.random;
        try { Math.random=()=>0; button.click() } finally { Math.random=random }
    }''')
    key='learncore:session:v3:tw-gsat-math-a'
    page.locator('.session-count').wait_for()
    state=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
    ids=state['ids']
    assert state['mode']=='mixed' and len(set(ids))==len(ids)==20
    numbers=[int(q.split(':')[0].split('-q')[-1]) for q in ids]
    assert sorted(numbers)==list(range(1,21)) and numbers!=sorted(numbers)
    assert numbers[numbers.index(18):numbers.index(18)+3]==[18,19,20]
    page.get_by_text(f'115 學測・第 {numbers[0]} 題',exact=True).wait_for()
    tap(page,'跳過')
    page.get_by_role('button',name='下一題',exact=True).click()
    page.reload()
    tap(page,'數學')
    tap(page,'數學 A')
    tap(page,'繼續練習')
    page.get_by_text(f'115 學測・第 {numbers[1]} 題',exact=True).wait_for()
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).ids',key)==ids
    page.close()
    print('Mixed shuffle retained groups and resumed the same question order')

def check_partial_credit(browser):
    page=browser.new_page()
    page.goto('http://127.0.0.1:8765/')
    year(page,115)
    tap(page,'開始練習')
    def skip():
        page.get_by_role('button',name='跳過',exact=True).click()
        page.get_by_role('button',name='下一題',exact=True).click()
    for _ in range(6):
        skip()
    page.get_by_text('115 學測・第 7 題').wait_for()
    page.locator('.choice[data-id="3"]').click()
    tap(page,'確認答案')
    page.get_by_role('heading',name='部分得分',exact=True).wait_for()
    page.get_by_text('60%',exact=True).wait_for()
    # Partial and zero credit both store false. Only the partial count is stale.
    key='learncore:session:v3:tw-gsat-math-a'
    wait_until(page, 'k=>JSON.parse(localStorage.getItem(k)).partialCount===1',arg=key)
    page.evaluate('''k=>{
      const state=JSON.parse(localStorage.getItem(k));
      state.partialCount=0;
      localStorage.setItem(k,JSON.stringify(state));
    }''',key)
    page.reload()
    tap(page,'數學')
    tap(page,'數學 A')
    tap(page,'繼續練習')
    page.get_by_text('115 學測・第 8 題').wait_for()
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).partialCount',key)==1
    tap(page,'上一題')
    page.get_by_text('上次結果 · 部分得分',exact=True).wait_for()
    tap(page,'不修改，下一題')
    page.get_by_text('115 學測・第 8 題').wait_for()
    for _ in range(11):
        skip()
    # A failed local write must not replace an in-session draft with the old text.
    written=page.get_by_role('textbox',name='解題過程',exact=True)
    question_id=page.evaluate('k=>JSON.parse(localStorage.getItem(k)).ids[18]',key)
    assert question_id.startswith('tw-gsat-math-a-115-q19:')
    written_key='learncore:written:tw-gsat-math-a:'+question_id
    def saved_text():
        return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',written_key)
    written.fill('舊草稿')
    assert saved_text()=='舊草稿'
    page.evaluate('''()=>{
      const original=Storage.prototype.setItem;
      window.restoreWrittenStorage=()=>{Storage.prototype.setItem=original};
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith('learncore:written:'))throw new DOMException('full','QuotaExceededError');
        return original.call(this,key,value);
      };
    }''')
    written.fill('新草稿')
    warning=page.locator('#storage-warning')
    warning.wait_for()
    tap(page,'上一題')
    page.locator('.session-count').click()
    page.locator('.question-grid button').nth(18).click()
    assert written.input_value()=='新草稿'
    written.fill('看解答前的修改')
    tap(page,'查看參考答案與評分原則')
    tap(page,'略過自評並前往下一題')
    page.get_by_text('115 學測・第 20 題',exact=True).wait_for()
    tap(page,'上一題')
    assert written.input_value()=='看解答前的修改'
    assert saved_text()=='舊草稿'
    page.evaluate('window.restoreWrittenStorage()')
    warning.get_by_role('button',name='重試').click()
    assert saved_text()=='看解答前的修改'
    page.locator('.session-count').click()
    page.locator('.question-grid button').nth(19).click()
    tap(page,'查看參考答案與評分原則')
    tap(page,'已掌握')
    page.get_by_text('2 / 20 題已完成',exact=True).wait_for()
    assert page.locator('.finish-panel .stat-tile strong').all_text_contents()==['1','1','0','18']
    tap(page,'返回題庫')
    tab(page,'統計')
    page.get_by_text('累計作答 2 次 · 已完成 2 / 3869 題',exact=True).wait_for()
    page.get_by_text('錯題含 1 題部分得分',exact=True).wait_for()
    tap(page,'錯題')
    page.get_by_text('第 7 題 · 部分得分 60%',exact=False).wait_for()
    page.close()
    print('Partial credit, resume, skips and manual grading agree with global statistics')

def check_migration(browser):
    # Independent legacy keys may refer to different revisions after a partial v1 save.
    bank='tw-gsat-math-a'
    question=bank+'-111-q01'
    legacy={
        'learncore:attempts:v1':{bank+':'+question+':1':False},
        'learncore:review:v1':{bank+':'+question+':2':dict(attempts=8,correct=4,streak=0,lastAt=1,dueAt=2)},
        'learncore:session:v2':dict(pack=bank,version='0.8.0',ids=[question+':2',bank+'-111-q02:2'],
                                    pos=1,results=[False],mode='exam',deadline=0)
    }
    origin='http://127.0.0.1:8765'
    for finished in [False,True]:
        seed=dict(legacy)
        if finished:seed['learncore:session:v3:'+bank]=None
        state={'origins':[{'origin':origin,'localStorage':[{'name':k,'value':json.dumps(v)} for k,v in seed.items()]}]}
        context=browser.new_context(storage_state=state,service_workers='block')
        page=context.new_page()
        page.goto(origin)
        tab(page,'統計')
        page.get_by_text('累計作答 8 次 · 已完成 1 / 3869 題',exact=True).wait_for()
        assert page.locator('.stat-tile strong').nth(2).inner_text()=='1'
        page.reload()
        tap(page,'數學')
        tap(page,'數學 A')
        page.get_by_text('幾何與三角函數',exact=True).wait_for()
        if finished:
            assert page.get_by_text('繼續練習',exact=True).count()==0
        else:
            fail_next_session_write(page)
            tap(page,'繼續練習')
            page.locator('#storage-warning').wait_for()
            assert not page.locator('.practice-screen').count()
            assert page.evaluate("JSON.parse(localStorage.getItem('learncore:session:v3:tw-gsat-math-a'))")==legacy['learncore:session:v2']
            tap(page,'知道了')
            tap(page,'繼續練習')
            page.get_by_text('111 學測・第 2 題').wait_for()
            back(page)
        tab(page,'設定')
        tap(page,'本機備份與還原')
        with page.expect_download() as saved:
            tap(page,'下載備份')
        local=backup_payload(saved)['local']
        assert all(json.loads(local[key])==value for key,value in legacy.items())
        context.close()
    print('Legacy review, latest result and session migration passed',flush=True)

with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    with b.new_context(service_workers='block') as math_context:
        math_page=math_context.new_page()
        math_page.goto('http://127.0.0.1:8765/')
        math_page.add_script_tag(url='./vendor/tex-svg.js')
        result=math_page.evaluate("""async()=>{
          const {reading}=await import('./src/reading.js')
          await MathJax.startup.promise
          const issues=[]
          const box=document.createElement('div')
          document.body.append(box)
          let rendered=0
          const packs=await (await fetch('./packs/index.json')).json()
          for(const entry of packs){
            const {questions}=await (await fetch('./packs/'+entry.file)).json()
            const root='./packs/content/'+entry.id+'/'
            const manifest=await (await fetch(root+'manifest.json')).json()
            for(const f of manifest.files.filter(f=>f.path.startsWith(root+'knowledge-'))){
              const article=await (await fetch(f.path)).json()
              questions.push({id:entry.id+'/'+article.id,solution:article.body})
            }
            for(const q of questions){
              if(!q.solution.includes('$'))continue
              box.replaceChildren(reading(q.solution))
              await MathJax.typesetPromise([box])
              rendered+=box.querySelectorAll('mjx-container').length
              const errs=[...box.querySelectorAll('[data-mjx-error],[data-mml-node=merror],[fill=red]')]
              if(errs.length || box.textContent.includes('$'))issues.push([q.id,errs[0]?.getAttribute('data-mjx-error')||errs[0]?.textContent||'delimiter'])
              MathJax.typesetClear([box])
            }
          }
          return {rendered,issues}
        }""")
        print('MathJax solution rendering',result,flush=True)
        assert result['rendered']>10000 and not result['issues']
    with b.new_context(service_workers='block') as ctx:
        page=ctx.new_page()
        assert page.goto('http://127.0.0.1:8765/missing/nested').status==404
        page.get_by_role('link',name='回到 LearnCore 首頁').click()
        tab(page,'設定')
        page.evaluate("""async()=>{
          const store=await import('./src/bank-store.js');
          const pack=await (await fetch('./packs/import-example.json')).json();
          await store.putBank({...pack,id:'broken-bank'},undefined);
          await new Promise((resolve,reject)=>{
            const open=indexedDB.open('learncore-bank-library-v1',3);
            open.onerror=()=>reject(open.error);
            open.onsuccess=()=>{
              const db=open.result;
              const tx=db.transaction(['packs','previous'],'readwrite');
              tx.objectStore('packs').put({id:'broken-bank',raw:42});
              tx.objectStore('previous').put({id:'old-broken',raw:43});
              tx.oncomplete=()=>{db.close();resolve()};
              tx.onabort=()=>reject(tx.error);
            };
          });
          let blocked=false;
          try{await store.bankSnapshot()}catch{blocked=true}
          if(!blocked)throw Error('missing corrupt bank');
        }""")
        page.reload()
        tab(page,'設定')
        page.get_by_text('LC-102 · 自訂題庫格式異常 · broken-bank',exact=True).wait_for()
        assert not page.get_by_text('尚無自訂題庫',exact=False).count()
        with page.expect_download() as recovery:
            page.get_by_text('下載原始資料',exact=True).first.click()
        import json
        assert json.loads(recovery.value.path().read_text())=={'id':'broken-bank','raw':42}
        page.get_by_text('常見錯誤與處理方式',exact=True).click()
        page.get_by_text('LC-201 · 本機儲存失敗',exact=True).wait_for()
        page.on('dialog',lambda dialog: dialog.accept())
        page.get_by_role('button',name='移除此異常版本').click()
        page.get_by_text('LC-102 · 自訂題庫格式異常 · broken-bank',exact=True).wait_for(state='detached')
        with page.expect_download() as old:
            page.get_by_text('下載原始資料',exact=True).click()
        assert json.loads(old.value.path().read_text())=={'id':'old-broken','raw':43}
        page.get_by_role('button',name='移除此異常版本').click()
        page.get_by_text('尚無自訂題庫',exact=False).wait_for()
        assert page.evaluate("async()=>await (await import('./src/bank-store.js')).bankSnapshot()")=={'banks':[],'previous':[]}
        page.evaluate("""async()=>{
          const pack=await (await fetch('./packs/import-example.json')).json();
          await new Promise((resolve,reject)=>{
            const open=indexedDB.open('learncore-bank-library-v1',3);
            open.onerror=()=>reject(open.error);
            open.onsuccess=()=>{
              const db=open.result;
              const tx=db.transaction(['packs','previous'],'readwrite');
              tx.objectStore('packs').put({id:pack.id,raw:42});
              tx.objectStore('previous').put(pack);
              tx.oncomplete=()=>{db.close();resolve()};
              tx.onabort=()=>reject(tx.error);
            };
          });
        }""")
        page.reload()
        tab(page,'設定')
        with page.expect_download():
            page.get_by_text('下載原始資料',exact=True).click()
        page.get_by_role('button',name='移除此異常版本').click()
        page.get_by_text('下載原始資料',exact=True).wait_for(state='detached')
        page.evaluate("""async()=>{
          const store=await import('./src/bank-store.js');
          const {banks}=await store.bankSnapshot();
          await store.replaceBanks([],banks);
        }""")
        page.reload()
        tab(page,'設定')
        page.get_by_text('僅剩上一版',exact=False).click()
        tap(page,'還原上一版')
        page.get_by_text('僅剩上一版',exact=False).wait_for(state='detached')
        tap(page,'本機備份與還原')
        with page.expect_download() as saved:
            tap(page,'下載備份')
        assert backup_payload(saved)['banks'][0]['id']=='example-custom-bank'
        with b.new_context(service_workers='block') as fresh:
            restored=fresh.new_page()
            restored.goto('http://127.0.0.1:8765/')
            restored.on('dialog',lambda d:d.accept())
            tab(restored,'設定')
            tap(restored,'本機備份與還原')
            restored.locator('.info-row input[type=file]').set_input_files(saved.value.path())
            restored.get_by_text('已新增 0 筆作答',exact=False).wait_for()
            snapshot=restored.evaluate("async()=>await (await import('./src/bank-store.js')).bankSnapshot()")
            assert snapshot['banks'][0]['id']=='example-custom-bank' and snapshot['previous']==[]
        print('404 return, issue list, bank recovery and backup round trip passed')
    with b.new_context(service_workers='block') as ctx:
        prefs=ctx.new_page()
        prefs.goto('http://127.0.0.1:8765/')
        prefs.evaluate('''() => {
          const write=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if (/^learncore:(locale|hide-install|news:)/.test(k)) throw new DOMException('quota','QuotaExceededError');
            return write.call(this,k,v);
          };
          window.enablePrefs=()=>{Storage.prototype.setItem=write};
        }''')
        tap(prefs,'將 LearnCore 加入主畫面')
        tap(prefs,'首頁不再提示')
        prefs.get_by_text('無法記住這項設定',exact=False).wait_for()
        tap(prefs,'知道了')
        tab(prefs,'設定')
        tap(prefs,'公告')
        title=prefs.locator('.info-row .tree-row summary').first
        title.click()
        prefs.get_by_text('無法儲存已讀狀態',exact=False).wait_for()
        assert 'unread' in title.get_attribute('class')
        tap(prefs,'English')
        prefs.get_by_text('Language changed for this session only',exact=False).wait_for()
        assert prefs.evaluate("document.documentElement.lang==='en' && !localStorage.getItem('learncore:locale')")
        prefs.evaluate('window.enablePrefs()')
        tap(prefs,'知道了')
        tap(prefs,'繁體中文')
        assert prefs.evaluate("localStorage.getItem('learncore:locale')==='zh-Hant'")
    check_learning_upgrade(b)
    check_backup_share(b)
    check_report_cancel(b)
    check_import_race(b)
    check_yearless_papers(b)
    check_mock_review(b)
    check_fallbacks(b)
    check_bank_isolation(b)
    check_reinstall(b)
    check_return_paths(b)
    check_same_slot(b)
    check_concurrent_grades(b)
    check_interrupted_correction(b)
    check_mixed_resume(b)
    check_partial_credit(b)
    check_index_isolation(b)
    check_lazy_math(b)
    check_large_bank(b)
    check_folder_import(b)
    check_session_retry(b)
    check_answer_storage(b)
    check_migration(b)
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme='dark')
    page.on('dialog', lambda d: d.accept() if '已有未完成' in d.message or '清除此科離線內容' in d.message else d.dismiss())
    requests=[]
    page.context.on('request',lambda r: requests.append(r.url))
    page.goto('http://127.0.0.1:8765')
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    assert page.locator('.subject-tile').count()==6
    wait_until(page, 'navigator.serviceWorker.controller !== null',timeout=60000)
    assert not [u for u in requests if '/packs/' in u and not u.endswith('/index.json')]
    assert not any('/vendor/mathlive/' in u or '/vendor/tex-svg.js' in u for u in requests)
    assert page.evaluate(r"""async()=>!(await Promise.all((await caches.keys()).map(async name=>
        (await (await caches.open(name)).keys()).some(r=>/vendor\/(mathlive\/|tex-svg)/.test(r.url))))).some(Boolean)""")
    tap(page,'將 LearnCore 加入主畫面')
    page.get_by_text('iPhone 或 iPad',exact=False).wait_for()
    tap(page,'首頁不再提示')
    tap(page,'數學')
    tap(page,'數學 A')
    page.get_by_text('總體進度',exact=True).wait_for()
    page.go_back()
    page.get_by_text('數學 B',exact=True).wait_for()
    page.go_forward()
    page.get_by_text('總體進度',exact=True).wait_for()
    page.get_by_role('button',name='返回',exact=True).click()
    page.get_by_text('數學 B',exact=True).wait_for()
    tab(page,'統計')
    page.locator('#app > .tree-row').first.wait_for()
    assert page.locator('#app > .tree-row').count()==15
    tab(page,'練習')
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
    assert len(set(u for u in requests if '/question-' in u)) == 1
    assert not any('/questions-' in u for u in requests)
    assert not any('/solution-' in u for u in requests)
    assert page.get_by_role('button',name='確認答案').is_disabled()
    wait_until(page, "document.querySelector('.question mjx-container') !== null || !document.querySelector('.question').textContent.includes(String.fromCharCode(36))")
    assert any('/vendor/tex-svg.js' in u for u in requests)
    assert not any('/vendor/mathlive/' in u for u in requests)
    assert page.locator('.scratch canvas').count()==0
    page.screenshot(path=str(qa/'03-practice.png'),animations='disabled')
    page.get_by_role('button',name='(2) 30 元').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    page.locator('.solution-body h3').wait_for()
    page.get_by_text('答案已比對大考中心答案檔',exact=True).wait_for()
    tap(page,'來源與版本')
    assert not page.get_by_text('內容授權待確認',exact=True).count()
    assert not any('/knowledge-' in u for u in requests)
    tap(page,'顯示相關知識')
    page.locator('.knowledge section h4').first.wait_for()
    for selector in ('.knowledge section summary','.knowledge details details summary'):
        link=page.locator(selector).first
        link.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        link.click()
    page.locator('.knowledge .question').first.wait_for()
    page.locator('.knowledge > summary').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    tap(page,'顯示相關知識')
    assert 'LearnCore 詳解（AI 複核）' in page.locator('.solution-body details').inner_text()
    tap(page,'來源與版本')
    assert any('/solution-' in u for u in requests)
    page.screenshot(path=str(qa/'04-result.png'),animations='disabled')
    tap(page,'回報題目或詳解問題')
    assert page.get_by_label('回報內容預覽').input_value()==''
    page.get_by_label('回報內容預覽').fill('選項沒有顯示')
    assert 'tw-gsat-math-a' in page.get_by_text('前往 GitHub 預覽').get_attribute('href')
    with page.expect_download() as report:
        tap(page,'下載 TXT')
    exported=report.value.path().read_text()
    assert all(part in exported for part in ['選項沒有顯示','tw-gsat-math-a','瀏覽器','LearnCore '])
    assert page.get_by_label('回報內容預覽').input_value()=='選項沒有顯示'
    tap(page,'回報題目或詳解問題')
    page.get_by_role('button',name='手寫草稿 / 公式').click()
    assert page.locator('canvas[aria-label="手寫草稿"]').is_visible()
    wait_until(page, "customElements.get('math-field') !== undefined")
    assert any('/vendor/mathlive/mathlive.min.js' in u for u in requests)
    page.get_by_role('button',name='√',exact=True).click()
    wait_until(page, "document.querySelector('math-field').value.includes('sqrt')")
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
    page.locator('.solution-body h3').wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
    page.get_by_role('button',name='下一題').click()
    for i,v in enumerate(['-','6','3'],1): page.get_by_label('答題格 '+str(i)).fill(v)
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    back(page)
    # Explicitly pin this subject before attempting another year offline.
    tab(page,'設定')
    page.locator('.bank-list .browse-card').filter(has_text='數學 A').first.click()
    tap(page,'下載此科供離線練習')
    page.get_by_text('下載中 ',exact=False).first.wait_for()
    page.get_by_text('選擇章節與練習模式').click()
    page.get_by_text('總體進度').wait_for()
    page.evaluate('''()=>{
      const root=document.querySelector('#app');
      for(const [type,x] of [['touchstart',270],['touchend',90]]){
        const point=new Touch({identifier:1,target:root,clientX:x,clientY:210});
        root.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,
          touches:type==='touchstart'?[point]:[],changedTouches:[point]}));
      }
    }''')
    page.locator('.offline-controls progress').wait_for()
    assert not page.get_by_text('另一個分頁正在處理',exact=False).count()
    page.get_by_text('已下載，可離線練習').wait_for(timeout=120000)
    assert page.locator('.offline-controls progress').evaluate('p=>p.value')==100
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
    wait_until(page, "navigator.serviceWorker.controller !== null",timeout=60000)
    page.context.set_offline(True)
    page.reload()
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    year(page,112)
    tap(page,'完整試卷')
    page.get_by_role('button',name='手寫草稿 / 公式').click()
    page.locator('.scratch math-field').wait_for()
    page.get_by_role('button',name='√',exact=True).click()
    wait_until(page, "document.querySelector('math-field').value.includes('sqrt')")
    page.get_by_role('button',name='手寫草稿 / 公式').click()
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
    tap(page,'公告')
    assert not any('/announcements/2026-12-27.md' in u for u in requests)
    page.locator('.info-row .tree-row summary').first.click()
    opened=page.locator('.info-row .tree-row[open]').first
    opened.get_by_role('heading').first.wait_for()
    assert opened.locator('li, p').first.inner_text().strip()
    assert not opened.locator('summary.unread').count()
    assert page.locator('.info-row .tree-row').count()==3
    tap(page,'查看所有公告')
    page.get_by_role('heading',name='所有公告').wait_for()
    articles=page.locator('.info-row .tree-row')
    articles.nth(3).wait_for()
    assert articles.count()>=4
    newest=articles.first.locator('summary').inner_text()
    assert not articles.first.locator('summary.unread').count()
    page.go_back()
    page.get_by_text('查看所有公告',exact=True).wait_for()
    assert page.locator('.info-row .tree-row summary.unread').count()==3
    tap(page,'查看所有公告')
    articles.nth(3).wait_for()
    for article in articles.all():
        if article.locator('summary.unread').count():
            article.locator('summary').click()
            article.locator('summary.unread').wait_for(state='detached')
    page.go_back()
    page.get_by_text('查看所有公告',exact=True).wait_for()
    assert articles.count()==1
    assert articles.first.locator('summary').inner_text()==newest
    nature=page.locator('.bank-list .browse-card').filter(has_text='自然')
    nature.wait_for()
    tap(page,'意見回饋')
    assert page.get_by_label('回報內容預覽').input_value()==''
    tap(page,'意見回饋')
    assert page.locator('.bank-tree,.overview-panel').count()==0
    nature.evaluate("el=>el.scrollIntoView({block:'center'})")
    source_y=page.evaluate('window.scrollY')
    nature.click()
    tap(page,'自然 章節')
    page.locator('.bank-tree summary').filter(has_text='物理 ·').first.click()
    page.get_by_role('button',name='練習整個單元').first.wait_for()
    page.get_by_role('button',name='返回',exact=True).click()
    wait_until(page,"y=>Math.abs(window.scrollY-y)<2 && document.activeElement.querySelector('strong')?.textContent==='自然'",arg=source_y)
    tap(page,'＋ 匯入題庫')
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
    page.locator('.bank-list .browse-card').filter(has_text='自訂科目').wait_for()
    page.reload()
    page.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    tab(page,'設定')
    page.locator('.bank-list .browse-card').filter(has_text='自訂科目').click()
    page.get_by_role('heading',name='自訂科目',exact=True).wait_for()
    page.get_by_role('button',name='返回',exact=True).click()
    tab(page,'統計')
    page.locator('#app > .tree-row').first.wait_for()
    assert page.locator('#app > .tree-row').count()==16
    tap(page,'已作答')
    page.locator('section .tree-row summary').first.click()
    page.get_by_text('重新練習此題').wait_for()
    tab(page,'練習')
    tap(page,'自訂題組')
    tap(page,'自訂科目')
    tap(page,'所有章節')
    tap(page,'基本運算')
    tap(page,'開始練習')
    page.locator('.choice-mark').first.wait_for()
    assert page.locator('.choice-mark').all_text_contents()==['A','B']
    page.locator('.choice[data-id="b"]').click()
    page.get_by_role('button',name='確認答案').click()
    page.get_by_text('答對了').wait_for()
    tap(page,'下一題 →')
    page.get_by_role('heading',name='本次練習結束').wait_for()
    back(page)
    tab(page,'設定')
    tap(page,'本機備份與還原')
    with page.expect_download() as saved:
        tap(page,'下載備份')
    zipped=saved.value.path()
    payload=backup_payload(saved)
    assert len(payload['events'])>=4 and len(payload['banks'])==1
    import zipfile
    with zipfile.ZipFile(zipped) as z:
        archive=dict(name='legacy.json',mimeType='application/json',buffer=z.read('LearnCore.json'))
    restore_context=b.new_context(service_workers='block')
    restored=restore_context.new_page()
    restored.goto('http://127.0.0.1:8765/')
    restored.on('dialog',lambda d:d.accept())
    tab(restored,'設定')
    tap(restored,'本機備份與還原')
    for count,source in ((len(payload['events']),zipped),(0,archive)):
        restored.locator('.info-row input[type=file]').set_input_files(source)
        restored.get_by_text('已新增 '+str(count)+' 筆作答',exact=False).wait_for()
        assert restored.locator('main').evaluate('el=>el.inert && el.hidden')
        restored.get_by_role('button',name='重新整理',exact=True).click()
        tab(restored,'設定')
        tap(restored,'本機備份與還原')
    restored.reload()
    tab(restored,'統計')
    restored.locator('#app > .tree-row').first.wait_for()
    assert restored.locator('#app > .tree-row').count()==16
    assert int(restored.locator('.stat-tile strong').first.inner_text())>0
    # Exercise destructive restore only in this temporary, isolated browser.
    tab(restored,'設定')
    tap(restored,'本機備份與還原')
    empty=json.dumps(dict(events=[],banks=[],local={}))
    envelope=dict(version=1,body=empty,sha256=hashlib.sha256(empty.encode()).hexdigest())
    upload=restored.locator('.info-row input[type=file]')
    other=restored.context.new_page()
    other.goto('http://127.0.0.1:8765/')
    other.get_by_role('heading',name='選擇科目',exact=True).wait_for()
    upload.set_input_files(archive)
    restored.get_by_text('請先關閉其他 LearnCore 分頁',exact=False).wait_for()
    other.close()
    # A quota estimate is advisory. Declining must leave the recovery snapshot untouched.
    restored.evaluate("""()=>{
      Object.defineProperty(navigator.storage,'estimate',{
        configurable:true,value:async()=>({quota:1,usage:1})
      });
      window.previousConfirm=window.confirm;
      window.confirm=message=>!message.includes('儲存空間可能不足');
      window.restoreState=async()=>{
        const data=await (await import('./src/learning.js')).safetyCopy();
        return {
          snapshot:data ? await data.text() : null,
          events:await (await import('./src/learning.js')).historyRows(),
          library:await (await import('./src/bank-store.js')).bankSnapshot(),
          preferences:{...localStorage}
        };
      };
    }""")
    before_cancel=restored.evaluate('window.restoreState()')
    for action in ('合併','覆蓋'):
        with restored.expect_file_chooser() as choice:
            tap(restored,'覆蓋目前資料' if action=='覆蓋' else '從備份檔還原')
        choice.value.set_files(archive)
        restored.get_by_text('已取消'+action+'，原有資料未變更。',exact=True).wait_for()
        assert restored.evaluate('window.restoreState()')==before_cancel
        assert not restored.evaluate("async()=>await (await import('./src/learning.js')).recoveryPending()")
    restored.evaluate("()=>{delete navigator.storage.estimate;window.confirm=window.previousConfirm}")
    # Simulate local writes failing once (rollback succeeds) or repeatedly (restart required).
    quota_body=json.dumps(dict(events=[],banks=[],local={'learncore:theme':'"light"'}))
    quota_file=dict(name='quota.json',mimeType='application/json',buffer=json.dumps(dict(
        version=1,body=quota_body,sha256=hashlib.sha256(quota_body.encode()).hexdigest())).encode())
    # First write is the safety snapshot. Second is the learning transaction
    # after the bank and local state have already been replaced.
    for fail_at in (1,2):
        restored.evaluate("""failAt=>{
          const tx=IDBDatabase.prototype.transaction;
          let writes=0;
          IDBDatabase.prototype.transaction=function(stores,mode,...rest){
            if(this.name==='learncore-learning' && mode==='readwrite' && ++writes===failAt){
              IDBDatabase.prototype.transaction=tx;
              throw new DOMException('Quota test','QuotaExceededError');
            }
            return tx.call(this,stores,mode,...rest);
          };
        }""",fail_at)
        with restored.expect_file_chooser() as chooser:
            tap(restored,'覆蓋目前資料')
        chooser.value.set_files(quota_file)
        restored.get_by_text('已恢復還原前狀態' if fail_at==2 else '儲存空間不足',exact=False).wait_for()
        with restored.expect_download() as unchanged:
            tap(restored,'下載備份')
        assert backup_payload(unchanged)==payload
    for persistent in (False,True):
        restored.evaluate("""persistent=>{
          const original=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){
            if(key.startsWith('learncore:')){
              if(!persistent) Storage.prototype.setItem=original;
              throw new DOMException('Simulated restore quota','QuotaExceededError');
            }
            return original.call(this,key,value);
          };
        }""",persistent)
        with restored.expect_file_chooser() as chooser:
            tap(restored,'覆蓋目前資料')
        chooser.value.set_files(quota_file)
        if persistent:
            restored.get_by_text('回復尚未完成',exact=False).wait_for()
            assert restored.locator('main').evaluate('node=>node.inert')
            with restored.expect_download() as snapshot:
                restored.get_by_role('button',name='下載上次還原前快照').click()
            assert json.loads(json.loads(snapshot.value.path().read_text())['body'])==payload
            # Keep storage unavailable for exactly one more cold start.
            restored.evaluate("sessionStorage.setItem('fail-next-recovery','yes')")
            restored.add_init_script("""
              if(sessionStorage.getItem('fail-next-recovery')){
                sessionStorage.removeItem('fail-next-recovery');
                Storage.prototype.setItem=function(){throw new DOMException('Still full','QuotaExceededError')};
              }
            """)
            with restored.expect_navigation():
                tap(restored,'重新開啟並回復')
            restored.get_by_role('heading',name='回復尚未完成').wait_for()
            with restored.expect_download() as retained:
                restored.get_by_role('button',name='下載上次還原前快照').click()
            assert retained.value.path().read_bytes()==snapshot.value.path().read_bytes()
            tap(restored,'重新開啟並回復')
            restored.get_by_role('heading',name='選擇科目',exact=True).wait_for()
            tab(restored,'設定')
            tap(restored,'本機備份與還原')
        else:
            restored.get_by_text('已恢復還原前狀態',exact=False).wait_for()
            assert not restored.locator('main').evaluate('node=>node.inert')
        with restored.expect_download() as again:
            tap(restored,'下載備份')
        assert backup_payload(again)==payload
    print('ZIP round trip, quota rollback and recovery after repeated failure passed')
    def overwrite(backup):
        # The old UI must remain disabled until the new document takes over.
        restored.evaluate('''()=>{
          sessionStorage.removeItem('restoreGuard');
          addEventListener('pagehide',()=>{
            const main=document.querySelector('main');
            sessionStorage.setItem('restoreGuard',String(main.inert && main.hidden));
          },{once:true});
        }''')
        with restored.expect_file_chooser() as chooser:
            tap(restored,'覆蓋目前資料')
        with restored.expect_navigation():
            chooser.value.set_files(backup)
        assert restored.evaluate("sessionStorage.getItem('restoreGuard')")=='true'
        tab(restored,'統計')
        restored.locator('#app > .tree-row').first.wait_for()
    overwrite(dict(name='empty.json',mimeType='application/json',buffer=json.dumps(envelope).encode()))
    assert restored.locator('#app > .tree-row').count()==15
    assert restored.locator('.stat-tile strong').first.inner_text()=='0'
    tab(restored,'設定')
    tap(restored,'本機備份與還原')
    with restored.expect_download() as recovery:
        tap(restored,'下載上次還原前快照')
    overwrite(recovery.value.path())
    assert restored.locator('#app > .tree-row').count()==16
    assert int(restored.locator('.stat-tile strong').first.inner_text())>0
    tab(restored,'設定')
    tap(restored,'本機備份與還原')
    envelope['body']='{}'
    upload.set_input_files(dict(name='corrupt.json',mimeType='application/json',buffer=json.dumps(envelope).encode()))
    restored.get_by_text('完整性檢查失敗',exact=False).wait_for()
    # Stop after committing the pack store, before committing the learning store.
    # Only intercept this isolated test page, never modify the deployed files.
    def pause_restore(route):
        response=route.fetch()
        point='await replaceBanks(data.packs, data.old);'
        assert point in response.text()
        route.fulfill(response=response,body=response.text().replace(point,point+
            " document.title='paused-restore'; await new Promise(()=>{});"))
    restored.route('**/src/backup.js',pause_restore)
    restored.reload()
    tab(restored,'設定')
    tap(restored,'本機備份與還原')
    envelope['body']=empty
    with restored.expect_file_chooser() as chooser:
        tap(restored,'覆蓋目前資料')
    chooser.value.set_files(dict(name='interrupted.json',mimeType='application/json',buffer=json.dumps(envelope).encode()))
    from playwright.sync_api import expect
    expect(restored).to_have_title('paused-restore')
    restored.close()
    recovered=restore_context.new_page()
    recovered.goto('http://127.0.0.1:8765/')
    tab(recovered,'統計')
    recovered.locator('#app > .tree-row').first.wait_for()
    assert recovered.locator('#app > .tree-row').count()==16
    assert int(recovered.locator('.stat-tile strong').first.inner_text())>0
    tab(recovered,'設定')
    tap(recovered,'本機備份與還原')
    with recovered.expect_download() as recovered_file:
        tap(recovered,'下載備份')
    after=backup_payload(recovered_file)
    assert after['local']==payload['local']
    assert after['events']==payload['events']
    assert after['banks']==payload['banks']
    restore_context.close()
    print('Restoration, multi-tab exclusion and interrupted overwrite recovery passed',flush=True)
    tab(page,'統計')
    before=page.locator('.stat-tile strong').first.inner_text()
    tab(page,'設定')
    page.locator('.bank-list .browse-card').filter(has_text='數學 A').first.click()
    page.get_by_text('已下載，可離線練習',exact=True).wait_for()
    tap(page,'清除此科離線內容')
    page.get_by_text('尚未下載',exact=True).wait_for()
    page.reload()
    tab(page,'統計')
    assert page.locator('.stat-tile strong').first.inner_text()==before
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
        wait_until(page, "navigator.serviceWorker.controller !== null", timeout=120000)
        tab(page,'設定')
        for i in range(15):
            card=page.locator('.bank-list .browse-card').filter(has_text='內建題庫').nth(i)
            card.evaluate('el=>el.closest("details").open=true')
            card.click()
            tap(page,'下載此科供離線練習')
            page.get_by_text('已下載，可離線練習').wait_for(timeout=120000)
            tab(page,'設定')
        page.context.set_offline(True)
        page.reload()
        page.get_by_role('heading', name='選擇科目', exact=True).wait_for()
        script = Path('tests/offline-collection.js').read_text(encoding='utf-8')
        result = page.evaluate('(' + script.strip().strip(';') + ')()')
        assert result == {'exams': 67, 'graded': 2159, 'skipped': 401}, result
        assert not errors, errors
        print('Offline GSAT and AST browser coverage', result)
    finally:
        browser.close()
