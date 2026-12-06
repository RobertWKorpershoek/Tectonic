// ===== Zeeslag engine =====
// Een vloot ligt verstopt; getallen langs de rand = aantal scheepsvakjes per rij/kolom.
// Schepen liggen recht en raken elkaar nergens, ook niet schuin.
// Cellen: 0 onbekend, 1 water, 2 schip. Cadeauvakjes: W water, O onderzeeër, M midden,
// L/R/U/D uiteinde (L = linkerpunt, schip gaat naar rechts verder; U = bovenpunt, gaat naar beneden).
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const ZLEVELS={};
// [niveau, grootte, vloot, zwaarste techniek, doel-score (aantal keer vooruitdenken), extra cadeauvakjes]
[
 [1,6,[3,2,2,1,1,1],1,0,3],
 [2,6,[3,2,2,1,1,1],1,0,1],
 [3,7,[3,3,2,2,1,1,1],1,0,0],
 [4,8,[4,3,3,2,2,1,1,1],2,2,0],
 [5,8,[4,3,3,2,2,1,1,1],2,5,0],
 [6,10,[4,3,3,2,2,2,1,1,1,1],2,7,0],
 [7,10,[4,3,3,2,2,2,1,1,1,1],2,12,0],
 [8,10,[4,3,3,2,2,2,1,1,1,1],2,18,0],
 [9,12,[5,4,3,3,2,2,2,1,1,1,1],2,24,0]
].forEach(([k,n,fleet,level,need,extra])=>ZLEVELS[k]={n,fleet,level,need,extra});

function placeFleet(n,fleet,rng){
  for(let t=0;t<200;t++){
    const g=new Uint8Array(n*n);let ok=true;
    for(const s of fleet){let placed=false;
      for(let a=0;a<300&&!placed;a++){const h=rng()<.5,r=Math.floor(rng()*(h?n:n-s+1)),c=Math.floor(rng()*(h?n-s+1:n));
        let free=true;
        for(let i=-1;i<=s&&free;i++)for(let j=-1;j<=1;j++){const rr=h?r+j:r+i,cc=h?c+i:c+j;if(rr<0||cc<0||rr>=n||cc>=n)continue;if(g[rr*n+cc]){free=false;break}}
        if(!free)continue;for(let i=0;i<s;i++)g[(h?r:r+i)*n+(h?c+i:c)]=1;placed=true}
      if(!placed){ok=false;break}}
    if(ok)return g;
  }
  return null;
}
function shapeOf(sol,n,i){ // vorm van een scheepsvakje in de oplossing
  const r=Math.floor(i/n),c=i%n,s=(rr,cc)=>rr>=0&&cc>=0&&rr<n&&cc<n&&sol[rr*n+cc]===1;
  const L=s(r,c-1),R=s(r,c+1),U=s(r-1,c),D=s(r+1,c);
  if(!L&&!R&&!U&&!D)return 'O';
  if(L&&R||U&&D)return 'M';
  if(R)return 'L';if(L)return 'R';if(D)return 'U';return 'D';
}

function logicSolve(P,level,start){
  const {n,rows,cols,fleet,given}=P,N=n*n,maxS=Math.max(...fleet);
  const g=start?Uint8Array.from(start):new Uint8Array(N);const uses=[0,0,0];
  for(const k in given)g[k]=given[k]==='W'?1:2;
  const at=(r,c)=>r<0||c<0||r>=n||c>=n?1:g[r*n+c]; // buiten het bord = water
  const set=(r,c,v)=>{if(r<0||c<0||r>=n||c>=n)return v===1?0:-1;const i=r*n+c;if(g[i]===v)return 0;if(g[i])return -1;g[i]=v;return 1};
  const t1=()=>{let ch=true;
    while(ch){ch=false;let x;
      const S=(r,c,v)=>{const q=set(r,c,v);if(q<0)return false;if(q)ch=true;return true};
      for(let k=0;k<2;k++)for(let a=0;a<n;a++){let sh=0,un=0;for(let b=0;b<n;b++){const v=k?g[b*n+a]:g[a*n+b];if(v===2)sh++;else if(!v)un++}
        const need=k?cols[a]:rows[a];if(sh>need||sh+un<need)return false;
        if(un&&(sh===need||sh+un===need))for(let b=0;b<n;b++){const r=k?b:a,c=k?a:b;if(!g[r*n+c]){g[r*n+c]=sh===need?1:2;ch=true}}}
      for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(g[r*n+c]!==2)continue;
        for(const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]])if(!S(r+dr,c+dc,1))return false;
        const L=at(r,c-1)===2,R=at(r,c+1)===2,U=at(r-1,c)===2,D=at(r+1,c)===2;
        if((L||R)&&(U||D))return false;
        if(L||R){if(!S(r-1,c,1)||!S(r+1,c,1))return false}
        if(U||D){if(!S(r,c-1,1)||!S(r,c+1,1))return false}}
      for(const k in given){const t=given[k],r=Math.floor(k/n),c=k%n;
        const W=(rr,cc)=>S(rr,cc,1),B=(rr,cc)=>S(rr,cc,2);
        if(t==='O'){if(!W(r,c-1)||!W(r,c+1)||!W(r-1,c)||!W(r+1,c))return false}
        else if(t==='L'){if(!W(r,c-1)||!B(r,c+1))return false}
        else if(t==='R'){if(!W(r,c+1)||!B(r,c-1))return false}
        else if(t==='U'){if(!W(r-1,c)||!B(r+1,c))return false}
        else if(t==='D'){if(!W(r+1,c)||!B(r-1,c))return false}
        else if(t==='M'){const hz=at(r-1,c)===1||at(r+1,c)===1||at(r,c-1)===2||at(r,c+1)===2,vt=at(r,c-1)===1||at(r,c+1)===1||at(r-1,c)===2||at(r+1,c)===2;
          if(hz&&vt)return false;if(hz){if(!B(r,c-1)||!B(r,c+1))return false}if(vt){if(!B(r-1,c)||!B(r+1,c))return false}}}
      // rij van schepen zo lang als het grootste schip: kopjes dicht
      for(let k=0;k<2;k++)for(let a=0;a<n;a++){let run=0;for(let b=0;b<=n;b++){const v=b<n?(k?g[b*n+a]:g[a*n+b]):1;
        if(v===2)run++;else{if(run>maxS)return false;if(run===maxS){const r1=k?b-run-1:a,c1=k?a:b-run-1,r2=k?b:a,c2=k?a:b;if(!S(r1,c1,1)||!S(r2,c2,1))return false}run=0}}}
    }
    return true;
  };
  const ships=()=>{ // afgesloten schepen tellen
    const cnt={};
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(g[r*n+c]!==2)continue;
      if(at(r,c-1)===2||at(r-1,c)===2)continue; // niet het begin
      let h=at(r,c+1)===2,len=1;
      if(h){while(at(r,c+len)===2)len++;if(at(r,c+len)!==1||at(r,c-1)!==1)continue}
      else{while(at(r+len,c)===2)len++;if(len===1){if(at(r,c-1)!==1||at(r,c+1)!==1||at(r-1,c)!==1||at(r+1,c)!==1)continue}
        else if(at(r+len,c)!==1||at(r-1,c)!==1)continue}
      cnt[len]=(cnt[len]||0)+1}
    return cnt;
  };
  const fleetCnt={};for(const s of fleet)fleetCnt[s]=(fleetCnt[s]||0)+1;
  const ok=()=>{const c=ships();for(const s in c)if(!fleetCnt[s]||c[s]>fleetCnt[s])return false;return true};
  while(true){
    if(!t1()||!ok())return {solved:false,broken:true,uses};
    if(g.every(v=>v))break;
    if(level<2)break;
    let prog=false;
    for(let i=0;i<N&&!prog;i++){if(g[i])continue;
      for(const v of [2,1]){const t=g.slice();t[i]=v;if(logicSolve(P,1,t).broken){g[i]=3-v;prog=true;break}}}
    if(prog){uses[2]++;continue}
    break;
  }
  if(!g.every(v=>v))return {solved:false,uses,grid:g};
  const c=ships();for(const s in fleetCnt)if(c[s]!==fleetCnt[s])return {solved:false,broken:true,uses};
  return {solved:true,uses,grid:g};
}

function generate(diff,seed){
  const L=ZLEVELS[diff],rng=mulberry32(seed),n=L.n;let best=null;
  for(let attempt=0;attempt<20;attempt++){
    const sol=placeFleet(n,L.fleet,rng);if(!sol)continue;
    const rows=[],cols=[];for(let a=0;a<n;a++){let r=0,c=0;for(let b=0;b<n;b++){r+=sol[a*n+b];c+=sol[b*n+a]}rows.push(r);cols.push(c)}
    const P={n,rows,cols,fleet:L.fleet,given:{}};
    const giveCell=i=>{P.given[i]=sol[i]?shapeOf(sol,n,i):'W'};
    // cadeauvakjes toevoegen tot het oplosbaar is (liefst stukjes schip), daarna overbodige weghalen
    let r=logicSolve(P,L.level),guard=0;
    while(!r.solved&&guard++<60){
      const open=[...Array(n*n).keys()].filter(i=>!r.grid||!r.grid[i]);
      const shipOpen=open.filter(i=>sol[i]);const pool=shipOpen.length&&rng()<.75?shipOpen:open;
      giveCell(pool[Math.floor(rng()*pool.length)]);r=logicSolve(P,L.level);
    }
    if(!r.solved)continue;
    for(const k of shuffle(Object.keys(P.given),rng)){const t=P.given[k];delete P.given[k];if(!logicSolve(P,L.level).solved)P.given[k]=t}
    const fin=logicSolve(P,L.level),sc=fin.uses[2];
    if(L.extra){const rest=shuffle([...Array(n*n).keys()].filter(i=>P.given[i]===undefined&&sol[i]),rng);for(let i=0;i<L.extra&&i<rest.length;i++)giveCell(rest[i])}
    const cand={diff,seed,n,rows,cols,fleet:L.fleet,given:P.given,sol:Array.from(sol),score:sc};
    // de puzzel kiezen die het dichtst bij het doel van dit niveau zit
    if(!best||Math.abs(sc-L.need)<Math.abs(best.score-L.need))best=cand;
    if(Math.abs(sc-L.need)<=Math.max(1,L.need/5))break;
  }
  return best;
}
