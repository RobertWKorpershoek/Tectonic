// ===== Binair engine =====
// Regels: elke rij en kolom evenveel 0 als 1, nooit drie dezelfde naast/onder elkaar,
// en geen twee rijen (of twee kolommen) helemaal gelijk.
// Cellen: -1 = leeg, 0, 1. Bord n×n, n even.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const ROWCACHE={};
function validRows(n){
  if(ROWCACHE[n])return ROWCACHE[n];
  const out=[];
  for(let m=0;m<(1<<n);m++){
    let ones=0;for(let i=0;i<n;i++)if(m>>i&1)ones++;
    if(ones*2!==n)continue;
    let ok=true;for(let i=2;i<n;i++){const a=m>>i&1,b=m>>(i-1)&1,c=m>>(i-2)&1;if(a===b&&b===c){ok=false;break}}
    if(ok)out.push(m);
  }
  return ROWCACHE[n]=out;
}

// Volledig ingevuld bord: rij voor rij, met controle op de kolommen.
function makeSolution(n,rng){
  const rows=validRows(n);
  for(let restart=0;restart<200;restart++){
    const chosen=[],ones=new Array(n).fill(0);let nodes=0;
    const fits=(m)=>{
      const r=chosen.length;
      if(chosen.includes(m))return false;
      for(let c=0;c<n;c++){const v=m>>c&1;
        const o=ones[c]+v,z=(r+1)-o;if(o*2>n||z*2>n)return false;
        if(r>=2&&((chosen[r-1]>>c&1)===v)&&((chosen[r-2]>>c&1)===v))return false}
      return true};
    const rec=()=>{
      if(++nodes>4000)return false;
      if(chosen.length===n){
        const cols=new Set();for(let c=0;c<n;c++){let m=0;for(let r=0;r<n;r++)m|=(chosen[r]>>c&1)<<r;if(cols.has(m))return false;cols.add(m)}
        return true}
      const opts=shuffle(rows.slice(),rng);
      for(const m of opts){if(!fits(m))continue;
        chosen.push(m);for(let c=0;c<n;c++)ones[c]+=m>>c&1;
        if(rec())return true;
        chosen.pop();for(let c=0;c<n;c++)ones[c]-=m>>c&1}
      return false};
    if(rec()){const g=[];for(const m of chosen)for(let c=0;c<n;c++)g.push(m>>c&1);return g}
  }
  return null;
}

// Logische oplosser met moeilijkheidstrappen:
// T1 paren en gaten (00_ → 1, 0_0 → 1); T2 tellen (rij heeft al n/2 nullen → rest is 1);
// T3 een bijna volle rij (hoogstens 5 lege vakjes) doorrekenen: wat in alle mogelijke invullingen
// gelijk is, staat vast; T4 hetzelfde voor elke rij, hoe leeg ook;
// T5 idem, maar dan ook met "geen twee rijen gelijk".
function lines(n){const L=[];for(let r=0;r<n;r++){const a=[];for(let c=0;c<n;c++)a.push(r*n+c);L.push(a)}
  for(let c=0;c<n;c++){const a=[];for(let r=0;r<n;r++)a.push(r*n+c);L.push(a)}return L}
function logicSolve(n,givens,level){
  const g=givens.slice(),L=lines(n),uses=[0,0,0,0,0,0],N=n*n;
  const lineOK=(vals)=>{let o=0,z=0;for(let i=0;i<vals.length;i++){const v=vals[i];if(v===1)o++;else if(v===0)z++;
      if(i>=2&&v>=0&&v===vals[i-1]&&v===vals[i-2])return false}return o*2<=n&&z*2<=n};
  const step=()=>{
    // T1
    for(const ln of L)for(let i=0;i<n;i++){const k=ln[i];if(g[k]>=0)continue;
      const a=i>=2?g[ln[i-2]]:-1,b=i>=1?g[ln[i-1]]:-1,c=i+1<n?g[ln[i+1]]:-1,d=i+2<n?g[ln[i+2]]:-1;
      let f=-1;if(a>=0&&a===b)f=1-a;else if(c>=0&&c===d)f=1-c;else if(b>=0&&b===c)f=1-b;
      if(f>=0){g[k]=f;return 1}}
    // T2
    for(const ln of L){let o=0,z=0,e=0;for(const k of ln){if(g[k]===1)o++;else if(g[k]===0)z++;else e++}
      if(!e)continue;if(o*2===n||z*2===n){const f=o*2===n?0:1;for(const k of ln)if(g[k]<0)g[k]=f;return 2}}
    if(level<3)return 0;
    // T3 / T4: alle geldige invullingen van één rij
    for(const t of [3,4,5].filter(t=>t<=level))for(let li=0;li<L.length;li++){const ln=L[li];
      const empt=ln.filter(k=>g[k]<0);if(!empt.length||(t===3&&empt.length>5))continue;
      let o=0;for(const k of ln)if(g[k]===1)o++;const need1=n/2-o;
      let full=null;
      if(t===5){full=[];const isRow=li<n;for(let lj=isRow?0:n;lj<(isRow?n:2*n);lj++){if(lj===li)continue;const l2=L[lj];if(l2.every(k=>g[k]>=0))full.push(l2.map(k=>g[k]).join(''))}
        if(!full.length)continue}
      let and1=-1,and0=-1,count=0;const vals=ln.map(k=>g[k]);const m=empt.length;
      for(let mask=0;mask<(1<<m);mask++){let pc=0;for(let b=0;b<m;b++)if(mask>>b&1)pc++;if(pc!==need1)continue;
        let bi=0;for(let i=0;i<n;i++)if(g[ln[i]]<0){vals[i]=mask>>bi&1;bi++}
        if(!lineOK(vals))continue;
        if(full&&full.includes(vals.join('')))continue;
        count++;and1&=mask;and0&=~mask}
      if(!count)return -1;
      const ones=and1&((1<<m)-1),zeros=and0&((1<<m)-1);
      if(ones||zeros){for(let b=0;b<m;b++){if(ones>>b&1)g[empt[b]]=1;else if(zeros>>b&1)g[empt[b]]=0}return t}
    }
    return 0;
  };
  let maxTech=0;
  while(true){const t=step();if(t<0)return{solved:false,uses,maxTech};if(!t)break;uses[t]++;if(t>maxTech)maxTech=t}
  return {solved:g.every(v=>v>=0),uses,maxTech,grid:g};
}

const BLEVELS={};
[
 [1,6,2,0.25,0],
 [2,6,2,0,0],
 [3,8,2,0,0],
 [4,8,3,0,1],
 [5,10,3,0,3],
 [6,10,4,0,4],
 [7,12,4,0,8],
 [8,12,5,0,10],
 [9,14,5,0,14]
].forEach(([k,n,level,extra,need])=>BLEVELS[k]={n,level,extra,need,label:'Niveau '+k});
const bScore=u=>u[3]+2*u[4]+3*u[5];

// Deterministisch per code. Logisch oplosbaar = precies één oplossing.
function generate(diff,seed){
  const L=BLEVELS[diff],rng=mulberry32(seed),n=L.n,N=n*n;
  let best=null;
  for(let attempt=0;attempt<12;attempt++){
    const sol=makeSolution(n,rng);if(!sol)continue;
    for(let order=0;order<(L.need?4:1);order++){
      const giv=sol.map(v=>v);
      for(const i of shuffle([...Array(N).keys()],rng)){const v=giv[i];giv[i]=-1;if(!logicSolve(n,giv,L.level).solved)giv[i]=v}
      const sc=bScore(logicSolve(n,giv,L.level).uses);
      if(best&&sc<=best.score)continue;
      if(L.extra){const empty=shuffle([...Array(N).keys()].filter(i=>giv[i]<0),rng);const k=Math.round(empty.length*L.extra);for(let t=0;t<k;t++)giv[empty[t]]=sol[empty[t]]}
      best={diff,seed,n,givens:giv,solution:sol,score:sc};
      if(sc>=L.need)return best;
    }
  }
  return best;
}
