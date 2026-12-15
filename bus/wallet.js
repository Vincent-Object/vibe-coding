'use strict'
// One snapshot per purchase keeps the vehicle, unlocks and balance together.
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
 function active(state,id){
  const fleet=state.buses.filter(v=>v.route)
  const chosen=fleet.find(v=>String(v.id)===String(id))
  if(chosen&&fleet.indexOf(chosen)>=8)return [chosen,...fleet.slice(0,7)]
  return fleet.slice(0,8)
 }
 return {catalog,design,read,write,credit,active}
})()
