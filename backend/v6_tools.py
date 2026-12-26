"""V6 bounded tool execution; offline results never masquerade as AI/map data."""
import os, re, json, urllib.request, urllib.parse, urllib.error, time
from concurrent.futures import ThreadPoolExecutor
from . import media_tools

def amap(path, params, timeout=4):
    key=os.getenv('AMAP_WEB_KEY','').strip()
    if not key: raise RuntimeError('未配置高德 Web 服务 Key')
    try:
        url='https://restapi.amap.com'+path+'?'+urllib.parse.urlencode(dict(params,key=key))
        with urllib.request.urlopen(url,timeout=timeout) as r: d=json.load(r)
        if d.get('status')!='1': raise RuntimeError('高德查询失败（'+str(d.get('infocode','未知'))+'）')
        return d
    except (urllib.error.URLError,TimeoutError,ValueError,OSError): raise RuntimeError('高德网络暂不可用') from None

def map_route(b):
    names=b.get('names'); travel=b.get('travel','driving')
    if not isinstance(names,list) or not 1<=len(names)<=6 or any(not isinstance(x,str) or not x.strip() or len(x)>100 for x in names): raise ValueError('请输入1至6个地点')
    if travel not in ('walking','driving'): raise ValueError('交通方式不支持')
    if not os.getenv('AMAP_WEB_KEY','').strip(): return {'mode':'reference','points':[], 'legs':[], 'reason':'未配置高德 Web 服务 Key；下方仅为行程顺序示意'}
    def locate(name):
        try:
            d=amap('/v3/place/text',{'keywords':name,'city':'西安','citylimit':'true','offset':3,'page':1,'extensions':'base'})
            # Only match a result with meaningful name overlap; never guess free-text meal/rest points.
            candidates=d.get('pois',[])
            name_clean=re.sub(r'[ ·（）()]','',name)
            for p in candidates:
                pn=str(p.get('name','')); loc=str(p.get('location',''))
                if pn and (pn in name_clean or name_clean in pn or (len(name_clean)>=3 and name_clean[:3] in pn)) and re.fullmatch(r'\d+\.\d+,\d+\.\d+',loc):
                    return {'name':name,'matched':pn,'location':loc}
        except RuntimeError: pass
        return {'name':name,'location':None}
    with ThreadPoolExecutor(max_workers=6) as pool: points=list(pool.map(locate,names))
    def leg(pair):
        i,(a,z)=pair
        if not a['location'] or not z['location']: return {'from':i,'to':i+1,'available':False}
        try:
            d=amap('/v3/direction/'+travel,{'origin':a['location'],'destination':z['location'],'extensions':'base'})
            p=d['route']['paths'][0]; poly=[]
            for step in p.get('steps',[]): poly.extend(step.get('polyline','').split(';'))
            return {'from':i,'to':i+1,'available':True,'distance':int(p['distance']),'duration':int(p['duration']),'polyline':[x for x in poly if re.fullmatch(r'\d+\.\d+,\d+\.\d+',x)][:3000]}
        except (RuntimeError,KeyError,ValueError,IndexError,TypeError): return {'from':i,'to':i+1,'available':False}
    with ThreadPoolExecutor(max_workers=5) as pool: legs=list(pool.map(leg,enumerate(zip(points,points[1:]))))
    return {'mode':'amap' if any(p['location'] for p in points) else 'reference','points':points,'legs':legs,'reason':'高德返回的候选位置与分段路线；请核对匹配地点。未定位站点不计入总时长。' if any(p['location'] for p in points) else '未匹配到地点，请检查高德配置或地点名称'}

def intent(question):
    """Bounded rule fallback, not described as LLM planning."""
    t=[]
    if re.search(r'(?:[一二两三四五六1-6]\s*[天日]|行程|旅游路线|旅行计划|怎么玩|规划路线|定制路线|安排.{0,12}(?:游|旅行|路线))',question): t.append('plan')
    if re.search(r'地图|导航|怎么去|怎么走|路线图|交通路线|附近',question): t.append('map')
    if re.search(r'(?:生成|制作|画|设计|绘制).{0,15}(?:海报|图片|插画|画卷|纪念图)',question): t.append('image')
    if re.search(r'(?:生成|写|制作|整理).{0,10}(?:手账|游记|旅行日记)',question): t.append('journal')
    if t and re.search(r'讲解|讲讲|介绍一下|文化故事',question): t.append('guide')
    return t or ['guide']

def choose_tasks(q, candidates, model):
    """Let the model order explicitly requested tools; constrain to allowlisted candidates."""
    try:
        r=model('你是任务调度器。只根据游客明确请求从候选工具中选择，禁止增加候选之外的工具（文化讲解 guide 总是可选）。完整保留用户明确要求，排除误触发的候选。规划在地图和手账之前。输出JSON {"tools":["plan","map"]}。',{'question':q,'allowed_tools':candidates})
        tools=r.get('tools');
        if not isinstance(tools,list) or not tools or any(not isinstance(t,str) or t not in candidates+['guide'] for t in tools): raise ValueError('工具选择不符合约束')
        # Deterministic dependency order and no duplicate calls.
        return [t for t in ('plan','map','journal','image','guide') if t in tools],'AI辅助'
    except (RuntimeError,ValueError,TypeError,AttributeError): return candidates,'本地规则'

def days_of(q,default=2):
    m=re.search(r'([一二两三四五六1-6])\s*[天日]',q)
    return ({'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6}.get(m[1],int(m[1]) if m[1].isdigit() else default) if m else default)

def journal(b,model):
    stamps=b.get('stamps',[]); notes=b.get('notes',''); plan=b.get('plan')
    if not isinstance(stamps,list) or len(stamps)>12 or any(not isinstance(s,str) or len(s)>80 for s in stamps) or not isinstance(notes,str) or len(notes)>1200: raise ValueError('手账参数无效')
    itinerary=[]
    if isinstance(plan,dict):
        for d in plan.get('days',[])[:6]:
            if isinstance(d,dict): itinerary.append(str(d.get('title',''))[:100])
    local='长安，是一卷慢慢展开的画。'+('这次线上探索，我收集了「'+'、'.join(stamps)+'」的文化印记。' if stamps else '我期待从古建、文物、非遗与美食开始了解这座城。')+('计划中的旅程：'+'、'.join(itinerary)+'。' if itinerary else '')+('我的记忆：'+notes if notes else '')+' 愿下一次相遇，仍有故事可听。'
    try:
        r=model('为游客写一篇温柔的中文长安旅行手账，不超过250字。线上探索、旅行计划和实际到访必须区分，不能编造经历。输出JSON {"answer":"手账正文"}',{'stamps':stamps,'plan_titles':itinerary,'notes':notes})
        a=r.get('answer');
        if not isinstance(a,str) or not a.strip() or len(a)>1500: raise ValueError('手账格式错误')
        return {'mode':'ai','answer':a}
    except (RuntimeError,ValueError,AttributeError): return {'mode':'local','answer':local}

def stream_guide(b, retrieve, app_id):
    """Real upstream SSE events, forwarded as incremental text; fallback after errors."""
    q=b['question']; session=b.get('session',''); history=b.get('history',[])
    sources=retrieve(q+(' '+str(history[-1].get('question','')) if history and isinstance(history[-1],dict) else ''),5)
    yield {'type':'progress','step':'retrieve','label':f'检索完成 · {len(sources)} 条候选资料'}
    key=os.getenv('DASHSCOPE_API_KEY','').strip(); aid=app_id(); answer=''; next_session=''; error=''
    if key and aid and re.fullmatch(r'[a-zA-Z0-9_-]{1,128}',aid):
        data={'prompt':'你是西西，长安文化导游。用温柔生动的中文回答，资料不足要说明，不能编造实时信息。项目参考资料（并非全部为官方）：'+json.dumps(sources,ensure_ascii=False)+'\n游客问题：'+q}
        if session:data['session_id']=session
        elif history:data['prompt']='此前对话：'+json.dumps(history[-4:],ensure_ascii=False)[:6500]+'\n'+data['prompt']
        req=urllib.request.Request(media_tools.endpoint()+'/api/v1/apps/'+aid+'/completion',data=json.dumps({'input':data,'parameters':{'incremental_output':True,'has_thoughts':True}},ensure_ascii=False).encode(),headers={'Authorization':'Bearer '+key,'Content-Type':'application/json','X-DashScope-SSE':'enable'})
        yield {'type':'progress','step':'answer','label':'已发起百炼流式讲解'}
        try:
            start=time.monotonic()
            with urllib.request.urlopen(req,timeout=15) as r:
                for raw in r:
                    if time.monotonic()-start>35: raise TimeoutError()
                    line=raw.decode('utf-8','replace').strip()
                    if not line.startswith('data:'):continue
                    s=line[5:].strip()
                    if s=='[DONE]':break
                    d=json.loads(s)
                    if d.get('code'):raise RuntimeError('百炼返回错误')
                    out=d.get('output',{}); chunk=out.get('text','')
                    next_session=out.get('session_id') or next_session
                    if isinstance(chunk,str) and chunk:
                        answer+=chunk;yield {'type':'delta','text':chunk}
                    if len(answer)>12000:break
            if answer.strip():
                yield {'type':'answer','data':{'mode':'app','answer':answer,'session':next_session,'sources':sources,'source_relation':'候选资料，不代表模型实际引用'}};return
            error='在线服务未返回文本'
        except (urllib.error.URLError,TimeoutError,ValueError,RuntimeError,OSError) as e:
            error=f'百炼 HTTP {e.code}，请检查密钥、应用权限与区域' if isinstance(e,urllib.error.HTTPError) else '在线讲解连接中断或超时'
            if answer:
                yield {'type':'answer','data':{'mode':'app','answer':answer+'\n（在线回答中断，可重新提问。）','session':next_session,'sources':sources,'diagnostic':error,'source_relation':'候选资料，不代表模型实际引用'}};return
    else: error='尚未配置有效百炼应用凭据'
    yield {'type':'answer','data':{'mode':'local','answer':'\n\n'.join(s['text'] for s in sources) if sources else '西西暂时没有找到相关资料，试试其他文化关键词吧。','session':'','sources':sources,'diagnostic':error,'reason':'not_configured' if not key else 'connection_failed','source_relation':'本地匹配资料'}}
