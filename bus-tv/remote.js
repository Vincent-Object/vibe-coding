(function(){
 const arrows={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
 const byId=id=>document.getElementById(id);
 const modal=()=>document.querySelector('dialog[open]');
 const driver=()=>typeof auto!=='undefined' && mode && !auto && !modal();
 const clear=()=>{if(typeof keys!=='undefined')keys.clear()};
 function controls(root){
  return Array.from(root.querySelectorAll('button:not(:disabled),a[href],select,input')).filter(el=>el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=='hidden');
 }
 function move(key){
  const panel=modal(), all=controls(panel||document), active=document.activeElement;
  const i=all.indexOf(active);
  if(i<0){all[0]?.focus();return}
  const vertical=key==='ArrowDown'||key==='ArrowUp',sign=(key==='ArrowDown'||key==='ArrowRight')?1:-1;
  if(panel && (panel.id==='settings'||panel.id==='tvMenu') && vertical){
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
  if(driver()){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.repeat)return;
   if(e.key==='Escape'||e.key==='Backspace')openMenu();
   else if(direction){
    if(direction==='w' && buses[current].phase==='parked')buses[current].ready=-1;
    press(direction);
   }
   return;
  }
  if(!direction||document.activeElement.tagName==='INPUT')return;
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
 const groups='#fleetList,#plans,#places,.options,.palette,.tabs,.collection,.card,#tools,#summary,#order,#view,nav';
 document.addEventListener('click',e=>{
  const el=e.target.closest('button,a,select');
  if(!el)return;
  const group=el.closest(groups), index=group?controls(group).indexOf(el):-1;
  const selector=group?.id?'#'+group.id:group?.classList[0]?'.'+group.classList[0]:null;
  const prior=modal();
  Promise.resolve().then(()=>{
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
  clear();
  if(modal()){modal().close();return true}
  if(document.activeElement.tagName==='INPUT'){document.activeElement.blur();return true}
  if(driver()){openMenu();return true}
  return false;
 };
 window.addEventListener('load',()=>{
  if(!byId('go'))return;
  const menu=document.createElement('dialog');menu.id='tvMenu';
  menu.innerHTML='<h2>退出手动驾驶？</h2><button id="tvResume">继续手动驾驶</button><button id="tvAuto">切回自动驾驶</button>';
  document.body.appendChild(menu);
  byId('tvResume').onclick=()=>menu.close();
  byId('tvAuto').onclick=()=>{
   clear();auto=true;updateUI();menu.close();byId('go').focus();
  };
  const settings=byId('settings');
  const actions=['pause','view','inside','aisle','deck','depot','lookout'];
  const section=document.createElement('section');section.id='tvActions';
  const heading=document.createElement('h3');heading.textContent='驾驶选项';section.appendChild(heading);
  for(const id of actions){
   const button=byId(id);
   section.appendChild(button);
   button.classList.add('switch');
   button.addEventListener('click',()=>{settings.close();byId('settingsButton').focus()});
  }
  const garage=document.querySelector('nav a');
  garage.textContent='返回车库';garage.className='switch';section.appendChild(garage);
  settings.appendChild(section);
  byId('go').focus();
 });
})();
