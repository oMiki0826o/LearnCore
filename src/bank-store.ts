import type {Pack} from './core.js';
import {parseImport,validateReplacement} from './bank-import.js';
const NAME='learncore-bank-library-v1';
async function database(){return new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open(NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore('packs',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('題庫資料庫被其他分頁占用'));});}
async function transact<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore,finish:(v:T)=>void,fail:(e:unknown)=>void)=>void):Promise<T>{
 const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('packs',mode);let value:T,err:unknown;tx.oncomplete=()=>{db.close();resolve(value);};tx.onabort=tx.onerror=()=>{db.close();reject(err??tx.error??Error('題庫儲存失敗'));};
 const fail=(e:unknown)=>{err=e;try{tx.abort();}catch{db.close();reject(e);}};try{work(tx.objectStore('packs'),v=>{value=v;},fail);}catch(e){fail(e);}});
}
export async function listBanks():Promise<Pack[]>{return transact('readonly',(s,done,fail)=>{const r=s.getAll();r.onsuccess=()=>{try{done(r.result.map(p=>parseImport(JSON.stringify(p))));}catch(e){fail(e);}};});}
export async function putBank(p:Pack):Promise<void>{const next=parseImport(JSON.stringify(p));return transact('readwrite',(s,done,fail)=>{const r=s.get(next.id);r.onsuccess=()=>{try{const previous=r.result as Pack|undefined;validateReplacement(next,previous);const w=s.put(next);w.onsuccess=()=>done(undefined);}catch(e){fail(e);}};});}
export async function deleteBank(id:string):Promise<void>{return transact('readwrite',(s,done)=>{const r=s.delete(id);r.onsuccess=()=>done(undefined);});}
