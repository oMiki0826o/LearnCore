import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseImport,validateReplacement,readBounded} from '../dist/src/bank-import.js';
const pack={schemaVersion:1,id:'custom',version:'1',subjects:[{id:'s',name:'測試',topics:[{id:'t',name:'章節'}]}],questions:[{id:'q',revision:1,subject:'s',topics:['t'],source:{kind:'demo',exam:'自製',number:'1'},content:'1+1?',response:{type:'single',options:[{id:'a',text:'1'},{id:'b',text:'2'}],answer:['b']},solution:'2'}]};
test('import rejects broken JSON, empty bank, duplicate IDs and placeholders',()=>{
 assert.equal(parseImport(JSON.stringify(pack)).id,'custom');
 for(const x of ['{',JSON.stringify({...pack,questions:[]}),JSON.stringify({...pack,questions:[pack.questions[0],pack.questions[0]]}),JSON.stringify({...pack,questions:[{...pack.questions[0],content:'從官方原卷顯示完整題目、選項及附圖。'}]})])assert.throws(()=>parseImport(x));
});
test('replacement requires revision bump for changed question and cannot shadow bundled bank',()=>{
 const a=parseImport(JSON.stringify(pack));assert.throws(()=>validateReplacement({...a,id:'tw-gsat-math-a'}));
 assert.throws(()=>validateReplacement({...a,version:'2',questions:[{...a.questions[0],content:'changed'}]},a));
 assert.doesNotThrow(()=>validateReplacement({...a,version:'2',questions:[{...a.questions[0],content:'changed',revision:2}]},a));
});
test('bounded response rejects oversized stream even without content-length',async()=>{
 assert.equal(await readBounded(new Response('abc'),3),'abc');
 await assert.rejects(readBounded(new Response('abcd'),3));
});
