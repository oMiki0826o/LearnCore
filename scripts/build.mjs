import {execFileSync} from 'node:child_process';
import {cpSync,rmSync,mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
rmSync('dist',{recursive:true,force:true});
execFileSync(process.platform==='win32'?'tsc.cmd':'tsc',['-p','tsconfig.json'],{stdio:'inherit',shell:process.platform==='win32'});
cpSync('public','dist',{recursive:true});
execFileSync(process.execPath,['scripts/compile-bank.mjs'],{stdio:'inherit'});
mkdirSync('dist/vendor',{recursive:true});
cpSync(require.resolve('mathjax-full/es5/tex-svg.js'),'dist/vendor/tex-svg.js');
// Copy browser distributions without CDN dependencies; preserve font and worker paths.
mkdirSync('dist/vendor/mathlive',{recursive:true});
for(const p of ['mathlive.min.js','fonts','LICENSE.txt']){const from=join('node_modules/mathlive',p);if(existsSync(from))cpSync(from,join('dist/vendor/mathlive',p),{recursive:true});}
mkdirSync('dist/vendor/pdfjs',{recursive:true});
for(const p of ['pdf.mjs','pdf.worker.mjs'])cpSync(join('node_modules/pdfjs-dist/legacy/build',p),join('dist/vendor/pdfjs',p));
for(const p of ['cmaps','standard_fonts','wasm','LICENSE']){const from=join('node_modules/pdfjs-dist',p);if(existsSync(from))cpSync(from,join('dist/vendor/pdfjs',p),{recursive:true});}
const walk=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
const assets=walk('dist').filter(p=>!p.endsWith('sw.js')).sort();
const h=createHash('sha256');for(const p of assets){h.update(p);h.update(readFileSync(p));}
const version='learncore-'+h.digest('hex').slice(0,16);
const urls=assets.map(p=>'./'+p.slice(5).replaceAll('\\','/'));
writeFileSync('dist/sw.js','const CACHE='+JSON.stringify(version)+';const ASSETS='+JSON.stringify(urls)+';\n'+readFileSync('scripts/sw-template.js','utf8'));
