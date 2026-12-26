import os, json, unittest
from unittest.mock import patch
import server
from backend import dual

class Tests(unittest.TestCase):
    def ask(self):
        return dual.run({'question':'大雁塔'},server.retrieve)

    @patch.dict(os.environ,{},clear=True)
    def test_local(self):
        self.assertEqual(self.ask()['mode'],'local')

    @patch.dict(os.environ,{'DASHSCOPE_API_KEY':'mock'},clear=True)
    @patch.object(dual.media_tools,'post')
    def test_models(self,post):
        def reply(ids):
            return {'choices':[{'message':{'content':json.dumps(dict(answer='样例',ids=ids,note='核对'))}}]}
        ok=reply([server.retrieve('大雁塔')[0]['id']])
        post.side_effect=[ok,ok,ok,reply(['BAD']),TimeoutError()]
        self.assertEqual(self.ask()['mode'],'dual')
        a,b=[x.args[1] for x in post.call_args_list]
        self.assertNotEqual(a['model'],b['model'])
        self.assertIn('样例',b['messages'][1]['content'])
        self.assertEqual(self.ask()['mode'],'draft')
        self.assertEqual(self.ask()['mode'],'local')
        os.environ['XIXI_REVIEWER']='qwen-plus'
        self.assertEqual(self.ask()['mode'],'local')
        self.assertEqual(post.call_count,5)
if __name__=='__main__': unittest.main()
