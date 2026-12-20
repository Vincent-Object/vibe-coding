'use strict'
// Keep a common progress coordinate on both branches. Convert to physical
// metres for movement, stopping distance and the mini-map.
function buildShore(at,mesh,paint){
 const start=442,end=950
 const via=(k,n)=>{
  const {p,yaw,pitch}=at(k)
  return p.add(V(-Math.sin(yaw)*n,Math.tan(pitch)*n,-Math.cos(yaw)*n))
 }
 const curve=new T.CatmullRomCurve3([via(start,0),via(start,9),
  ...[[6,14.95,-348],[31,12,-334],[62,8,-320],[87,6,-298],[100,5,-268],
   [105,6,-237],[117,10,-213],[127,11.98,-197],[129,11.42,-185]].map(a=>V(...a)),via(end,-6),via(end,0)])
 curve.arcLengthDivisions=1000
 const size=curve.getLength(),scale=size/(end-start)
 const miles=k=>k<=start?k:k>=end?k-end+start+size:start+(k-start)*scale
 const progress=m=>m<=start?m:m>=start+size?m-size-start+end:start+(m-start)/scale
 function point(k,lane=0){
  if(k<=start||k>=end)return at(k,lane)
  const t=(k-start)/(end-start),v=curve.getTangentAt(t),p=curve.getPointAt(t)
  const yaw=Math.atan2(-v.x,-v.z)
  p.x+=lane*Math.cos(yaw);p.z-=lane*Math.sin(yaw)
  return {p,yaw,pitch:Math.asin(v.y)}
 }
 const n=Math.ceil(size),samples=curve.getSpacedPoints(n)
 function near(x,z){
  let best=Infinity,index=0
  for(let i=0;i<=n;i++){
   const a=samples[i],r=(a.x-x)**2+(a.z-z)**2
   if(r<best){best=r;index=i}
  }
  return {r:Math.sqrt(best),y:samples[index].y}
 }
 const stop={lake:true,shore:true,d:progress(start+135),name:'碧波栈桥'}
 function section(i,l=0){return point(start+(end-start)*i/n,l)}
 function ribbon(l,r,y,material,skip=0){
  const vertices=[],indices=[]
  for(let i=0;i<=n;i++){
   for(const offset of [l,r]){
    const {p}=section(i,offset)
    vertices.push(p.x,p.y+y,p.z)
   }
   const j=i*2
   if(i>skip&&i<n-skip+1)indices.push(j-2,j-1,j,j,j-1,j+1)
  }
  const m=mesh(vertices,indices,material)
  if(material===asphalt)groundMeshes.push(m)
  return m
 }
 ribbon(-5.21,5.21,-.067,paint(0xddd6b9),6).castShadow=true
 ribbon(-4.46,4.46,.036,asphalt)
 for(const side of [-1,1])ribbon(4*side-.075,4*side+.075,.066,paint(cream),21)
 for(let i=1;i<n;i++){
  const {p,yaw,pitch}=section(i)
  if(i%6<3&&i>11&&i<n-11)put(p.x,p.y+.071,p.z,.13,.02,1.02,cream,cube,solid,yaw,0,pitch)
  if(i<27||i>n-32)continue
  if(i%16===0){
   put(p.x,p.y/2-1,p.z,1.8,p.y+1.6,2,0xbdb9ab,cube,solid,yaw)
   put(p.x,p.y-1,p.z,8.8,.76,2.4,ivory,cube,solid,yaw)
  }
  for(const side of [-1,1]){
   if(side===1&&inBay(i,true))continue
   const q=section(i,side*4.89).p
   put(q.x,q.y-.33,q.z,.61,.86,1.23,ivory,cube,solid,yaw,0,pitch)
   if(side===1&&Math.abs(i-135)<6)continue
   for(const h of [.48,1.13])put(q.x,q.y+h,q.z,.17,.16,1.25,h>1?teal:cream,cube,solid,yaw,0,pitch)
   if(i%2===0)put(q.x,q.y+.56,q.z,.14,1.18,.14,cream)
   if(i%20===0){
    put(q.x,q.y+2.35,q.z,.09,4.7,.09,navy,cylinder)
    put(q.x,q.y+4.7,q.z,.45,.74,.45,0xffedb2,cube,glow)
    put(q.x,q.y+5.18,q.z,.54,.36,.54,navy,roofGeo)
   }
  }
 }
 const speeds=samples.map((p,i)=>{
  const turn=Math.abs(Math.sin(point(progress(start+i-3)).yaw-point(progress(start+i+3)).yaw))
  return Math.min(9,Math.sqrt(12/Math.max(.01,turn)))
 })
 for(let i=speeds.length-2;i>=0;i--)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+5))
 return {start,end,point,near,miles,progress,samples,stop,size,speeds}
}
const ivory=0xf5e6cc
function setTrip(b,id,depot=b.depot){
 b.depot=b.gift||depot||'west'
 b.trip=id;b.reverse=id==='reverse';b.scenic=!b.reverse&&id!=='city'
 assignDepot(b)
 const distance=s=>wrap(b.reverse?b.exitD-s.d:s.d-b.exitD)
 b.firstStop=(b.reverse?reverseStops:stops).filter(s=>serves(b,s)).reduce((a,c)=>distance(a)<distance(c)?a:c)
 b.path=id==='lake'?lake.shore.point:lake.at
 b.miles=id==='lake'?lake.shore.miles:k=>k
 b.progressAt=id==='lake'?lake.shore.progress:k=>k
 b.destinations=lake.stations.filter(s=>serves(b,s))
 b.pending=null
 b.guideKey=''
}
function serves(bus,s){
 if(!!s.reverse!==bus.reverse)return false
 if(s.hub==='airport')return bus.trip!=='peak'
 if(s.hub==='rail')return bus.trip!=='lake'
 if(!s.lake)return !bus.scenic||s!==stops[2]
 if(!bus.scenic)return false
 if(s.shore)return bus.trip==='lake'
 if(bus.trip==='lake')return !s.peak
 if(bus.trip==='peak')return !!s.peak
 return true
}
function initTrips(){
 buses.forEach((b,i)=>{
  b.k=null
  b.g.rotation.order='YXZ'
  const config=fleet[i]
  const trip=tripFor(config,i)
  b.gift=config.gift
  setTrip(b,trip,config.depot)
  // A file:// garage and its embedded map can have separate legacy storage.
  if(i<ownedCount&&config.trip!==trip)configureBus(i,trip)
 })
}
function routeSeparation(b,o){
 if(b.reverse!==o.reverse)return Infinity
 if(b.reverse)return wrap(b.d-o.d)
 const fork=lake.shore.start,join=lake.shore.end
 if(b.k===null&&o.k===null)return wrap(o.d-b.d)
 if(b.k===null)return wrap(lake.fork-b.d)+o.miles(o.k)
 if(o.k===null)return b.miles(lake.metres)-b.miles(b.k)+wrap(o.d-lake.merge)
 if(b.k>=o.k)return Infinity
 if(b.trip!==o.trip&&(b.trip==='lake'||o.trip==='lake')&&b.k>fork&&o.k<join){
  // Immediately after the fork both lanes are still close together.
  if(b.miles(b.k)-fork>20||o.miles(o.k)-fork>22)return Infinity
  return o.miles(o.k)-b.miles(b.k)>0?o.miles(o.k)-b.miles(b.k):Infinity
 }
 return b.miles(o.k)-b.miles(b.k)
}
// Re-elect from the head of each approach, independent of fleet array order.
// Keep the grant until the rear of the bus has cleared the junction.
function junctionLimit(distance,approach,stop,cityMerge=false){
 let owner=null
 return bus=>{
  if(owner&&distance(owner)<-13)owner=null
  const remaining=distance(bus)
  if(remaining<0||remaining>approach)return Infinity
  if(!owner){
   let closest=Infinity
   // A public bus on the lake ramp shares the city merge with cars.
   const approaches=cityMerge&&passengerMode?buses.concat(traffic):buses
   for(const candidate of approaches){
    const gap=distance(candidate)
    if(gap>=0&&gap<closest){owner=candidate;closest=gap}
   }
  }
  return owner===bus?Infinity:Math.max(0,(remaining-stop)*.75)
 }
}
const shoreLimit=junctionLimit(b=>b.k===null?-Infinity:b.miles(lake.shore.end)-b.miles(b.k),52,32)
const mergeLimit=junctionLimit(b=>b.reverse||b.phase&&!onRing(b)?-Infinity:b.k==null?lake.merge-b.d:lake.metres-b.k,37,21,true)
function tourGuide(bus){
 if(bus.k===null)return ''
 const k=bus.k,shore=bus.trip==='lake'
 const spots=[
  [39,72,'前方驶上云湾立交，请扶好扶手，右侧可以看到青山湖。'],
  [111,139,'我们正在跨越青山湖，湖心小岛上有一座红顶灯塔。'],
  [246,278,'即将进入松林隧道，请留意车内光线变化。'],
  [338,364,'前方是松林湾，沿岸的松树四季常青。'],
  ...(shore?[[520,580,'这里是环湖专线，右侧湖面上有游船经过。']]:
   [[487,507,'前方是云顶观景台，从山上可以俯瞰湖泊和城区。'],
    [595,608,'左边的风车和农田，是云顶村的标志。'],
    [774,804,'前方进入连续回头弯，请坐稳扶好。']]),
  [980,1020,'我们即将返回市区，前方可以看到云湾的钟楼。']
 ]
 const spot=spots.find(([a,z])=>k>=a&&k<=z)
 if(!spot)return ''
 const key=bus.laps+'-'+spot[0]
 if(bus.guideKey===key)return ''
 bus.guideKey=key
 return spot[2]
}

function countryTraffic(){
 const pool=[],tyre=new T.TorusGeometry(.335,.043,5,15)
 const riderColors=[0xffac32,0x14a890,0x397ee2,0xf44958]
 function bike(g,i){
  for(const z of [-.61,.61]){
   const ring=part(g,0,.38,z,1,1,1,0x182233,tyre)
   ring.rotation.y=Math.PI/2
   part(g,0,.66,z*.82,.054,.74,.067,teal).rotation.x=-Math.sign(z)*.32
  }
  part(g,0,.49,0,.077,.081,1.06,0xff8227)
  part(g,0,1.03,-.46,.52,.05,.08,metal)
  part(g,0,1.23,.04,.41,.63,.32,riderColors[i%4]).rotation.x=-.38
  part(g,0,1.67,-.12,.19,.22,.19,0xf1b889,ball)
  part(g,0,1.81,-.14,.23,.14,.26,cream,ball)
  const legs=[]
  for(const s of [-1,1]){
   part(g,.21*s,1.21,-.29,.095,.57,.1,0xffc299).rotation.x=.78
   legs.push(part(g,.12*s,.79,.03,.14,.6,.145,navy))
  }
  joinParts(g,legs)
  return legs
 }
 for(let i=0;i<22;i++){
  const g=new T.Group(),cycle=i%3===0
  scene.add(g)
  let legs
  if(cycle)legs=bike(g,i)
  else{
   const color=[cream,0xf28938,0x409aad,0xe85446,gold][i%5]
   bodyPanel(g,.63,0,1.82,.78,3.91,.17,color)
   bodyPanel(g,1.2,.16,1.62,.72,2.5,.16,navy)
   part(g,0,1.56,.14,1.49,.12,2.15,color)
   for(const s of [-1,1]){
    for(const z of [-1.25,1.25])part(g,.86*s,.36,z,.18,.64,.62,navy)
    part(g,s*.62,.68,-1.96,.46,.19,.07,cream,cube,true)
    part(g,s*.62,.68,1.96,.44,.18,.07,0xff4027,cube,true)
   }
   joinParts(g)
  }
  const shore=i>=16,road=shore?lake.shore:lake
  const span=shore?road.size:lake.metres
  pool.push({g,cycle,legs,shore,road,span,offset:((shore?i-16:i)+.5)/(shore?6:16)})
 }
 return time=>{
  for(const {g,cycle,legs,shore,road,span,offset} of pool){
   const d=span-((offset*span+time*(cycle?3.45:7.2))%span)
   const k=shore?road.progress(d+road.start):d
   const edge=Math.min(d,span-d)
   const fade=T.MathUtils.smoothstep(edge,shore?25:13,shore?37:22)
   g.visible=fade>0
   if(!fade)continue
   const lane=cycle?-3.53:-1.62
   const location=(shore?road.point:road.at)(k,lane)
   const {p,yaw,pitch}=location
   if(!cycle)rescue.makeRoom(p,shore?road.point:road.at,k,-1)
   g.position.copy(p);g.rotation.set(-pitch,yaw+Math.PI,0,'YXZ')
   g.scale.setScalar(fade)
   if(legs)legs.forEach((leg,i)=>leg.rotation.x=.54*Math.sin(time*6+offset*13+i*Math.PI))
  }
 }
}

// Free camera keeps the fleet running; a requested lookout stop holds only
// the selected bus while the player looks around.
let explorer=null,viewHold=null,selecting=0
const scenicPlaces=[
 ['云湾总站',22,0,90],['东城总站',124+cityExtension,0,-9],['公交维修站',165,0,103],['云湾立交',30,5,-119],['白帆码头',-78,0,-190],
 ['机场 · 看起飞',213,9,-104,'takeoff'],['机场 · 看降落',213,9,-104,'landing'],['云湾高铁站',242,6,87,'rail'],
 ['湖心灯塔',51,3,-270],['云顶风车',125,31,-360],['观景台',92,26,-324]
]
function openRoutes(index=current){
 if(rescue.locked||buses[index].fault||repairLeft(buses[index]))return
 selecting=index
 announcer.cancel()
 $('dispatch').showModal()
 renderRoutes()
}
function renderRoutes(){
 const b=buses[selecting]
 const button=(label,active,fn)=>{
  const el=document.createElement('button')
  el.textContent=label;el.setAttribute('aria-pressed',active);el.onclick=fn
  return el
 }
 const plan=b.pending||b
 function schedule(trip,depot){
  if(lineLocked(b))b.pending=trip===b.trip&&depot===b.depot?null:{trip,depot}
  else setTrip(b,trip,depot)
  configureBus(selecting,trip,depot)
  renderRoutes()
 }
 $('fleetList').replaceChildren(...buses.map((o,i)=>{
  const next=o.pending||o
  const el=button((i===current?'驾驶中 · ':'')+o.route+' · '+depots[next.depot].slice(0,2)+' · '+itineraries[next.trip].short,i===selecting,()=>{selecting=i;renderRoutes()})
  if(repairLeft(o)||o.fault){el.textContent=o.route+' · '+serviceLabel(o);el.disabled=true}
  return el
 }))
 $('baseList').replaceChildren(...Object.entries(depots).filter(([id])=>!b.gift||id===b.gift).map(([id,name])=>
  button(name+(b.gift?' · 专属赠车':''),plan.depot===id,()=>schedule(plan.trip,id))))
 $('plans').replaceChildren(...Object.entries(itineraries).map(([id,item])=>{
  const el=button(item.name,plan.trip===id,()=>schedule(id,plan.depot))
  const desc=document.createElement('small')
  desc.textContent=item.desc;el.append(desc)
  return el
 }))
 $('timing').textContent=b.pending?'下趟从'+depots[plan.depot]+'出发 · '+itineraries[plan.trip].name:lineLocked(b)?'本趟已发车，调整将在回站后生效':'停场中，选择后立即生效并保存'
 $('pick').disabled=!!repairLeft(b)||!!b.fault
 $('pick').textContent=(selecting===current?'继续驾驶 ':'切换驾驶 ')+b.route+' 路'
}
function installTrips(){
 $('tour').onclick=()=>openRoutes()
 $('closePlan').onclick=()=>$('dispatch').close()
 $('pick').onclick=()=>{
  if(selecting!==current){
   current=selecting;auto=true;upper=false;configureBus(current)
  }
  keys.clear()
  $('dispatch').close();changeView(1)
 }
 $('dispatch').onclose=()=>{keys.clear();updateUI()}
 $('explore').onclick=()=>{
  $('dispatch').close()
  enterExplore(buses[selecting].g.position)
 }
 $('returnBus').onclick=leaveExplore
 $('places').replaceChildren(...scenicPlaces.map(([label,x,y,z,view])=>{
  const btn=document.createElement('button');btn.textContent=label
  btn.onclick=()=>{
   if(view){
    explorer.focus.set(x,y,z)
    const train=view==='rail'
    explorer.pitch=train?.16:.19
    orbit=train?Math.PI-.19:.14
    zoom=train?.84:1.38
    if(!train)airport.launch(view==='landing',true)
    return
   }
   const site=label==='公交维修站'
   explorer.focus.set(x,y,z);explorer.pitch=site?.9:.45
   zoom=site?1.6:1;orbit=site?Math.PI:0
  }
  return btn
 }))
 $('lookout').onclick=()=>{
  const b=buses[current]
  if(!b.hold||!b.last?.lookout)return
  viewHold=b
  enterExplore(V(60,13,-258))
  explorer.pitch=.22;orbit=2.70;zoom=1.6
 }
}
function enterExplore(p){
 explorer={focus:p.clone(),pitch:.42,previous:mode,automatic:auto}
 document.querySelectorAll('#pad button').forEach((el,i)=>el.textContent=['←','→','后退','前进'][i])
 keys.clear();announcer.cancel();changeView(0)
 document.body.classList.add('exploring')
}
function leaveExplore(){
 if(!explorer)return
 const {previous,automatic}=explorer
 if(viewHold)viewHold.hold=Math.min(2,viewHold.hold)
 explorer=null;viewHold=null;keys.clear()
 document.querySelectorAll('#pad button').forEach((el,i)=>el.textContent=['◀','▶','刹车','加速'][i])
 document.body.classList.remove('exploring')
 changeView(previous);auto=automatic;updateUI()
}
function freeCamera(dt){
 const {focus,pitch}=explorer
 const f=Number(keys.has('w'))-Number(keys.has('s')),s=Number(keys.has('d'))-Number(keys.has('a'))
 const speed=dt*47
 focus.x=T.MathUtils.clamp(focus.x+(s*Math.cos(orbit)-f*Math.sin(orbit))*speed,-172,210+cityExtension)
 focus.z=T.MathUtils.clamp(focus.z-(f*Math.cos(orbit)+s*Math.sin(orbit))*speed,-395,158)
 focus.y=T.MathUtils.clamp(focus.y+speed*(Number(keys.has('e'))-Number(keys.has('q'))),0,90)
 const r=zoom*45
 camera.position.set(focus.x+Math.sin(orbit)*r*Math.cos(pitch),focus.y+r*Math.sin(pitch),focus.z+Math.cos(orbit)*r*Math.cos(pitch))
 camera.lookAt(focus)
}

