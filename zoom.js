// Vergrootglas voor grote borden: het bord wordt groter en je schuift er met je vinger overheen.
// Tikken werkt gewoon; vegen schuift het bord in plaats van te tekenen.
function setupZoom(isBig){
  const box=document.querySelector('.boardbox'),board=document.getElementById('board'),meta=document.querySelector('header .meta');
  if(!box||!board||!meta)return {};
  const st=document.createElement('style');
  st.textContent=`.zbtn{border:1.5px solid var(--thin);background:var(--paper);border-radius:9px;min-height:36px;min-width:40px;display:inline-grid;place-items:center;padding:0}
.zbtn svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
.zbtn[hidden]{display:none}
.zbtn[aria-pressed=true]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.boardbox.zoom{display:block;overflow:auto;max-height:72vh;-webkit-overflow-scrolling:touch;border-radius:8px;outline:1.5px solid var(--thin);outline-offset:2px}
.boardbox.zoom>#board{width:175%!important;max-width:none!important;touch-action:pan-x pan-y!important}
.boardbox.zoom>.over{position:sticky;top:0;left:0;width:100%;height:72vh;margin-top:-72vh}`;
  document.head.appendChild(st);
  const btn=document.createElement('button');btn.className='zbtn';btn.setAttribute('aria-label','Vergroten');btn.setAttribute('aria-pressed','false');
  btn.innerHTML='<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/></svg>';
  meta.prepend(btn);
  let on=false;
  const set=v=>{on=v;box.classList.toggle('zoom',v);btn.setAttribute('aria-pressed',v);
    btn.querySelector('svg').innerHTML=v?'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M7.5 10.5h6"/>':'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/>';
    try{localStorage.setItem('zoom-'+location.pathname,v?'1':'0')}catch(e){}};
  btn.onclick=()=>set(!on);
  // in zoomstand: een korte tik doorgeven als tik, slepen laat de browser schuiven
  let t0=null;
  board.addEventListener('pointerdown',e=>{if(!on||e.isTrusted===false)return;e.stopImmediatePropagation();t0={x:e.clientX,y:e.clientY,t:Date.now()}},true);
  board.addEventListener('pointerup',e=>{if(!on||e.isTrusted===false)return;e.stopImmediatePropagation();
    if(t0&&Math.hypot(e.clientX-t0.x,e.clientY-t0.y)<10&&Date.now()-t0.t<600){
      const init={bubbles:true,cancelable:true,clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:true};
      const tgt=document.elementFromPoint(e.clientX,e.clientY)||board;
      tgt.dispatchEvent(new PointerEvent('pointerdown',init));tgt.dispatchEvent(new PointerEvent('pointerup',init));
      window.dispatchEvent(new PointerEvent('pointerup',init));}
    t0=null},true);
  board.addEventListener('pointercancel',()=>{t0=null},true);
  const refresh=()=>{const big=isBig();btn.hidden=!big;if(!big&&on)set(false);else if(big){let v=null;try{v=localStorage.getItem('zoom-'+location.pathname)}catch(e){}if(v==='1'&&!on)set(true)}};
  return {refresh,off:()=>set(false)};
}
