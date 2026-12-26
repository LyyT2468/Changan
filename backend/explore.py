"""Link verified catalogue records, never execute arbitrary model-provided URLs.
Direct name matches, selected knowledge sources and plan stops are separate provenance.
Image matches are candidates based on the recognition response, not identity verification.
"""
import json,re
from pathlib import Path

TARGETS=json.loads((Path(__file__).resolve().parent.parent/'web/v8/guide-targets.json').read_text(encoding='utf-8'))
INDEX={t['id']:t for t in TARGETS}
SOURCE_ALIASES={58:13,59:14,61:1,63:33,64:1,66:12,67:3,68:4,70:15,71:19}

def norm(s):
    return re.sub(r'[\s·（）()、，,:：]+','',str(s).lower())

def names(text):
    value=norm(text)[:15000]
    hits=[]
    for t in TARGETS:
        for alias in {norm(t['title']),*(norm(a) for a in t['aliases'])}:
            if not alias:continue
            start=value.find(alias)
            if start>=0:hits.append((start,start+len(alias),t['id']))
    # Longest match first on overlapping spans (e.g. 秦腔盔帽 rather than 秦腔).
    chosen=[]
    for a,b,i in sorted(hits,key=lambda h: (-(h[1]-h[0]),h[0],h[2])):
        if not any(a<end and b>start for start,end,_ in chosen):chosen.append((a,b,i))
    return list(dict.fromkeys(i for _,_,i in sorted(chosen)))

def suggestions(question='',sources=(),plan=None,vision=False):
    out=[]
    def add(i,relation):
        if i in INDEX and i not in {x['id'] for x in out} and len(out)<4:
            out.append({'id':i,'relation':relation})
    for i in names(question):add(i,'vision' if vision else 'named')
    if vision:return out
    if isinstance(plan,dict):
        for day in plan.get('days',[])[:6]:
            for stop in day.get('stops',[])[:8]:
                for i in names(stop.get('title','')):add(i,'plan')
    for source in sources:
        if not isinstance(source,dict):continue
        m=re.fullmatch(r'K(\d{3})',str(source.get('id','')))
        if m:
            i=int(m[1]);add(SOURCE_ALIASES.get(i,i),'source')
    return out
