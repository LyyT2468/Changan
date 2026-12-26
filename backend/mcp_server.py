"""Read-only MCP stdio server, protocol 2024-11-05; run python -m backend.mcp_server."""
import json,sys
from . import server,competition,journey
TOOLS=[{'name':'culture_search','description':'检索长安文化资料','inputSchema':{'type':'object','properties':{'question':{'type':'string','maxLength':1000}},'required':['question'],'additionalProperties':False}},{'name':'culture_graph','description':'查询文化关系主题','inputSchema':{'type':'object','properties':{'question':{'type':'string','maxLength':1000}},'required':['question'],'additionalProperties':False}}]
def handle(msg):
    if 'id' not in msg:return None
    result=None; error=None
    try:
        method=msg['method']; p=msg.get('params',{})
        if method=='initialize':result={'protocolVersion':'2024-11-05','capabilities':{'tools':{}},'serverInfo':{'name':'changan-culture','version':'31.0'}}
        elif method=='ping':result={}
        elif method=='tools/list':result={'tools':TOOLS}
        elif method=='tools/call':
            try:
                a=p['arguments'];q=server.require_string(a['question']);name=p['name']
                if set(a)!={'question'}:raise ValueError('参数不在白名单')
                if name=='culture_search':data=competition.culture_tool(q,server.CAT,server.retrieve)
                elif name=='culture_graph':data=journey.graph_search(q,journey.profile(q))
                else:raise ValueError('未知工具')
                result={'content':[{'type':'text','text':json.dumps(data,ensure_ascii=False)}]}
            except (ValueError,KeyError,TypeError,AttributeError):result={'isError':True,'content':[{'type':'text','text':'工具或参数无效'}]}
        else:error={'code':-32601,'message':'Method not found'}
    except (KeyError,TypeError,AttributeError):error={'code':-32602,'message':'Invalid params'}
    return {'jsonrpc':'2.0','id':msg['id'],**({'error':error} if error else {'result':result})}
def main():
    sys.stdout.reconfigure(encoding="utf-8")
    for line in sys.stdin:
        try:r=handle(json.loads(line))
        except (ValueError,TypeError):r={'jsonrpc':'2.0','id':None,'error':{'code':-32700,'message':'Parse error'}}
        if r is not None:print(json.dumps(r,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
