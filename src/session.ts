import {examFamily,examKey,type ExamFamily} from './catalog.js';
import {planPractice,type ReviewState} from './adaptive.js';
import type {Question,Subject} from './core.js';
export type Mode='exam'|'mixed'|'adaptive'|'wrong'|'timed'|'streak';
export type Scope={subject:string;subjects?:readonly string[];family?:ExamFamily;examKey?:string;complete?:boolean;topics?:string[];year?:number;paper?:boolean;readyPapers?:readonly string[]};
export type SessionOptions={mode:Mode;scope:Scope;count:number;now:number;random?:()=>number};
export const questionKey=(q:Question)=>q.id+':'+q.revision;
export function scoped(questions:Question[],scope:Scope):Question[]{return [...new Map(questions.filter(q=>(scope.subjects?.length?scope.subjects.includes(q.subject):q.subject===scope.subject)&&(!scope.family||examFamily(q.source)===scope.family)&&(!scope.examKey||examKey(q.source)===scope.examKey)&&(!scope.year||q.source.year===scope.year)&&(!scope.topics?.length||q.topics.some(t=>scope.topics!.includes(t)))).map(q=>[questionKey(q),q])).values()];}
export function eligible(questions:Question[],scope:Scope):Question[]{return scoped(questions,scope).filter(q=>scope.paper?q.contentMode==='pdf':(q.contentMode??'inline')==='inline'||(q.contentMode==='pdf'&&!!q.source.url&&!!scope.readyPapers?.includes(q.source.url)));}
export function scopeCounts(questions:Question[],scope:Scope){return {total:scoped(questions,scope).length,available:eligible(questions,scope).length};}
export function completePaper(questions:Question[],scope:Scope):boolean{if(!scope.examKey)return false;const all=scoped(questions,scope),ready=eligible(questions,scope);const expected=all[0]?.source.examQuestionCount;return Number.isInteger(expected)&&expected===all.length&&all.length===ready.length&&all.every(q=>q.source.examQuestionCount===expected)&&new Set(all.map(q=>q.source.number)).size===all.length;}
export function buildSession(questions:Question[],attempts:Record<string,boolean>,reviews:ReviewState,opts:SessionOptions):Question[]{
 const limit=Number.isFinite(opts.count)?Math.max(0,Math.min(500,Math.floor(opts.count))):20;
 let qs=eligible(questions,opts.scope);
 if(opts.scope.complete&&(!completePaper(questions,opts.scope)||qs.length>limit||opts.mode!=='exam'))return [];
 if(opts.mode==='wrong')qs=qs.filter(q=>attempts[questionKey(q)]===false);
 if(opts.mode==='adaptive')return planPractice(qs,reviews,questionKey,opts.now,limit);
 if(opts.mode==='exam')return qs.sort((a,b)=>(a.source.year??0)-(b.source.year??0)||a.source.number.localeCompare(b.source.number,undefined,{numeric:true})).slice(0,limit);
 // Group records remain adjacent when randomizing; never reorder within a shared passage.
 const groups=new Map<string,Question[]>();for(const q of qs){const k=q.source.groupId?'group:'+examKey(q.source)+':'+q.source.groupId:'q:'+questionKey(q);const a=groups.get(k)??[];a.push(q);groups.set(k,a);}
 const blocks=[...groups.values()];const rng=opts.random??Math.random;
 for(let i=blocks.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))));[blocks[i],blocks[j]]=[blocks[j],blocks[i]];}
 const out:Question[]=[];for(const block of blocks){if(out.length+block.length<=limit)out.push(...block.sort((a,b)=>a.source.number.localeCompare(b.source.number,undefined,{numeric:true})));}return out;
}
export function summary(results:(boolean|null)[]){return {correct:results.filter(x=>x===true).length,wrong:results.filter(x=>x===false).length,skipped:results.filter(x=>x===null).length,total:results.length};}
export type TopicGroup={id:string;name:string;symbol:string;topics:string[]};
const mathGroups:TopicGroup[]=[
 {id:'algebra',name:'數與代數',symbol:'ƒ',topics:['numbers','polynomial','exponents','sequence','equations','inequality']},
 {id:'geometry',name:'幾何與三角函數',symbol:'△',topics:['line-circle','trig','plane-vector','space-vector','space-geometry']},
 {id:'data',name:'機率與統計',symbol:'⊞',topics:['combinatorics','probability','statistics']},
 {id:'matrix',name:'矩陣與線性變換',symbol:'▦',topics:['matrix']}];
export function topicGroups(subject:Subject):TopicGroup[]{
 const available=new Set(subject.topics.map(t=>t.id));const result=subject.id.startsWith('math-')?mathGroups.map(g=>({...g,topics:g.topics.filter(t=>available.delete(t))})).filter(g=>g.topics.length):[];
 const discipline=subject.id==='science'?[['physics','物理'],['chemistry','化學'],['biology','生物'],['earth-science','地球科學']]:subject.id==='social'?[['history','歷史'],['geography','地理'],['civics','公民與社會']]:[];
 for(const [id,name] of discipline){const topics=[...available].filter(t=>t===id||t.startsWith(id+'-'));if(topics.length){topics.forEach(t=>available.delete(t));result.push({id,name,symbol:id,topics});}}
 if(available.size)result.push({id:'other',name:subject.id==='math-a'?'其他章節':'所有章節',symbol:'≡',topics:[...available]});return result;
}
