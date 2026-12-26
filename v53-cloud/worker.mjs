import {media,galleries} from './manifest.mjs';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
export function rangeOf(value,size){
 if(!value)return [0,size-1,200];
 const m=/^bytes=(\d*)-(\d*)$/.exec(value.trim()); if(!m||(!m[1]&&!m[2]))return null;
 let a,b;if(!m[1]){const n=Number(m[2]);if(!Number.isSafeInteger(n)||n<=0)return null;a=Math.max(0,size-n);b=size-1;}else{a=Number(m[1]);b=m[2]?Number(m[2]):size-1;if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a>=size||b<a)return null;b=Math.min(b,size-1);}return [a,b,206];
}
async function* pieces(req,env,entry,start,end){
 let offset=0;
 for(const part of entry.parts){const base=offset;offset+=part.size;if(offset<=start||base>end)continue;
 const a=Math.max(0,start-base),b=Math.min(part.size-1,end-base);const url=new URL(part.path,req.url);
 const res=await env.ASSETS.fetch(new Request(url,{headers:{Range:`bytes=${a}-${b}`}}));
 if(!res.ok||!res.body)throw Error('Missing media part');
 let skip=res.status===206?0:a,remaining=b-a+1;
 if(res.status===206&&!res.headers.get('Content-Range')?.startsWith(`bytes ${a}-${b}/`))throw Error('Unexpected asset range');
 const reader=res.body.getReader();try{while(remaining){const {done,value}=await reader.read();if(done)throw Error('Truncated media part');if(skip>=value.length){skip-=value.length;continue;}const v=value.subarray(skip,skip+remaining);skip=0;remaining-=v.length;if(v.length)yield v;}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 }
}
async function serveMedia(req,env,ctx,e){
 const headers=new Headers({'Content-Type':e.type,'Accept-Ranges':'bytes','ETag':e.etag,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});
 if(req.headers.get('If-None-Match')===e.etag&&!req.headers.has('Range'))return new Response(null,{status:304,headers});
 const ir=req.headers.get('If-Range');const r=rangeOf(ir&&ir!==e.etag?null:req.headers.get('Range'),e.size);
 if(!r){headers.set('Content-Range',`bytes */${e.size}`);return new Response(null,{status:416,headers});}
 const [a,b,status]=r;const len=b-a+1;headers.set('Content-Length',String(len));if(status===206)headers.set('Content-Range',`bytes ${a}-${b}/${e.size}`);
 if(req.method==='HEAD')return new Response(null,{status,headers});
 const iter=pieces(req,env,e,a,b);const stream=new ReadableStream({async pull(c){try{const n=await iter.next();if(n.done)c.close();else c.enqueue(n.value);}catch(e){c.error(e);}},async cancel(){await iter.return();}});
 if(typeof FixedLengthStream!=='undefined'){const fixed=new FixedLengthStream(len);ctx.waitUntil(stream.pipeTo(fixed.writable).catch(()=>{}));return new Response(fixed.readable,{status,headers});}
 return new Response(stream,{status,headers});
}
export default {async fetch(req,env,ctx){const url=new URL(req.url);let path;try{path=decodeURIComponent(url.pathname);}catch{return new Response('Bad URL',{status:400});}
 if(path.split('/').some(s=>s.startsWith('.'))||path.startsWith('/__v53_parts/'))return new Response('Not found',{status:404});
 if(path==='/api/health')return json({ok:true,service:'changan-v53.1-static',site_version:'53.1',backend_ready:false,model_configured:false,agent_configured:false,map_configured:false,agent_stream:false,journey_workflow:false,embedding_ready:false});
 if(path==='/api/photo-gallery'&&req.method==='GET'){const id=url.searchParams.get('id');return own(galleries,id)?json({id:Number(id),photos:galleries[id]}):json({error:'未知景点'},404);}
 if(path==='/api'||path.startsWith('/api/'))return json({error:'V53.1 尚未迁移此后端接口，请使用本地完整版。',code:'BACKEND_NOT_MIGRATED'},503);
 if(!['GET','HEAD'].includes(req.method))return new Response('Method not allowed',{status:405});
 if(own(media,path))return serveMedia(req,env,ctx,media[path]);
 if(path.endsWith('/'))url.pathname+='index.html';
 let response=await env.ASSETS.fetch(new Request(url,req));
 if(response.status===404&&!path.endsWith('/')&&!path.split('/').pop().includes('.')){url.pathname+='/index.html';const candidate=await env.ASSETS.fetch(new Request(url,req));if(candidate.ok){url.pathname=url.pathname.slice(0,-10);return Response.redirect(url,302);}}
 return response;
}};
