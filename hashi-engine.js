// ===== Hashi (Bruggen) engine =====
// Eilanden met een getal verbinden met horizontale of verticale bruggen: per paar hoogstens 2,
// bruggen kruisen elkaar niet, het getal = aantal bruggen aan dat eiland, en alles hangt samen.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

// Van eilanden naar mogelijke verbindingen (dichtstbijzijnde eiland in elke richting) en kruisingen.
function buildEdges(W,H,isl){
  const at=new Map();isl.forEach((p,i)=>at.set(p.r*W+p.c,i));
  const edges=[];
  isl.forEach((p,i)=>{
    for(let c=p.c+1;c<W;c++){const j=at.get(p.r*W+c);if(j!==undefined){edges.push({a:i,b:j,h:true,r:p.r,c1:p.c,c2:c});break}}
    for(let r=p.r+1;r<H;r++){const j=at.get(r*W+p.c);if(j!==undefined){edges.push({a:i,b:j,h:false,c:p.c,r1:p.r,r2:r});break}}
  });
  const cross=edges.map(()=>[]);
  for(let x=0;x<edges.length;x++)for(let y=x+1;y<edges.length;y++){
    const e=edges[x],f=edges[y];if(e.h===f.h)continue;
    const H_=e.h?e:f,V=e.h?f:e;
    if(V.c>H_.c1&&V.c<H_.c2&&H_.r>V.r1&&H_.r<V.r2){cross[x].push(y);cross[y].push(x)}
  }
  const inc=isl.map(()=>[]);edges.forEach((e,k)=>{inc[e.a].push(k);inc[e.b].push(k)});
  return {edges,cross,inc};
}

// Logische oplosser. T1 tellen per eiland (+ kruisingen); T2 isoleren (geen losse groepjes);
// T3 proberen-en-terugrekenen met T1+T2.
function logicSolve(P,level,init){
  const {isl}=P,{edges,cross,inc}=P.E||(P.E=buildEdges(P.W,P.H,isl)),N=isl.length,M=edges.length;
  const lo=init?init.lo.slice():new Array(M).fill(0),hi=init?init.hi.slice():edges.map(e=>Math.min(2,isl[e.a].n,isl[e.b].n));
  const uses=[0,0,0,0];
  const t1=()=>{ // tot er niets meer verandert; false = tegenspraak
    let ch=true;
    while(ch){ch=false;
      for(let i=0;i<N;i++){const E=inc[i],need=isl[i].n;let sh=0,sl=0;for(const k of E){sh+=hi[k];sl+=lo[k]}
        if(sh<need||sl>need)return false;
        for(const k of E){const nl=Math.max(lo[k],need-(sh-hi[k])),nh=Math.min(hi[k],need-(sl-lo[k]));
          if(nl>nh)return false;if(nl!==lo[k]||nh!==hi[k]){sh+=nh-hi[k];sl+=nl-lo[k];lo[k]=nl;hi[k]=nh;ch=true}}}
      for(let k=0;k<M;k++)if(lo[k]>0)for(const f of cross[k]){if(lo[f]>0)return false;if(hi[f]){hi[f]=0;ch=true}}
    }
    return true;
  };
  const comps=()=>{const p=[...Array(N).keys()],f=x=>p[x]===x?x:(p[x]=f(p[x]));
    for(let k=0;k<M;k++)if(lo[k]>0)p[f(edges[k].a)]=f(edges[k].b);
    const id=isl.map((_,i)=>f(i)),rem={},size={},out={};
    isl.forEach((s,i)=>{let u=0;for(const k of inc[i])u+=lo[k];rem[id[i]]=(rem[id[i]]||0)+s.n-u;size[id[i]]=(size[id[i]]||0)+1});
    return {id,rem,size};
  };
  const t2=()=>{ // true als er iets veranderde, null bij tegenspraak
    const {id,rem,size}=comps();let ch=false;
    for(const c in rem)if(rem[c]===0&&size[c]<N)return null;
    for(let k=0;k<M;k++){if(hi[k]<=lo[k])continue;const e=edges[k],A=id[e.a],B=id[e.b];if(A===B)continue;
      for(let v=lo[k]+1;v<=hi[k];v++){const r=rem[A]+rem[B]-2*(v-lo[k]);
        if(r===0&&size[A]+size[B]<N){hi[k]=v-1;ch=true;break}}}
    if(ch)return true;
    // een groepje met nog maar één uitweg moet die gebruiken
    const exits={};for(let k=0;k<M;k++){if(!hi[k])continue;const A=id[edges[k].a],B=id[edges[k].b];if(A===B)continue;
      (exits[A]=exits[A]||[]).push(k);(exits[B]=exits[B]||[]).push(k)}
    for(const c in rem){if(size[c]===N)continue;const ex=exits[c]||[];if(!ex.length)return null;
      if(ex.length===1&&lo[ex[0]]===0){lo[ex[0]]=1;return true}}
    return false;
  };
  const done=()=>lo.every((v,k)=>v===hi[k]);
  while(true){
    if(!t1())return {solved:false,broken:true,uses};
    if(done())break;
    if(level<2)break;
    const r=t2();if(r===null)return {solved:false,broken:true,uses};
    if(r){uses[2]++;continue}
    if(level<3)break;
    let prog=false;
    for(let k=0;k<M&&!prog;k++){if(hi[k]===lo[k])continue;
      for(let v=lo[k];v<=hi[k];v++){const L=lo.slice(),Hh=hi.slice();L[k]=v;Hh[k]=v;
        const r2=logicSolve(P,2,{lo:L,hi:Hh});
        if(r2.broken){if(v===lo[k])lo[k]++;else if(v===hi[k])hi[k]--;else continue;prog=true;break}}}
    if(prog){uses[3]++;continue}
    break;
  }
  if(!done())return {solved:false,uses,lo,hi};
  const {size}=comps();
  return {solved:Object.values(size).some(s=>s===N),uses,sol:lo};
}

const HLEVELS={};
// [niveau, breedte, hoogte, eilanden, zwaarste techniek, benodigde score]
[
 [1,7,7,10,1,0],
 [2,7,8,13,1,0],
 [3,8,9,16,2,0],
 [4,8,10,19,2,2],
 [5,9,11,23,2,3],
 [6,9,12,27,3,3],
 [7,10,12,31,3,6],
 [8,10,13,35,3,9],
 [9,11,14,40,3,12]
].forEach(([k,W,H,n,level,need])=>HLEVELS[k]={W,H,n,level,need});
const hScore=u=>u[2]+3*u[3];

function makeLayout(W,H,target,rng){
  const occ=new Int8Array(W*H);// 0 vrij, 1 eiland, 2 brug
  const isl=[],br=[];
  const free=(r,c)=>r>=0&&c>=0&&r<H&&c<W&&!occ[r*W+c];
  const near=(r,c)=>[[0,1],[1,0],[0,-1],[-1,0]].some(([dr,dc])=>{const rr=r+dr,cc=c+dc;return rr>=0&&cc>=0&&rr<H&&cc<W&&occ[rr*W+cc]===1});
  const r0=Math.floor(rng()*H),c0=Math.floor(rng()*W);isl.push({r:r0,c:c0});occ[r0*W+c0]=1;
  for(let t=0;t<target*60&&isl.length<target;t++){
    const i=Math.floor(rng()*isl.length),p=isl[i],[dr,dc]=[[0,1],[1,0],[0,-1],[-1,0]][Math.floor(rng()*4)];
    const d=2+Math.floor(rng()*Math.min(5,Math.max(W,H)/2));
    const r=p.r+dr*d,c=p.c+dc*d;if(!free(r,c)||near(r,c))continue;
    let ok=true;for(let s=1;s<d;s++)if(occ[(p.r+dr*s)*W+p.c+dc*s]){ok=false;break}
    if(!ok)continue;
    for(let s=1;s<d;s++)occ[(p.r+dr*s)*W+p.c+dc*s]=2;
    occ[r*W+c]=1;isl.push({r,c});br.push([i,isl.length-1,rng()<0.45?2:1]);
  }
  if(isl.length<target)return null;
  // extra bruggen voor lusjes
  const E=buildEdges(W,H,isl.map(p=>({...p,n:8})));
  const key=(a,b)=>a<b?a+','+b:b+','+a,have=new Map(br.map(([a,b,v])=>[key(a,b),v]));
  const used=new Set();// edges in gebruik voor kruiscontrole
  E.edges.forEach((e,k)=>{if(have.has(key(e.a,e.b)))used.add(k)});
  for(const k of shuffle([...Array(E.edges.length).keys()],rng)){const e=E.edges[k];if(used.has(k)||rng()<0.5)continue;
    if(E.cross[k].some(f=>used.has(f)))continue;used.add(k);have.set(key(e.a,e.b),rng()<0.35?2:1)}
  // Brug die een ander eiland zou doorsnijden kan niet: buildEdges kiest steeds de dichtstbijzijnde, dus alleen die tellen.
  const sol=[];const n=new Array(isl.length).fill(0);
  E.edges.forEach((e,k)=>{const v=used.has(k)?have.get(key(e.a,e.b)):0;sol.push(v);n[e.a]+=v;n[e.b]+=v});
  // klopt elke gekozen brug met een echte verbinding?
  let cnt=0;for(const v of sol)if(v)cnt++;if(cnt<have.size)return null;
  return {W,H,isl:isl.map((p,i)=>({r:p.r,c:p.c,n:n[i]}))};
}

function generate(diff,seed){
  const L=HLEVELS[diff],rng=mulberry32(seed);let best=null;
  for(let attempt=0;attempt<3000;attempt++){
    const P=makeLayout(L.W,L.H,L.n,rng);if(!P)continue;
    const r=logicSolve(P,L.level);delete P.E;
    if(!r.solved)continue;
    const sc=hScore(r.uses);
    if(!best||sc>best.score)best={diff,seed,W:P.W,H:P.H,isl:P.isl,sol:r.sol,score:sc};
    if(sc>=L.need)break;
  }
  return best;
}
