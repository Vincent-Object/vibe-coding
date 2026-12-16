'use strict'
// One snapshot per purchase keeps the vehicle, unlocks and balance together.
const itineraries={
 city:{name:'滨河环线',short:'滨河',desc:'市区六站 · 经花园站'},
 lake:{name:'环湖专线',short:'环湖',desc:'白帆码头 · 松林湾 · 碧波栈桥 · 青山湖'},
 peak:{name:'山区旅游线',short:'山区',desc:'山间快线 · 云顶观景台 · 云顶村 · 松风岭'},
 all:{name:'全景观光线',short:'全景',desc:'环游山湖 · 经过村庄、观景台和湖岸各站'}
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
  ['open','敞篷观光车',900,'#08b4bf','开放上层 · 全景视野']
 ].map(([id,name,price,color,detail])=>({id,name,price,color,detail}))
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
 function read(){
  try{
   const raw=localStorage.getItem(key)
   if(raw)return JSON.parse(raw)
  }catch{
   blocked=true
   document.getElementById('storageWarning')?.removeAttribute('hidden')
  }
  return fresh()
 }
 function write(state){
  if(blocked)throw new Error("Wallet unavailable")
  localStorage.setItem(key,JSON.stringify(state))
  try{
   const legacy=state.buses.map(({id,color,route})=>({id,color,route}))
   localStorage.setItem('cloudGarage',JSON.stringify(legacy))
   localStorage.setItem('dispatchBuses',JSON.stringify(legacy.filter(b=>b.route)))
  }catch{}
 }
 function credit(amount){
  const state=read()
  if(blocked)throw new Error("Wallet unavailable")
  state.balance+=amount
  localStorage.setItem(key,JSON.stringify(state))
  return {balance:state.balance,wish:state.wish}
 }
 function configure(id,trip){
  const state=read(),bus=state.buses.find(b=>b.id===id)
  if(!bus)throw new Error('Unknown vehicle')
  if(trip===undefined)state.selected=id
  else if(Object.hasOwn(itineraries,trip))bus.trip=trip
  else throw new Error('Unknown trip')
  write(state)
  return state
 }
 function active(state,id=state.selected){
  const fleet=state.buses.map((v,i)=>({...v,defaultTrip:tripFor(v,i)})).filter(v=>v.route)
  const chosen=fleet.find(v=>String(v.id)===String(id))
  if(chosen&&fleet.indexOf(chosen)>=8)return [chosen,...fleet.slice(0,7)]
  return fleet.slice(0,8)
 }
 return {catalog,design,read,write,credit,configure,active}
})()
