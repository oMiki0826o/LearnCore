import {announcements} from './announcements.js';
import {backupPanel} from './backup.js';
import {warning} from './learning.js';
type InstallEvent=Event & {prompt:()=>Promise<void>};
let promptEvent:InstallEvent|undefined;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  promptEvent=event as InstallEvent;
});
window.addEventListener('appinstalled',()=>{
  promptEvent=undefined;
  document.querySelector('.install-guide')?.remove();
});
function section(label:string, text:string){
  const item=document.createElement('details');
  item.className='info-row';
  const summary=document.createElement('summary');
  summary.textContent=label;
  const body=document.createElement('p');
  body.textContent=text;
  item.append(summary,body);
  return item;
}
function action(label:string,fn:()=>void){
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=fn;
  return button;
}
export function installGuide(root:HTMLElement,home=false){
  if(matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?:boolean}).standalone) return;
  try { if(home && localStorage.getItem('learncore:hide-install')) return; } catch {}
  const guide=section('將 LearnCore 加入主畫面',
    'iPhone 或 iPad：用 Safari 開啟，點「分享」→「加入主畫面」，若有「以 Web App 打開」請啟用，再點「加入」。\nAndroid：在 Chrome 點右上角 ⋮，選「加到主畫面」或「安裝應用程式」。\n電腦：使用網址列的安裝圖示。離線題庫請另至設定下載。');
  guide.classList.add('install-guide');
  guide.ontoggle=()=>{
    if(promptEvent && guide.open && !guide.querySelector('.native-install')){
      const install=action('安裝 LearnCore',async()=>{
        const event=promptEvent;
        promptEvent=undefined;
        install.remove();
        await event?.prompt().catch(()=>warning('請使用瀏覽器選單安裝。'));
      });
      install.className='native-install';
      guide.append(install);
    }
  };
  if(home) guide.append(action('首頁不再提示',()=>{
    try{localStorage.setItem('learncore:hide-install','1');}catch{}
    guide.remove();
  }));
  root.append(guide);
}
export function information(root:HTMLElement){
  const version=document.querySelector<HTMLMetaElement>('meta[name=learncore-version]')?.content ?? '開發版';
  const group=(name:string)=>{
    const title=document.createElement('h2');
    title.className='section-label';
    title.textContent=name;
    return title;
  };
  root.append(group('資訊'),announcements(),group('一般'));
  installGuide(root);
  const feedback=reportPanel();
  const commit=document.querySelector<HTMLMetaElement>('meta[name=learncore-commit]')?.content??'本機版';
  const about=section('關於 LearnCore','免費、無廣告、免登入。學習紀錄只保存在本機。程式採 MIT 授權，試題及素材依原來源條件使用。\n版本 '+version+' · '+commit);
  const check=action('檢查更新',async()=>{
    check.disabled=true;
    try {
      const registration=await navigator.serviceWorker?.getRegistration();
      if(!registration) throw Error();
      await registration.update();
      window.dispatchEvent(new Event('learncore-update'));
      check.textContent=registration.waiting||registration.installing?'已偵測更新':'已是最新版本';
    }catch{check.textContent='無法檢查，請重試';}
    finally{check.disabled=false;}
  });
  about.append(check);
  const backup=section('本機備份與還原','JSON 或 ZIP 備份含作答、練習進度、設定、手寫與自訂題庫。未加密，不含原卷與內建快取，請妥善保管。');
  backupPanel(backup);
  const storage=section('儲存空間','可在題庫管理查看及清除個別科目的離線內容。');
  const space=document.createElement('p');
  storage.append(space);
  storage.ontoggle=async()=>{
    if(!storage.open)return;
    try{
      const {usage,quota}=await navigator.storage.estimate();
      space.textContent='此網站約使用 '+((usage??0)/1048576).toFixed(1)+' MiB，配額約 '+((quota??0)/1048576).toFixed(0)+' MiB';
    }catch{space.textContent='此瀏覽器無法提供容量估計。';}
  };
  if(navigator.storage?.persist)storage.append(action('申請持久化儲存',async()=>{
    try{space.textContent=await navigator.storage.persist()?'已取得持久化儲存，仍建議定期備份。':'未取得持久化儲存，請定期備份。';}
    catch{space.textContent='無法申請，請定期備份。';}
  }));
  for(const [text,url] of [['GitHub 專案',''],['開源授權','/blob/main/LICENSE'],['已知問題','/issues']]){
    const link=document.createElement('a');
    link.href='https://github.com/oMiki0826o/LearnCore'+url;
    link.textContent=text;
    link.target='_blank';
    link.rel='noopener noreferrer';
    about.append(link);
  }
  return {data:group('資料管理'),backup,storage,other:group('其他'),feedback,about};
}

export function reportPanel(context?:{bank:string;version:string;question:string}){
  const panel=section(context?'回報題目或詳解問題':'意見回饋',
    '送出前請確認以下內容。GitHub 發文可能需要帳號，複製或下載不會送出。');
  const type=document.createElement('select');
  type.setAttribute('aria-label','回報類型');
  for(const name of ['程式','答案','題幹','分類','解析','效能','相容性','建議']) type.add(new Option(name,name));
  if(context) type.value='解析';
  const preview=document.createElement('textarea');
  preview.setAttribute('aria-label','回報內容預覽');
  preview.rows=8;
  preview.value=[
    '請描述問題及重現步驟：','',
    ...(context?['題庫 '+context.bank+' · '+context.version,'題目 '+context.question]:[]),
    'LearnCore '+(document.querySelector<HTMLMetaElement>('meta[name=learncore-version]')?.content??'開發版'),
    '瀏覽器 '+(navigator.userAgent.match(/(?:Edg|Firefox|CriOS|Chrome|Version)\/\d+/)?.[0]??'未辨識')
  ].join('\n');
  const text=()=>type.value+'\n'+preview.value;
  const copy=action('複製',async()=>{
    try{await navigator.clipboard.writeText(text());copy.textContent='已複製';}
    catch{preview.select();copy.textContent='請手動複製';}
  });
  const save=action('下載 TXT',()=>{
    const url=URL.createObjectURL(new Blob([text()],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='LearnCore-report.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  });
  const link=document.createElement('a');
  link.textContent='前往 GitHub 預覽';
  link.target='_blank';
  link.rel='noopener noreferrer';
  const update=()=>{
    link.href='https://github.com/oMiki0826o/LearnCore/issues/new?'+
      new URLSearchParams({title:'['+type.value+'] LearnCore',body:preview.value});
    copy.textContent='複製';
  };
  type.onchange=preview.oninput=update;
  update();
  panel.append(type,preview,copy,save,link);
  return panel;
}
