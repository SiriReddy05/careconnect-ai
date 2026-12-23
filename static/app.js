"use strict";
const $ = id => document.getElementById(id);
let session = null, config = null, current = null, busy = false, listening = false, speaking = false, muted = false, rec = null, recFinal = "", generation=0, beginTime = 0, finalSeconds = 0;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const canSpeak = "speechSynthesis" in window;
function notice(text=""){ $("notification").hidden=!text; $("notification").textContent=text; }
async function api(path,body){
 const response = await fetch("/api/"+path, {method:body===undefined?"GET":"POST",headers:body===undefined?{}:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 const data = await response.json();
 if(!response.ok) throw new Error(typeof data.detail==="string"?data.detail:"Request failed. Please try again.");
 return data;
}
function setStart(){ $("start").disabled=!config || !$("agree").checked || busy; }
function controls(){
 const active = current && current.state==="active";
 $("mic").disabled=!active||busy||speaking||!Recognition||current.turns>=current.limit;
 $("mic").classList.toggle("listening",listening); $("mic").setAttribute("aria-label",listening?"Stop speaking":"Start speaking");
 $("send").disabled=!active||busy||listening||current.turns>=current.limit; $("input").disabled=!active||busy||listening||current.turns>=current.limit;
 $("end").disabled=!active||busy; $("trainer").disabled=!active;
 $("replay").disabled=!active||busy||listening||speaking||!canSpeak||muted;
 $("mute").disabled=!canSpeak; $("reviewVoice").disabled=!active||busy||listening;
 setStart();
}
function status(text){$("voiceStatus").textContent=text;}
function updateTimer(){const sec = beginTime ? (current?.state==="active" ? Math.floor((Date.now()-beginTime)/1000) : finalSeconds) : 0; $("timer").textContent=String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");}
setInterval(updateTimer,1000);
function stopAudio(){
 generation++;
 if(rec){ try{rec.abort();}catch{} rec=null; } listening=false;
 if(canSpeak) window.speechSynthesis.cancel();
 speaking=false; controls();
}
function say(text, trainer=false){
 if(!canSpeak||muted){status("Ready for your next turn");controls();return;}
 window.speechSynthesis.cancel();
 const epoch=++generation;
 const utterance=new SpeechSynthesisUtterance(text);
 utterance.lang="en-AU"; utterance.rate=trainer?1:0.87; utterance.pitch=trainer?1:0.95;
 const voices=window.speechSynthesis.getVoices();
 const voice=voices.find(v=>v.lang.toLowerCase()==="en-au"&&/karen|catherine|female|tessa/i.test(v.name))||voices.find(v=>v.lang.toLowerCase()==="en-au")||voices.find(v=>v.lang.toLowerCase().startsWith("en-gb"))||voices.find(v=>v.lang.toLowerCase().startsWith("en"));
 if(voice) utterance.voice=voice;
 const finish=()=>{if(epoch!==generation)return;speaking=false;status(current?.state==="active"?"Ready when you are":"Session complete");controls();};
 speaking=true;status(trainer?"Trainer speaking…":"Margaret is speaking…");controls();
 utterance.onend=finish;utterance.onerror=()=>{finish();notice("Voice output unavailable. Read the response in the transcript.");};
 // Some browsers do not emit an end event after interrupted speech.
 setTimeout(()=>{if(epoch===generation&&speaking){window.speechSynthesis.cancel();finish();}},30000);
 window.speechSynthesis.speak(utterance);
}
function render(data){
 current=data;
 $("mood").textContent=data.state==="paused"?"Session paused":data.mood[0].toUpperCase()+data.mood.slice(1);
 $("mood").dataset.mood=data.mood;
 $("engine").textContent=data.mode==="gemini"?"Gemini AI · "+data.metrics.model:"Local rule-based practice · no AI API";
 $("turns").textContent=data.turns+" / "+data.limit+" turns";
 $("sessionState").textContent=data.state==="active"?"In progress":data.state==="paused"?"Paused":"Completed";
 const log=$("transcript");log.replaceChildren();
 data.messages.forEach(m=>{
   const row=document.createElement("div");row.className="message "+m.role.toLowerCase();
   const label=document.createElement("div");label.className="message-label";label.textContent=m.role==="Student"?"You":m.role;
   const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=m.text;row.append(label,bubble);
   if(m.source==="fallback"||m.source==="guardrail"){const src=document.createElement("span");src.className="source";src.textContent=m.source==="fallback"?"Local fallback · AI API unavailable":"Local safety guardrail";row.append(src);}
   log.append(row);
 });
 log.scrollTop=log.scrollHeight;
 if(data.state!=="active"){
  finalSeconds=Math.floor((Date.now()-beginTime)/1000);
  $("active").hidden=false; $("results").hidden=false; $("composer").hidden=true;document.querySelector(".review-choice").hidden=true;document.querySelector(".voice-controls").hidden=true; $("voiceStatus").hidden=true; $("turns").parentElement.hidden=true;
  $("resultBanner").classList.toggle("paused",data.state==="paused");
  $("resultEyebrow").textContent=data.state==="paused"?"TRAINER SUPPORT":"SESSION COMPLETE";
  $("resultTitle").textContent=data.state==="paused"?"Let's pause here.":"Your practice feedback";
  $("resultText").textContent=data.state==="paused"?"Please stop the roleplay and speak with your trainer or supervisor before restarting. Feedback below covers only the completed practice turns.":"Reflect on the conversation. A resident's refusal is not a failure; respecting their decision is part of good care.";
  $("feedback").replaceChildren();
  data.feedback.forEach(f=>{
    const box=document.createElement("div");box.className="criterion";const row=document.createElement("div");row.className="criterion-row";const name=document.createElement("strong");name.textContent=f.criterion;const tag=document.createElement("span");tag.className="tag "+(f.status==="Demonstrated"?"good":f.status==="Keep practising"?"concern":"");tag.textContent=f.status; const p=document.createElement("p");p.textContent=f.detail;row.append(name,tag);box.append(row,p);$("feedback").append(box);
  });
  const m=data.metrics; $("metrics").replaceChildren();
  const metrics=[["Practice turns",data.turns],["Last reply (server)",m.last_ms+" ms"],["AI requests",m.requests],["Input / output tokens",m.input_tokens+" / "+m.output_tokens],["Fallback turns",m.fallback_turns],["Paid-rate estimate",m.paid_estimate_usd===null?"Not calculated":"$"+m.paid_estimate_usd.toFixed(6)]];
  metrics.forEach(([label,val])=>{const cell=document.createElement("div");cell.className="metric";const s=document.createElement("strong"),l=document.createElement("span");s.textContent=val;l.textContent=label;cell.append(s,l);$("metrics").append(cell);});
  $("costNote").textContent="Estimated model usage from reported tokens, not a bill. Eligible free-tier requests cost $0; voice uses browser services. Failed requests may have unreported usage. Feedback is formative, not clinical.";
  $("results").scrollIntoView({behavior:"smooth",block:"nearest"});
 }
 updateTimer(); controls();
}
$("agree").addEventListener("change",setStart);
$("start").addEventListener("click",async()=>{
 if(busy)return;busy=true;controls();
 try{
  // Unlock speech synthesis in the same gesture when supported.
  if(canSpeak){window.speechSynthesis.resume();}
  const data=await api("start",{mode:$("mode").value});session=data.session_id;beginTime=Date.now();$("welcome").hidden=true;$("active").hidden=false;$("results").hidden=true;notice();
  render(data);busy=false;controls();
  say(data.messages[0].text);
  if(!Recognition)notice("Speech recognition is unavailable in this browser. Try desktop Chrome, or type instead.");
 }catch(e){alert(e.message);}finally{busy=false;controls();}
});
async function submit(text){
 if(!session||busy||current?.state!=="active"||!text.trim())return;
 stopAudio();busy=true;controls();status("Margaret is thinking…");notice();const epoch=generation;
 try{
   const data=await api("turn",{session_id:session,text:text.trim()});
   if(epoch!==generation)return;
   render(data);
   $("input").value="";
   if(data.source==="fallback")notice("Gemini API unavailable. This reply uses the local rule-based backup. Check your API key or quota.");
   if(data.source==="guardrail")notice("Local guardrail adjusted the model response.");
   busy=false;controls();const m=data.messages.at(-1);say(m.text,m.role==="Trainer");
 }catch(e){if(epoch===generation){$("input").value=text;notice(e.message);status("Please try again.");}}
 finally{busy=false;controls();}
}
$("composer").addEventListener("submit",e=>{e.preventDefault();submit($("input").value);});
$("mic").addEventListener("click",()=>{
 if(!Recognition||!session||busy||speaking)return;
 if(listening){rec?.stop();return;}
 stopAudio();const epoch=generation;const recognizer=new Recognition();rec=recognizer;recFinal="";
 recognizer.lang="en-AU";recognizer.continuous=false;recognizer.interimResults=true;recognizer.maxAlternatives=1;
 let err=false;
 recognizer.onstart=()=>{if(epoch!==generation)return;listening=true;notice();status("Listening… speak naturally");controls();};
 recognizer.onresult=e=>{if(epoch!==generation)return;let interim="";for(let i=e.resultIndex;i<e.results.length;i++){const phrase=e.results[i][0].transcript;if(e.results[i].isFinal)recFinal+=phrase+" ";else interim+=phrase;} $("input").value=(recFinal+interim).trim();};
 recognizer.onerror=e=>{if(epoch!==generation)return;err=true;notice("Microphone/speech recognition: "+e.error+". Allow microphone access, or type your message.");};
 recognizer.onend=()=>{if(epoch!==generation)return;rec=null;listening=false;controls();if(recFinal.trim()&&!err){
   if($("reviewVoice").checked){$("input").value=recFinal.trim();status("Review your transcript, then Send.");$("input").focus();}
   else submit(recFinal);
 }else status("Ready when you are");};
 try{recognizer.start();listening=true;controls();}catch(e){listening=false;rec=null;controls();notice("Could not start the microphone. Try again or type.");}
});
$("replay").addEventListener("click",()=>{const m=current?.messages.filter(m=>m.role==="Margaret").at(-1);if(m)say(m.text);});
$("mute").addEventListener("click",()=>{muted=!muted;$("mute").textContent=muted?"Unmute voice":"Mute voice";$("mute").setAttribute("aria-pressed",String(muted));if(muted){stopAudio();status("Voice muted");}});
async function finish(kind){
 if(!session||current?.state!=="active")return;
 stopAudio();busy=true;controls();notice(kind==="pause"?"Practice paused. Please contact your trainer now.":"Ending session…");status(kind==="pause"?"Trainer support requested":"Ending session…");
 try{
   const data=await api(kind,{session_id:session});
   render(data);notice();if(kind==="pause")say(data.messages.at(-1).text,true);
 }catch(e){notice(e.message);}finally{busy=false;controls();}
}
$("end").addEventListener("click",()=>finish("end"));
$("trainer").addEventListener("click",()=>finish("pause"));
$("restart").addEventListener("click",async()=>{
 stopAudio();if(session){try{await api("reset",{session_id:session});}catch{}}
 session=null;current=null;beginTime=0;finalSeconds=0;$("welcome").hidden=false;$("active").hidden=true;$("results").hidden=true;$("composer").hidden=false;document.querySelector(".review-choice").hidden=false;document.querySelector(".voice-controls").hidden=false;$("voiceStatus").hidden=false;$("turns").parentElement.hidden=false;
 $("sessionState").textContent="Not started";$("mood").textContent="Reluctant";$("mood").dataset.mood="reluctant";$("input").value="";notice();updateTimer();controls();
});
api("config").then(c=>{config=c;$("mode").options[0].disabled=!c.gemini_available;if(!c.gemini_available)$("mode").value="rule-based";$("engine").textContent=c.gemini_available?"Gemini available · local fallback enabled":"Local practice available · Gemini key not configured";controls();}).catch(e=>{$("engine").textContent="Cannot connect to local server. Reload after starting Python.";});
