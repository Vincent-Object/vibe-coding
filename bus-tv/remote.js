(function(){
 // The walking controls and ride menu handle both keyboard and remote input.
 if(new URLSearchParams(location.search).has('passenger'))return;
 const arrows={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
 const byId=id=>document.getElementById(id);
 const modal=()=>document.querySelector('dialog[open]');
 const driver=()=>typeof auto!=='undefined' && mode && !auto && !modal();
 const clear=()=>{if(typeof keys!=='undefined')keys.clear()};
 let cityManual=false;
 function toggleCity(){
  cityManual=!cityManual;
  const btn=byId('tvCityDrive');
  btn.textContent=cityManual?'确认键结束驾驶':'方向键驾驶';
  btn.setAttribute('aria-pressed',String(cityManual));
  if(!cityManual)handleKeydown({key:' ',preventDefault(){}});
 }
 function controls(root){
  return Array.from(root.querySelectorAll('button:not(:disabled),a[href],select,input')).filter(el=>el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=='hidden');
 }
 function move(key){
  const panel=modal(), all=controls(panel||document), active=document.activeElement;
  const i=all.indexOf(active);
  if(i<0){all[0]?.focus();return}
  const vertical=key==='ArrowDown'||key==='ArrowUp',sign=(key==='ArrowDown'||key==='ArrowRight')?1:-1;
  if(panel && (panel.id==='settings'||panel.id==='tvMenu'||panel.id==='quiz') && vertical){
   all[Math.max(0,Math.min(all.length-1,i+sign))].focus();return;
  }
  const r=active.getBoundingClientRect();
  let best=null,score=Infinity;
  for(const other of all){
   if(other===active)continue;
   const s=other.getBoundingClientRect();
   const cx=(s.left+s.right-r.left-r.right)/2,cy=(s.top+s.bottom-r.top-r.bottom)/2;
   const forward=sign*(vertical?cy:cx);
   const overlapY=Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top);
   const sameRow=overlapY>Math.min(s.height,r.height)*.42;
   if(forward<=1 || (vertical?sameRow:!sameRow))continue;
   const gap=vertical?Math.max(0,sign>0?s.top-r.bottom:r.top-s.bottom):Math.max(0,sign>0?s.left-r.right:r.left-s.right);
   const cost=gap*4+Math.abs(vertical?cx:cy)+forward*.02;
   if(cost<score){best=other;score=cost}
  }
  best?.focus();
 }
 function openMenu(){
  clear();
  byId('tvMenu').showModal();
  byId('tvResume').focus();
 }
 window.addEventListener('keydown',e=>{
  const direction=arrows[e.key];
  if(e.repeat && e.key==='Enter'){
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(cityManual){
   if(direction)return; // City scene handles held arrows, including repeats.
   if(e.key==='Enter'||e.key==='Escape'||e.key==='Backspace'){
    e.preventDefault();e.stopImmediatePropagation();toggleCity();
   }
   return;
  }
  if(byId('testExit')&&!byId('testExit').hidden&&(e.key==='Escape'||e.key==='Backspace')){
   e.preventDefault();e.stopImmediatePropagation();byId('testExit').click();return;
  }
  if(byId('towSpeed')&&!byId('towSpeed').hidden&&e.key==='Enter'){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)byId('towSpeed').click();return;
  }
  if(byId('repair')&&!byId('repair').hidden&&e.key==='Enter'&&!modal()&&(driver()||document.body.classList.contains('rescuing'))){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)byId('repair').click();return;
  }
  if(driver()){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.repeat)return;
   if(e.key==='Escape'||e.key==='Backspace')openMenu();
   else if(e.key==='Enter' && buses[current].phase==='parked')byId('go').click();
   else if(direction){
    press(direction);
   }
   return;
  }
  if(!direction||document.activeElement.tagName==='INPUT'&&(direction==='a'||direction==='d'))return;
  const el=document.activeElement;
  if(el.tagName==='SELECT'&&(direction==='a'||direction==='d')){
   el.selectedIndex=Math.max(0,Math.min(el.length-1,el.selectedIndex+(direction==='d'?1:-1)));
   el.dispatchEvent(new Event('change',{bubbles:true}));
  }else move(e.key);
  e.stopImmediatePropagation();e.preventDefault();
 },true);
 window.addEventListener('keyup',e=>{
  if(arrows[e.key]&&typeof keys!=='undefined')keys.delete(arrows[e.key]);
 },true);
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 const groups='#fleetList,#baseList,#plans,#places,.options,.palette,.tabs,.collection,.card,#tools,#summary,#order,#view,#mapSelector,nav';
 document.addEventListener('click',e=>{
  const el=e.target.closest('button,a,select');
  if(!el)return;
  const group=el.closest(groups), index=group?controls(group).indexOf(el):-1;
  const selector=group?.id?'#'+group.id:group?.classList[0]?'.'+group.classList[0]:null;
  const prior=modal();
  // A microtask from the capture phase can run before the target's onclick.
  // Defer until it has opened the dialog or replaced the collection.
  setTimeout(()=>{
   const panel=modal();
   if(panel&&panel!==prior){
    clear();
    const chosen=panel.id==='dispatch'?panel.querySelector('#fleetList [aria-pressed=true]'):panel.id==='settings'?byId('sound'):panel.querySelector('#cancel');
    chosen?.focus();
    panel.addEventListener('close',()=>{if(el.isConnected&&!modal())el.focus()},{once:true});
   }else if(!el.isConnected && document.activeElement===document.body){
    const container=(group?.isConnected?group:null)||(selector&&document.querySelector(selector));
    const replacement=(el.id&&byId(el.id))||(container&&controls(container)[index]);
    if(replacement)replacement.focus();else controls(panel||document)[0]?.focus();
   }
  });
 },true);
 window.tvBack=function(){
  if(cityManual){toggleCity();return true}
  if(byId('testExit')&&!byId('testExit').hidden){byId('testExit').click();return true}
  if(document.body.classList.contains('rescuing'))return true;
  clear();
  if(modal()&&modal().id==='quiz')return true;
  if(modal()){modal().close();return true}
  if(document.body.classList.contains('exploring')){
   leaveExplore();updateUI();byId('go').focus();return true;
  }
  if(document.activeElement.tagName==='INPUT'){document.activeElement.blur();return true}
  if(driver()){openMenu();return true}
  return false;
 };
 window.addEventListener('load',()=>{
  if(byId('mapSelector')){
   const button=document.createElement('button');
   button.id='tvCityDrive';button.className='btn';button.textContent='方向键驾驶';
   button.onclick=toggleCity;
   byId('cameraBtn').after(button);
   document.querySelector('.controls-hint .key-label:last-child').textContent='按确认键结束驾驶';
   const style=document.createElement('style');
   style.textContent='.main-area{width:100vw}.left-content{flex:1;min-width:0;height:100vh;justify-content:center}#canvas{width:100%;max-height:100%;object-fit:contain}.side-panel{height:100vh;overflow:auto;flex-shrink:0}.side-panel>*{flex-shrink:0}';
   document.head.appendChild(style);
  }
  if(!byId('go'))return;
  const menu=document.createElement('dialog');menu.id='tvMenu';
  menu.innerHTML='<h2>退出手动驾驶？</h2><button id="tvResume">继续手动驾驶</button><button id="tvSettings">游戏设置</button><button id="tvPlan">换车 / 选线</button><button id="tvAuto">切回自动驾驶</button>';
  document.body.appendChild(menu);
  byId('tvResume').onclick=()=>menu.close();
  byId('tvSettings').onclick=()=>{menu.close();byId('settingsButton').click();byId('sound').focus()};
  byId('tvPlan').onclick=()=>{menu.close();openRoutes();document.querySelector('#fleetList [aria-pressed=true]')?.focus()};
  byId('tvAuto').onclick=()=>{
   clear();auto=true;updateUI();menu.close();byId('go').focus();
  };
  const settings=byId('settings');
  const actions=['tour','pause','view','inside','aisle','deck','depot','lookout'];
  const section=document.createElement('section');section.id='tvActions';
  const heading=document.createElement('h3');heading.textContent='驾驶选项';section.appendChild(heading);
  for(const id of actions){
   const button=byId(id);
   section.appendChild(button);
   button.classList.add('switch');
   button.addEventListener('click',()=>{settings.close();if(id!=='tour')byId('settingsButton').focus()},true);
  }
  const garage=document.querySelector('nav a');
  garage.textContent='返回车库';garage.className='switch';section.appendChild(garage);
  settings.appendChild(section);
  byId('go').focus();
 });
})();
