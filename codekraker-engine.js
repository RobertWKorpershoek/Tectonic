// ===== Codekraker engine =====
// Een kruiswoordrooster zonder omschrijvingen: elke letter heeft een vast getal (1–26).
// Een paar letters krijg je cadeau; de rest vind je doordat alle woorden moeten bestaan.
// Verwacht CK_WORDS (codekraker-words.js) in de globale scope.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
const A=97;

const CLEVELS={};
// [niveau, breedte, hoogte, woordenschat (aantal gewone woorden), extra cadeauletters, doel-aantal woorden]
[
 [1,9,9,3000,6,14],
 [2,9,9,4000,4,15],
 [3,10,10,5000,3,18],
 [4,11,11,6000,2,22],
 [5,11,11,8000,1,24],
 [6,12,12,10000,0,25],
 [7,12,12,13000,0,26],
 [8,13,13,16000,0,28],
 [9,13,13,20000,0,30]
].forEach(([k,W,H,vocab,extra,target])=>CLEVELS[k]={W,H,vocab,extra,target});

// Rooster vullen: woorden kruisen elkaar alleen op gedeelde letters en raken elkaar verder niet.
function buildGrid(W,H,words,target,rng){
  const g=new Array(W*H).fill(''),placed=[];
  const get=(r,c)=>r<0||c<0||r>=H||c>=W?'':g[r*W+c];
  const fits=(w,r,c,h)=>{
    const dr=h?0:1,dc=h?1:0,L=w.length;
    if(r<0||c<0||r+dr*(L-1)>=H||c+dc*(L-1)>=W)return -1;
    if(get(r-dr,c-dc)||get(r+dr*L,c+dc*L))return -1;
    let cross=0;
    for(let i=0;i<L;i++){const rr=r+dr*i,cc=c+dc*i,x=g[rr*W+cc];
      if(x){if(x!==w[i])return -1;cross++;continue}
      // zijkanten van een nieuw vakje moeten leeg zijn
      if(h){if(get(rr-1,cc)||get(rr+1,cc))return -1}else{if(get(rr,cc-1)||get(rr,cc+1))return -1}}
    if(cross===L)return -1;
    return cross;
  };
  const put=(w,r,c,h)=>{for(let i=0;i<w.length;i++)g[(r+(h?0:i))*W+c+(h?i:0)]=w[i];placed.push({w,r,c,h})};
  const used=new Set();
  const first=words.filter(w=>w.length>=Math.min(W,H,10)-3&&w.length<=Math.min(W,H)-1);
  const f=first[Math.floor(rng()*first.length)];
  put(f,Math.floor(H/2),Math.floor((W-f.length)/2),true);used.add(f);
  for(let t=0;t<2500&&placed.length<target;t++){
    const w=words[Math.floor(rng()*words.length)];if(used.has(w)||w.length<3)continue;
    let best=null;
    for(let r=0;r<H;r++)for(let c=0;c<W;c++){const x=g[r*W+c];if(!x)continue;
      for(let i=0;i<w.length;i++){if(w[i]!==x)continue;
        for(const h of [true,false]){const R=h?r:r-i,C=h?c-i:c,k=fits(w,R,C,h);
          if(k>0&&(!best||k>best.k||(k===best.k&&rng()<0.3)))best={R,C,h,k}}}}
    if(best){put(w,best.R,best.C,best.h);used.add(w)}
  }
  return {g,placed};
}

// Alle woordvakken (horizontaal en verticaal, lengte ≥ 2) uit het rooster halen.
function slotsOf(W,H,cells){
  const S=[];
  for(let r=0;r<H;r++){let run=[];for(let c=0;c<=W;c++){const i=r*W+c;if(c<W&&cells[i])run.push(i);else{if(run.length>1)S.push(run);run=[]}}}
  for(let c=0;c<W;c++){let run=[];for(let r=0;r<=H;r++){const i=r*W+c;if(r<H&&cells[i])run.push(i);else{if(run.length>1)S.push(run);run=[]}}}
  return S;
}

// Oplosser die werkt zoals een mens: per getal bijhouden welke letters nog kunnen,
// en per woord alleen bestaande woorden laten staan. Geeft het aantal rondes terug.
function ckSolve(P,dict,known){
  const K=P.K,cand=new Array(K+1).fill((1<<26)-1);
  for(const [n,l] of Object.entries(known))cand[n]=1<<(l.charCodeAt(0)-A);
  const byLen={};for(const w of dict)(byLen[w.length]=byLen[w.length]||[]).push(w);
  const slots=P.slotsN;let rounds=0;
  const fix=()=>{let ch=true;while(ch){ch=false;
    for(let n=1;n<=K;n++){const m=cand[n];if(!m)return false;if((m&(m-1))===0)for(let o=1;o<=K;o++)if(o!==n&&(cand[o]&m)){cand[o]&=~m;ch=true}}}return true};
  while(true){
    if(!fix())return {solved:false,rounds};
    let ch=false;rounds++;
    for(const s of slots){
      const L=s.length,ws=byLen[L]||[],allow=new Array(L).fill(0);let cnt=0;
      outer:for(const w of ws){
        for(let i=0;i<L;i++){if(!(cand[s[i]]&(1<<(w.charCodeAt(i)-A))))continue outer;
          for(let j=0;j<i;j++)if((s[j]===s[i])!==(w[j]===w[i]))continue outer}
        cnt++;for(let i=0;i<L;i++)allow[i]|=1<<(w.charCodeAt(i)-A)}
      if(!cnt)return {solved:false,rounds};
      for(let i=0;i<L;i++){const nm=cand[s[i]]&allow[i];if(nm!==cand[s[i]]){cand[s[i]]=nm;ch=true}}
    }
    if(!ch)break;
  }
  const solved=cand.slice(1).every(m=>m&&(m&(m-1))===0);
  return {solved,rounds,cand};
}

function generate(diff,seed){
  const L=CLEVELS[diff],rng=mulberry32(seed);
  const vocab=CK_WORDS.slice(0,L.vocab).filter(w=>w.length<=Math.max(L.W,L.H));
  // voor de uniciteit tellen alle bekende woorden mee, ook zeldzamere
  const dict=CK_WORDS;
  let best=null;
  for(let attempt=0;attempt<25;attempt++){
    const {g,placed}=buildGrid(L.W,L.H,vocab,L.target,rng);
    if(placed.length<L.target*0.8)continue;
    const letters=[...new Set(g.filter(x=>x))];
    if(letters.length<14)continue;
    // getallen 1..K zonder gaten
    const order=shuffle(letters.slice(),rng),map={};order.forEach((l,i)=>map[l]=i+1);
    const K=letters.length,cells=g.map(x=>x?map[x]:0);
    const slots=slotsOf(L.W,L.H,cells);
    const P={W:L.W,H:L.H,K,cells,key:Object.fromEntries(order.map((l,i)=>[i+1,l])),slotsN:slots.map(s=>s.map(i=>cells[i]))};
    // elk vak moet een bekend woord zijn (kan misgaan bij toevallige aanrakingen)
    const dset=new Set(dict);if(slots.some(s=>!dset.has(s.map(i=>g[i]).join(''))))continue;
    // cadeauletters: begin met alles, haal weg zolang het oplosbaar blijft
    const known={...P.key};
    for(const n of shuffle(Object.keys(known),rng)){const l=known[n];delete known[n];if(!ckSolve(P,dict,known).solved)known[n]=l}
    const r=ckSolve(P,dict,known);if(!r.solved)continue;
    // extra hulp voor de lage niveaus
    // altijd minstens 2 cadeauletters, zoals in de krant, plus extra hulp op de lage niveaus
    const rest=shuffle(Object.keys(P.key).filter(n=>!known[n]),rng);const want=Math.max(L.extra+Object.keys(known).length,2);for(let i=0;Object.keys(known).length<want&&i<rest.length;i++)known[rest[i]]=P.key[rest[i]];
    const score=r.rounds*10-Object.keys(known).length;
    const cand={diff,seed,W:L.W,H:L.H,K,cells,key:P.key,given:known,words:placed.length,score};
    if(!best||score>best.score)best=cand;
    if(attempt>=3)break;
  }
  return best;
}
