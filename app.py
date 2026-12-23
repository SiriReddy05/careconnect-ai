"""Local FastAPI application. API keys and session state never enter browser storage."""
import os, secrets, threading, time
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from agent import Session, turn, pause, snapshot, MODEL

KEY = os.getenv("GEMINI_API_KEY","").strip()
app = FastAPI(title="CareConnect — Margaret", docs_url=None, redoc_url=None, openapi_url=None)
sessions = {}
registry = threading.Lock()
TTL=3600
ROOT=Path(__file__).parent
class Start(BaseModel):
    mode: str = "gemini"
class SessionID(BaseModel):
    session_id: str = Field(min_length=20,max_length=100)
class Turn(SessionID):
    text: str = Field(min_length=1,max_length=1500)

@app.middleware("http")
async def secure(request:Request, call_next):
    origin=request.headers.get("origin")
    if request.method=="POST" and origin and origin != str(request.base_url).rstrip("/"):
        return JSONResponse({"detail":"Request from another origin rejected"},status_code=403)
    response=await call_next(request)
    response.headers["Cache-Control"]="no-store"
    response.headers["X-Content-Type-Options"]="nosniff"
    response.headers["Content-Security-Policy"]="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    return response

def clean():
    now=time.monotonic()
    for sid,(s,lock) in list(sessions.items()):
        if now-s.created>TTL and not lock.locked(): sessions.pop(sid,None)

def get(sid):
    with registry:
        clean()
        entry=sessions.get(sid)
    if not entry: raise HTTPException(404,"Session expired. Start a new session.")
    return entry

@app.get("/api/config")
def config():
    return {"gemini_available":bool(KEY),"model":MODEL}

@app.post("/api/start")
def start(data:Start):
    if data.mode not in ("gemini","rule-based"): raise HTTPException(400,"Unknown mode")
    if data.mode=="gemini" and not KEY: raise HTTPException(400,"Configure GEMINI_API_KEY first, or choose local practice.")
    with registry:
        clean()
        if len(sessions)>=64: raise HTTPException(429,"Too many sessions. Restart the local server.")
        sid=secrets.token_urlsafe(24)
        s=Session(mode=data.mode)
        sessions[sid]=(s,threading.Lock())
    return {"session_id":sid,**snapshot(s)}

@app.post("/api/turn")
def send(data:Turn):
    s,lock=get(data.session_id)
    with lock:
        try: source=turn(s,data.text,KEY)
        except ValueError as e: raise HTTPException(400,str(e))
        return {"source":source,**snapshot(s)}

@app.post("/api/end")
def end(data:SessionID):
    s,lock=get(data.session_id)
    with lock:
        if s.state=="active": s.state="ended"
        return snapshot(s)

@app.post("/api/pause")
def stop(data:SessionID):
    s,lock=get(data.session_id)
    with lock:
        if s.state=="active": pause(s)
        return snapshot(s)

@app.post("/api/reset")
def reset(data:SessionID):
    with registry: sessions.pop(data.session_id,None)
    return {"ok":True}

app.mount("/",StaticFiles(directory=ROOT/"static",html=True),name="web")

if __name__=="__main__":
    import uvicorn
    uvicorn.run(app,host="127.0.0.1",port=int(os.getenv("PORT","8000")),access_log=False)
