// ===== Puzzelboekjes =====
// Een boekje is volledig bepaald door zijn code, bv. "57M12-48213":
// niveau 5 t/m 7, M = gemengd (of een letter per spel), 12 bladzijdes, nummer 48213.
// Daardoor speelt iedereen met dezelfde code precies hetzelfde boekje.
const BOOK=(()=>{
  const GAMES={
    N:{k:'tectonic',name:'Tectonic',page:'tectonic.html'},
    B:{k:'binair',name:'Binair',page:'binair.html'},
    H:{k:'hashi',name:'Hashi',page:'hashi.html'},
    J:{k:'hanjie',name:'Hanjie',page:'hanjie.html'},
    Z:{k:'zeeslag',name:'Zeeslag',page:'zeeslag.html'},
    C:{k:'codekraker',name:'Codekraker',page:'codekraker.html'}
  };
  const COLORS=['#2447e8','#d9302c','#2f9e44','#f08c00','#7048e8','#0c8599','#c2255c','#5c940d'];
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
  const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  function parse(code){
    const m=String(code||'').trim().toUpperCase().match(/^([1-9])([1-9])([MNBHJZC])(\d{1,2})-(\d{1,6})$/);
    if(!m)return null;const lo=+m[1],hi=+m[2],n=+m[4];
    if(lo>hi||n<4||n>40)return null;
    return {code:`${lo}${hi}${m[3]}${n}-${+m[5]}`,lo,hi,type:m[3],n,seed:+m[5]};
  }
  function make(lo,hi,type,n,seed){return parse(`${lo}${hi}${type}${n}-${seed||1+Math.floor(Math.random()*99999)}`)}
  function title(b){return b.type==='M'?'Puzzelmix':GAMES[b.type].name}
  function color(b){return COLORS[b.seed%COLORS.length]}
  function pages(b){
    const r=rng(b.seed*7+b.n),out=[];let bag=[],last=null;
    for(let i=0;i<b.n;i++){
      let t=b.type;
      if(t==='M'){ // alle spellen om de beurt, in willekeurige volgorde, nooit twee keer hetzelfde achter elkaar
        if(!bag.length){bag=Object.keys(GAMES);for(let j=bag.length-1;j>0;j--){const k=Math.floor(r()*(j+1));[bag[j],bag[k]]=[bag[k],bag[j]]}
          if(bag[0]===last)bag.push(bag.shift())}
        t=bag.shift();last=t}
      const diff=b.lo+Math.floor(i*(b.hi-b.lo+1)/b.n);
      out.push({i,type:t,game:GAMES[t],diff,seed:1+((b.seed*131+i*7919+(t.charCodeAt(0)*17))%99999)});
    }
    return out;
  }
  const list=()=>get('boekjes')||[];
  function add(code){const l=list();if(!l.includes(code)){l.unshift(code);set('boekjes',l)}}
  function remove(code){set('boekjes',list().filter(c=>c!==code));try{localStorage.removeItem('bk-prog-'+code);for(let i=0;i<40;i++)localStorage.removeItem('bk-'+code+'-'+i)}catch(e){}}
  const prog=code=>get('bk-prog-'+code)||{};
  function status(b){const p=prog(b.code);let done=0,help=0;for(let i=0;i<b.n;i++){if(p[i]&&p[i].done){done++;if(p[i].help)help++}}
    return {done,help,finished:done===b.n,next:[...Array(b.n).keys()].find(i=>!(p[i]&&p[i].done))}}
  function url(b,i){const pg=pages(b)[i];return `${pg.game.page}?boek=${encodeURIComponent(b.code)}&p=${i}`}

  // ---- op een spelpagina: is dit een bladzijde uit een boekje? ----
  let page=null;
  const q=new URLSearchParams(location.search),bc=q.get('boek');
  if(bc){const b=parse(bc);const i=+q.get('p');if(b&&i>=0&&i<b.n){add(b.code);const pg=pages(b)[i];
    page={b,i,pg,diff:pg.diff,seed:pg.seed,key:'bk-'+b.code+'-'+i,label:`Blz. ${i+1} van ${b.n} · niv. ${pg.diff}`,
      load:()=>get('bk-'+b.code+'-'+i),save:s=>set('bk-'+b.code+'-'+i,s),
      done:(secs,help)=>{const p=prog(b.code);p[i]={done:true,secs,help:!!help};set('bk-prog-'+b.code,p)},
      // knoppen die in een boekje niet horen verbergen; hint en controleer worden "oplossing achterin"
      chrome:(onReveal)=>{
        const hide=s=>document.querySelectorAll(s).forEach(e=>e.style.display='none');
        hide('#tabs');hide('.lvl');hide('#bNew');hide('#codeIn');hide('#bLoad');hide('#bHint');hide('#bCheck');
        const back=document.querySelector('a.back');if(back){back.href='boekje.html?id='+encodeURIComponent(b.code);back.textContent='‹ '+title(b)+' nr. '+b.seed}
        const acts=document.querySelector('.acts');
        if(acts){const n=[...acts.children].filter(e=>e.style.display!=='none').length+1;acts.style.setProperty('--n',n);acts.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;
          const btn=document.createElement('button');btn.id='bSol';
          btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 5h7a3 3 0 013 3v12a2 2 0 00-2-2H4z"/><path d="M20 5h-4a2 2 0 00-2 2"/><path d="M20 5v13h-6"/></svg>Oplossing';
          acts.appendChild(btn);let arm=0;
          btn.onclick=()=>{const m=document.getElementById('msg');
            if(Date.now()-arm>3000){arm=Date.now();if(m)m.textContent='Achterin kijken? Tik nog een keer. De bladzijde krijgt dan het stempel "met hulp".';return}
            if(m)m.textContent='';onReveal()}}
        const prev=document.createElement('div');prev.className='row';prev.style.justifyContent='space-between';
        prev.innerHTML=(i>0?`<a class="btn ghost" style="display:inline-flex;align-items:center;text-decoration:none" href="${url(b,i-1)}">‹ Vorige blz.</a>`:'<span></span>')+
          (i<b.n-1?`<a class="btn ghost" style="display:inline-flex;align-items:center;text-decoration:none" href="${url(b,i+1)}">Volgende blz. ›</a>`:'<span></span>');
        const msg=document.getElementById('msg');if(msg)msg.after(prev);
      },
      win:(secs,help)=>{
        const p=prog(b.code);let nx=[...Array(b.n).keys()].find(k=>k>i&&!(p[k]&&p[k].done));if(nx===undefined)nx=status(b).next;
        const nextBtn=nx===undefined?`<a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="boekje.html?id=${encodeURIComponent(b.code)}">Boekje uit! Bekijk het</a>`
          :`<a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="${url(b,nx)}">${nx>i?'Volgende bladzijde':'Naar blz. '+(nx+1)+' (overgeslagen)'}</a>`;
        return `<h2>${help?'Met hulp':'Opgelost!'}</h2><p>Blz. ${i+1} · ${help?'oplossing bekeken':fmtT(secs)}</p>${nextBtn}<p style="margin-top:10px"><a href="boekje.html?id=${encodeURIComponent(b.code)}" style="color:var(--mute)">Naar het boekje</a></p>`;
      }}}}
  function fmtT(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
  return {GAMES,parse,make,title,color,pages,list,add,remove,prog,status,url,page,fmt:fmtT};
})();
