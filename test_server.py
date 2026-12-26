import unittest
from unittest.mock import patch
import server
class Tests(unittest.TestCase):
 def test_search(self):
  self.assertIn('舞马',server.retrieve('舞马衔杯纹银壶')[0]['title'])
 def test_offline(self):
  with patch.object(server,'model',side_effect=RuntimeError('offline')):
   self.assertEqual(server.ask({'question':'大雁塔'})['mode'],'local')
   self.assertEqual(server.food({'food':'凉皮'})['mode'],'local')
 def test_revision(self):
  a={'title':'原始','stops':[{'time':'09:00','title':'西安城墙','text':'参观'}]}; b={'title':'新','stops':[{'time':'10:00','title':'休息','text':'放慢节奏'}]}
  with patch.object(server,'model',return_value={'summary':'调整','days':[b]}):
   p=server.plan({'need':'三天慢游','days':3,'previous':{'summary':'原','days':[a,a,a]},'day':1,'revision':'少走路'})
   self.assertEqual(p['days'],[a,b,a])
 def test_invalid_time(self):
  with self.assertRaises(ValueError):server.validate_plan({'summary':'test','days':[{'title':'day','stops':[{'time':'29:00','title':'a','text':'b'}]}]},1)
 def test_preview_for_parents_and_food(self):
  p=server.preview_plan({'need':'带父母吃三天','days':3})
  self.assertEqual(p['mode'],'local')
  self.assertEqual(len(p['days']),3)
  self.assertTrue(all(any(s['title']=='午间休息' for s in d['stops']) for d in p['days']))
  server.validate_plan(p,3)
 def test_cloud_failure_preserves_reference(self):
  with patch.object(server,'model',side_effect=RuntimeError('测试超时')):
   p=server.safe_plan({'need':'带父母吃三天','days':3})
  self.assertEqual(p['mode'],'local'); self.assertEqual(len(p['days']),3); self.assertIn('测试超时',p['reason'])
 def test_cloud_success_labeled(self):
  p=server.preview_plan({'need':'游西安','days':1})
  with patch.object(server,'model',return_value=p):
   result=server.safe_plan({'need':'游西安','days':1})
  self.assertEqual(result['mode'],'ai')
 def test_guide_local(self):
  with patch.dict('os.environ',{'DASHSCOPE_API_KEY':''}):
   p=server.guide({'question':'秦腔是什么？'})
  self.assertEqual(p['mode'],'local'); self.assertTrue(p['sources']); self.assertIn('秦腔',p['answer'])
if __name__=='__main__':unittest.main()
