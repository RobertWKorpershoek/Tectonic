// Gedeelde onderdelen voor de puzzelpagina's: opslag, timer, niveaus, codes,
// puzzels maken op de achtergrond (Web Worker) en een voorraad per niveau voor offline spelen.
const $=id=>document.getElementById(id);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const cap=e=>{try{$('board').setPointerCapture(e.pointerId)}catch(_){}};
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

function Shell(o){
  // o: {key, prefix, worker, generate, load(p,state), state(), hasLevel(d)}
  const DIFFS=[1,2,3,4,5,6,7,8,9],POOL=3,PK=o.key+'-pool',GK=o.key+'-game';
  const BK=typeof BOOK!=='undefined'?BOOK.page:null;
  const S={P:null,secs:0,solved:false,help:false,BK};
  let tick=null,want=null,worker=null,wq=[],wbusy=null;
  $('tabs').innerHTML=DIFFS.map(d=>`<button data-d="${d}" aria-pressed="false">${d}</button>`).join('');
  S.msg=t=>{$('msg').textContent=t||''};
  S.startTimer=()=>{clearInterval(tick);tick=setInterval(()=>{if(!S.solved&&!document.hidden){S.secs++;$('timer').textContent=fmt(S.secs);if(S.secs%5===0)S.save()}},1000)};
  try{worker=new Worker(o.worker);worker.onmessage=e=>{const j=wbusy;wbusy=null;j.done(e.data.p);pump()};
    worker.onerror=()=>{worker=null;if(wbusy){const j=wbusy;wbusy=null;wq.unshift(j);pump()}}}catch(e){worker=null}
  function pump(){
    if(wbusy)return;if(!wq.length&&!BK)fillPool();if(!wq.length)return;
    wbusy=wq.shift();
    if(worker)worker.postMessage({diff:wbusy.diff,seed:wbusy.seed});
    else setTimeout(()=>{const j=wbusy;wbusy=null;j.done(o.generate(j.diff,j.seed));pump()},30);
  }
  const rnd=()=>1+Math.floor(Math.random()*99999);
  function fillPool(){
    const pool=store.get(PK)||{},cur=S.P?S.P.diff:3;
    for(const d of [cur,...DIFFS.filter(x=>x!==cur)])if((pool[d]||[]).length<POOL){
      wq.push({diff:d,seed:rnd(),done:p=>{if(!p)return;const pl=store.get(PK)||{};(pl[d]=pl[d]||[]).push(p);store.set(PK,pl);if(want===d){want=null;S.newPuzzle(d)}}});return}
  }
  S.newPuzzle=(diff,seed)=>{
    if(seed==null){
      const pool=store.get(PK)||{};
      if(pool[diff]&&pool[diff].length){const p=pool[diff].shift();store.set(PK,pool);want=null;S.load(p,null);S.save();pump();return}
      seed=rnd();want=diff;
    }else want=null;
    S.msg(diff>=8?'Puzzel maken… (kan even duren)':'Puzzel maken…');
    wq.unshift({diff,seed,done:p=>{if(want!==null&&want!==diff)return;want=null;if(!p){S.msg('Kon geen puzzel maken, probeer opnieuw.');return}S.load(p,null);S.msg('');S.save()}});pump();
  };
  S.load=(p,state)=>{
    S.P=p;S.secs=state?state.secs:0;S.solved=state?!!state.solved:false;S.help=state?!!state.help:false;
    $('timer').textContent=fmt(S.secs);$('code').textContent=BK?BK.label:o.prefix+p.diff+'-'+p.seed;
    document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.d===p.diff));
    if(!BK)store.set(o.key+'-diff',p.diff);$('over').hidden=true;
    o.load(p,state);S.startTimer();if(S.zoom&&S.zoom.refresh)S.zoom.refresh();if(S.solved)S.win(true);
  };
  S.save=()=>{if(!S.P)return;const st=Object.assign({puzzle:S.P,secs:S.secs,solved:S.solved,help:S.help},o.state());if(BK)BK.save(st);else store.set(GK,st)};
  S.win=(already)=>{
    S.solved=true;S.save();if(S.zoom&&S.zoom.off)S.zoom.off();
    if(BK){if(!already)BK.done(S.secs,S.help);$('overin').innerHTML=BK.win(S.secs,S.help);$('over').hidden=false;return}
    if(!already){const bs=store.get(o.key+'-best')||{};if(!bs[S.P.diff]||S.secs<bs[S.P.diff]){bs[S.P.diff]=S.secs;store.set(o.key+'-best',bs)}}
    $('overin').innerHTML=`<h2>Opgelost!</h2><p>Niveau ${S.P.diff} in ${fmt(S.secs)}</p><button class="btn" id="bNext">Volgende puzzel</button>`;
    $('over').hidden=false;$('bNext').onclick=()=>S.newPuzzle(S.P.diff);
  };
  $('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)S.newPuzzle(+b.dataset.d)});
  $('bNew').onclick=()=>S.newPuzzle(S.P?S.P.diff:3);
  $('bLoad').onclick=()=>{
    const m=$('codeIn').value.trim().toUpperCase().match(new RegExp('^'+o.prefix+'?\\s*([1-9])\\s*-\\s*(\\d{1,6})$'));
    if(!m){S.msg('Ongeldige code. Voorbeeld: '+o.prefix+'5-48213');return}
    S.newPuzzle(+m[1],+m[2]);$('codeIn').value='';
  };
  S.start=()=>{
    if(o.big&&typeof setupZoom==='function')S.zoom=setupZoom(()=>!!S.P&&o.big(S.P));
    if(BK){BK.chrome(()=>{if(S.solved||!S.P)return;S.help=true;o.reveal();S.win()});const st=BK.load();if(st&&st.puzzle)S.load(st.puzzle,st);else S.newPuzzle(BK.diff,BK.seed);pump();return}
    const sg=store.get(GK);
    if(sg&&sg.puzzle&&o.hasLevel(sg.puzzle.diff))S.load(sg.puzzle,sg);
    else S.newPuzzle(o.hasLevel(store.get(o.key+'-diff'))?store.get(o.key+'-diff'):3);
    pump();
    if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!/claude/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
  };
  return S;
}
