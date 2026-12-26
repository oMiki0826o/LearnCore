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
const assets=walk('dist').filter(p=>!p.endsWith('sw.js')&&!p.endsWith('version.json')).sort();
const template=readFileSync('scripts/sw-template.js','utf8');
const h=createHash('sha256');h.update(template);for(const p of assets){h.update(p);h.update(readFileSync(p));}
const version='learncore-'+h.digest('hex').slice(0,16);
const html=readFileSync('dist/index.html','utf8');
writeFileSync('dist/index.html',html.replace('</head>','<meta name="learncore-version" content="'+version+'"></head>'));
writeFileSync('dist/version.json',JSON.stringify({version})+'\n');
const urls=assets.map(p=>'./'+p.slice(5).replaceAll('\\','/'));
const integrity=Object.fromEntries(assets.map((p,i)=>[urls[i],'sha256-'+createHash('sha256').update(readFileSync(p)).digest('base64')]));
writeFileSync('dist/sw.js','const CACHE='+JSON.stringify(version)+';const ASSETS='+JSON.stringify(urls)+';const INTEGRITY='+JSON.stringify(integrity)+';\n'+template);
