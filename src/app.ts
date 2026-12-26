import {recordReview,planPractice,topicStats,type ReviewState} from './adaptive.js';
import {paperPanel} from './pdf.js';
import {RemoteProvider,filterQuestions,grade,sourceLabel,type Pack,type Question} from './core.js';
const root=document.querySelector<HTMLElement>('#app')!;
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
const button=(text:string,fn:()=>void,cls='')=>{const e=el('button',text,cls);e.type='button';e.onclick=fn;return e;};
const select=(label:string,options:[string,string][])=>{const s=el('select');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=el('option',t);o.value=v;s.append(o);}return s;};
const link=(text:string,url:string)=>{const a=el('a',text,'source-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
type MJ={startup?:{promise?:Promise<unknown>};typesetPromise?:(nodes:HTMLElement[])=>Promise<unknown>;typesetClear?:(nodes:HTMLElement[])=>void};
function mathJax(){return (window as unknown as {MathJax?:MJ}).MathJax;}
function typeset(node:HTMLElement){const run=()=>{if(node.isConnected)void mathJax()?.typesetPromise?.([node]).catch(()=>{});};const m=mathJax();if(m?.startup?.promise)void m.startup.promise.then(run).catch(()=>{});else if(m?.typesetPromise)run();else window.addEventListener('load',run,{once:true});}
function clear(){mathJax()?.typesetClear?.([root]);root.replaceChildren();}
const key='learncore:attempts:v1';
function stored<T>(k:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(k)??'null')??fallback;}catch{return fallback;}}
function save(k:string,v:unknown){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}
let attempts=stored<Record<string,boolean>>(key,{});if(typeof attempts!=='object'||Array.isArray(attempts))attempts={};
const reviewKey='learncore:review:v1';
let reviews=stored<ReviewState>(reviewKey,{});if(!reviews||typeof reviews!=='object'||Array.isArray(reviews))reviews={};
for(const [id,r] of Object.entries(reviews)){if(!r||![r.attempts,r.correct,r.streak,r.lastAt,r.dueAt].every(Number.isFinite)||r.attempts<1||r.correct<0||r.correct>r.attempts||r.streak<0||r.streak>r.correct)delete reviews[id];}
let pack:Pack,queue:Question[]=[];let pos=0;let onlyWrong=false;
const qkey=(q:Question)=>pack.id+':'+q.id+':'+q.revision;
const known=(q:Question)=>attempts[qkey(q)];
const themeKey='learncore:theme';
const preferred=()=>matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
let theme=stored<string>(themeKey,'system');if(!['light','dark','system'].includes(theme))theme='system';
function applyTheme(){const t=theme==='system'?preferred():theme;document.documentElement.dataset.theme=t;document.querySelector('meta[name=theme-color]')?.setAttribute('content',t==='dark'?'#000000':'#ffffff');}
applyTheme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
function header(title:string,sub:string){clear();window.scrollTo(0,0);const h=el('header');const top=el('div','','topbar');const mark=el('span','LearnCore','brand');const toggle=button(theme==='dark'||(theme==='system'&&preferred()==='dark')?'淺色':'深色',()=>{theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save(themeKey,theme);applyTheme();toggle.textContent=theme==='dark'?'淺色':'深色';},'theme-toggle');toggle.setAttribute('aria-label','切換黑白主題');top.append(mark,toggle);h.append(top,el('h1',title),el('p',sub,'muted'));root.append(h);}
function home(){root.classList.remove('practice-screen');header(onlyWrong?'錯題':'練習','學測題庫');const own=pack.questions.filter(q=>typeof known(q)==='boolean');const wrong=own.filter(q=>known(q)===false);const inline=pack.questions.filter(q=>q.contentMode==='inline').length;
 const stats=el('section','','stats');for(const [n,t] of [[own.length,'已作答'],[wrong.length,'待複習'],[inline,'可直接作答']] as const){const d=el('div');d.append(el('strong',String(n)),el('span',t));stats.append(d);}root.append(stats);
 const card=el('section','','card filters');card.append(el('h2','選擇題目'));
 const subject=select('科目',pack.subjects.map(s=>[s.id,s.name]));const topic=select('章節',[]),year=select('年份',[]),mode=select('題目形式',[['inline','可直接作答'],['pdf','需匯入原卷']]);
 const order=select('順序',[['exam','原始年份／題號'],['random','隨機順序'],['adaptive','適性練習（最多20題）']]);
 function setOptions(s:HTMLSelectElement,values:[string,string][]){s.replaceChildren();for(const [v,t] of values){const o=el('option',t);o.value=v;s.append(o);}}
 function refresh(){const s=pack.subjects.find(x=>x.id===subject.value);setOptions(topic,[['','全部章節'],...(s?.topics??[]).map(t=>[t.id,t.name] as [string,string])]);const ys=[...new Set(pack.questions.filter(q=>q.subject===subject.value&&q.source.year!==undefined).map(q=>q.source.year!))].sort((a,b)=>b-a);setOptions(year,[['','全部年份'],...ys.map(y=>[String(y),y+' 學年度'] as [string,string])]);}
 refresh();const count=el('p','','muted');
 const filtered=()=>filterQuestions(pack.questions,{subjects:[subject.value],topics:topic.value?[topic.value]:[],years:year.value?[Number(year.value)]:[]}).filter(q=>(!onlyWrong||known(q)===false)&&((q.contentMode??'inline')===mode.value));
 const candidates=()=>order.value==='adaptive'?planPractice(filtered(),reviews,qkey,Date.now(),20):filtered();
 const start=button('開始練習',()=>{queue=candidates().slice();if(order.value==='adaptive'){/* preserve review priority */}else if(order.value==='random')for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}else queue.sort((a,b)=>(a.source.year??0)-(b.source.year??0)||Number(a.source.number)-Number(b.source.number));pos=0;practice();},'primary');
 const update=()=>{const n=candidates().length;count.textContent=order.value==='adaptive'?'本次安排 '+n+' 題（到期複習優先）':'符合 '+n+' 題';start.disabled=!n;};subject.onchange=()=>{refresh();update();};topic.onchange=year.onchange=mode.onchange=order.onchange=update;
 const adaptiveButton=button('今日適性練習',()=>{order.value='adaptive';update();if(!start.disabled)start.click();},'wide');const nav=el('nav','','home-nav');const all=button('全部題庫',()=>{onlyWrong=false;home();});const wrongTab=button('錯題 ('+wrong.length+')',()=>{onlyWrong=true;home();});all.setAttribute('aria-pressed',String(!onlyWrong));wrongTab.setAttribute('aria-pressed',String(onlyWrong));nav.append(all,wrongTab);root.insertBefore(nav,stats);const fields=el('div','','filter-list');for(const [label,field] of [['科目',subject],['章節',topic],['年份',year],['題目形式',mode],['順序',order]] as const){const row=el('label','','filter-row');row.append(el('span',label),field);fields.append(row);}const actions=el('div','','home-actions');actions.append(count,start,adaptiveButton);card.append(fields,actions);root.append(card);const info=el('details','','bank-info');info.append(el('summary','題庫資訊'),el('p','版本 '+pack.version+' · '+inline+' 題文字重述 / '+(pack.questions.length-inline)+' 題原卷圖文。','muted'),el('p','預設僅顯示完整題幹與選項。尚未轉錄的題目另列於「需匯入原卷」，不混入一般練習。','muted'));root.append(info);const summary=el('section','','card chapter-summary');summary.append(el('h2','按章節練習'));const statsByTopic=topicStats(pack.questions,reviews,qkey,Date.now());for(const s of pack.subjects){for(const t of s.topics){const v=statsByTopic[t.id];if(!v)continue;const n=pack.questions.filter(q=>q.subject===s.id&&q.topics.includes(t.id)&&(q.contentMode??'inline')==='inline').length;const row=button('',()=>{subject.value=s.id;refresh();topic.value=t.id;mode.value='inline';update();if(!start.disabled)start.click();},'chapter-row');row.disabled=n===0;row.append(el('span',t.name),el('span',n+' 題 · '+(v.accuracy===null?'—':Math.round(v.accuracy*100)+'%')+' ›','muted'));summary.append(row);}}root.append(summary);update();
}
type MathField=HTMLElement&{value:string;insert:(s:string,options?:Record<string,unknown>)=>boolean;executeCommand:(s:string)=>boolean;readOnly:boolean};
const keys:[string,string][]=[['√','\\sqrt{#?}'],['分數','\\frac{#?}{#?}'],['平方','^{2}'],['次方','^{#?}'],['π','\\pi'],['−','-'],['×','\\times'],['÷','\\div'],['log','\\log_{#?}#?'],['sin','\\sin\\left(#?\\right)'],['cos','\\cos\\left(#?\\right)'],['tan','\\tan\\left(#?\\right)'],['向量','\\vec{#?}'],['矩陣','\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}'],['排列','P_{#?}^{#?}'],['組合','\\binom{#?}{#?}']];
function mathInput(label:string){const wrap=el('div','','math-input');const input=document.createElement('math-field') as MathField;input.setAttribute('aria-label',label);input.setAttribute('math-virtual-keyboard-policy','manual');input.setAttribute('smart-fence','');const kb=el('div','','keyboard');
 for(const [label,token] of keys){const k=button(label,()=>{input.focus();input.insert(token,{selectionMode:'placeholder'});});k.onpointerdown=e=>e.preventDefault();kb.append(k);}
 for(const [label,cmd] of [['←','moveToPreviousChar'],['→','moveToNextChar'],['退格','deleteBackward'],['復原','undo']]){const k=button(label,()=>{input.focus();input.executeCommand(cmd);});k.onpointerdown=e=>e.preventDefault();kb.append(k);}
 const nums=el('div','','keyboard numeric');for(const v of ['7','8','9','+','4','5','6','-','1','2','3','=','0','.','(',')','x','y','a','b']){const k=button(v,()=>{input.focus();input.insert(v);});k.onpointerdown=e=>e.preventDefault();nums.append(k);}
 wrap.append(input,kb,nums);return {wrap,input};}
function scratch(q:Question){const box=el('section','','scratch');box.hidden=true;const canvas=el('canvas');canvas.width=800;canvas.height=460;canvas.setAttribute('aria-label','手寫草稿');const ctx=canvas.getContext('2d')!;const id='learncore:sketch:'+qkey(q);const fid='learncore:formulas:'+qkey(q);
 const prior=stored<string>(id,'');if(typeof prior==='string'&&prior.startsWith('data:image/png;base64,')){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0);img.src=prior;}
 const history:ImageData[]=[];let active:number|null=null,erase=false;const remember=()=>{if(history.length>=8)history.shift();history.push(ctx.getImageData(0,0,canvas.width,canvas.height));};const persist=()=>{save(id,canvas.toDataURL('image/png'));};
 const point=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height] as const;};
 canvas.onpointerdown=e=>{if(active!==null)return;remember();active=e.pointerId;canvas.setPointerCapture(e.pointerId);ctx.globalCompositeOperation=erase?'destination-out':'source-over';ctx.strokeStyle='#000000';ctx.lineWidth=erase?24:4;ctx.lineCap='round';const [x,y]=point(e);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.1,y);ctx.stroke();};
 canvas.onpointermove=e=>{if(active===e.pointerId){ctx.lineTo(...point(e));ctx.stroke();}};const end=(e:PointerEvent)=>{if(active===e.pointerId){active=null;persist();}};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
 const toolbar=el('div','','row');toolbar.append(button('筆',()=>erase=false),button('橡皮擦',()=>erase=true),button('復原',()=>{const last=history.pop();if(last){ctx.putImageData(last,0,0);persist();}}),button('清除',()=>{remember();ctx.clearRect(0,0,canvas.width,canvas.height);persist();}));
 const {wrap,input}=mathInput('草稿公式');const formulas=el('div','','formula-notes');let items=stored<string[]>(fid,[]);if(!Array.isArray(items))items=[];const renderNotes=()=>{mathJax()?.typesetClear?.([formulas]);formulas.replaceChildren();items.forEach((v,i)=>{const row=el('div','','row');row.append(el('span','$'+String(v).replace(/\$/g,'')+'$'),button('移除',()=>{items.splice(i,1);save(fid,items);renderNotes();}));formulas.append(row);});typeset(formulas);};renderNotes();
 box.append(el('h2','手寫草稿'),toolbar,canvas,el('p','公式筆記（不影響正式作答）','muted'),wrap,button('加入公式筆記',()=>{const v=input.value.trim();if(v){items.push(v.slice(0,250));save(fid,items);input.value='';input.dispatchEvent(new Event('input'));renderNotes();}}),formulas);
 return box;
}
function practice(){
 const q=queue[pos];if(!q){onlyWrong=false;home();return;}
 clear();window.scrollTo(0,0);root.classList.add('practice-screen');
 const h=el('header','','practice-header'),nav=el('div','','practice-nav');
 const back=button('×',home,'back-button');back.setAttribute('aria-label','返回題庫');
 const subject=pack.subjects.find(s=>s.id===q.subject);
 const topic=subject?.topics.find(t=>t.id===q.topics[0])?.name??subject?.name??q.subject;
 const title=el('div','','practice-title');title.append(el('strong',topic),el('span',subject?.name??q.subject,'muted'));
 nav.append(back,title,el('span',(pos+1)+' / '+queue.length,'session-count'));h.append(nav);
 const bar=el('progress');bar.max=queue.length;bar.value=pos+1;bar.setAttribute('aria-label','練習進度');h.append(bar);root.append(h);
 const card=el('section','','question-sheet');
 const source=el('div','','question-meta');source.append(el('p',sourceLabel(q),'source'));const r=q.response;
 source.append(el('span',r.type==='single'?'單選題':r.type==='multiple'?'多選題':r.type==='manual'?'非選擇題':'選填題','type-label'));card.append(source);
 if(q.contentMode!=='pdf')card.append(el('h1',q.content,'question'));
 let available=q.contentMode!=='pdf',submitted=false;
 const original=el('details','','source-details');original.append(el('summary',q.contentMode==='pdf'?'原始試卷':'查看原卷'));
 if(q.source.url)original.append(link('大考中心原卷',q.source.url+(q.source.page?'#page='+String(q.source.page+1):'')));
 if(q.source.regions?.length){const panel=paperPanel(q);original.append(panel);if(q.contentMode==='pdf'){original.open=true;panel.addEventListener('paper-state',e=>{available=(e as CustomEvent<boolean>).detail;controls.hidden=!available;update();});}}
 if(q.source.url)card.append(original);
 const board=scratch(q),scratchToggle=button('草稿',()=>{board.hidden=!board.hidden;scratchToggle.setAttribute('aria-expanded',String(!board.hidden));},'scratch-toggle');scratchToggle.setAttribute('aria-expanded','false');scratchToggle.setAttribute('aria-label','手寫草稿 / 公式');
 const toolbar=el('div','','question-tools');toolbar.append(scratchToggle);card.append(toolbar,board);
 const controls=el('div','','answer-controls');controls.hidden=!available;let chosen:string[]=[];let getAnswer:()=>string|string[]=()=>chosen;let ready=()=>chosen.length>0;const result=el('section','','result');
 const letters=(id:string)=>String.fromCharCode(64+Number(id));
 const choiceButtons:HTMLButtonElement[]=[];
 if(r.type==='single'||r.type==='multiple'){
  controls.append(el('p',r.type==='multiple'?'選擇所有正確選項':'選擇一個答案','answer-caption muted'));
  const choices=el('div','','choices'+(q.contentMode==='pdf'?' source-choices':''));
  for(const o of r.options){const b=button('',()=>{if(submitted)return;chosen=r.type==='single'?[o.id]:chosen.includes(o.id)?chosen.filter(x=>x!==o.id):[...chosen,o.id];for(const item of choiceButtons)item.setAttribute('aria-pressed',String(chosen.includes(item.dataset.id!)));update();},'choice');
   const mark=el('span',letters(o.id),'choice-mark');mark.setAttribute('aria-hidden','true');b.append(mark);
   if(q.contentMode!=='pdf')b.append(el('span',o.text,'choice-content'));else b.append(el('span','('+o.id+')','choice-content'));
   b.setAttribute('aria-label',q.contentMode==='pdf'?'原卷選項 '+o.id:'('+o.id+') '+o.text);b.dataset.id=o.id;b.setAttribute('aria-pressed','false');choices.append(b);choiceButtons.push(b);
  }
  controls.append(choices);
 }else if(r.type==='slots'){
  controls.append(el('p','依題目格式逐格填寫數字或負號。','answer-caption muted'));const grid=el('div','','slots');
  const inputs=r.answer.map((_,i)=>{const d=el('label',q.source.number+'-'+(i+1));const field=el('input');field.maxLength=1;field.inputMode='text';field.autocomplete='off';field.setAttribute('aria-label','答題格 '+(i+1));field.oninput=()=>{field.value=field.value.replace(/[^0-9−-]/g,'').slice(0,1);if(field.value)inputs[i+1]?.focus();update();};d.append(field);grid.append(d);return field;});
  const keyboard=el('div','','slot-keyboard');let active=0;inputs.forEach((x,i)=>x.onfocus=()=>{active=i;});for(const k of ['7','8','9','4','5','6','1','2','3','−','0','⌫']){const b=button(k,()=>{if(k==='⌫'){if(!inputs[active].value&&active>0)active--;inputs[active].value='';inputs[active].focus();}else{inputs[active].value=k;inputs[active].focus();if(active<inputs.length-1)inputs[++active].focus();}update();});b.onpointerdown=e=>e.preventDefault();keyboard.append(b);}
  controls.append(grid,keyboard);getAnswer=()=>inputs.map(x=>x.value);ready=()=>inputs.every(x=>/^[-−0-9]$/.test(x.value));
 }else if(r.type==='manual'){controls.append(el('p','寫出解題過程，再自行評閱。','muted'));const input=el('textarea');input.setAttribute('aria-label','解題過程');input.rows=5;const sk='learncore:written:'+qkey(q);input.value=stored<string>(sk,'');input.oninput=()=>save(sk,input.value);controls.append(input);ready=()=>true;
 }else{const {wrap,input}=mathInput('答案');controls.append(wrap);getAnswer=()=>input.value;ready=()=>!!input.value.trim();input.addEventListener('input',()=>update());controls.addEventListener('click',()=>update());}
 card.append(controls,result);root.append(card);
 const next=()=>{pos++;practice();};const setResult=(ok:boolean)=>{attempts[qkey(q)]=ok;save(key,attempts);reviews[qkey(q)]=recordReview(reviews[qkey(q)],ok,Date.now());save(reviewKey,reviews);};
 const actions=el('footer','','actions practice-footer');const skip=button('跳過',()=>{if(!available){next();return;}reveal(true);},'skip-button');const confirm=button(r.type==='manual'?'查看評分原則':'確認答案',()=>{if(available&&ready())reveal(false);},'primary');actions.append(skip,confirm);root.append(actions);
 function update(){confirm.disabled=submitted||!available||!ready();}
 function reveal(skipped:boolean){if(submitted)return;submitted=true;update();controls.querySelectorAll('math-field').forEach(x=>(x as MathField).readOnly=true);controls.querySelectorAll('button,input,textarea').forEach(x=>(x as HTMLButtonElement|HTMLInputElement|HTMLTextAreaElement).disabled=true);
  const ok=!skipped&&r.type!=='manual'&&grade(q,getAnswer());
  if(r.type==='manual'&&!skipped){result.append(el('h2','自行評閱'));if(q.source.rubricUrl)result.append(link('官方評分原則',q.source.rubricUrl));const row=el('div','','row');row.append(button('已掌握',()=>{setResult(true);next();}),button('需要複習',()=>{setResult(false);next();}));result.append(row);actions.replaceChildren(button('下一題',next,'primary'));}
  else{
   if(!skipped)setResult(ok);
   result.append(el('h2',skipped?'已跳過':ok?'答對了':'答錯了',skipped?'':ok?'correct':'incorrect'));
   if(r.type==='single'||r.type==='multiple'){for(const b of choiceButtons){const id=b.dataset.id!;if(r.answer.includes(id))b.dataset.evaluation='correct';else if(chosen.includes(id))b.dataset.evaluation='incorrect';}const list=(ids:string[])=>ids.map(id=>letters(id)+' · '+(q.contentMode==='pdf'?'原卷 ('+id+')':r.options.find(o=>o.id===id)?.text??id)).join('\n');if(!skipped)result.append(el('p','你的答案','muted'),el('p',list(chosen),'answer-value'));result.append(el('p','正確答案','muted'),el('p',list(r.answer),'answer-value'));}
   else if(r.type!=='manual'){const ans=Array.isArray(r.answer)?r.answer.join(' / '):String(r.answer);result.append(el('p','正確答案','muted'),el('p',ans,'answer-value'));}
   if(q.source.answerUrl)result.append(link('官方答案',q.source.answerUrl));actions.replaceChildren(button('下一題 →',next,'primary'));actions.firstElementChild?.setAttribute('aria-label','下一題');
  }
  result.append(el('h3','解析'),el('p',q.solution));if(q.solutionStatus==='draft')result.append(el('p','解析尚待複核','muted'));typeset(result);result.scrollIntoView({block:'start',behavior:'smooth'});
 }
 update();typeset(card);
}
const url=new URLSearchParams(location.search).get('pack');new RemoteProvider(url||'./packs/gsat-math-a.json').load().then(p=>{pack=p;const now=Date.now();for(const q of pack.questions){const id=qkey(q);if(!reviews[id]&&typeof attempts[id]==='boolean'){reviews[id]={...recordReview(undefined,attempts[id],now),dueAt:now};}}save(reviewKey,reviews);home();}).catch(e=>{header('無法載入題庫','請檢查題庫網址或連線');root.append(el('p',String(e.message)),button('重試',()=>location.reload()));});
if('serviceWorker' in navigator)window.addEventListener('load',()=>{void navigator.serviceWorker.register('./sw.js').catch(()=>{});});
