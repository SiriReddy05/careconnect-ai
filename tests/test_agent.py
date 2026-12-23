import unittest
from agent import Session, turn, pause, feedback, snapshot, request_gemini, PAUSE
from app import app
from fastapi.testclient import TestClient
from unittest.mock import patch
import json

class LogicTests(unittest.TestCase):
 def test_patient_and_rushed(self):
  s=Session("rule-based")
  turn(s,"Would you prefer a shower after breakfast? No rush, we can wait.")
  self.assertEqual(s.mood,"reassured")
  turn(s,"You have to shower now. Hurry up.")
  self.assertEqual(s.mood,"guarded")
  self.assertIn("don't want",s.messages[-1]["text"])
  self.assertEqual(feedback(s)[1]["status"],"Keep practising")
 def test_remembers_previous_turn(self):
  s=Session("rule-based")
  turn(s,"Would you prefer a shower after breakfast?")
  turn(s,"What did we agree to earlier?")
  self.assertIn("after breakfast",s.messages[-1]["text"])
 def test_distress_bypasses_model(self):
  s=Session("gemini")
  def never(*args): self.fail("Model should not be called for clear distress")
  self.assertEqual(turn(s,"I genuinely feel overwhelmed and I can't handle this anymore.","fake",never),"safety")
  self.assertEqual(s.state,"paused");self.assertEqual(s.messages[-1]["role"],"Trainer")
  self.assertIn("trainer",s.messages[-1]["text"])
  with self.assertRaises(ValueError): turn(s,"Hello")
 def test_contextual_model_distress(self):
  s=Session("gemini")
  result={"distress":True,"reply":"ignored","mood":"guarded","communication":"neutral","consent":"neutral","dignity":"neutral"}
  turn(s,"The room is spinning and I feel like I need to leave.","fake",lambda *a:(result,120,50))
  self.assertEqual(s.state,"paused")
  self.assertEqual(s.input_tokens,120)
 def test_gemini_receives_history_and_usage(self):
  s=Session("gemini")
  def model(history,key):
   self.assertEqual(history[-2]["role"],"Margaret")
   self.assertEqual(key,"fake")
   return {"reply":"Thank you for asking, dear.","distress":False,"mood":"reassured","communication":"supportive","consent":"supportive","dignity":"supportive"},300,50
  self.assertEqual(turn(s,"May I help you, Margaret?","fake",model),"gemini")
  self.assertEqual(snapshot(s)["metrics"]["input_tokens"],300)
 def test_fallback_clear_and_safe(self):
  s=Session("gemini")
  def fail(*a):raise OSError("quota")
  self.assertEqual(turn(s,"Would you prefer after breakfast?","fake",fail),"fallback")
  self.assertEqual(s.fallback_turns,1)
  self.assertEqual(s.messages[-1]["source"],"fallback")
 def test_explicit_pressure_guardrail(self):
  s=Session("gemini")
  result={"reply":"Yes, I'll shower!","distress":False,"mood":"reassured","communication":"supportive","consent":"supportive","dignity":"supportive"}
  self.assertEqual(turn(s,"You have to shower now.","fake",lambda *a:(result,100,20)),"guardrail")
  self.assertEqual(s.mood,"guarded")
 def test_new_session_no_memory(self):
  a=Session("rule-based"); b=Session("rule-based")
  turn(a,"Would you prefer after breakfast?")
  self.assertEqual(b.facts,{})
  self.assertEqual(len(b.messages),1)
 def test_feedback_not_observed(self):
  s=Session("rule-based")
  self.assertTrue(all(f["status"]=="Not yet observed" for f in feedback(s)))
 def test_manual_pause(self):
  s=Session("rule-based");pause(s)
  self.assertEqual(s.messages[-1]["text"],PAUSE)
 def test_rest_request_and_thinking_tokens(self):
  s=Session("rule-based")
  captured={}
  class FakeResponse:
   def __enter__(self):return self
   def __exit__(self,*a):return False
   def read(self):return json.dumps({"candidates":[{"content":{"parts":[{"thought":True,"text":"hidden"},{"text":json.dumps({"reply":"Thank you, dear.","mood":"reassured","distress":False,"communication":"supportive","consent":"supportive","dignity":"neutral"})}]}}],"usageMetadata":{"promptTokenCount":111,"candidatesTokenCount":22,"thoughtsTokenCount":33}}).encode()
  def mocked(request,timeout):
   captured["data"]=json.loads(request.data);captured["key"]=request.get_header("X-goog-api-key");return FakeResponse()
  s.messages.append({"role":"Student","text":"May I help?"})
  with patch("urllib.request.urlopen",mocked):
   result,ins,outs=request_gemini(s.messages,"test-key")
  self.assertEqual((ins,outs),(111,55))
  self.assertEqual(captured["key"],"test-key")
  self.assertIn("Margaret's opening line",captured["data"]["contents"][0]["parts"][0]["text"])
  self.assertEqual(result["reply"],"Thank you, dear.")

class ApiTests(unittest.TestCase):
 def test_full_lifecycle(self):
  with TestClient(app) as c:
   self.assertEqual(c.get("/").status_code,200)
   data=c.post("/api/start",json={"mode":"rule-based"}).json()
   sid=data["session_id"]
   res=c.post("/api/turn",json={"session_id":sid,"text":"Would you prefer after breakfast?"})
   self.assertEqual(res.status_code,200);self.assertEqual(res.json()["mood"],"reassured")
   ended=c.post("/api/end",json={"session_id":sid}).json()
   self.assertEqual(ended["state"],"ended");self.assertEqual(len(ended["feedback"]),3)
   self.assertEqual(c.post("/api/turn",json={"session_id":sid,"text":"Hello"}).status_code,400)
   c.post("/api/reset",json={"session_id":sid})
   self.assertEqual(c.post("/api/end",json={"session_id":sid}).status_code,404)
 def test_cross_origin(self):
  with TestClient(app) as c:
   self.assertEqual(c.post("/api/start",json={"mode":"rule-based"},headers={"origin":"https://unrelated.example"}).status_code,403)

if __name__=="__main__":unittest.main()
