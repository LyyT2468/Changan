"""Rank fusion of lexical retrieval and optional real DashScope embeddings.
Index is built explicitly, not during a visitor's request. No external dependency.
"""
import hashlib,json,math,os
from pathlib import Path
from . import media_tools
BASE=Path(__file__).resolve().parent.parent
INDEX=BASE/'data'/'embeddings.json'
def fingerprint(cat):return hashlib.sha256(json.dumps(cat,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
def embedding_model():return os.getenv('DASHSCOPE_EMBEDDING_MODEL','text-embedding-v4')
def embed(texts):
    d=media_tools.post('/compatible-mode/v1/embeddings',{'model':embedding_model(),'input':texts,'encoding_format':'float'},timeout=6)
    rows=sorted(d['data'],key=lambda x:x['index']);vecs=[x['embedding'] for x in rows]
    if len(vecs)!=len(texts) or not vecs or not all(isinstance(v,list) and 1<=len(v)<=4096 and all(type(x) in (float,int) and math.isfinite(x) for x in v) for v in vecs):raise RuntimeError('向量返回无效')
    return vecs
def build(cat):
    rows=[]
    for i in range(0,len(cat),10):
        batch=cat[i:i+10];rows.extend(embed([x['title']+' '+x['text'] for x in batch]))
    INDEX.parent.mkdir(parents=True,exist_ok=True);tmp=INDEX.with_suffix('.tmp');tmp.write_text(json.dumps({'hash':fingerprint(cat),'model':embedding_model(),'vectors':rows}),encoding='utf-8');tmp.replace(INDEX)
def ready(cat):
    try:
        d=json.loads(INDEX.read_text(encoding='utf-8'));return d if d['hash']==fingerprint(cat) and d['model']==embedding_model() and len(d['vectors'])==len(cat) else None
    except (OSError,ValueError,KeyError,TypeError):return None
def cosine(a,b):
    if len(a)!=len(b):return -1
    den=math.sqrt(sum(x*x for x in a)*sum(x*x for x in b));return sum(x*y for x,y in zip(a,b))/den if den else -1
def hybrid(q,cat,lexical,n=5):
    lex=lexical(q,12);cache=ready(cat) if os.getenv('DASHSCOPE_API_KEY','').strip() else None
    if not cache:
        from . import local_retrieval
        return local_retrieval.fused(q,cat,lexical,n),'BM25 + 字符 TF-IDF RRF（本地）'
    try:
        v=embed([q])[0];ranks=sorted(range(len(cat)),key=lambda i:cosine(v,cache['vectors'][i]),reverse=True)[:12]
        scores={x['id']:1/(20+i) for i,x in enumerate(lex)}
        for i,j in enumerate(ranks):
            if cosine(v,cache['vectors'][j])<=0:continue
            id=cat[j]['id'];scores[id]=scores.get(id,0)+1/(20+i)
        return sorted([x for x in cat if x['id'] in scores],key=lambda x:scores[x['id']],reverse=True)[:n],'BM25 + 语义向量 RRF'
    except (RuntimeError,ValueError,TypeError,KeyError,IndexError,OSError):return lex[:n],'关键词 BM25（向量暂不可用）'
if __name__=='__main__':
    from . import server
    build(server.CAT);print('Index built:',len(server.CAT),'documents')
