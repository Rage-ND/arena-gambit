const crypto=require('crypto'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000;
const C={P:{hp:75,dmg:13,rt:.32},N:{hp:95,dmg:9,rt:.95,pel:6},B:{hp:85,dmg:11,rt:.45},R:{hp:130,dmg:62,rt:1.5},Q:{hp:105,dmg:6,rt:.085},K:{hp:170,dmg:38,rt:.7,melee:3}};
function gen(B,r,c){const p=B[r][c],col=p[0],t=p[1],o=[],ok=(R,C)=>R>=0&&R<8&&C>=0&&C<8;
 const add=(R,C)=>{if(!ok(R,C))return false;const q=B[R][C];if(q&&q[0]===col)return false;o.push([R,C]);return !q};
 const ray=ds=>ds.forEach(([a,b])=>{let R=r+a,C=c+b;while(add(R,C)){R+=a;C+=b}});
 const D=[[1,1],[1,-1],[-1,1],[-1,-1]],S=[[1,0],[-1,0],[0,1],[0,-1]];
 if(t=='P'){const d=col=='w'?-1:1,st=col=='w'?6:1;
  if(ok(r+d,c)&&!B[r+d][c]){o.push([r+d,c]);if(r==st&&!B[r+2*d][c])o.push([r+2*d,c])}
  for(const k of[-1,1])if(ok(r+d,c+k)&&B[r+d][c+k]&&B[r+d][c+k][0]!=col)o.push([r+d,c+k])}
 else if(t=='N')[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([a,b])=>add(r+a,c+b));
 else if(t=='K')D.concat(S).forEach(([a,b])=>add(r+a,c+b));
 else{if(t!='R')ray(D);if(t!='B')ray(S)}
 return o}
const srv=http.createServer((q,s)=>fs.readFile(path.join(__dirname,'public','index.html'),(e,d)=>{
 if(e){s.writeHead(500);return s.end('hata')}s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});s.end(d)}));
const hash=p=>crypto.createHash('sha256').update(p).digest(),fails=new Map();
const wss=new WebSocketServer({server:srv,maxPayload:2048}),rooms=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),int=v=>Number.isInteger(v)?v:-1;
const send=(s,o)=>s&&s.readyState===1&&s.send(JSON.stringify(o));
const all=(r,o)=>{send(r.p.w,o);send(r.p.b,o)};
const snap=(r,x)=>all(r,{t:'board',B:r.B,turn:r.turn,over:r.over,...x});
function fresh(r){const s='RNBQKBNR';r.B=[...Array(8)].map(()=>Array(8).fill(null));
 for(let i=0;i<8;i++){r.B[0][i]='b'+s[i];r.B[1][i]='bP';r.B[6][i]='wP';r.B[7][i]='w'+s[i]}r.turn='w';r.duel=null;r.over=0}
function promo(B){for(let c=0;c<8;c++){if(B[0][c]=='wP')B[0][c]='wQ';if(B[7][c]=='bP')B[7][c]='bQ'}}
function endDuel(r,win){const d=r.duel;if(!d||d.end)return;d.end=1;clearTimeout(d.timer);
 if(win=='time'){const ra=d.hp[d.a[0]]/C[d.a[1]].hp,rd=d.hp[d.d[0]]/C[d.d[1]].hp;win=ra>rd?d.a[0]:d.d[0]}
 all(r,{t:'dueldone',w:win});
 setTimeout(()=>{if(r.duel!==d)return;const aw=win==d.a[0];
  r.B[d.f[0]][d.f[1]]=null;r.B[d.t[0]][d.t[1]]=aw?d.a:d.d;promo(r.B);
  const kd=aw&&d.d[1]=='K'||!aw&&d.a[1]=='K';r.duel=null;
  if(kd)r.over=win;else r.turn=r.turn=='w'?'b':'w';snap(r)},1200)}
wss.on('connection',(s,req)=>{s.ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',')[0].trim();s.alive=true;s.on('pong',()=>s.alive=true);
 s.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
  if((m.t=='host'||m.t=='enter')&&!s.room){const f=fails.get(s.ip)||{n:0,u:0};
   if(Date.now()<f.u)return send(s,{t:'err',m:'Çok fazla yanlış deneme. 1 dakika bekle.'});
   const code=String(m.room||'').toUpperCase(),pass=String(m.pass||'');
   if(!/^[A-Z0-9]{3,8}$/.test(code)||pass.length<3||pass.length>16)return send(s,{t:'err',m:'Geçersiz kod veya şifre biçimi'});
   const hp=hash(pass);let r=rooms.get(code);
   if(m.t=='host'){if(r)return send(s,{t:'err',m:'Bu oda kodu kullanımda, başka bir kod seç'});
    if(rooms.size>=500)return send(s,{t:'err',m:'Sunucu dolu'});
    r={p:{w:s},B:[],turn:'w',duel:null,over:0,pass:hp};rooms.set(code,r);s.room=r;s.code=code;s.col='w';
    return send(s,{t:'joined',col:'w',room:code})}
   if(!r||!crypto.timingSafeEqual(r.pass,hp)){f.n++;if(f.n>=5){f.u=Date.now()+60000;f.n=0}fails.set(s.ip,f);
    return send(s,{t:'err',m:'Oda bulunamadı veya şifre yanlış'})}
   if(r.p.b)return send(s,{t:'err',m:'Oda dolu'});
   r.p.b=s;s.room=r;s.code=code;s.col='b';send(s,{t:'joined',col:'b',room:code});fresh(r);snap(r);return}
  const r=s.room;if(!r||!r.p.w||!r.p.b)return;const col=s.col,opp=col=='w'?'b':'w';
  if(m.t=='move'){if(r.over||r.duel||r.turn!==col)return;
   if(!Array.isArray(m.f)||!Array.isArray(m.to))return;
   const [fr,fc]=m.f.map(int),[tr,tc]=m.to.map(int);if([fr,fc,tr,tc].some(v=>v<0||v>7))return;
   const a=r.B[fr][fc];if(!a||a[0]!==col)return;
   if(!gen(r.B,fr,fc).some(x=>x[0]==tr&&x[1]==tc))return;
   const d=r.B[tr][tc];
   if(!d){r.B[tr][tc]=a;r.B[fr][fc]=null;promo(r.B);r.turn=opp;return snap(r)}
   const hp={[a[0]]:C[a[1]].hp,[d[0]]:C[d[1]].hp};
   r.duel={f:[fr,fc],t:[tr,tc],a,d,hp,last:{w:0,b:0},pos:{w:{x:0,z:9.5},b:{x:0,z:-9.5}},
    t0:Date.now()+1500,timer:setTimeout(()=>endDuel(r,'time'),47000)};
   all(r,{t:'duel',a,d,hp})}
  else if(m.t=='shot'){const d=r.duel;if(!d||d.end)return;
   const pc=d.a[0]==col?d.a:d.d,c=C[pc[1]],now=Date.now();
   if(now<d.t0-300||now-d.last[col]<c.rt*700)return;d.last[col]=now;let dm=0;
   if(m.m){const p=d.pos[col],q=d.pos[opp];if(!c.melee||Math.hypot(p.x-q.x,p.z-q.z)>c.melee+1.5)return;dm=c.dmg}
   else{if(c.melee)return;const n=clamp(int(m.n),0,c.pel||1),h=clamp(int(m.h),0,n);dm=(n+h)*c.dmg}
   if(!dm)return;d.hp[opp]=Math.max(0,d.hp[opp]-dm);all(r,{t:'hp',hp:d.hp});if(d.hp[opp]<=0)endDuel(r,col)}
  else if(m.t=='st'){const d=r.duel;if(!d||d.end)return;
   d.pos[col]={x:clamp(+m.x||0,-11,11),z:clamp(+m.z||0,-11,11)};
   send(r.p[opp],{t:'os',x:d.pos[col].x,z:d.pos[col].z})}
  else if(m.t=='again'&&r.over){fresh(r);snap(r)}});
 s.on('close',()=>{const r=s.room;if(!r)return;if(r.duel){clearTimeout(r.duel.timer);r.duel=null}
  if(s.col=='w'){const g=r.p.b;rooms.delete(s.code);if(g){g.room=null;send(g,{t:'closed'})}}
  else{if(r.p.b===s)delete r.p.b;send(r.p.w,{t:'left'})}})});
setInterval(()=>wss.clients.forEach(s=>{if(!s.alive)return s.terminate();s.alive=false;s.ping()}),30000);
srv.listen(PORT,()=>{console.log('Arena Gambit sunucusu: http://localhost:'+PORT);
 for(const l of Object.values(os.networkInterfaces()))for(const i of l)if(i.family=='IPv4'&&!i.internal)console.log('Aynı ağdaki arkadaş için: http://'+i.address+':'+PORT)});
