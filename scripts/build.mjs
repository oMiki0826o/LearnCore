import {execFileSync} from 'node:child_process';
import {cpSync,rmSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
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
const walk=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
const assets=walk('dist').filter(p=>!p.endsWith('sw.js')).sort();
const h=createHash('sha256');for(const p of assets){h.update(p);h.update(readFileSync(p));}
const version='learncore-'+h.digest('hex').slice(0,16);
const urls=assets.map(p=>'./'+p.slice(5).replaceAll('\\','/'));
writeFileSync('dist/sw.js','const CACHE='+JSON.stringify(version)+';const ASSETS='+JSON.stringify(urls)+';\n'+readFileSync('scripts/sw-template.js','utf8'));
