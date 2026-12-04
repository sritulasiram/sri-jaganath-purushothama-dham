/* Page behaviour that doesn't touch the 3D scene: sheets, rooms panel, buttons that drive the model, reveal. */
(function(){
  const body=document.body;

  /* Bottom sheets (phones) */
  const tabs=[...document.querySelectorAll('[data-sheet-tab]')];
  const syncTabs=()=>tabs.forEach(t=>t.setAttribute('aria-expanded',String(t.dataset.sheetTab===body.dataset.sheet)));
  new MutationObserver(syncTabs).observe(body,{attributes:true,attributeFilter:['data-sheet']});
  tabs.forEach(t=>t.addEventListener('click',()=>{body.dataset.sheet=body.dataset.sheet===t.dataset.sheetTab?'':t.dataset.sheetTab;}));
  addEventListener('pointerdown',e=>{if(body.dataset.sheet&&!e.target.closest('.dock,.rooms'))body.dataset.sheet='';});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&body.dataset.sheet){const t=tabs.find(x=>x.dataset.sheetTab===body.dataset.sheet);body.dataset.sheet='';if(t&&getComputedStyle(t).display!=='none')t.focus();}});   /* Esc closes the sheet and hands focus back to its tab */


  /* Popovers in the top row: help and more */
  const pops=[['helpBtn','helpPop'],['moreBtn','morePop']].map(([b,p])=>({b:document.getElementById(b),p:document.getElementById(p)}));
  const closePops=keep=>pops.forEach(x=>{if(x.p!==keep){x.p.hidden=true;x.b.setAttribute('aria-expanded','false');}});
  pops.forEach(x=>x.b.addEventListener('click',()=>{closePops(x.p);x.p.hidden=!x.p.hidden;x.b.setAttribute('aria-expanded',String(!x.p.hidden));}));
  document.getElementById('morePop').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.id!=='helpBtn')closePops(null);});
  addEventListener('pointerdown',e=>{if(!e.target.closest('.pop,#moreBtn'))closePops(null);});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&pops.some(x=>!x.p.hidden)){const o=pops.find(x=>!x.p.hidden);closePops(null);o.b.focus();}
    else if(e.key==='?'&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))pops[0].b.click();
  });

  /* Full screen */
  const fs=document.getElementById('fsBtn'), de=document.documentElement;
  if(!de.requestFullscreen)fs.hidden=true;
  fs.addEventListener('click',()=>{document.fullscreenElement?document.exitFullscreen():de.requestFullscreen().catch(()=>{});});
  document.addEventListener('fullscreenchange',()=>fs.setAttribute('aria-pressed',String(!!document.fullscreenElement)));

  /* Rooms dropdown (desktop) */
  const rooms=document.getElementById('rooms'), head=document.getElementById('roomsHead');
  head.addEventListener('click',()=>{head.setAttribute('aria-expanded',String(rooms.classList.toggle('open')));});
})();
