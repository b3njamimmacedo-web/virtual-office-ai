const express = require('express');
const { WebSocketServer } = require('ws');
const { execSync } = require('child_process');
const path = require('path');
const http = require('http');
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
app.use(express.static(path.join(__dirname)));
app.use(express.json());
const SESSIONS = ['claude','orchestrator','nexus','intel','meeting'];
const agentState = {};
SESSIONS.forEach(s => { agentState[s] = {status:'idle',action:'waiting',lastLine:'',tool:null,output:[]}; });
function captureSession(session) {
  try { return require('child_process').execSync('tmux capture-pane -t '+session+' -p -J 2>/dev/null | tail -20',{timeout:2000}).toString(); }
  catch(e) { return ''; }
}
function detectState(text) {
  if (!text) return {status:'idle',action:'waiting',tool:null};
  const lines = text.split('\n').filter(l=>l.trim());
  const last = lines[lines.length-1]||'';
  const recent = lines.slice(-5).join('\n').toLowerCase();
  if (recent.includes('auto-updating')||recent.includes('installing')) return {status:'busy',action:'updating',tool:'system'};
  if (recent.includes('writing')||recent.includes('write(')||recent.includes('edit(')) return {status:'working',action:'typing',tool:'write'};
  if (recent.includes('reading')||recent.includes('read(')||recent.includes('glob(')) return {status:'working',action:'reading',tool:'read'};
  if (recent.includes('bash(')||recent.includes('executing')||recent.includes('running')) return {status:'working',action:'executing',tool:'bash'};
  if (recent.includes('webfetch')||recent.includes('websearch')||recent.includes('searching')) return {status:'working',action:'searching',tool:'web'};
  if (recent.includes('task(')||recent.includes('spawning')) return {status:'working',action:'delegating',tool:'task'};
  if (last.includes('?')||last.includes('>')) return {status:'idle',action:'waiting',tool:null};
  if (recent.length>50) return {status:'working',action:'processing',tool:'process'};
  return {status:'idle',action:'idle',tool:null};
}
function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(c=>{ if(c.readyState===1) c.send(msg); });
}
setInterval(()=>{
  SESSIONS.forEach(session=>{
    const out = captureSession(session);
    const state = detectState(out);
    const lines = out.split('\n').filter(l=>l.trim()).slice(-6);
    const lastLine = lines[lines.length-1]||'';
    const prev = agentState[session];
    const changed = prev.status!==state.status||prev.action!==state.action||prev.lastLine!==lastLine;
    if(changed){
      agentState[session]={...state,lastLine,output:lines};
      broadcast({type:'agent_update',session,...agentState[session],output:lines});
    }
  });
},800);
app.get('/api/status',(req,res)=>{
  const result={};
  SESSIONS.forEach(s=>{result[s]=agentState[s];});
  res.json(result);
});
app.post('/api/send',(req,res)=>{
  const {session,command}=req.body;
  if(!session||!command) return res.status(400).json({error:'missing params'});
  if(!SESSIONS.includes(session)) return res.status(400).json({error:'invalid session'});
  try {
    const safe=command.replace(/'/g,"'\\''");
    require('child_process').execSync("tmux send-keys -t "+session+" '"+safe+"' Enter",{timeout:3000});
    res.json({ok:true});
  } catch(e){ res.status(500).json({error:e.message}); }
});
const PORT=8082;
server.listen(PORT,'0.0.0.0',()=>{ console.log('Virtual Office running on http://0.0.0.0:'+PORT); });
