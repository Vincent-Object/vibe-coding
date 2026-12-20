'use strict'
// One snapshot per purchase keeps the vehicle, unlocks and balance together.
// Wear belongs to a vehicle, including when it changes depots.
const serviceTypes={
 brake:{name:'刹车过热',cost:45,seconds:30},
 tyre:{name:'轮胎漏气',cost:30,seconds:30},
 motor:{name:'电机过热',cost:60,seconds:30},
 engine:{name:'发动机过热',cost:60,seconds:30}
}
function repairLeft(b){return Math.max(0,Math.ceil(((b.repairUntil||0)-Date.now())/1000))}
const rescueInterval=2
function serviceLabel(b){
 const left=repairLeft(b)
 if(left)return '维修中 '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 if(b.fault)return serviceTypes[b.fault.kind].name+' · 等待救援'
 if(b.resume)return '已修好 · 可继续本趟'
 return '车况正常'
}
const depots={west:'云湾总站',east:'东城总站'}
const itineraries={
 city:{name:'滨河环线',short:'滨河',desc:'市区十二站 · 机场站和高铁站'},
 reverse:{name:'滨河反向环线',short:'反向',desc:'反向十二站 · 机场站和高铁站'},
 lake:{name:'环湖专线',short:'环湖',desc:'白帆码头 · 碧波栈桥 · 青山湖 · 机场站'},
 peak:{name:'山区旅游线',short:'山区',desc:'云顶观景台 · 云顶村 · 松风岭 · 高铁站'},
 all:{name:'全景观光线',short:'全景',desc:'环游山湖 · 加停机场站和高铁站'}
}
function tripFor(bus,index){
 if(Object.hasOwn(itineraries,bus.trip))return bus.trip
 try{
  const old=localStorage.getItem('yunwan.trip.'+bus.id)
  if(Object.hasOwn(itineraries,old))return old
 }catch{}
 return bus.defaultTrip??['all','city','lake','peak'][index%4]
}
const Wallet=(()=>{
 const key='yunwan.collection.1'
 let blocked=false
 const catalog=[
  ['city','城市公交',200,'#19b397','经典单层 · 城市好伙伴'],
  ['mini','迷你巴士',300,'#5d8bff','短车身 · 灵巧小巴'],
  ['school','阳光校车',500,'#ffb31a','琥珀警示灯 · 黑色腰线'],
  ['double','双层公交',800,'#ed4753','两层车厢 · 楼上看风景'],
  ['open','敞篷观光车',900,'#08b4bf','开放上层 · 全景视野'],
  ['coach','城际大巴',1100,'#2968bc','全景侧窗 · 行李舱'],
  ['joint','双节铰接公交',1400,'#028d87','两节车厢 · 转弯会折叠'],
  ['digger','挖掘机公交',null,'#f5ae18','工程黄 · 长臂挖斗',5],
  ['dino','恐龙公交',null,'#36b87a','剑龙巴士 · 翘尾巴',10],
  ['rocket','火箭公交',null,'#4253bc','星际飞船 · 双推进器',15]
 ].map(([id,name,price,color,detail,need=0])=>({id,name,price,color,detail,need}))
 const design=id=>catalog.find(v=>v.id===id)||catalog[0]
 const fresh=()=>{
  let fleet=[]
  for(const name of ['cloudGarage','dispatchBuses']){
   try{
    const old=JSON.parse(localStorage.getItem(name))
    if(Array.isArray(old))fleet=old.filter(b=>b&&typeof b==='object')
    if(fleet.length)break
   }catch{}
  }
  if(!fleet.length)fleet=[{id:1,color:'#ee5147',route:'101'}]
  return {balance:0,wish:null,items:[],buses:fleet.map((b,i)=>({...b,id:b.id??i+1,route:String(b.route||''),model:b.model||'starter'}))}
 }
 // Only the original starter becomes a gift. Never take over a purchased 102.
 function upgrade(state){
  const fleet=state.buses
  const starter=fleet.find(b=>b.model==='starter')
  fleet.forEach((b,i)=>{
   b.trip=tripFor(b,i)
   b.depot=b.trip==='reverse'?'east':'west'
  })
  if(starter){starter.gift=starter.depot='west'}
  function give(depot,number,color,trip){
   while(fleet.some(b=>String(b.route)===String(number)))number++
   let id=1
   while(fleet.some(b=>String(b.id)===String(id)))id++
   fleet.push({id,model:'starter',color,route:String(number),trip,depot,gift:depot})
  }
  if(!starter)give('west',101,'#ee5147','city')
  give('east',102,'#229984','reverse')
  state.depotVersion=1
  return state
 }
 function read(){
  let state,valid=false
  try{
   const raw=localStorage.getItem(key)
   state=raw?JSON.parse(raw):fresh()
   if(!Array.isArray(state.buses)||!state.buses.length||state.buses.some(b=>!b||typeof b!=='object'))
    throw new Error('Unreadable fleet')
   state.items??=[]
   state.balance??=0
   if(state.wish&&design(state.wish).need)state.wish=null
   const migrate=state.depotVersion!==1
   if(migrate)upgrade(state)
   if(!Array.isArray(state.items)||!Number.isFinite(state.balance)||
    state.buses.some(b=>!Object.hasOwn(depots,b.depot)||b.gift&&b.gift!==b.depot||
     b.fault&&!Object.hasOwn(serviceTypes,b.fault.kind)))throw new Error('Unreadable wallet')
   valid=true
   // Legacy per-bus runs include background traffic. Honour the family's three trips once.
   const initRescue=!Number.isInteger(state.rescueTrips)
   if(initRescue)state.rescueTrips=raw&&!state.buses.some(b=>b.fault||repairLeft(b))?rescueInterval-1:0
   const overdue=state.rescueTrips>=rescueInterval
   if(overdue)state.rescueTrips=rescueInterval-1
   if(initRescue||overdue||migrate||state.buses.some(b=>!b.serial||!b.power)){
    for(const bus of state.buses)BusPlates.register(bus,state.buses)
    write(state)
   }
   return state
  }catch{
   blocked=true
   document.getElementById('storageWarning')?.removeAttribute('hidden')
   // A quota failure during migration still leaves a usable in-memory fleet.
   // For unreadable data, show a read-only garage without replacing the save.
   return valid?state:upgrade(fresh())
  }
 }
 function write(state,mirror=true){
  if(blocked)throw new Error("Wallet unavailable")
  localStorage.setItem(key,JSON.stringify(state))
  if(!mirror)return
  try{
   const legacy=state.buses.map(({id,color,route,serial,power})=>({id,color,route,serial,power}))
   localStorage.setItem('cloudGarage',JSON.stringify(legacy))
   localStorage.setItem('dispatchBuses',JSON.stringify(legacy.filter(b=>b.route)))
  }catch{}
 }
 function score(state,correct){
  const best=state.bestStreak||0
  const streak=correct?(state.streak||0)+1:0
  const bestStreak=Math.max(streak,best),quizCount=(state.quizCount||0)+1
  return {correct,streak,bestStreak,quizCount,unlocked:streak>best}
 }
 function answer(correct){
  const state=read(),result=score(state,correct)
  const {streak,bestStreak,quizCount}=result
  write({...state,streak,bestStreak,quizCount},false)
  return result
 }
 function credit(amount){
  const state=read()
  state.balance+=amount
  write(state,false)
  return {balance:state.balance,wish:state.wish}
 }
 function configure(id,trip,depot){
  const state=read(),bus=state.buses.find(b=>b.id===id)
  if(!bus)throw new Error('Unknown vehicle')
  if(depot!==undefined){
   if(!Object.hasOwn(depots,depot)||bus.gift&&bus.gift!==depot)throw new Error('Invalid depot')
   bus.depot=depot
  }
  if(trip!==undefined){
   if(!Object.hasOwn(itineraries,trip))throw new Error('Unknown trip')
   bus.trip=trip
  }else if(depot===undefined)state.selected=id
  write(state,false)
  return state
 }
 function active(state,id=state.selected){
  const fleet=state.buses.map((v,i)=>({...v,defaultTrip:tripFor(v,i)})).filter(v=>v.route)
  const chosen=fleet.find(v=>String(v.id)===String(id))
  if(fleet.length>8){
   // Keep the chosen vehicle, both gifts and unfinished rescues available.
   // A repaired bus awaiting the player cannot run as a background vehicle.
   const priority=fleet.filter(v=>v===chosen||v.gift||v.fault)
   const rest=fleet.filter(v=>!priority.includes(v))
   return priority.concat(rest.filter(v=>!repairLeft(v)&&!v.resume),
    rest.filter(v=>repairLeft(v)||v.resume)).slice(0,8)
  }
  return fleet.slice(0,8)
 }
 function service(id,event){
  const state=read()
  const result=applyService(state,id,event)
  write(state,false)
  return result
 }
 function applyService(state,id,event){
  const bus=state.buses.find(v=>v.id===id)
  if(!bus)throw new Error('Unknown vehicle')
  let charged=0
  if(event.type==='arrived'){
   if(!bus.fault||bus.fault.ticket!==event.ticket){
    if(bus.lastTicket===event.ticket)return {charged:bus.lastCharge,until:bus.repairUntil,balance:state.balance}
    throw new Error('Unknown ticket')
   }
   const job=serviceTypes[bus.fault.kind]
   charged=Math.min(state.balance,job.cost)
   state.balance-=charged
   bus.lastTicket=event.ticket;bus.lastCharge=charged
   bus.repairUntil=Date.now()+job.seconds*1000
   bus.resume=bus.fault
   bus.fault=null;bus.runs=0;bus.roadSeconds=0
  }else if(event.type==='dispatch'&&bus.fault?.ticket===event.ticket){
   bus.fault.called=true
  }else if(!repairLeft(bus)&&!bus.fault){
   if(event.type==='finish'){
    const resumed=event.resumed&&event.resumed===bus.resume?.ticket
    if(resumed||event.playerTrip)state.washTrips=((state.washTrips||0)+1)%2
    if(resumed)delete bus.resume
    else if(event.playerTrip)state.rescueTrips=Math.min(rescueInterval-1,state.rescueTrips+1)
    bus.runs=(bus.runs||0)+1
    bus.roadSeconds=(bus.roadSeconds||0)+Math.round(event.seconds)
   }else if(event.type==='fault'&&Object.hasOwn(serviceTypes,event.fault.kind)){
    bus.fault=event.fault
    state.rescueTrips=0
   }
  }
  return {charged,until:bus.repairUntil,balance:state.balance}
 }
 return {catalog,design,read,write,credit,answer,score,configure,active,service,applyService}
})()
