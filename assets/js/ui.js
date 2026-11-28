/* Interface behaviour that doesn't touch the 3D scene: sheets, rooms panel, help. */
(function(){
  const body=document.body;
  const tabs=[...document.querySelectorAll('[data-sheet-tab]')];
  const syncTabs=()=>tabs.forEach(t=>t.setAttribute('aria-expanded',String(t.dataset.sheetTab===body.dataset.sheet)));
  new MutationObserver(syncTabs).observe(body,{attributes:true,attributeFilter:['data-sheet']});
  tabs.forEach(t=>t.addEventListener('click',()=>{body.dataset.sheet=body.dataset.sheet===t.dataset.sheetTab?'':t.dataset.sheetTab;}));
  addEventListener('pointerdown',e=>{if(body.dataset.sheet&&!e.target.closest('.dock,.rooms'))body.dataset.sheet='';});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&body.dataset.sheet)body.dataset.sheet='';});

  const rooms=document.getElementById('rooms'), head=document.getElementById('roomsHead');
  head.addEventListener('click',()=>{head.setAttribute('aria-expanded',String(rooms.classList.toggle('open')));});

  const info=document.getElementById('info'), help=document.getElementById('helpBtn');
  help.addEventListener('click',()=>{help.setAttribute('aria-expanded',String(info.classList.toggle('show-hint')));});
})();
