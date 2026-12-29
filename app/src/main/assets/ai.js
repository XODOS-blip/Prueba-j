(function(g){
let enabled=false;
function setEnabled(v){enabled=!!v}
function isEnabled(){return enabled}
function chooseDominoMove({hand,left,right}){
if(!Array.isArray(hand)||!Number.isInteger(left)||!Number.isInteger(right))throw Error('Datos inválidos');
let c=[];
hand.forEach((t,i)=>{if(!Array.isArray(t)||t.length!==2||t.some(n=>!Number.isInteger(n)||n<0||n>6))return;
let [a,b]=t;let score=(a===b?2:0)-(a+b)*.15;
if(a===left||b===left)c.push({index:i,tile:[a,b],side:'izquierda',score});
if(a===right||b===right)c.push({index:i,tile:[a,b],side:'derecha',score});});
c.sort((a,b)=>b.score-a.score);return c[0]||null;
}
async function getChessBestMove(fen,opts={}){
if(!enabled)throw Error('Asistente desactivado');
if(typeof fen!=='string'||fen.trim().split(/\s+/).length<4)throw Error('FEN inválida');
return new Promise((resolve,reject)=>{let w;try{w=new Worker(opts.workerUrl||'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js')}catch(e){reject(e);return}
let done=false,t=setTimeout(()=>{if(!done){done=true;w.terminate();reject(Error('Tiempo agotado cargando Stockfish'))}},15000);
w.onmessage=e=>{let s=String(e.data||'');if(s==='uciok')w.postMessage('isready');if(s==='readyok'){w.postMessage('position fen '+fen);w.postMessage('go movetime '+(opts.moveTimeMs||700))}
let m=s.match(/^bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?|0000)/);if(m&&!done){done=true;clearTimeout(t);w.terminate();resolve(m[1]==='0000'?null:m[1])}};
w.onerror=()=>{if(!done){done=true;clearTimeout(t);w.terminate();reject(Error('No se pudo cargar Stockfish'))}};w.postMessage('uci');});
}
g.RaulersitoAI={setEnabled,isEnabled,chooseDominoMove,getChessBestMove};
})(window);
