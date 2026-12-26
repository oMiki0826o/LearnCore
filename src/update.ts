import {t} from './i18n.js';
const versionPattern=/^learncore-[a-f0-9]{16}$/;
export function validVersion(value:unknown):value is string{return typeof value==='string'&&versionPattern.test(value);}
export function needsUpdate(current:unknown,remote:unknown){return validVersion(current)&&validVersion(remote)&&current!==remote;}
async function remoteVersion():Promise<string|null>{
 const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),8000);
 try{const url=new URL('./version.json',location.href);url.searchParams.set('_',String(Date.now()));const res=await fetch(url,{cache:'no-store',credentials:'same-origin',signal:controller.signal});if(!res.ok)return null;const data=await res.json();return validVersion(data?.version)?data.version:null;}catch{return null;}finally{window.clearTimeout(timeout);}
}
export function setupUpdates(){
 if(!('serviceWorker' in navigator))return;
 const service=navigator.serviceWorker;let controlled=!!service.controller,reloading=false,checking=false,dismissed=false;let registration:ServiceWorkerRegistration|undefined;
 const current=document.querySelector<HTMLMetaElement>('meta[name="learncore-version"]')?.content;
 service.addEventListener('controllerchange',()=>{if(controlled&&!reloading){reloading=true;location.reload();}controlled=true;});
 function offer(){
  const worker=registration?.waiting;if(!worker||!service.controller||dismissed||document.querySelector('.update-banner'))return;
  const bar=document.createElement('aside');bar.className='update-banner';bar.setAttribute('role','status');
  const label=document.createElement('span');label.textContent=t('有新版本可以使用');
  const update=document.createElement('button');update.type='button';update.className='primary';update.textContent=t('更新');
  const later=document.createElement('button');later.type='button';later.textContent=t('稍後');
  later.onclick=()=>{dismissed=true;bar.remove();};
  update.onclick=()=>{
   if(document.querySelector('.practice-screen')&&!window.confirm(t('更新會重新載入頁面，尚未送出的答案可能遺失。確定更新？')))return;
   const waiting=registration?.waiting;if(!waiting){bar.remove();void check();return;}
   update.disabled=true;later.disabled=true;label.textContent=t('正在更新…');
   waiting.postMessage('ACTIVATE_UPDATE');
   window.setTimeout(()=>{if(!bar.isConnected||reloading)return;label.textContent=t('更新未完成，請稍後再試');update.disabled=false;later.disabled=false;},15000);
  };
  bar.append(label,update,later);document.body.append(bar);
 }
 const watched=new WeakSet<ServiceWorker>();
 function watch(worker:ServiceWorker|null){if(!worker||watched.has(worker))return;watched.add(worker);worker.addEventListener('statechange',()=>{if(worker.state==='installed')offer();});}
 async function check(){if(checking||!registration)return;checking=true;try{
  // Network-only release check. Even if the manifest is unavailable, ask the browser
  // to check the service-worker script without HTTP cache.
  const latest=await remoteVersion();
  if(needsUpdate(current,latest)||latest===null||!validVersion(current)||!service.controller||!registration.waiting){await registration.update().catch(()=>{});}
  watch(registration.installing);offer();
 }finally{checking=false;}}
 void service.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;reg.addEventListener('updatefound',()=>watch(reg.installing));watch(reg.installing);offer();void check();
 }).catch(()=>{});
 window.addEventListener('pageshow',()=>void check());
 window.addEventListener('online',()=>void check());
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void check();});
}
