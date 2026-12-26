from pathlib import Path
import json, shutil, hashlib, ast, re, sys, urllib.parse
ROOT=Path(__file__).resolve().parent.parent
WEB=ROOT/'web'; OUT=ROOT/'v53-cloud'/'build'; CHUNK=20*1024*1024
ALLOWED=set('html htm css js mjs json png jpg jpeg webp avif gif svg ico bmp mp4 webm mp3 wav m4a ogg opus glb gltf bin gz woff woff2 ttf otf wasm data task tflite ktx2 hdr obj mtl stl txt'.split())
SECRET=re.compile(rb'(?:sk-[A-Za-z0-9_-]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:DASHSCOPE_API_KEY|AMAP_WEB_KEY|api[_-]?key|password|secret)\s*[\"\']?\s*[:=]\s*[\"\'][A-Za-z0-9_-]{20,}[\"\'])',re.I)
def main():
    if not (WEB/'index.html').is_file(): raise SystemExit('Missing web/index.html: extract patch into project root')
    marker=OUT.parent/'ready.flag'
    marker.unlink(missing_ok=True)
    tmp=OUT.with_name('build-tmp')
    if tmp.exists(): shutil.rmtree(tmp)
    assets=tmp/'assets'; assets.mkdir(parents=True)
    manifest={}; copied=0; excluded=[]; warnings=[]
    for p in sorted(WEB.rglob('*')):
        if not p.is_file(): continue
        rel=p.relative_to(WEB); name=rel.as_posix(); ext=p.suffix.lower().lstrip('.')
        if any(x.startswith('.') or x.lower() in {'node_modules','__pycache__','private','secrets','uploads'} for x in rel.parts) or p.is_symlink() or not p.resolve().is_relative_to(WEB.resolve()) or ext not in ALLOWED or re.search(r'(?:^|[._-])(secret|credentials|password|token|config\.local)(?:[._-]|$)',p.name,re.I):
            excluded.append(name); continue
        if ext in {'js','mjs','json','html','htm','txt','css'} and SECRET.search(p.read_bytes()): warnings.append(name); continue
        if name.startswith('__v53_parts/') or name in {'_headers','_redirects','_routes.json'}: raise SystemExit('Reserved path: '+name)
        if p.stat().st_size>25*1024*1024:
            key=hashlib.sha256(name.encode()).hexdigest()[:24]; parts=[]; digest=hashlib.sha256()
            with p.open('rb') as f:
                while data:=f.read(CHUNK):
                    dest=f'__v53_parts/{key}/{len(parts):04}.bin'; target=assets/dest; target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(data); digest.update(data); parts.append({'path':'/'+dest,'size':len(data)})
            manifest['/'+name]={'size':p.stat().st_size,'parts':parts,'etag':'"'+digest.hexdigest()+'"','type':{ 'mp4':'video/mp4','glb':'model/gltf-binary','gz':'application/gzip','webm':'video/webm','mp3':'audio/mpeg'}.get(ext,'application/octet-stream')}
        else:
            target=assets/rel; target.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(p,target); copied+=1
    if warnings:
        print('Possible credentials; inspect locally (do not share values):',*warnings,sep='\n'); raise SystemExit('Build blocked; remove credentials from public web files first')
    folders={}; orders={}
    tree=ast.parse((ROOT/'backend/server.py').read_text(encoding='utf-8'))
    for n in tree.body:
        if isinstance(n,ast.Assign):
            for t in n.targets:
                if isinstance(t,ast.Name) and t.id in {'PHOTO_FOLDERS','PHOTO_ORDER'}:
                    if t.id=='PHOTO_FOLDERS': folders=ast.literal_eval(n.value)
                    else: orders=ast.literal_eval(n.value)
    galleries={}
    for i,folder in folders.items():
        d=assets/'传智杯图片收集'/'建筑'/folder
        files=[p for p in d.iterdir() if p.is_file() and p.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.avif'}] if d.is_dir() else []
        order={n:j for j,n in enumerate(orders.get(i,[]))}; files.sort(key=lambda p:(order.get(p.name,999),p.name.casefold())); preferred=[p for p in files if p.name in order]; selected=preferred if order and len(preferred)==len(order) else files[:12]
        galleries[i]=['/'+urllib.parse.quote(p.relative_to(assets).as_posix(),safe='/') for p in selected]
    count=sum(1 for p in assets.rglob('*') if p.is_file()); assert count<=20000,'Too many assets for free tier'
    (tmp/'manifest.mjs').write_text('export const media = '+json.dumps(manifest,ensure_ascii=False)+';\nexport const galleries = '+json.dumps(galleries,ensure_ascii=False)+';\n',encoding='utf-8')
    shutil.copyfile(Path(__file__).with_name('worker.mjs'),tmp/'worker.mjs')
    (tmp/'wrangler.jsonc').write_text(json.dumps({'name':'changan1000','main':'worker.mjs','compatibility_date':'2026-01-01','assets':{'directory':'./assets','binding':'ASSETS','run_worker_first':True,'html_handling':'none','not_found_handling':'none'},'workers_dev':True},indent=2),encoding='utf-8')
    (tmp/'report.txt').write_text(f'Assets: {count}; ordinary: {copied}; split: {len(manifest)}\n'+ '\n'.join(f'{k}: {v["size"]} bytes / {len(v["parts"])} chunks' for k,v in manifest.items())+'\nExcluded:\n'+'\n'.join(excluded),encoding='utf-8')
    if OUT.exists(): shutil.rmtree(OUT)
    tmp.rename(OUT); marker.write_text('ready',encoding='ascii'); print((OUT/'report.txt').read_text(encoding='utf-8')); print('Build ready:',OUT)
if __name__=='__main__': main()
