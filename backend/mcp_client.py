"""Bounded local stdio MCP client; no shell, no arbitrary command or tool."""
import json,subprocess,sys
from pathlib import Path
def culture_graph(question):
    messages=[{'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2024-11-05','capabilities':{},'clientInfo':{'name':'changan-agent','version':'31'}}},{'jsonrpc':'2.0','method':'notifications/initialized'},{'jsonrpc':'2.0','id':2,'method':'tools/call','params':{'name':'culture_graph','arguments':{'question':question}}}]
    p=subprocess.run([sys.executable,'-m','backend.mcp_server'],input='\n'.join(json.dumps(m,ensure_ascii=True) for m in messages)+'\n',encoding='utf-8',capture_output=True,timeout=5,check=True,cwd=Path(__file__).resolve().parent.parent,env={**__import__('os').environ,'PYTHONIOENCODING':'utf-8'})
    rows=[json.loads(s) for s in p.stdout.splitlines()];r=next(x['result'] for x in rows if x.get('id')==2)
    if r.get('isError'):raise ValueError('MCP tool error')
    return json.loads(r['content'][0]['text'])
