import {readResource} from './resource.js';
import {reading} from './reading.js';
type Announcement={id:string;title:string;date:string;type:string;file:string;hash:string};
export function announcements(){
  const news=document.createElement('details');
  news.className='info-row';
  const label=document.createElement('summary');
  label.textContent='公告';
  const list=document.createElement('div');
  news.append(label,list);
  async function load(){
    list.textContent='讀取公告中…';
    try{
      const entries:Announcement[]=JSON.parse(await readResource('./announcements/index.json'));
      const unread=new Set(entries.filter(e=>{
        try{return localStorage.getItem('learncore:news:'+e.id)!==e.hash;}catch{return true;}
      }).map(e=>e.id));
      const mark=()=>{
        label.classList.toggle('unread',unread.size>0);
        label.setAttribute('aria-label',unread.size?'公告，'+unread.size+' 則未讀':'公告');
      };
      mark();
      list.textContent=entries.length?'':'目前沒有公告';
      for(const entry of entries){
        const item=document.createElement('details');
        item.className='tree-row';
        const title=document.createElement('summary');
        title.classList.toggle('unread',unread.has(entry.id));
        title.textContent=entry.date+' · '+entry.title;
        const body=document.createElement('div');
        item.append(title,body);
        let loaded=false;
        item.ontoggle=async()=>{
          if(!item.open||loaded)return;
          loaded=true;
          body.textContent='載入中…';
          try{
            body.replaceChildren(reading(await readResource('./announcements/'+entry.file)));
            try{localStorage.setItem('learncore:news:'+entry.id,entry.hash);}catch{}
            unread.delete(entry.id);
            title.classList.remove('unread');
            mark();
          }catch{loaded=false;body.textContent='公告尚未下載，請連線後重新展開。';}
        };
        list.append(item);
      }
    }catch{
      const retry=document.createElement('button');
      retry.textContent='無法讀取公告，重試';
      retry.onclick=load;
      list.replaceChildren(retry);
    }
  }
  void load();
  return news;
}
