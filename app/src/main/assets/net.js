/* Multijugador local. El anfitrión (puesto 0) tiene el estado y valida todo. */
let role=null,conn={},seats=[],view=null,game='domino',host=0,pin='',code='',sel=null,timer=null,points=[];
const $=id=>document.getElementById(id);
const me=localStorage.getItem('pid')||Math.random().toString(36).slice(2);localStorage.setItem('pid',me);
const localDom=renderDom;renderDom=()=>role==='host'?sync():localDom();
const say=t=>$('netStatus').textContent=t;
const tx=(id,o)=>Lan.send(id,JSON.stringify(o));
const enc=ip=>ip.split('.').reduce((n,x)=>n*256+ +x,0).toString(36).toUpperCase();
const dec=c=>{let n=parseInt(c,36);return[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.')};
function button(parent,text,fn,cls){const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(cls)b.className=cls;$(parent).appendChild(b)}
function createRoom(){
  const ip=window.Lan&&Lan.ip();if(!ip)return say('Activa el Wi-Fi o el punto de acceso (solo funciona en la app).');
  if(!Lan.host())return say('No se pudo abrir la sala.');
  role='host';conn={};view=null;dom=chess=null;pin=String(1000+Math.random()*9000|0);code=enc(ip)+'-'+pin;seats=[{pid:me,id:0}];lobby();
}
function joinRoom(){
  const m=$('code').value.trim().toUpperCase().match(/^([0-9A-Z]+)-(\d{4})$/);
  if(!m||!window.Lan)return say('Escribe el código completo, por ejemplo 1HGE041-1234.');
  role='guest';code=m[0];pin=m[2];say('Conectando…');Lan.join(dec(m[1]));
}
function lobby(){say(`Sala ${code} · Conectados: ${seats.filter(s=>s.id!==null).length}`)}
function onNet(type,id,data){
  if(role==='guest'){
    if(type==='open'){host=id;tx(id,{t:'hello',pid:me,pin})}
    else if(type==='data'){const m=JSON.parse(data);if(m.t==='view'){view=m.v;draw()}else say(m.msg)}
    else{say('Conexión perdida. Reconectando…');setTimeout(()=>{if(role==='guest')Lan.join(dec(code.split('-')[0]))},2000)}
    return;
  }
  if(role!=='host')return;
  if(type==='close'){const s=seats[conn[id]];if(s&&s.id===id){s.id=null;s.lost=Date.now()}delete conn[id];lobby();sync();return}
  if(type!=='data')return;
  let m;try{m=JSON.parse(data)}catch(e){return}
  if(m.t==='hello'){
    let n=seats.findIndex(s=>s.pid===m.pid);
    if(m.pin!==pin)return tx(id,{t:'info',msg:'Código incorrecto.'});
    if(n<0){if(dom||chess||seats.length>=4)return tx(id,{t:'info',msg:'La sala está llena o ya empezó.'});n=seats.push({pid:m.pid})-1}
    seats[n].id=id;conn[id]=n;tx(id,{t:'info',msg:`Conectado. Eres el jugador ${n+1}. Esperando al anfitrión.`});lobby();sync();
  }else if(conn[id]!==undefined)act(conn[id],m);
}
function start(g){
  if(role!=='host')return say('Primero crea una sala.');
  game=g;sel=null;clearTimeout(timer);timer=null;
  if(g==='domino'){chess=null;const n=$('netMode').value;$('players').value=n==='2'?2:4;$('mode').value=n==='t'?'teams':'individual';newDomino()}
  else{dom=null;chess={b:startBoard(),turn:'w'};sync()}
}
function act(seat,m){
  if(game==='domino'&&dom&&!dom.done&&seat===dom.turn){
    const moves=domMoves(dom.hands[seat]);
    if(m.t==='pass'){if(!moves.length)passDomino()}
    else{const x=moves.find(x=>x.i===m.i&&x.side===m.side);if(x)playDom(x)}
  }else if(game==='chess'&&chess&&seat===(chess.turn==='w'?0:1)){
    const x=legal(chess.b,chess.turn).find(x=>x.from===m.from&&x.to===m.to);
    if(x){chess.b=apply(chess.b,x.from,x.to);chess.turn=chess.turn==='w'?'b':'w';sync()}
  }
}
/* La computadora juega: puesto vacío, desconectado más de 30 s, o Raúlersito en automático. */
function isBot(n){if(n===0)return automatico;const s=seats[n];return!s||(s.id===null&&Date.now()-s.lost>30000)}
function botMove(){
  timer=null;
  const n=game==='domino'?dom&&!dom.done&&dom.turn:chess&&(chess.turn==='w'?0:1);
  if(typeof n!=='number')return;
  if(!isBot(n)){if(n&&seats[n]&&seats[n].id===null)timer=setTimeout(botMove,1000);return}
  if(game==='domino'){
    const x=LocalAI.chooseDominoMove({hand:dom.hands[n],left:dom.left,right:dom.right,first:!dom.line.length});
    act(n,x?{i:x.index,side:x.side}:{t:'pass'});
  }else{
    const sign=chess.turn==='b'?1:-1,val=m=>sign*score(apply(chess.b,m.from,m.to));
    const x=legal(chess.b,chess.turn).sort((a,b)=>val(b)-val(a))[0];if(x)act(n,x);
  }
}
function viewFor(n){
  if(game==='chess')return chess&&{game,seat:n,b:chess.b,turn:chess.turn,moves:n<2&&n===(chess.turn==='w'?0:1)?legal(chess.b,chess.turn):[],
    text:legal(chess.b,chess.turn).length?(check(chess.b,chess.turn)?'Jaque. ':'')+'Juegan '+(chess.turn==='w'?'blancas':'negras'):check(chess.b,chess.turn)?'Jaque mate. Ganan '+(chess.turn==='w'?'negras':'blancas'):'Tablas por ahogado'};
  if(!dom)return null;
  if(dom.done&&!dom.counted){
    dom.counted=true;const sums=dom.hands.map(h=>h.flat().reduce((a,b)=>a+b,0));
    let w=typeof dom.winner==='number'?dom.winner:dom.winner.startsWith('Equipo')?(dom.winner.includes('1+3')?0:1):+dom.winner.split(' ')[1]-1;
    const team=dom.mode==='teams';
    points[w]=(points[w]||0)+sums.reduce((a,v,i)=>a+((team?i%2!==w%2:i!==w)?v:0),0);
    dom.result=(team?'Gana el equipo '+(w%2?'2+4':'1+3'):'Gana el jugador '+(w+1))+' · Puntos: '+Array.from({length:team?2:dom.hands.length},(_,i)=>points[i]||0).join(' / ');
  }
  return{game,seat:n,line:dom.line,hand:dom.hands[n]||[],turn:dom.turn,moves:!dom.done&&n===dom.turn?domMoves(dom.hands[n]):[],
    text:dom.done?dom.result:`Turno del jugador ${dom.turn+1} · Tú eres el ${n+1} · Pozo ${dom.stock.length} · Fichas ${dom.hands.map(h=>h.length).join('/')}`};
}
function sync(){
  seats.forEach((s,n)=>{if(n&&s.id!==null){const v=viewFor(n);if(v)tx(s.id,{t:'view',v})}});
  const v=viewFor(0);if(v){view=v;draw()}
  if(!timer)timer=setTimeout(botMove,700);
}
function send(m){if(role==='host'){if(!automatico)act(0,m)}else tx(host,m)}
function draw(){
  const v=view;$('netGame').textContent=v.text;['netTable','netHand','netBoard'].forEach(i=>$(i).innerHTML='');
  if(v.game==='domino'){
    v.line.forEach(t=>button('netTable',t.join(' | '),null,'tile'));
    v.hand.forEach((t,i)=>{const ms=v.moves.filter(m=>m.i===i);
      if(!ms.length)button('netHand',t.join(' | '),null,'tile');
      else ms.forEach(m=>button('netHand',t.join(' | ')+(m.side==='inicio'?'':m.side==='izquierda'?' ◀':' ▶'),()=>send({i,side:m.side}),'tile selected'))});
    if(v.seat===v.turn&&!v.moves.length&&!v.text.startsWith('Gana'))button('netHand','Robar / pasar',()=>send({t:'pass'}));
  }else for(let k=0;k<64;k++){
    const i=v.seat===1?63-k:k;
    button('netBoard',glyph[v.b[i]]||'',()=>{
      const m=v.moves.find(m=>m.from===sel&&m.to===i);
      if(m){sel=null;send(m)}else{sel=i;draw()}
    },'sq '+(((i>>3)+i%8)%2?'dark':'light')+(i===sel?' selected':'')+(v.moves.some(m=>m.from===sel&&m.to===i)?' target':''));
  }
}

/* Asistente de voz, solo para la cuenta Raúlersito. */
let said='';
function tip(key,make){if(!isAdmin||!$('voice').checked||automatico||key===said)return;said=key;const t=make();if(t&&window.Lan)Lan.speak(t)}
function dominoTip(hand,line){
  const x=LocalAI.chooseDominoMove({hand,left:line[0]?.[0],right:line[line.length-1]?.[1],first:!line.length});
  return x?`Juega la ficha ${x.tile[0]} con ${x.tile[1]}${x.side==='inicio'?'':', por la '+x.side}`:'No tienes jugada. Roba o pasa';
}
function chessTip(b,moves,flip){
  const sign=b[moves[0]?.from]?.[0]==='b'?1:-1,val=m=>sign*score(apply(b,m.from,m.to));
  const x=[...moves].sort((a,z)=>val(z)-val(a))[0];if(!x)return'';
  const at=i=>{const v=flip?63-i:i;return`columna ${v%8+1} fila ${8-(v>>3)}`};
  return`Mueve de ${at(x.from)} a ${at(x.to)}`;
}
const draw0=draw;draw=()=>{draw0();const v=view;if(v.moves.length||(v.game==='domino'&&v.turn===v.seat&&!v.text.startsWith('Gana')))
  tip(JSON.stringify([v.line,v.hand,v.b]),()=>v.game==='domino'?dominoTip(v.hand,v.line):chessTip(v.b,v.moves,v.seat===1))};
const dom1=renderDom;renderDom=()=>{dom1();if(!role&&dom&&!dom.done&&dom.turn===0)tip(JSON.stringify([dom.line,dom.hands[0]]),()=>dominoTip(dom.hands[0],dom.line))};
const chess0=renderChess;renderChess=()=>{chess0();if(!role&&chess&&chess.turn==='w')tip(JSON.stringify(chess.b),()=>chessTip(chess.b,legal(chess.b,'w'),false))};

/* Panel de administrador: cada acción verifica el permiso en la app. */
let banned=new Set();
function adm(fn){if(!allowed())return;fn();panel()}
function match(k){
  if(role==='guest')return alert('Solo el anfitrión maneja la partida.');
  if(!role)createRoom();if(!role)return alert($('netStatus').textContent);
  if(k!=='c')$('netMode').value=k;start(k==='c'?'chess':'domino');show('online');
}
function endMatch(){if(role!=='host')return;clearTimeout(timer);timer=null;dom=chess=view=null;clear('Partida terminada por el anfitrión.');seats.forEach((s,n)=>{if(n&&s.id!==null)tx(s.id,{t:'end'})})}
function clear(t){['netTable','netHand','netBoard'].forEach(i=>$(i).innerHTML='');$('netGame').textContent=t}
function kick(n){const s=seats[n];if(!s)return;banned.add(s.pid);if(s.id!==null){tx(s.id,{t:'bye'});Lan.drop(s.id);delete conn[s.id]}seats[n]={pid:null,id:null,lost:0};sync()}
function closeRoom(){
  if(role==='host')seats.forEach((s,n)=>{if(n&&s.id!==null){tx(s.id,{t:'bye'});Lan.drop(s.id)}});
  role=null;clearTimeout(timer);timer=null;dom=chess=view=null;seats=[];conn={};banned=new Set();clear('');say('Sala cerrada.');setTimeout(()=>{if(!role)Lan.close()},500);
}
const onNet0=onNet;onNet=(type,id,data)=>{
  if(type==='data'){let m;try{m=JSON.parse(data)}catch(e){return}
    if(role==='guest'&&m.t==='bye'){role=null;view=null;clear('');say('El anfitrión cerró tu conexión.');Lan.close();return}
    if(role==='guest'&&m.t==='end'){view=null;clear('Partida terminada.');return}
    if(role==='host'&&m.t==='hello'){
      if(banned.has(m.pid))return tx(id,{t:'bye'});
      const free=seats.findIndex((s,n)=>n&&!s.pid);
      if(m.pin===pin&&free>0&&!seats.some(s=>s.pid===m.pid))seats[free].pid=m.pid;
    }
  }
  onNet0(type,id,data);
};
/* Automático también cuando el administrador entra como invitado. */
let waiting=false;
const draw1=draw;draw=()=>{draw1();if(role!=='guest'||!automatico||!allowed()||waiting)return;waiting=true;setTimeout(()=>{
  waiting=false;const v=view;if(role!=='guest'||!automatico||!v)return;
  if(v.game==='domino'){if(v.turn!==v.seat||v.text.startsWith('Gana'))return;
    const x=LocalAI.chooseDominoMove({hand:v.hand,left:v.line[0]?.[0],right:v.line[v.line.length-1]?.[1],first:!v.line.length});
    send(x?{i:x.index,side:x.side}:{t:'pass'});
  }else{const s=v.seat?1:-1,val=m=>s*score(apply(v.b,m.from,m.to));const x=[...v.moves].sort((a,z)=>val(z)-val(a))[0];if(x)send(x)}
},800)};
function panel(){
  if(!allowed()||$('admin').classList.contains('hidden'))return;
  const chip=(t,on)=>{const e=document.createElement('span');e.className='flag'+(on?' on':'');e.textContent=t+': '+(on?'SÍ':'NO');$('flags').appendChild(e)};
  $('flags').innerHTML='';chip('Automático',automatico);chip('Voz',$('voice').checked);chip('Sala abierta',role==='host');chip('En partida',!!(dom&&!dom.done||chess));
  $('roomInfo').textContent=role==='host'?`Código: ${code} · Anfitrión: este teléfono`:role==='guest'?`Invitado en la sala ${code}`:'Sin sala.';
  const list=$('playerList');list.innerHTML='';if(role!=='host')return;
  const turn=dom&&!dom.done?dom.turn:chess?(chess.turn==='w'?0:1):-1;
  seats.forEach((s,n)=>{const p=document.createElement('p');
    p.textContent=`Jugador ${n+1}${n?'':' (anfitrión)'} · ${!n?(automatico?'automático':'conectado'):!s.pid?'computadora':s.id!==null?'conectado':'desconectado'}${n===turn?' · JUGANDO':''}`;
    list.appendChild(p);if(n&&s.pid)button('playerList','Expulsar',()=>adm(()=>kick(n)))});
}
if(window.setInterval)setInterval(panel,1000);
/* Fichas con puntos, como en el diseño 3D. */
const PIPS=['','4','2 6','2 4 6','0 2 6 8','0 2 4 6 8','0 2 3 5 6 8'];
const half=n=>'<span class="h">'+Array.from({length:9},(_,i)=>`<i class="${PIPS[n].split(' ').includes(''+i)?'d':''}"></i>`).join('')+'</span>';
function pips(){document.querySelectorAll('.tile').forEach(e=>{const m=e.textContent.match(/^\s*(\d) \| (\d)(.*)$/);if(m){e.setAttribute('aria-label',m[1]+' y '+m[2]);e.innerHTML=half(+m[1])+half(+m[2])+m[3]}})}
if(window.MutationObserver)new MutationObserver(pips).observe(document.body,{childList:true,subtree:true});
