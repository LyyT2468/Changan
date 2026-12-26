import assert from 'node:assert/strict';
import worker,{rangeOf} from './build/worker.mjs';
import {media} from './build/manifest.mjs';
import {readFile} from 'node:fs/promises';
assert.deepEqual(rangeOf('bytes=-3',10),[7,9,206]);assert.equal(rangeOf('bytes=10-',10),null);assert.deepEqual(rangeOf('bytes=2-99',10),[2,9,206]);
const env={ASSETS:{async fetch(req){const p=new URL(req.url).pathname;try{const data=await readFile(new URL('./build/assets'+p,import.meta.url));return new Response(data);}catch{return new Response(null,{status:404});}}}};
const call=(path,options)=>worker.fetch(new Request('https://example.test'+path,options),env,{});
assert.equal((await call('/api/ask')).status,503);assert.equal((await call('/.env')).status,404);assert.equal((await call('/')).status,200);
for(const [path,e] of Object.entries(media)){const start=e.parts[0].size-3,end=Math.min(e.size-1,start+8);const r=await call(encodeURI(path),{headers:{Range:`bytes=${start}-${end}`}});assert.equal(r.status,206);assert.equal(r.headers.get('Content-Range'),`bytes ${start}-${end}/${e.size}`);const actual=Buffer.from(await r.arrayBuffer());const first=await readFile(new URL('./build/assets'+e.parts[0].path,import.meta.url));const second=await readFile(new URL('./build/assets'+e.parts[1].path,import.meta.url));assert.deepEqual(actual,Buffer.concat([first.subarray(-3),second.subarray(0,end-start-2)]));assert.equal((await call(encodeURI(path),{method:'HEAD'})).headers.get('Content-Length'),String(e.size));assert.equal((await call(encodeURI(path),{headers:{Range:`bytes=${e.size}-`}})).status,416);}
console.log('PASS: routing, API status, range boundaries, HEAD, invalid range, cross-chunk bytes');
