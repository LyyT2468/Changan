"""Grounded study tasks: catalogue-based choices, no invented historical facts."""
from . import explore,local_retrieval

def build(question,cat,lex):
    if not isinstance(question,str) or not question.strip() or len(question)>1000:raise ValueError('请输入1–1000字研学主题')
    sources=local_retrieval.fused(question,cat,lex,5)
    tasks=[]
    for r in sources:
        links=explore.suggestions('',[r]); target=next((x['id'] for x in links),None)
        if target is None:continue
        tasks.append({'id':r['id'],'title':r['title'],'text':r['text'],'source_url':r.get('source_url',''),'target':target})
    return {'mode':'本地文化研学工作器 · 检索与展项匹配','tasks':tasks}
