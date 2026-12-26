"""Reproducible retrieval evaluation and read-only tool registry."""
import time
CASES=[('大雁塔 玄奘','大雁塔'),('兵马俑 秦始皇','兵马俑'),('钟楼 城市','钟楼'),('小雁塔 荐福寺','小雁塔'),('秦腔 戏曲','秦腔'),('皮影 影偶','皮影'),('剪纸 对称','剪纸'),('肉夹馍 饮食','肉夹馍'),('大明宫 唐代','大明宫'),('城墙 城门','城墙'),('鼓楼 建筑','鼓楼'),('羊肉泡馍','羊肉泡馍')]
def evaluate(cat,retrieve):
    rows=[]
    for q,title in CASES:
        expected={r['id'] for r in cat if title in r['title']}
        if not expected:continue
        start=time.perf_counter(); hits=retrieve(q,5); ms=round((time.perf_counter()-start)*1000,2)
        rank=next((i for i,r in enumerate(hits,1) if r['id'] in expected),None)
        rows.append(dict(question=q,expected=sorted(expected),returned=[r['id'] for r in hits],rank=rank,ms=ms))
    n=len(rows)
    return dict(method='BM25',scope='人工构造的站内标题相关性测试；不是独立盲测或回答准确率',cases=rows,count=n,hit_at_5=sum(r['rank'] is not None for r in rows)/max(n,1),mrr=sum(1/r['rank'] for r in rows if r['rank'])/max(n,1))
def culture_tool(q,cat,retrieve):
    if not isinstance(q,str) or not q.strip() or len(q)>1000:raise ValueError('查询长度无效')
    return {'sources':retrieve(q,5),'mode':'BM25'}

def compare(cat,retrieve):
    from . import local_retrieval
    results=[]
    for name,fn in [('BM25',retrieve),('字符 TF-IDF',lambda q,n:local_retrieval.retrieve(q,cat,n)),('BM25 + TF-IDF RRF',lambda q,n:local_retrieval.fused(q,cat,retrieve,n))]:
        result=evaluate(cat,fn);result['method']=name;results.append(result)
    return {'results':results,'scope':'同一人工标题测试集；非盲测、非大模型回答准确率；TF-IDF 不等于神经语义向量。'}
