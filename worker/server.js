const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const html=(data,status=200)=>new Response(data,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const modes=['family','mixed','pop','culture','custom'],levels=['easy','medium','hard'];
const modeLabel={family:'Famiglia',mixed:'Classico misto',pop:'Cultura pop',culture:'Cultura generale',custom:'Personalizzato'};
const levelLabel={easy:'Facile',medium:'Media',hard:'Impegnativa'};
async function hash(v){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))).map(x=>x.toString(16).padStart(2,'0')).join('')}
const canonical=v=>v.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const allowedWords=new Set(Object.values(WORD_GROUPS).flatMap(s=>s.split('|').map(canonical)));
async function decode(request){if(request.headers.get('sec-fetch-site')==='cross-site')throw new Error('cross-site');if(!(request.headers.get('content-type')||'').includes('application/json'))throw new Error('type');const body=await request.text();if(body.length>32000)throw new Error('body');const x=JSON.parse(body);if(!x||typeof x!=='object'||Array.isArray(x))throw new Error('json');return x}
const now=()=>new Date().toISOString();
function adminLayout(body){return '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ECO · Area gestore</title><style>body{margin:0;background:#141622;color:#fff8ee;font:16px/1.5 system-ui,sans-serif}main{max-width:1000px;margin:auto;padding:20px}a{color:#d7f875}h1{letter-spacing:-.04em;margin:10px 0;font-size:36px}h2{font-size:23px;margin-top:30px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.panel{background:#232538;border:1px solid #3a3d54;border-radius:16px;padding:15px;overflow-wrap:anywhere;margin:10px 0}.metric{font-size:35px;font-weight:900;color:#d7f875}small{color:#b7b9d1}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;min-width:620px}th,td{text-align:left;padding:9px;border-bottom:1px solid #3a3d54;vertical-align:top}th{color:#b7b9d1;font-size:14px}.comment{white-space:pre-wrap}button{font:inherit;background:#d7f875;color:#141622;padding:10px 14px;border:0;border-radius:10px;font-weight:700}</style><main><a href="/">ECO · Torna al gioco</a><h1>Area del gestore</h1>'+body+'</main></html>'}
async function ownerAuthorized(request){const user=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');return !!(user&&email&&(await hash(email.toLowerCase().trim()))===OWNER_HASH)}
async function admin(request,env){
if(!await ownerAuthorized(request)){
 if(!request.headers.get('oai-authenticated-user-id'))return html(adminLayout('<div class="panel"><h2>Accesso riservato</h2><p>Accedi con l’account ChatGPT del proprietario di ECO.</p><a target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin">Accedi con ChatGPT</a></div>'),401);
 return html(adminLayout('<p>Questo account non è autorizzato a consultare i dati.</p>'),403)
}
const [summary,cities,games,feedback]=await Promise.all([
env.DB.prepare('SELECT COUNT(*) AS started, SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) AS completed, COUNT(DISTINCT group_hash) AS groups, (SELECT COUNT(*) FROM feedback) AS feedback_count FROM games').first(),
env.DB.prepare("SELECT city, country, COUNT(*) AS n FROM games WHERE city<>'' OR country<>'' GROUP BY city,country ORDER BY n DESC,city LIMIT 100").all(),
env.DB.prepare('SELECT group_name,city,country,team_a,team_b,player_count,mode,difficulty,card_count,started_at,completed_at,score_a,score_b FROM games ORDER BY started_at DESC LIMIT 100').all(),
env.DB.prepare('SELECT f.comment,f.created_at,f.mode,f.card_count,g.group_name,g.city,g.country FROM feedback f LEFT JOIN games g ON f.session_id=g.id ORDER BY f.created_at DESC LIMIT 100').all()]);
const fmt=s=>s?esc(s.slice(0,16).replace('T',' ')+' UTC'):'—';
const ms=[['Partite avviate',summary?.started||0],['Terminate',summary?.completed||0],['Gruppi',summary?.groups||0],['Commenti',summary?.feedback_count||0]];
let b='<p>Statistiche delle sole partite condivise volontariamente, con località dichiarate dagli host. Non sono rilevazioni GPS.</p><div class="grid">'+ms.map(([n,v])=>'<div class="panel"><small>'+n+'</small><div class="metric">'+v+'</div></div>').join('')+'</div><h2>Partite per località</h2><div class="panel">'+(cities.results.length?cities.results.map(c=>'<div>'+esc([c.city,c.country].filter(Boolean).join(', '))+' — <strong>'+c.n+'</strong></div>').join(''):'Nessuna località registrata.')+'</div><h2>Ultime partite</h2><div class="panel scroll">'+(games.results.length?'<table><thead><tr><th>Inizio</th><th>Gruppo / luogo</th><th>Configurazione</th><th>Risultato</th></tr></thead><tbody>'+games.results.map(g=>'<tr><td>'+fmt(g.started_at)+'</td><td><strong>'+esc(g.group_name||'Anonimo')+'</strong><br><small>'+esc([g.city,g.country].filter(Boolean).join(', '))+'</small></td><td>'+g.player_count+' persone · '+g.card_count+' tessere<br><small>'+esc(modeLabel[g.mode]||g.mode)+' · '+esc(levelLabel[g.difficulty]||g.difficulty)+'</small></td><td>'+ (g.completed_at?esc(g.team_a)+' '+g.score_a+' – '+g.score_b+' '+esc(g.team_b):'Avviata')+'</td></tr>').join('')+'</tbody></table>':'Non ci sono ancora partite condivise.')+'</div><h2>Feedback degli utenti</h2>'+(feedback.results.length?feedback.results.map(f=>'<div class="panel"><small>'+fmt(f.created_at)+' · '+esc(f.group_name||'Anonimo')+' · '+esc([f.city,f.country].filter(Boolean).join(', '))+' · '+esc(modeLabel[f.mode]||f.mode)+'</small><p class="comment">'+esc(f.comment)+'</p></div>').join(''):'<div class="panel">Nessun commento per ora.</div>');
return html(adminLayout(b))
}
export default {async fetch(request,env){
const u=new URL(request.url),path=u.pathname;
try{
if(request.method==='GET'){
if(path==='/'||path==='/index.html')return html(PAGE_HTML);
if(path==='/words.js')return new Response(WORD_JS,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
if(path==='/admin')return admin(request,env);
return new Response('Non trovato',{status:404})}
if(request.method!=='POST'||!path.startsWith('/api/'))return json({error:'Not found'},404);
let x;try{x=await decode(request)}catch{return json({error:'Invalid request'},400)}
const db=env.DB;
if(path==='/api/history'){
if(!uuid(x.code))return json({error:'Invalid group code'},400);
const key=await hash(x.code.toLowerCase());
const {results}=await db.prepare("SELECT DISTINCT j.value AS word FROM games g, json_each(g.cards_json) j WHERE g.group_hash=? LIMIT 5000").bind(key).all();
return json({seen:results.map(r=>r.word).filter(w=>allowedWords.has(w))})
}
if(path==='/api/start'){
if(!uuid(x.code)||!Number.isInteger(x.count)||x.count<4||x.count>150||!Number.isInteger(x.players)||x.players<4||x.players>20||x.players%2||!modes.includes(x.mode)||!levels.includes(x.difficulty))return json({error:'Invalid configuration'},400);
const key=await hash(x.code.toLowerCase()),id=crypto.randomUUID(),cards=x.mode==='custom'?[]:[...new Set((Array.isArray(x.cards)?x.cards:[]).filter(w=>typeof w==='string'&&allowedWords.has(w)))].slice(0,150);
if(x.mode!=='custom'&&cards.length!==x.count)return json({error:'Invalid deck'},400);
const t=Array.isArray(x.teams)?x.teams:[];
await db.prepare('INSERT INTO games(id,group_hash,group_name,city,country,team_a,team_b,player_count,mode,difficulty,card_count,cards_json,started_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,key,text(x.group,80),text(x.city,80),text(x.country,80),text(t[0],30),text(t[1],30),x.players,x.mode,x.difficulty,x.count,JSON.stringify(cards),now()).run();
return json({id})
}
if(path==='/api/complete'){
if(!uuid(x.id)||!Array.isArray(x.scores)||x.scores.length!==2||x.scores.some(n=>!Number.isInteger(n)||n<0)||!Number.isInteger(x.turns)||x.turns<1||x.turns>10000)return json({error:'Invalid result'},400);
const g=await db.prepare('SELECT card_count,completed_at FROM games WHERE id=?').bind(x.id).first();
if(!g||x.scores[0]+x.scores[1]!==g.card_count*4)return json({error:'Invalid game'},400);
await db.prepare('UPDATE games SET completed_at=?,score_a=?,score_b=?,turns=? WHERE id=? AND completed_at IS NULL').bind(now(),x.scores[0],x.scores[1],x.turns,x.id).run();return json({ok:true})
}
if(path==='/api/feedback'){
if(!uuid(x.id)||!text(x.comment,2000)||!modes.includes(x.mode)||!Number.isInteger(x.count)||x.count<4||x.count>150)return json({error:'Invalid comment'},400);
let session=null;if(uuid(x.session)){const g=await db.prepare('SELECT id FROM games WHERE id=?').bind(x.session).first();if(g)session=g.id}
await db.prepare('INSERT OR IGNORE INTO feedback(id,session_id,comment,mode,card_count,created_at) VALUES(?,?,?,?,?,?)').bind(x.id,session,text(x.comment,2000),x.mode,x.count,now()).run();return json({ok:true})
}
return json({error:'Not found'},404)
}catch(e){console.error('ECO request failed',path,e?.message);return json({error:'Service temporarily unavailable'},503)}
}};
