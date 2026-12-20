'use strict'
const $=id=>document.getElementById(id)
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
let state=Wallet.read(),page='home',category='车漆',draft,frame,timer
let demoReward=null
let selected=state.selected??state.buses[0].id
const car=()=>state.buses.find(b=>b.id===selected)||state.buses[0]
const name=b=>b.gift?depots[b.gift].slice(0,2)+'号':b.model==='starter'?'我的公交':Wallet.design(b.model).name
const stage=(key,hero=false)=>'<div data-id="'+key+'"><div class="stage bus-svg-container '+(hero?'hero':'')+'"></div></div>'
const show=(b,id='hero')=>preview({...b,id})
const gap=price=>price>state.balance?'还差 '+(price-state.balance)+' 元':''
const unavailable=b=>!!repairLeft(b)||!!b.fault
function toast(s){
 $('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer)
 timer=setTimeout(()=>$('toast').hidden=true,2600)
}
function save(next){
 if(demoReward)return false
 // Storage notifications can arrive after a click. Never replace newer fares,
 // trip results or claims with an older garage snapshot.
 if(JSON.stringify(state)!==JSON.stringify(Wallet.read())){
  refresh();toast('车库已更新，请再操作一次');return false
 }
 try{Wallet.write(next)}catch{toast('没有保存成功，请检查浏览器存储空间');return false}
 state=next
 $('money').textContent=state.balance
 return true
}
function go(to,id=selected){
 selected=id;page=to==='edit'&&unavailable(car())?'home':to;window.scrollTo(0,0)
 draft=structuredClone(car());draft.mods??={}
 render()
}
function render(){
 clearPreviews()
 $('money').textContent=state.balance
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('selected',b.dataset.page===page))
 document.querySelector('h1').textContent={home:'今天开哪辆？',edit:'装扮我的公交',shop:'挑一辆新车'}[page]
 $('tools').replaceChildren()
 const want=state.wish&&Wallet.design(state.wish)
 $('notice').hidden=!want||page==='edit'
 $('notice').innerHTML=want?'<button class="wish" id="goal">♥ 想要 '+want.name+' <progress value="'+state.balance+'" max="'+want.price+'"></progress> '+(gap(want.price)||'攒够啦，去买车！')+'</button>':''
 if(want)$('goal').onclick=()=>{go('shop');$(want.id).scrollIntoView({block:'center'})}
 const pending=Wallet.catalog.find(v=>v.need&&state.bestStreak>=v.need&&!state.buses.some(b=>b.model===v.id))
 if(page==='home'&&pending){
  $('notice').hidden=false
  const btn=document.createElement('button')
  btn.className='wish';btn.textContent='🎁 新公交车等你领取！去商城'
  btn.onclick=()=>rewardShop(pending.id,false)
  $('notice').prepend(btn)
 }
 if(page==='home')home()
 if(page==='shop')shop()
 if(page==='edit')workshop()
}
$('tabs').onclick=e=>{if(e.target.dataset.page)go(e.target.dataset.page)}
function home(){
 const b=car()
 const local=state.buses.filter(v=>v.depot===b.depot)
 const other=b.depot==='west'?'east':'west'
 $('tools').innerHTML=Object.entries(depots).map(([id,label])=>
  '<button id="base-'+id+'" class="base" aria-pressed="'+(b.depot===id)+'">'+label+' · '+state.buses.filter(v=>v.depot===id).length+' 辆</button>'
 ).join('')+'<a id="rideEntry" href="river.html?passenger">乘客模式</a><button id="map">城市沙盘 ↗</button>'
 for(const id of Object.keys(depots))$('base-'+id).onclick=()=>{
  if(car().depot!==id){
   const fleet=state.buses.filter(v=>v.depot===id)
   if(!fleet.length)return toast('本站暂无车辆')
   go('home',(fleet.find(v=>!repairLeft(v))||fleet[0]).id)
  }
  $('base-'+id).focus()
 }
 const transfer=b.gift?'<small>本站赠车 · 可换线路和改装</small>':'<button id="transfer">免费调到'+depots[other]+'</button>'
 $('view').innerHTML='<div class="showroom">'+stage('hero',true)+'<div class="details"><span class="eyebrow">' + depots[b.depot] + ' · 拖动车身转一转</span><h2>'+name(b)+'</h2>'+transfer+'<label>线路号 <input id="routeNo" maxlength="6" value="'+safe(b.route)+'"></label><label>运营路线 <select id="trip"></select></label><small id="tripInfo"></small><div class="actions"><button id="drive" class="go big">出发 ▶</button><button id="style">去改装</button></div></div></div>'+
 '<h3 class="section">'+depots[b.depot]+' · '+local.length+' 辆　<small>全公司 '+state.buses.length+' 辆 · 最多同时运营 8 辆</small></h3><div class="grid collection">'+local.map((v,i)=>'<button '+(repairLeft(v)?'disabled ':'')+'class="'+(v===b?'selected':'')+'" data-index="'+i+'">'+stage('car'+i)+name(v)+' · '+safe(v.route)+'<small class="condition"></small></button>').join('')+'<button class="add" id="more"><strong>＋</strong>去商城</button></div>'
 document.querySelector('.details h2').after(BusPlates.badge(b))
 show(b)
 const condition=document.createElement('strong')
 condition.id='condition';$('drive').parentElement.before(condition)
 updateService()
 if(!b.gift)$('transfer').onclick=()=>{
  const chosen=car()
  if(!save({...state,selected:chosen.id,buses:state.buses.map(v=>v===chosen?{...v,depot:other}:v)}))return
  go('home',chosen.id);$('drive').focus();toast('已调到'+depots[other]+'，运营路线保持不变')
 }
 local.forEach((v,i)=>show(v,'car'+i))
 document.querySelectorAll('[data-index]').forEach(btn=>btn.onclick=()=>go('home',local[btn.dataset.index].id))
 const trip=$('trip')
 for(const [id,plan] of Object.entries(itineraries))trip.add(new Option(plan.name,id))
 trip.value=tripFor(b,state.buses.indexOf(b))
 $('tripInfo').textContent=itineraries[trip.value].desc
 trip.onchange=()=>{
  const bus=car()
  if(!save({...state,buses:state.buses.map(v=>v===bus?{...v,trip:trip.value}:v)}))
   trip.value=tripFor(bus,state.buses.indexOf(bus))
  $('tripInfo').textContent=itineraries[$('trip').value].desc
 }
 $('routeNo').onchange=e=>{
  const route=e.target.value.trim()
  if(!route){e.target.value=car().route;return toast('请填写线路号')}
  e.target.value=route
  if(save({...state,buses:state.buses.map(v=>v===car()?{...v,route}:v)})){
   show(car());show(car(),'car'+local.findIndex(v=>v.id===car().id))
   const btn=document.querySelector('.collection .selected')
   btn.lastChild.previousSibling.textContent=name(car())+' · '+route
  }else e.target.value=car().route
 }
 $('drive').onclick=()=>drive(true)
 $('map').onclick=()=>drive(false)
 $('more').onclick=()=>go('shop')
 $('style').onclick=()=>go('edit')
}
function updateService(){
 if(frame||page!=='home'||!$('condition'))return
 const b=car(),locked=!!repairLeft(b)
 $('condition').textContent=serviceLabel(b)
 $('drive').textContent=locked?'正在维修':b.fault?'去救援':b.resume?'继续本趟 ▶':'出发 ▶'
 $('drive').disabled=locked
 $('map').disabled=locked
 for(const id of ['transfer','trip','routeNo','style'])if($(id))$(id).disabled=locked||!!b.fault
 $('tabs').querySelector('[data-page=edit]').disabled=locked||!!b.fault
 document.querySelector('.showroom').classList.toggle('repairing',locked)
 const local=state.buses.filter(v=>v.depot===b.depot)
 document.querySelectorAll('[data-index]').forEach(btn=>{
  const v=local[btn.dataset.index]
  btn.disabled=!!repairLeft(v)
  btn.querySelector('.condition').textContent=serviceLabel(v)
 })
}
setInterval(()=>{
 if(!frame&&page==='home'&&($('drive')?.disabled||document.querySelector('.collection button:disabled')))updateService()
},1000)
function drive(driving){
 if(repairLeft(car()))return
 const b=car()
 if(!b.route)return toast('先填个线路号吧')
 if(!save({...state,selected:b.id}))return
 const url='river.html?'+(driving?'drive&':'')+'id='+encodeURIComponent(b.id)
 if(location.protocol!=='file:'){location.href=url;return}
 // Local HTML files may each have their own storage. The garage owns the wallet.
 const args=new URLSearchParams({fleet:JSON.stringify(Wallet.active(state,b.id)),wallet:JSON.stringify({washTrips:state.washTrips,rescueTrips:state.rescueTrips,balance:state.balance,wish:state.wish,streak:state.streak,quizCount:state.quizCount})})
 clearPreviews()
 frame=document.createElement('iframe')
 frame.allow="autoplay"
 frame.src=url+'&embed#'+args
 frame.onload=()=>frame?.contentWindow.focus()
 document.body.append(frame)
}
window.addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow)return
 if(e.data?.type==='rewardShop'){
  frame.remove();frame=null;state=Wallet.read();rewardShop(e.data.id,e.data.test);return
 }
 if(e.data==='garage'){frame.remove();frame=null;state=Wallet.read();go('home',state.selected??selected);return}
 if(e.data?.type==='answer'){
  const {correct,answer,number}=e.data
  let result=null
  try{result={...Wallet.answer(correct===true),answer};state=Wallet.read()}catch{}
  frame.contentWindow.postMessage({type:'quizResult',number,result},'*')
  return
 }
 if(e.data?.type==='service'){
  const {id,event}=e.data
  try{
   const result=Wallet.service(id,event)
   state=Wallet.read()
   if(event.type==='arrived')frame.contentWindow.postMessage({type:'invoice',ticket:event.ticket,result},'*')
  }catch{frame.contentWindow.postMessage('save-error','*')}
  return
 }
 if(e.data?.type==='configure'){
  try{state=Wallet.configure(e.data.id,e.data.trip,e.data.depot)}
  catch{frame.contentWindow.postMessage('save-error','*')}
  return
 }
 const amount=e.data?.fare
 if(Number.isInteger(amount)&&amount>=1&&amount<=10){
  const bonus=e.data.bonus===5?5:0
  try{Wallet.credit(amount+bonus);state=Wallet.read()}catch{frame.contentWindow.postMessage('save-error','*')}
 }
})
function refresh(){
 if(frame||demoReward)return
 const latest=Wallet.read()
 if(JSON.stringify(state)===JSON.stringify(latest))return
 $('confirm').close();state=latest;go(page,state.selected??selected)
}
window.addEventListener('pageshow',refresh)
window.addEventListener('storage',refresh)
function rewardShop(id,test){
 const target=Wallet.catalog.find(v=>v.need&&v.id===id)
 if(!target)return
 demoReward=test?target:null
 if(demoReward){
  state={...Wallet.read(),bestStreak:target.need,streak:target.need,wish:null,
   buses:Wallet.read().buses.filter(b=>b.model!==id)}
  $('tabs').hidden=true
 }
 go('shop')
 const button=$(id).querySelector('.primary')
 button.scrollIntoView({block:'center'});button.focus({preventScroll:true})
}
function shop(){
 const best=state.bestStreak||0
 const next=Wallet.catalog.find(v=>v.need>best)
 $('tools').textContent='已连对 '+(state.streak||0)+' 题 · 最高 '+best+' 题 · '+(next?'连对 '+next.need+' 题赢新车':'隐藏车全部解锁')
 if(demoReward){
  document.querySelector('h1').textContent='领取测试 · 不写入存档'
  $('tools').innerHTML='<button id="endRewardTest">退出测试</button>'
  $('endRewardTest').onclick=()=>{
   demoReward=null;state=Wallet.read();$('tabs').hidden=false
   history.replaceState(null,'',location.pathname)
   go('home',state.selected??state.buses[0].id)
  }
 }
 const list=demoReward?[demoReward]:Wallet.catalog
 $('view').innerHTML='<div class="grid">'+list.map(v=>{
  const own=state.buses.some(b=>b.model===v.id)
  if(v.need){
   const locked=best<v.need&&!own
   const label=own?'已领取':locked?'未达标':'免费领取'
   return '<article class="card '+(own?'':'mystery')+'" id="'+v.id+'">'+stage(v.id)+'<span class="lock '+(locked?'':'found')+'">'+(locked?'🔒 连对 '+v.need+' 题':'★ '+label)+'</span><h2>'+(own?v.name:'神秘公交 '+v.need/5+' 号')+'</h2><p>'+(own?v.detail:'连续答对 '+v.need+' 题，领取后揭晓')+'</p><div class="actions"><button class="primary" '+(own||locked?'aria-disabled="true"':'')+'>'+label+'</button></div></article>'
  }
  const heart=state.wish===v.id
  return '<article class="card" id="'+v.id+'">'+stage(v.id)+(own?'':'<button class="heart" aria-label="设为心愿" aria-pressed="'+heart+'">'+(heart?'♥':'♡')+'</button>')+'<h2>'+v.name+'</h2><p>'+v.detail+'</p><div class="actions"><span class="price">'+v.price+' 元</span><button class="primary">'+(gap(v.price)||(own?'再买一辆':'买下它'))+'</button></div></article>'
 }).join('')+'</div>'
 for(const v of list){
  const b=BusPlates.register({route:'888',color:v.color,model:v.id},state.buses)
  show(b,v.id)
  const heart=$(v.id).querySelector('.heart')
  if(heart)heart.onclick=()=>{if(save({...state,wish:state.wish===v.id?null:v.id}))render()}
  $(v.id).querySelector('.primary').onclick=()=>{
   if(v.need>(state.bestStreak||0))return toast('每趟到站答一题，连续答对 '+v.need+' 题就能解锁')
   let n=101
   while(state.buses.some(o=>o.route===String(n)))n++
   const id=Math.max(0,...state.buses.map(o=>Number(o.id)||0))+1
   const next={...b,id,route:String(n),depot:car().depot,trip:car().trip}
   if(v.need){
    if(state.buses.some(b=>b.model===v.id))return toast('已经领过啦！')
    const updated={...state,buses:[...state.buses,next],selected:id}
    if(demoReward){
     state=updated;render();$('endRewardTest').focus()
     return toast('模拟领取成功！没有改动真实车库')
    }
    if(save(updated)){go('home',id);toast('领取成功！'+v.name+' 已加入车库');$('drive').focus()}
    return
   }
   checkout(next,v.name,v.price,()=>({...state,buses:[...state.buses,next],wish:state.wish===v.id?null:state.wish}))
  }
 }
}
$('close').onclick=()=>$('confirm').close()
function checkout(bus,title,price,make){
 const short=gap(price)
 $('order').innerHTML='<h2>'+title+'</h2>'+stage('order')+'<p>'+ (short?'售价 '+price+' 元 · '+short:'钱包 '+state.balance+' 元，花掉 '+price+' 元<br>还剩 '+(state.balance-price)+' 元')+'</p><div class="actions"><button id="cancel">再看看</button><button class="go" id="pay">'+(short?'设为心愿 ♥':price?'确认购买':'保存装扮')+'</button></div>'
 if(!short&&!state.buses.some(v=>v.id===bus.id)){
  const choices=document.createElement('div')
  choices.className='assignment'
  for(const [key,label,items] of [['power','动力类型',BusPlates.types],['depot','所属总站',depots],['trip','运营路线',itineraries]]){
   const row=document.createElement('label'),select=document.createElement('select')
   row.textContent=label;select.id='buy-'+key
   for(const [id,item] of Object.entries(items))select.add(new Option(item.name||item,id))
   select.value=bus[key]
   select.onchange=()=>{
    bus[key]=select.value
    if(key==='power'){
     choices.querySelector('.registration').replaceWith(BusPlates.badge(bus))
     show(bus,'order')
    }
   }
   row.append(select);choices.append(row)
  }
  choices.prepend(BusPlates.badge(bus))
  $('order').insertBefore(choices,$('order').querySelector('.actions'))
 }
 $('confirm').showModal();show(bus,'order')
 $('cancel').onclick=$('close').onclick
 $('pay').onclick=e=>{
  if(!$('confirm').open||$('pay')!==e.currentTarget)return
  if(short){
   if(save({...state,wish:bus.model})){$('confirm').close();render()}
   return
  }
  if(!save({...make(),balance:state.balance-price,selected:bus.id}))return
  $('confirm').close();go('home',bus.id)
  toast(price?'买到啦！快开出去试试吧':'装扮已保存')
  for(let i=0;i<36;i++){
   const s=document.createElement('i');s.className='spark'
   s.style.cssText='left:'+Math.random()*99+'%;background:'+['#ffbc22','#ff5767','#24ceb2'][i%3]+';animation-delay:'+Math.random()*.5+'s'
   document.body.append(s);s.onanimationend=()=>s.remove()
  }
 }
}

const paints=[['#ec4646','樱桃红'],['#179ee8','天空蓝'],['#ffb31a','向日葵'],['#18b993','薄荷绿'],['#ab72ee','葡萄紫'],['#fa86a9','桃花粉'],['#ffffff','雪白'],['#21354c','午夜蓝']]
const groups={
 车漆:{key:'color',options:paints},
 主题:{key:'skin',options:[['rainbow','彩虹糖',40],['ocean','海浪',40],['space','星空',60]]},
 贴纸:{key:'sticker',options:['🐼','🦕','🚀','🐳','⚽','🌻'].map(v=>[v,v,20])},
 车顶:{key:'roof',options:[['ears','猫耳朵',50],['crown','小皇冠',60],['lights','琥珀灯',30]]},
 轮毂:{key:'rim',options:[['#ffb508','金色',30],['#16d4e2','冰蓝',30],['#ed4364','火红',30]]},
 灯带:{key:'glow',options:[['#83ffff','冰蓝',40],['#ff83e4','粉紫',40],['#c1ff41','荧光绿',40]]},
 座椅:{key:'seat',options:[['#ed6783','草莓',30],['#6e5cc2','蓝莓',30],['#2b9959','青苹果',30]]},
 扶手:{key:'rail',options:[['#3ccdc4','湖蓝',20],['#e8849e','粉色',20]]},
 涂鸦:{key:'art',options:[]}
}
const cost=(key,v)=>state.items.includes(key+':'+v)?0:itemPrice(key,v)
function itemPrice(key,v){
 return Object.values(groups).find(g=>g.key===key).options.find(o=>o[0]===v)?.[2]||0
}
function workshop(){
 // TV left/right keys advance the selectedIndex directly, including disabled options.
 $('tools').innerHTML='<label class="switcher">换车 <select id="choose"></select></label>'
 state.buses.forEach((b,i)=>{
  if(!unavailable(b))$('choose').add(new Option(name(b)+' '+b.route,i,false,b===car()))
 })
 $('choose').onchange=e=>{
  const b=state.buses[e.target.value]
  if(!b||unavailable(b)){e.target.value=state.buses.indexOf(car());return}
  go('edit',b.id)
 }
 $('view').innerHTML='<div class="workshop"><div>'+stage('hero',true)+'<div id="summary"></div></div><div><div class="tabs">'+Object.keys(groups).map(k=>'<button data-tab="'+k+'">'+k+'</button>').join('')+'</div><div id="options"></div><small>先试装，保存后生效。买过的装扮，每辆车都能用。</small></div></div>'
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{category=b.dataset.tab;options();summary()})
 options();summary()
}
function options(){
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===category))
 const {key,options:list}=groups[category]
 if(key==='art')return drawPad()
 const choices=[['','原样'],...list]
 $('options').innerHTML='<div class="options">'+choices.map(([v,label,price])=>{
  const active=(draft.mods[key]||'')===v
  return '<button class="'+(active?'selected':'')+'">'+(v.startsWith('#')?'<i class="swatch" style="--color:'+v+'"></i>':'')+label+'<span>'+(price?cost(key,v)?price+' 元':'已拥有':'免费')+'</span></button>'
 }).join('')+'</div>'
 $('options').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  const v=choices[i][0]
  if(v)draft.mods[key]=v
  else delete draft.mods[key]
  if(key==='color'){
   draft.baseColor??=draft.color
   draft.color=v||draft.baseColor
  }
  summary();options()
 })
}
function summary(){
 show({...draft,sample:category==='座椅'||category==='扶手'})
 const unlock=Object.entries(draft.mods).filter(([k,v])=>cost(k,v))
 const price=unlock.reduce((n,[k,v])=>n+cost(k,v),0)
 $('summary').innerHTML='<b>'+name(draft)+' · '+(price?'共 '+price+' 元':'免费')+'</b>　'+(gap(price)||'')+'<div class="actions"><button id="reset">还原</button><button class="go" id="apply" '+(gap(price)?'disabled':'')+'>'+(price?'购买并装上':'保存装扮')+'</button></div>'
 $('reset').onclick=()=>go('edit')
 $('apply').onclick=()=>checkout(draft,'保存这套装扮？',price,()=>({...state,items:state.items.concat(unlock.map(([k,v])=>k+':'+v)),buses:state.buses.map(b=>b===car()?draft:b)}))
}
function drawPad(){
 $('options').innerHTML='<p>画在两侧车身上</p><div class="palette">'+paints.map(([v,label])=>'<button aria-label="'+label+'"><i class="swatch" style="--color:'+v+'"></i></button>').join('')+'<button>橡皮</button></div><canvas width="768" height="108" id="art"></canvas><div class="palette"><button id="undo">撤销</button><button id="clear">清空</button></div>'
 const c=$('art'),ctx=c.getContext('2d'),history=[]
 let ink=0,pointer
 const buttons=document.querySelectorAll('#options .palette:first-of-type button')
 buttons.forEach((btn,i)=>btn.onclick=()=>{ink=i;buttons.forEach(b=>b.classList.toggle('selected',b===btn))})
 buttons[0].click()
 if(draft.art){
  const img=new Image();c.style.pointerEvents='none'
  img.onload=()=>{if(c.isConnected&&draft.art)ctx.drawImage(img,0,0);c.style.pointerEvents=''}
  img.src=draft.art
 }
 function remember(){
  if(history.length>=15)history.shift()
  history.push(ctx.getImageData(0,0,c.width,c.height))
 }
 function sync(){draft.art=c.toDataURL();summary()}
 function point(e){
  const r=c.getBoundingClientRect()
  return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]
 }
 c.onpointerdown=e=>{
  if(pointer!=null)return
  pointer=e.pointerId;c.setPointerCapture(pointer);remember()
  ctx.lineCap=ctx.lineJoin='round'
  ctx.lineWidth=paints[ink]?9:30;ctx.strokeStyle=paints[ink]?.[0]||'black'
  ctx.globalCompositeOperation=paints[ink]?'source-over':'destination-out'
  const [x,y]=point(e);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.1,y);ctx.stroke()
 }
 c.onpointermove=e=>{if(e.pointerId===pointer){ctx.lineTo(...point(e));ctx.stroke()}}
 c.onlostpointercapture=e=>{if(e.pointerId===pointer){pointer=null;sync()}}
 $('clear').onclick=()=>{remember();ctx.clearRect(0,0,c.width,c.height);delete draft.art;summary()}
 $('undo').onclick=()=>{if(history.length){ctx.putImageData(history.pop(),0,0);sync()}}
}
const rewardParams=new URLSearchParams(location.search)
if(rewardParams.has('reward')&&Wallet.catalog.some(v=>v.need&&v.id===rewardParams.get('reward')))rewardShop(rewardParams.get('reward'),rewardParams.has('demo'))
else go('home')
