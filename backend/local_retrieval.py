"""Offline character n-gram TF-IDF retrieval, not neural embeddings."""
import re,math
from collections import Counter
from functools import lru_cache

def grams(text):
    s=re.sub(r'[^\w\u4e00-\u9fff]','',text.lower())
    return Counter(s[i:i+n] for n in (2,3) for i in range(len(s)-n+1))
@lru_cache(maxsize=4)
def index(texts):
    docs=[grams(t) for t in texts]; df=Counter(k for d in docs for k in d)
    idf={k:math.log((len(docs)+1)/(v+1))+1 for k,v in df.items()}
    def vec(d):
        v={k:(1+math.log(n))*idf[k] for k,n in d.items() if k in idf}; norm=math.sqrt(sum(x*x for x in v.values())) or 1
        return {k:x/norm for k,x in v.items()}
    return idf,tuple(vec(d) for d in docs)
def retrieve(q,cat,n=5):
    idf,docs=index(tuple(r['title']+' '+r['text'] for r in cat)); v={k:(1+math.log(c))*idf[k] for k,c in grams(q).items() if k in idf}; norm=math.sqrt(sum(x*x for x in v.values())) or 1
    scores=[sum(x*d.get(k,0) for k,x in v.items())/norm for d in docs]
    return [cat[i] for i in sorted(range(len(cat)),key=lambda i:-scores[i])[:n] if scores[i]>0]
def fused(q,cat,lex,n=5):
    scores={}
    for rows in (lex(q,12),retrieve(q,cat,12)):
        for i,r in enumerate(rows):scores[r['id']]=scores.get(r['id'],0)+1/(20+i)
    return sorted((r for r in cat if r['id'] in scores),key=lambda r:-scores[r['id']])[:n]
