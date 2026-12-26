import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileBank} from '../scripts/compile-bank.mjs';
import {parsePack} from '../dist/src/core.js';
const bank=compileBank('database/packs/gsat-math-a');
test('all 25 official slot questions retain their original answer structure',()=>{
 const items=bank.questions.filter(q=>q.response.type==='slots');
 assert.equal(items.length,25);
 for(const q of items){const r=q.response;assert.equal(typeof r.format,'string',q.id);assert.deepEqual([...r.format.matchAll(/\[(\d+)\]/g)].map(m=>Number(m[1])),r.answer.map((_,i)=>i+1),q.id);}
 assert.equal(items.find(q=>q.source.year===115&&q.source.number==='16').response.format,'[1]√[2] / [3]');
 assert.equal(items.find(q=>q.source.year===111&&q.source.number==='13').response.format,'[1].[2]');
});
test('slot format validation rejects missing or repeated indexes',()=>{
 const q=bank.questions.find(q=>q.response.type==='slots');
 assert.throws(()=>parsePack({...bank,questions:[{...q,response:{...q.response,format:'[1][1]'}}]}));
});
test('review fixes retain all written subparts',()=>{
 const q=(year,n)=>bank.questions.find(q=>q.source.year===year&&q.source.number===String(n));
 assert.match(q(113,20).content,/範圍/);
 assert.match(q(114,20).content,/S.*坐標/);
 assert.match(q(111,19).content,/作圖/);
});
