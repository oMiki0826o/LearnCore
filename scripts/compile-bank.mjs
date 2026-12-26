import {readdirSync,readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
export function readOverride(path){
 if(path.endsWith('.json'))return read(path);
 const raw=readFileSync(path,'utf8').replace(/\r\n/g,'\n');
 const m=raw.match(/^---\n([\s\S]*?)\n---\n# 題目\n([\s\S]*?)\n# 解析\n([\s\S]*)$/);
 if(!m)throw Error('Invalid Markdown sections: '+path);
 const meta=JSON.parse(m[1]);
 if(!m[2].trim()||!m[3].trim())throw Error('Empty content/solution: '+path);
 return {...meta,content:m[2].trim(),solution:m[3].trim()};
}
export function compileBank(root){
 const manifest=read(join(root,'manifest.json'));
 const questions=[];const ids=new Set();
 const topicIds=new Set(manifest.subjects.flatMap(s=>s.topics.map(t=>t.id)));
 for(const year of manifest.years){
  const dir=join(root,'exams',String(year));const e=read(join(dir,'exam.json'));
  if(e.year!==year||e.subject!==manifest.subjects[0].id||e.keys.length!==20||e.keys.some((k,i)=>k.number!==String(i+1)))throw Error('Invalid exam: '+year);
  for(const key of ['questionUrl','answerUrl','rubricUrl'])if(!e[key].startsWith('https://www.ceec.edu.tw/'))throw Error('Invalid CEEC source: '+key);
  const overrides=new Map();const qdir=join(dir,'questions');
  if(existsSync(qdir))for(const name of readdirSync(qdir).sort()){
   if(!/\.(md|json)$/.test(name))continue;
   const o=readOverride(join(qdir,name));
   if(!/^(?:[1-9]|1[0-9]|20)$/.test(o.number)||overrides.has(o.number)||!Array.isArray(o.topics)||!o.topics.length||o.topics.some(t=>!topicIds.has(t))||!o.content?.trim()||!o.solution?.trim()||!Number.isInteger(o.revision)||o.revision<1)throw Error('Invalid override: '+name);
   overrides.set(o.number,o);
  }
  for(const k of e.keys){
   const n=Number(k.number);const expected=n<=6||n===18?'single':n<=12?'multiple':n<=17?'slots':'manual';
   if(k.type!==expected)throw Error('Wrong response type: '+year+'/'+n);
   const a=k.answer;
   if(expected==='single'||expected==='multiple'){
    if(!Array.isArray(a)||!a.length||a.some(x=>!/^[1-5]$/.test(x))||new Set(a).size!==a.length||(expected==='single'&&a.length!==1))throw Error('Invalid choice key');
   }else if(expected==='slots'&&(!Array.isArray(a)||!a.length||a.some(x=>!/^[-0-9]$/.test(x))))throw Error('Invalid slot key');
   const o=overrides.get(k.number);
   if(!o)throw Error('Missing individual question record: '+year+'/'+n);
   const regions=o.sourceRegions;const groups=o.groupRegions??[];
   const valid=r=>r&&Number.isInteger(r.page)&&r.page>=1&&r.page<=7&&[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=1.000001&&r.y+r.height<=1.000001;
   if(!['inline','pdf'].includes(o.contentMode)||!o.title||!Array.isArray(regions)||!regions.length||!regions.every(valid)||!Array.isArray(groups)||!groups.every(valid)||(n>=18&&!groups.length)||o.topics.includes('unclassified'))throw Error('Invalid source region or classification: '+year+'/'+n);
   const id=manifest.id+'-'+year+'-q'+String(n).padStart(2,'0');
   if(ids.has(id))throw Error('Duplicate ID: '+id);ids.add(id);
   let response;
   if(expected==='single'||expected==='multiple'){
    const options=o?.options??Array.from({length:5},(_,i)=>({id:String(i+1),text:'選項 '+(i+1)}));
    if(options.length!==5||options.some((x,i)=>x.id!==String(i+1)||typeof x.text!=='string'||!x.text.trim()))throw Error('Invalid options: '+id);
    response={type:expected,options,answer:a};
   }else if(expected==='slots'){const slots=[...String(k.format??'').matchAll(/\[(\d+)\]/g)];if(slots.length!==a.length||slots.some((m,i)=>Number(m[1])!==i+1))throw Error('Missing or invalid slot format: '+id);response={type:'slots',answer:a,format:k.format};};
   else response={type:'manual'};
   questions.push({id,revision:o?.revision??1,subject:e.subject,topics:o?.topics??['unclassified'],source:{kind:'official',family:'gsat',examId:'gsat-math-a-'+year,examQuestionCount:e.keys.length,exam:e.exam,year,number:k.number,url:e.questionUrl,answerUrl:e.answerUrl,rubricUrl:e.rubricUrl,...(o?.page?{page:o.page}:{}),...(k.group?{groupId:year+'-'+k.group}:{}),regions, ...(groups.length?{groupRegions:groups}:{})},contentMode:o.contentMode,...(o.figure?{figure:o.figure}:{}),title:o.title,solutionStatus:o.solutionStatus??'draft',...(o.transcription?{transcription:o.transcription}:{}),content:o?.content??('請開啟原始試卷，閱讀第 '+n+' 題'+(k.group?'及共用題幹':'')+'後作答。'),response,solution:o?.solution??(expected==='manual'?'請對照大考中心非選擇題評分原則自行評閱。':'本題尚未整理獨立解析，請核對大考中心公告答案。')});
  }
 }
 return {...manifest,questions};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const out=process.argv[2]??'dist/packs/gsat-math-a.json';mkdirSync(dirname(out),{recursive:true});
 const pack=compileBank('database/packs/gsat-math-a');
 writeFileSync(out,JSON.stringify(pack,null,2)+'\n');
 console.log('Compiled '+pack.questions.length+' questions; '+pack.questions.filter(q=>q.contentMode==='inline').length+' inline.');
}
