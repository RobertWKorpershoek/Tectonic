// ===== Hanjie (Nonogram) engine =====
// Getallen bij elke rij en kolom geven de lengtes van de zwarte blokken, op volgorde, met minstens één wit vakje ertussen.
// Cellen: 0 onbekend, 1 zwart, 2 wit (kruisje).
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function cluesOf(line){const c=[];let run=0;for(const v of line){if(v===1)run++;else if(run){c.push(run);run=0}}if(run)c.push(run);return c}

// Eén rij oplossen: welke vakjes zijn in álle passende invullingen zwart of wit? null = past niet.
function solveLine(cells,clue){
  const n=cells.length,k=clue.length;
  const memo=new Map();
  const feas=(i,j)=>{ // blokken j.. passen in i..n-1
    const key=i*64+j;if(memo.has(key))return memo.get(key);
    let r=false;
    if(j===k){r=true;for(let x=i;x<n;x++)if(cells[x]===1){r=false;break}}
    else if(i<n){
      if(cells[i]!==1&&feas(i+1,j))r=true;
      if(!r){const L=clue[j];if(i+L<=n){let ok=true;for(let x=i;x<i+L;x++)if(cells[x]===2){ok=false;break}
        if(ok&&(i+L===n||cells[i+L]!==1)&&feas(Math.min(n,i+L+1),j+1))r=true}}
    }
    memo.set(key,r);return r;
  };
  if(!feas(0,0))return null;
  const canB=new Uint8Array(n),canW=new Uint8Array(n);
  // vooruit lopen over alle haalbare toestanden
  const seen=new Set(),stack=[[0,0]];
  while(stack.length){const [i,j]=stack.pop(),key=i*64+j;if(seen.has(key))continue;seen.add(key);
    if(j===k){for(let x=i;x<n;x++)canW[x]=1;continue}
    if(i>=n)continue;
    if(cells[i]!==1&&feas(i+1,j)){canW[i]=1;stack.push([i+1,j])}
    const L=clue[j];
    if(i+L<=n){let ok=true;for(let x=i;x<i+L;x++)if(cells[x]===2){ok=false;break}
      if(ok&&(i+L===n||cells[i+L]!==1)&&feas(Math.min(n,i+L+1),j+1)){for(let x=i;x<i+L;x++)canB[x]=1;if(i+L<n)canW[i+L]=1;stack.push([Math.min(n,i+L+1),j+1])}}
  }
  const out=cells.slice();
  for(let x=0;x<n;x++){if(canB[x]&&!canW[x])out[x]=1;else if(canW[x]&&!canB[x])out[x]=2;else if(!canB[x]&&!canW[x])return null}
  return out;
}

// T1: rij voor rij; T2: één vakje proberen en zien of het vastloopt.
function logicSolve(W,H,rows,cols,level,start){
  const g=start?start.slice():new Uint8Array(W*H);const uses=[0,0,0];
  const row=r=>Array.from({length:W},(_,c)=>g[r*W+c]),col=c=>Array.from({length:H},(_,r)=>g[r*W+c]);
  const sweep=()=>{let ch=true,any=false;
    while(ch){ch=false;
      for(let r=0;r<H;r++){const s=solveLine(row(r),rows[r]);if(!s)return null;for(let c=0;c<W;c++)if(s[c]!==g[r*W+c]){g[r*W+c]=s[c];ch=any=true}}
      for(let c=0;c<W;c++){const s=solveLine(col(c),cols[c]);if(!s)return null;for(let r=0;r<H;r++)if(s[r]!==g[r*W+c]){g[r*W+c]=s[r];ch=any=true}}}
    return any};
  while(true){
    const r=sweep();if(r===null)return {solved:false,broken:true,uses};
    if(g.every(v=>v))break;
    if(level<2)break;
    let prog=false;
    for(let i=0;i<W*H&&!prog;i++){if(g[i])continue;
      for(const v of [1,2]){const t=g.slice();t[i]=v;if(logicSolve(W,H,rows,cols,1,t).broken){g[i]=3-v;prog=true;break}}}
    if(prog){uses[2]++;continue}
    break;
  }
  return {solved:g.every(v=>v),uses,grid:g};
}

const JLEVELS={};
// [niveau, breedte, hoogte, dichtheid, zwaarste techniek, benodigde score]
[
 [1,5,5,0.6,1,0],
 [2,6,6,0.58,1,0],
 [3,8,8,0.56,1,0],
 [4,8,8,0.5,1,0],
 [5,10,10,0.54,1,0],
 [6,10,10,0.48,1,0],
 [7,12,12,0.5,2,1],
 [8,12,12,0.47,2,3],
 [9,14,14,0.47,2,5]
].forEach(([k,W,H,dens,level,need])=>JLEVELS[k]={W,H,dens,level,need});

function makePicture(W,H,dens,rng){
  // ruis + een paar keer gladstrijken geeft vlekken die op een plaatje lijken
  let g=new Uint8Array(W*H).map(()=>rng()<dens?1:0);
  for(let it=0;it<2;it++){const h=g.slice();
    for(let r=0;r<H;r++)for(let c=0;c<W;c++){let s=0,t=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if(rr<0||cc<0||rr>=H||cc>=W)continue;t++;s+=g[rr*W+cc]}
      h[r*W+c]=s*2>t?1:s*2<t?0:g[r*W+c]}
    g=h}
  // een beetje willekeur terug, anders is het te makkelijk
  for(let i=0;i<W*H;i++)if(rng()<0.08)g[i]^=1;
  return g;
}

function generate(diff,seed){
  const L=JLEVELS[diff],rng=mulberry32(seed),{W,H}=L;let best=null;
  for(let attempt=0;attempt<300;attempt++){
    const pic=makePicture(W,H,L.dens,rng);
    const rows=[],cols=[];
    for(let r=0;r<H;r++)rows.push(cluesOf(Array.from({length:W},(_,c)=>pic[r*W+c])));
    for(let c=0;c<W;c++)cols.push(cluesOf(Array.from({length:H},(_,r)=>pic[r*W+c])));
    if(rows.some(x=>!x.length)||cols.some(x=>!x.length))continue;
    const res=logicSolve(W,H,rows,cols,L.level);
    if(!res.solved)continue;
    // moeilijkheid binnen een niveau: hoeveel rondes nodig + T2
    const sc=res.uses[2];
    if(!best||sc>best.score)best={diff,seed,W,H,rows,cols,sol:Array.from(pic),score:sc};
    if(sc>=L.need)break;
  }
  return best;
}
