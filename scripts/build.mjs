import {solutionRecord,answerProof} from './solution-record.mjs';
import {zipSync,strToU8} from 'fflate';
import {execFileSync} from 'node:child_process';
import {cpSync,rmSync,mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
rmSync('dist',{recursive:true,force:true});
execFileSync(process.platform==='win32'?'tsc.cmd':'tsc',['-p','tsconfig.json'],{stdio:'inherit',shell:process.platform==='win32'});
cpSync('public','dist',{recursive:true});
execFileSync(process.execPath,['scripts/icons.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/compile-bank.mjs'],{stdio:'inherit'});
mkdirSync('dist/vendor',{recursive:true});
cpSync('node_modules/fflate/esm/browser.js','dist/vendor/fflate.js');
cpSync('node_modules/fflate/LICENSE','dist/vendor/fflate-LICENSE.txt');
const sample=JSON.parse(readFileSync('public/packs/import-example.json','utf8'));const {questions,...manifest}=sample;const {content,solution,...meta}=questions[0];
writeFileSync('dist/packs/import-example.zip',zipSync({'manifest.json':strToU8(JSON.stringify(manifest,null,2)),'questions/example-01.md':strToU8('---\n'+JSON.stringify(meta,null,2)+'\n---\n# 題目\n\n'+content+'\n\n# 解析\n\n'+solution+'\n')}));
cpSync(require.resolve('mathjax-full/es5/tex-svg.js'),'dist/vendor/tex-svg.js');
// Copy browser distributions without CDN dependencies; preserve font and worker paths.
mkdirSync('dist/vendor/mathlive',{recursive:true});
for(const p of ['mathlive.min.js','fonts','LICENSE.txt']){const from=join('node_modules/mathlive',p);if(existsSync(from))cpSync(from,join('dist/vendor/mathlive',p),{recursive:true});}
mkdirSync('dist/vendor/pdfjs',{recursive:true});
for(const p of ['pdf.mjs','pdf.worker.mjs'])cpSync(join('node_modules/pdfjs-dist/legacy/build',p),join('dist/vendor/pdfjs',p));
for(const p of ['cmaps','standard_fonts','wasm','LICENSE']){const from=join('node_modules/pdfjs-dist',p);if(existsSync(from))cpSync(from,join('dist/vendor/pdfjs',p),{recursive:true});}
const walk=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
// Navigation needs identity and scope, never the question or solution text.
const registry=JSON.parse(readFileSync('dist/packs/registry.json','utf8'));
const audit=JSON.parse(readFileSync('docs/answer-audit.json','utf8'));
const proof={};
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const {compactIndex,expandIndex}=await import('../dist/src/pack-index.js');
const summaries=registry.map(entry=>{
  const bytes=readFileSync('dist/packs/'+entry.file);
  const pack=JSON.parse(bytes);
  proof[pack.id]=answerProof(pack,sha256(bytes),audit);
  let checked=0;
  const dir='dist/packs/content/'+entry.id;
  mkdirSync(dir,{recursive:true});
  const files=[];
  function describe(path){
    const bytes=readFileSync(path);
    files.push({path:'./'+path.slice(5).replaceAll('\\','/'),size:bytes.length,
      integrity:'sha256-'+createHash('sha256').update(bytes).digest('base64')});
  }
  function write(name,value){
    const path=dir+'/'+name+'.json';
    writeFileSync(path,JSON.stringify(value));
    describe(path);
  }
  for(const {solution,...q} of pack.questions){
    write('question-'+q.id,{id:pack.id,version:pack.version,question:q});
    const record=solutionRecord(pack,{...q,solution},proof,sha256(solution));
    if(record.answerVerified) checked++;
    write('solution-'+q.id,record);
  }
  const images='dist/packs/assets/'+entry.id;
  if(existsSync(images))for(const path of walk(images).sort())describe(path);
  writeFileSync(dir+'/manifest.json',JSON.stringify({id:entry.id,version:entry.version,files}));
  const summary={...entry,checked,answerProof:proof[pack.id],bytes:files.reduce((n,f)=>n+f.size,0),
    ...compactIndex(pack.questions)};
  expandIndex(summary);
  return summary;
});
writeFileSync('dist/packs/index.json',JSON.stringify(summaries));
mkdirSync('dist/announcements',{recursive:true});
const news=[];
for(const file of readdirSync('database/announcements').filter(n=>n.endsWith('.md')).sort()){
  const source=readFileSync('database/announcements/'+file,'utf8').replaceAll('\r','');
  const [,front,body]=source.match(/^---\n(.+?)\n---\n([\s\S]+)$/)??[];
  if(!front)throw Error('Invalid announcement: '+file);
  const meta=JSON.parse(front);
  if(!meta.id||!meta.title||!meta.date||news.some(item=>item.id===meta.id))throw Error(file);
  news.push({...meta,file,hash:createHash('sha256').update(source).digest('hex')});
  writeFileSync('dist/announcements/'+file,body);
}
news.sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||b.date.localeCompare(a.date));
writeFileSync('dist/announcements/index.json',JSON.stringify(news));
const assets=walk('dist').filter(p=>!p.endsWith('sw.js')&&!p.endsWith('version.json')).sort();
const template=solutionRecord.toString()+'\nconst PROOF='+JSON.stringify(proof)+';\n'+readFileSync('scripts/sw-template.js','utf8');
const h=createHash('sha256');h.update(template);for(const p of assets){h.update(p);h.update(readFileSync(p));}
let commit='local';
try {commit=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();} catch {}
h.update(commit);
const version='learncore-'+h.digest('hex').slice(0,16);
const html=readFileSync('dist/index.html','utf8').replace('</head>','<meta name="learncore-commit" content="'+commit+'"></head>');
writeFileSync('dist/index.html',html.replace('</head>','<meta name="learncore-version" content="'+version+'"></head>'));
writeFileSync('dist/version.json',JSON.stringify({version})+'\n');
const urls=assets.map(p=>'./'+p.slice(5).replaceAll('\\','/'));
const sizes=assets.map(p=>readFileSync(p).length);
const integrity=Object.fromEntries(assets.map((p,i)=>[urls[i],'sha256-'+createHash('sha256').update(readFileSync(p)).digest('base64')]));
writeFileSync('dist/sw.js','const CACHE='+JSON.stringify(version)+';const ASSETS='+JSON.stringify(urls)+';const SIZES='+JSON.stringify(sizes)+';const INTEGRITY='+JSON.stringify(integrity)+';\n'+template);
