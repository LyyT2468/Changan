import json, os, threading, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
from http.server import ThreadingHTTPServer
from urllib.request import Request, urlopen
import server, configure_v7

class PortabilityTests(unittest.TestCase):
    def setUp(self):
        self.env=patch.dict(os.environ,{'DASHSCOPE_API_KEY':'','XIXI_GUIDE_MODE':'rag','AMAP_WEB_KEY':''})
        self.env.start();self.addCleanup(self.env.stop)
        self.http=ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
        threading.Thread(target=self.http.serve_forever,daemon=True).start()
        self.addCleanup(self.http.server_close);self.addCleanup(self.http.shutdown)
        self.base=f'http://127.0.0.1:{self.http.server_port}'
    def test_health_and_offline_agent(self):
        with urlopen(self.base+'/api/health') as r:
            h=json.load(r)
        self.assertEqual(h['service'],'changan-xixi')
        self.assertEqual(h['version'],'7.1')
        self.assertTrue(h['agent_stream'])
        self.assertFalse(h['model_configured'])
        req=Request(self.base+'/api/agent-stream',data=json.dumps({'question':'秦腔','history':[],'current_plan':{'days':[]}}).encode(),headers={'Content-Type':'application/json'})
        with urlopen(req) as r:
            self.assertIn('application/x-ndjson',r.headers['Content-Type'])
            events=[json.loads(line) for line in r]
        answer=next(event['data'] for event in events if event['type']=='answer')
        self.assertEqual(answer['mode'],'local')
        self.assertEqual(answer['reason'],'not_configured')
        self.assertTrue(answer['answer'])
        self.assertEqual(events[-1]['type'],'done')
    def test_distinct_bundled_era_art(self):
        assets=server.BASE/'web'/'xixi-assets'/'eras'
        versions=[(assets/(name+'.webp')).read_bytes() for name in ('qin','han','tang','ming','now','now-night')]
        self.assertEqual(len(set(versions)),6)
        for name in ('qin','han','tang','ming','now','now-night'):
            with urlopen(self.base+'/xixi-assets/eras/'+name+'.webp') as r:
                self.assertEqual(r.status,200)
                self.assertEqual(r.headers['Content-Type'],'image/webp')
                self.assertGreater(len(r.read()),1000)
    def test_configuration_preserves_settings(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'.env'
            p.write_text('AMAP_WEB_KEY=old\n# team\nDASHSCOPE_API_KEY=old\nDASHSCOPE_API_KEY=duplicate\n',encoding='utf-8')
            configure_v7.update_env(p,{'DASHSCOPE_API_KEY':'test-not-a-real-secret'})
            s=p.read_text()
            self.assertIn('AMAP_WEB_KEY=old',s)
            self.assertEqual(s.count('DASHSCOPE_API_KEY='),1)
            self.assertIn('DASHSCOPE_API_KEY=test-not-a-real-secret',s)

if __name__=='__main__':unittest.main()
