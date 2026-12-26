import {test} from 'node:test';
import assert from 'node:assert/strict';
import {categories,subjectIds,examFamily,examKey,examCollections} from '../dist/src/catalog.js';
import {buildSession,scoped} from '../dist/src/session.js';
const q=(id,subject,exam,kind='official',examId=undefined)=>({id,revision:1,subject,topics:['t'],contentMode:'inline',source:{kind,exam,year:115,number:id,examId}});
test('catalog has six categories and separates the four math subjects',()=>{
 assert.deepEqual(categories.map(c=>c.id),['chinese','english','math','science','social','custom']);
 assert.deepEqual(subjectIds('math'),['math-a','math-b','math-jia','math-yi']);
 assert.ok(subjectIds('science').includes('earth-science'));
 assert.ok(subjectIds('social').includes('civics'));
});
test('same year does not combine unrelated exam types or mock sessions',()=>{
 const a=q('1','math-a','學測'),b=q('2','math-a','分科測驗'),c=q('3','math-a','北模','mock','north-1'),d=q('4','math-a','北模','mock','north-2');
 assert.equal(examFamily(a.source),'gsat');assert.equal(examFamily(b.source),'ast');assert.equal(examFamily(c.source),'mock');
 assert.notEqual(examKey(c.source),examKey(d.source));
 assert.equal(examCollections([a,b,c,d]).length,4);
 assert.deepEqual(scoped([a,b,c,d],{subject:'math-a',family:'mock',examKey:examKey(c.source)}),[c]);
});
test('multi-discipline sessions deduplicate and full-paper selection rejects missing content',()=>{
 const a=q('1','physics','學測'),b=q('2','chemistry','學測'),c=q('3','history','學測');
 const scope={subject:'physics',subjects:['physics','chemistry'],family:'gsat'};
 assert.deepEqual(scoped([a,b,b,c],scope),[a,b]);
 const opts={mode:'exam',scope:{...scope,complete:true,examKey:examKey(a.source)},count:500,now:0};
 assert.deepEqual(buildSession([a,{...b,contentMode:'pdf'},c],{}, {},opts),[]);
 assert.deepEqual(buildSession([a,b,c],{}, {},opts),[a,b]);
});
