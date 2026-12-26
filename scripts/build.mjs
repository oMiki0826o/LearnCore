import {execFileSync} from 'node:child_process';
import {cpSync,rmSync} from 'node:fs';
rmSync('dist',{recursive:true,force:true});
execFileSync(process.platform==='win32'?'tsc.cmd':'tsc',['-p','tsconfig.json'],{stdio:'inherit',shell:process.platform==='win32'});
cpSync('public','dist',{recursive:true});
