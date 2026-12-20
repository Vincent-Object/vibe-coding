'use strict'
// Straight city sections shared by all five itineraries, clear of the stops.
const laybys=[200,317,640]
function buildLaybys(){
 for(const d of laybys)for(const side of [-1,1]){
  const {p,yaw}=pose(d,side*5.75)
  put(p.x,.006,p.z,4,.04,35,0x586576,cube,solid,yaw)
  for(const z of [-14,-8,-2,4,10,16]){
   const q=pose(d+z,side*7.45).p
   put(q.x,.04,q.z,.15,.035,2.9,0xffc347,cube,solid,yaw)
  }
 }
}
// Scenic positions are measured in actual metres from the city junction.
// The shore shortcut has its own distance conversion inside the fork.
const mountainBays=[160,365,513,790,901],shoreBays=[67,174]
const rescueAreas={city:'城区',peak:'山区',lake:'湖区'}
function inBay(m,shore=false){
 return (shore?shoreBays:mountainBays).some(d=>Math.abs(d-m)<=21)
}
function serviceRoad(shore,m,lane=0){
 return shore?lake.shore.point(lake.shore.progress(m),lane):lake.at(m,lane)
}
function buildScenicBays(){
 for(const shore of [false,true])for(const centre of shore?shoreBays:mountainBays){
  const at=(i,l)=>serviceRoad(shore,centre+i+(shore?lake.shore.start:0),l).p
  // Short panels follow both the vertical grade and the bend.
  for(let i=-21;i<21;i+=2){
   const beam=(lane,y,w,h,col)=>{
    const a=at(i,lane),b=at(i+2,lane),delta=b.clone().sub(a)
    put((a.x+b.x)/2,(a.y+b.y)/2+y,(a.z+b.z)/2,w,h,delta.length()+.09,col,cube,solid,
     Math.atan2(-delta.x,-delta.z),0,Math.atan2(delta.y,Math.hypot(delta.x,delta.z)))
   }
   beam(6.27,-.24,4.4,.52,0x576674)
   beam(8.28,.55,.17,.2,0xffcc4d)
   beam(8.28,1.08,.17,.14,0xfff5dc)
   const p=at(i,8.28)
   put(p.x,p.y+.4,p.z,.18,1.48,.18,navy)
   if((i+21)%10===0){
    const q=at(i,6.7)
    put(q.x,q.y/2-1,q.z,.6,q.y+1.4,.6,0xb4bdbd,cylinder)
   }
  }
 }
}
function rescueAudio(){
 let speech=null,count=0,tone=null,toneName='',volume
 const buffers={}
 function stop(){
  if(tone){tone.stop();tone.disconnect();volume.disconnect();tone=null}
  toneName=''
 }
 function clear(){
  stop()
  if(speech){speech.onended=null;speech.pause();speech=null}
 }
 function announce(kind){
  clear()
  if(ctx?.state!=='running')return
  announcer.cancel()
  const clip=speech=new Audio('fault-'+kind+'.wav')
  count=0
  function play(){
   if(speech!==clip)return
   clip.currentTime=0
   clip.play().catch(()=>{if(speech===clip)speech=null})
  }
  clip.onended=()=>{if(++count<3)play();else speech=null}
  clip.onerror=()=>{if(speech===clip)speech=null}
  play()
 }
 function sound(name){
  if(!name||ctx?.state!=='running'||document.hidden){if(tone)stop();return}
  if(toneName!==name){
   stop()
   const reverse=name==='reverse'
   if(!buffers[name]){
    const duration=reverse ? .63 : 1.8
    const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate)
    const samples=buffer.getChannelData(0)
    let angle=0
    for(let i=0;i<samples.length;i++){
     const t=i/ctx.sampleRate
     angle+=2*Math.PI*(reverse?960:735-245*Math.cos(t*2*Math.PI/duration))/ctx.sampleRate
     const envelope=Math.max(0,Math.min(1,t*70,((reverse ? .29 : duration)-t)*70))
     samples[i]=envelope*(Math.sin(angle)+.14*Math.sin(2*angle))
    }
    buffers[name]=buffer
   }
   toneName=name;tone=ctx.createBufferSource();volume=ctx.createGain()
   tone.buffer=buffers[name];tone.loop=true;volume.gain.value=0
   tone.connect(volume).connect(ctx.destination);tone.start()
  }
  const level=speech ? .014 : name==='reverse' ? .084 : .056
  if(volume.target!==level){volume.target=level;volume.gain.setTargetAtTime(level,ctx.currentTime,.06)}
 }
 window.addEventListener('pagehide',clear)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stop();speech?.pause()}
  else if(speech&&ctx?.state==='running')speech.play().catch(clear)
 })
 return {announce,clear,sound,get speaking(){return !!speech}}
}
function makeWrecker(){
 const g=new T.Group(),amber=0xffad19,dark=0x213952
 const box=(x,y,z,w,h,l,c)=>part(g,x,y,z,w,h,l,c)
 box(0,.79,0,2.56,.54,6.4,dark)
 box(0,1.26,-1.97,2.6,1.12,2.65,amber)
 box(0,2.18,-1.97,2.52,1.02,2.48,0x25506b)
 box(0,2.78,-1.97,2.64,.22,2.63,amber)
 box(0,1.04,-3.33,1.45,.46,.09,dark)
 for(const s of [-1,1]){
  box(s*1.19,2.18,-3.14,.13,1,.14,amber)
  box(s*1.06,1.12,-3.34,.38,.28,.08,cream)
  box(s*1.12,1.32,1.15,.4,.65,3.68,amber)
  for(let i=0;i<5;i++)box(s*1.34,1.34,i*.7-.28,.04,.48,.32,cream).rotation.x=.45
  for(const z of [-2.16,1.05,2.33]){
   part(g,s*1.18,.54,z,.54,.41,.54,0x182533,trafficWheel).rotation.z=Math.PI/2
   part(g,s*1.4,.54,z,.3,.06,.3,metal,trafficWheel).rotation.z=Math.PI/2
  }
 }
 box(0,1.86,.8,1.12,.65,3.88,amber).rotation.x=-.45
 box(0,1.7,2.54,.5,1.98,.55,metal)
 box(0,.66,3,.45,.42,1.65,amber)
 const light=part(g,0,3.02,-1.86,1.95,.29,.54,0xff7b10,cube,true)
 joinParts(g,[light])
 scene.add(g)
 return {g,light}
}
function createRescue(){
 const panel=$('rescuePanel'),button=$('repair'),garage=document.querySelector('nav a')
 let previous=null,job=null,truck,link,stage='',time=0,progress=0,outbound,inbound
 const smooth=T.MathUtils.smoothstep
 const audio=rescueAudio(),speedButton=$('towSpeed')
 let multiplier=1
 function changeSpeed(){
  multiplier=multiplier===4?1:multiplier*2
  speedButton.textContent='救援速度 '+multiplier+'×'
 }
 speedButton.onclick=changeSpeed
 const locked=()=>!!job&&((stage!=='waiting'&&stage!=='pull'&&stage!=='coast')||buses[current]===job)
 // Rehearse on the existing model while the regular simulation is suspended.
 // Only the temporary vehicle and its in-memory wallet receive service events.
 let demo=null
 let rescueTrips=purse.rescueTrips??0,playerTrip=null
 const toggle=$('testMode'),choices=$('testChoices'),exit=$('testExit')
 function toggleTests(open){
  $('testEngine').textContent=buses[current].power==='electric'?'电机过热':'发动机过热'
  toggle.setAttribute('aria-checked',String(open))
  choices.hidden=!open
 }
 toggle.onclick=()=>toggleTests(choices.hidden)
 settings.addEventListener('close',()=>toggleTests(false))
 $('testBrake').onclick=()=>rehearse('brake')
 $('testTyre').onclick=()=>rehearse('tyre')
 $('testEngine').onclick=()=>rehearse('engine')
 exit.onclick=endTest
 function rehearse(kind){
  settings.close()
  if(job){showReward('请先完成当前救援');return}
  if(explorer)leaveExplore()
  const original=buses[current],g=original.g,id=fleet[current].id
  const hidden=[...buses.filter(b=>b!==original).map(b=>b.g),original.yard,
   ...crossings.flatMap(s=>s.walkers.map(w=>w.a))]
  demo={original,mode,auto,paused,rate,zoom,orbit,depotView,upper,aisle,tilt,returnMode,
   wallet:{balance:100,buses:[{id}]},clock:0,
   pose:g.position.clone(),rotation:g.rotation.clone(),scale:g.scale.clone(),
   visible:g.visible,doors:original.doors.map(o=>o.position.z),
   wheels:original.wheels.map(o=>o.rotation.x),
   lamps:original.lamps.map(o=>o.material.color.clone()),
   trailerRotation:original.trailer?.rotation.clone(),
   hidden:hidden.filter(o=>o.visible)}
  for(const o of demo.hidden)o.visible=false
  for(const d of original.doors)d.position.z=-3.39+(d.position.z>-3.39?.34:-.34)
  g.rotation.x=0
  const area=$('testArea').value,shore=area==='lake',reverse=area==='city'&&original.reverse
  const target=shore?lake.shore.start+67:area==='peak'?(kind==='brake'?790:513):reverse?200:317
  const b=buses[current]={...original,reverse,d:area==='city'?target-(reverse?-15:15):lake.fork,lane:1.95,k:null,v:8,phase:'road',
   hold:0,breakAt:target,grade:0,axle:null}
  exit.hidden=false
  pullOver(b,15,kind,{area,shore})
  advance(0)
 }
 function endTest(){
  if(!demo)return
  const s=demo,b=buses[current]=s.original
  b.g.position.copy(s.pose);b.g.rotation.copy(s.rotation);b.g.scale.copy(s.scale);b.g.visible=s.visible
  b.doors.forEach((o,i)=>o.position.z=s.doors[i])
  b.wheels.forEach((o,i)=>o.rotation.x=s.wheels[i])
  b.lamps.forEach((o,i)=>o.material.color.copy(s.lamps[i]))
  if(b.trailer)b.trailer.rotation.copy(s.trailerRotation)
  for(const o of s.hidden)o.visible=true
  if(truck)truck.g.visible=link.visible=false
  demo=job=null;phase('')
  exit.hidden=panel.hidden=button.hidden=true
  document.body.classList.remove('rescuing')
  keys.clear()
  ;({mode,auto,paused,rate,zoom,orbit,depotView,upper,aisle,tilt,returnMode}=s)
  $('pause').textContent=paused?'继续':'暂停'
  $('rate').textContent='沙盘速度 '+rate+'×'
  $('depot').textContent=['云湾总站','东城总站','全城'][Number(depotView)]
  updateUI();$('settingsButton').focus()
 }
 function rehearseFrame(dt){
  demo.clock+=dt
  advance(dt)
  if(job?.trailer)trackTrailer(job)
  if(!demo)return
  country(simTime+demo.clock)
  // Keep roadside traffic moving without changing the real vehicle positions.
  for(const car of traffic){
   const side=car.reverse?-1:1,d=wrap(car.d+side*demo.clock*6)
   place(car.g,d,side*2);yieldLane(car.g,car.reverse,d)
   if(car.reverse)car.g.rotation.y+=Math.PI
  }

 }
 function save(b,event){
  const id=fleet[b.bay].id
  if(demo){
   const result=Wallet.applyService(demo.wallet,id,event)
   if(event.type==='arrived'){demo.charge=result.charged;invoice(result)}
   return
  }
  if(embedded)parent.postMessage({type:'service',id,event},'*')
  else try{
   const result=Wallet.service(id,event)
   if(event.type==='arrived')invoice(result)
  }catch{failed()}
 }
 function failed(){
  $('storageError').hidden=false
  if(stage==='payment')label('保存失败，请重试',true,'重试结算')
 }
 function label(text,show=false,action='维修 · 呼叫拖车'){
  panel.hidden=false
  $('rescueTitle').textContent=(demo?'测试 · ':'')+(rescueAreas[job.fault.area]||'城区')+' · '+job.route+' 路 · '+serviceTypes[job.fault.kind].name
  $('rescueText').textContent=text
  button.hidden=!show;button.textContent=action
  if(show&&locked())button.focus()
 }
 function phase(name){
  stage=name;time=progress=0
  speedButton.hidden=name!=='dispatch'&&name!=='tow'
  if(name==='dispatch'){multiplier=1;speedButton.textContent='救援速度 1×'}
  if(!name||name==='garage'||name==='payment')audio.clear()
  else if(name==='couple')audio.sound('reverse')
  else if(name==='dispatch'||name==='tow')audio.sound('siren')
 }
 function follow(){
  if(explorer)leaveExplore()
  if(buses[current]!==job)previous={index:current,mode,auto}
  current=job.bay;auto=true;keys.clear();lateRider.clear();announcer.cancel()
  paused=false;$('pause').textContent='暂停';changeView(1);bay.visible=false
  if(gain)gain.gain.setTargetAtTime(0,ctx.currentTime,.05)
  job.g.scale.setScalar(1);job.g.visible=true
  document.body.classList.add('rescuing')
 }
 function wait(){
  phase('waiting')
  job.phase='stranded';job.v=0
  shoulder(job,0,5.85)
  job.k=null
  job.g.visible=true
  if(job===buses[current]&&!document.body.classList.contains('rescuing'))follow()
  const type=serviceTypes[job.fault.kind]
  label('已安全靠边 · 维修费 '+type.cost+' 元 · 约 '+type.seconds+' 秒',true)
 }
 function init(){
  buses.forEach((b,i)=>{
   const v=fleet[i]
   b.runs=v.runs||0;b.roadSeconds=v.roadSeconds||0;b.repairUntil=v.repairUntil||0
   if(v.resume||repairLeft(b)){
    b.resume=v.resume
    parkForRepair(b)
   }else if(v.fault&&!job){
    job=b;b.fault=v.fault;b.reverse=v.fault.reverse
    b.yard.visible=false
   }
  })
  if(repairLeft(buses[current])){
   const available=buses.findIndex(b=>!repairLeft(b))
   if(available<0){garage.click();return}
   current=available;updateUI()
  }
  if(job){
   wait()
   if(job.fault.called)begin()
  }
 }
 function depart(b){
  b.started=simTime
  b.breakAt=null;b.incident=null
  // Only the bus the child takes out of the depot advances the shared cycle.
  if(b!==buses[current]||!mode||explorer||job)return
  playerTrip=b
  if(rescueTrips<rescueInterval-1)return
  const choose=a=>a[Math.floor(Math.random()*a.length)]
  const area=!b.scenic||Math.random()<.28?'city':b.trip==='lake'?'lake':
   b.trip==='all'&&Math.random()<.25?'lake':'peak'
  const shore=b.trip==='lake'&&area==='lake'
  const centre=area==='city'?choose(laybys):shore?lake.shore.start+choose(shoreBays):
   area==='lake'?160:choose(mountainBays.slice(1))
  b.breakAt=centre+Math.random()*4-2
  // Sound the warning before the refuge, including in the tunnel or a hairpin.
  const warning=centre===365?92:centre===790?51:18+Math.random()*9
  b.incident={area,shore,warning}
 }
 function finish(b){
  const seconds=Math.round(simTime-(b.started??simTime))
  b.runs++;b.roadSeconds+=seconds
  const counted=b===playerTrip
  if(counted){
   playerTrip=null
   rescueTrips=Math.min(rescueInterval-1,rescueTrips+1)
  }
  if(counted||b.resumed)serviceEvents.finish(b)
  save(b,{type:'finish',seconds,playerTrip:counted,resumed:b.resumed})
  b.resumed=null
 }
 function check(b){
  if(job&&job!==b||b.hold||explorer||settings.open||$('dispatch').open||$('tvMenu')?.open)return
  if(job){
   if(stage==='coast'){
    const left=remaining(b,b.fault)
    if(left<=16)startPull(b,Math.max(.01,left))
   }
   return
  }
  if(!b.breakAt||b!==playerTrip||b.v<.5)return
  const plan=b.incident||{area:'city',shore:false,warning:16}
  if((plan.area==='city')!==(b.k===null))return
  const dist=plan.area==='city'?ahead(b,b.breakAt):b.breakAt-b.miles(b.k)
  if(dist<0||dist>plan.warning)return
  const roll=Math.random()
  const kind=b.grade>.035?(roll<.7?'engine':roll<.9?'tyre':'brake'):
   b.grade<-.035?(roll<.7?'brake':roll<.9?'tyre':'engine'):
   roll<.6?'tyre':roll<.85?'engine':'brake'
  pullOver(b,dist,kind,plan)
 }
 function remaining(b,f){
  return f.area==='city'?ahead(b,f.d):f.d-(f.shore?lake.shore.miles(b.k):b.k)
 }
 function pullOver(b,dist,kind,plan){
  job=b
  if(kind==='engine'&&b.power==='electric')kind='motor'
  b.fault={kind,ticket:Date.now()+'-'+b.bay,d:b.breakAt,reverse:b.reverse,area:plan.area,shore:plan.shore,
   trip:b.trip,depot:b.depot,lastStop:allStops.indexOf(b.last),returning:b.returning,
   workD:b.workD,asked:b.asked,automatic:auto,empty:b.empty,deckCount:b.deckCount}
  b.breakAt=null;b.yard.visible=false
  if(!demo){rescueTrips=0;playerTrip=null}
  save(b,{type:'fault',fault:b.fault})
  if(b===buses[current])follow()
  audio.announce(kind)
  if(dist>16){
   phase('coast')
   label('车辆故障 · 正在减速前往安全停车区')
  }else startPull(b,dist)
 }
 function startPull(b,dist){
  phase('pull')
  b.fromLane=b.lane;b.fromD=b.d;b.pullLength=dist
  label('打开双闪，正在驶入应急停车区')
 }
 function scenic(){return job.fault.area&&job.fault.area!=='city'}
 function shoulder(b,left,lane,turn=0){
  const f=b.fault
  if(scenic()){
   const m=f.d-left
   b.k=f.shore?lake.shore.progress(m):m
   const {p,yaw,pitch}=serviceRoad(f.shore,m,lane)
   b.g.position.copy(p);b.g.rotation.set(pitch,yaw-turn,0,'YXZ')
  }else{
   b.d=wrap(f.d+(b.reverse?left:-left))
   place(b.g,b.d,b.reverse?-lane:lane)
   b.g.rotation.y+=(b.reverse?Math.PI:0)-turn
  }
 }
 function begin(){
  if(stage==='payment'){pay();return}
  if(stage!=='waiting')return
  if(!job.fault.called){
   save(job,{type:'dispatch',ticket:job.fault.ticket})
   job.fault.called=true
  }
  follow();phase('dispatch')
  if(!truck){
   truck=makeWrecker()
   link=part(scene,0,0,0,.34,.32,1,0xffb737)
   link.visible=false
  }
  outbound=driveway(false);inbound=driveway(true)
  truck.g.visible=true;link.visible=false
  label('救援车从维修站出发')
  position(truck.g,outbound,0)
 }
 button.onclick=begin
 // The wrecker follows the city ring, using the centre as an emergency corridor.
 function driveway(back){
  const sign=job.reverse?-1:1
  const x=(back?sign:-sign)>0?187:143
  let gate=southJoin
  for(let d=southJoin;d<southJoin+cityExtension;d++)if(Math.abs(pose(d,0).p.x-x)<.6){gate=d;break}
  const points=[]
  const add=(x,z)=>points.push(V(x,0,z))
  const hit=job.fault.d
  if(!back){
   add(x+sign*7,103);add(x+sign*7,96);add(x,83);add(x,77)
  }
  // Join the city and scenic roads at their shared fork and merge. All
  // distances on the shortcut are real metres, not mountain-route indices.
  const spans=[]
  function town(a,b){spans.push({size:wrap(sign*(b-a)),at:(m,l)=>pose(a+sign*m,sign*l)})}
  function hills(a,b){spans.push({size:b-a,at:(m,l)=>serviceRoad(job.fault.shore,a+m,l)})}
  if(!scenic())town(back?hit:gate+sign*7,back?gate-sign*7:hit+sign*12)
  else if(back){
   hills(hit,job.fault.shore?lake.shore.miles(lake.metres):lake.metres)
   town(lake.merge,gate-7)
  }else{
   town(gate+7,lake.fork)
   hills(0,hit+12)
  }
  const total=spans.reduce((sum,s)=>sum+s.size,0)
  // Align the last few metres of reversing with the start of the tow.
  const pad=scenic()?serviceRoad(job.fault.shore,hit,5.85):pose(hit,sign*5.85)
  const tangent=V(-Math.sin(pad.yaw),Math.tan(pad.pitch||0),-Math.cos(pad.yaw)).multiplyScalar(sign).normalize()
  let offset=0
  for(const span of spans){
   const n=Math.ceil(span.size/1.6)
   for(let i=offset?1:0;i<=n;i++){
    const m=span.size*i/n,x=m+offset
    const along=back?x:x-total+12
    const lane=back?5.85*(1-smooth(x,9,21)):0
    const p=span.at(m,lane).p
    const align=back?1-smooth(along,10,18):smooth(along,1.5,9)
    if(align)p.lerp(pad.p.clone().addScaledVector(tangent,along),align)
    points.push(p)
   }
   offset+=span.size
  }
  if(back){
   add(x,77);add(x,83);add(x-sign*8,96)
   const slot=sign>0?171:159
   add(slot,105);add(slot,116);add(slot,126)
  }
  const curve=new T.CatmullRomCurve3(points)
  curve.arcLengthDivisions=points.length*4
  curve.metres=curve.getLength()
  // Locate stop lines once. Progress along the path is measured in metres.
  curve.signals=[]
  // Precompute grade and corner speed once per call, with braking distance.
  if(scenic()){
   const limits=curve.limits=new Float32Array(Math.ceil(curve.metres)+1)
   // Reuse the sampled road points instead of evaluating thousands of spline tangents.
   const lengths=curve.getLengths(),a=V(),b=V()
   for(let i=0,j=0;i<limits.length;i++){
    while(j<points.length-1&&lengths[j*4]<i)j++
    a.subVectors(points[j],points[Math.max(0,j-4)]).normalize()
    b.subVectors(points[Math.min(points.length-1,j+4)],points[j]).normalize()
    limits[i]=Math.min(16-21*Math.abs(a.y),Math.sqrt(16/Math.max(.02,a.distanceTo(b))))
   }
   for(let i=limits.length-2;i>=0;i--)limits[i]=Math.min(limits[i],Math.sqrt(limits[i+1]**2+5))
  }
  for(const signal of crossings){
   const centre=pose(signal.d,0).p
   const i=points.findIndex(p=>p.distanceToSquared(centre)<1.1)
   if(i>=0)curve.signals.push({signal,at:curve.getLengths()[4*i]})
  }
  return curve
 }
 function position(g,path,m){
  const t=T.MathUtils.clamp(m/path.metres,0,1)
  g.position.copy(path.getPointAt(t))
  const dir=path.getTangentAt(t)
  g.rotation.set(Math.asin(dir.y),Math.atan2(-dir.x,-dir.z),0,'YXZ')
 }
 function pay(){
  phase('payment');label('车辆已入库，正在结算')
  save(job,{type:'arrived',ticket:job.fault.ticket})
 }
 function invoice(result){
  if(stage!=='payment')return
  phase('done');job.repairUntil=result.until
  truck.g.visible=link.visible=false
  if(!demo){purse.balance=result.balance;lastTap=null}
  job.charge=result.charged;job.left=null
  countdown(job)
 }
 window.addEventListener('message',e=>{
  if(!embedded||e.source!==parent)return
  if(e.data?.type==='invoice'&&e.data.ticket===job?.fault.ticket)invoice(e.data.result)
  if(e.data==='save-error')failed()
 })
 function signalSpeed(path,front,speed){
  if(path.limits)speed=Math.min(speed,path.limits[Math.floor(front)],path.limits[Math.floor(progress)])
  if(demo)return speed
  for(const {signal,at} of path.signals){
   const distance=at-front-8
   if(signal.stop&&distance>=0)speed=Math.min(speed,distance*1.7,Math.sqrt(14*distance))
  }
  return speed
 }
 function crossingOccupied(signal){
  const path=stage==='dispatch'?outbound:stage==='tow'?inbound:null
  if(!path)return false
  return path.signals.some(s=>s.signal===signal&&s.at-progress< (stage==='tow'?17:8)&&s.at-progress> -8)
 }
 // Keep the interrupted service separate from any route selected for the next trip.
 function returnToRoad(b){
  const f=b.fault
  if(!demo){
   if(f.trip&&(b.trip!==f.trip||b.depot!==f.depot)){
    const pending=b.pending||{trip:b.trip,depot:b.depot}
    setTrip(b,f.trip,f.depot)
    b.pending=pending
   }
   b.last=allStops[f.lastStop]||b.origin
   b.workD=f.workD
   b.asked=!!f.asked;b.returning=!!f.returning
   b.empty=!!f.empty;b.deckCount=f.deckCount||0
   b.duty.state='seated';b.duty.person.a.visible=false
   b.runs=0;b.roadSeconds=0;b.repairUntil=0
   b.started=simTime;b.resumed=f.ticket
  }
  b.v=0;b.hold=0;b.door=0;b.lane=5.85;b.k=null;b.grade=0
  b.waitForGas=false;b.breakAt=null;b.incident=null;b.axle=null
  b.reverse=f.reverse
  if(scenic())b.d=lake.fork
  b.phase='stranded'
  shoulder(b,0,b.lane)
  phase('return')
  label('已修好 · 已回到原停车点，准备并入车道')
 }
 function clearToMerge(b){
  const behind=b.trailer?18:12
  for(const o of buses){
   if(o===b||!onRing(o))continue
   if(routeSeparation(b,o)<(o.trailer?17:11)||routeSeparation(o,b)<behind)return false
  }
  return b.k!==null||!traffic.some(c=>c.reverse===b.reverse&&(ahead(b,c.d)<9||ahead(c,b.d)<behind))
 }
 function mergeBack(b){
  if(stage==='return'){
   if(time<1||!demo&&!clearToMerge(b))return
   b.phase='road' // Reserve the gap so following traffic slows down.
   phase('merge')
   label('已修好 · 正在返回运营车道')
  }
  const t=Math.min(1,time/1.8)
  b.lane=5.85-3.9*smooth(t,0,1)
  shoulder(b,0,b.lane)
  if(t<1)return
  if(demo){endTest();return}
  const automatic=b.fault.automatic??true
  b.fault=null;b.yard.visible=true
  auto=previous?.auto??automatic
  b.resumeBrake=!previous&&!automatic
  if(previous)current=previous.index
  const view=previous?.mode??1
  job=previous=null;panel.hidden=true
  phase('');keys.clear()
  document.body.classList.remove('rescuing')
  changeView(view)
  showReward('维修完成 · '+b.route+' 路继续本趟运营'+(auto?'':'，请加速出发'))
 }
 function countdown(b){
  const left=demo?Math.max(0,Math.ceil(serviceTypes[b.fault.kind].seconds-time)):repairLeft(b)
  if(!left){returnToRoad(b);return}
  if(b.left===left)return
  b.left=left
  label((demo?'模拟扣费 ':'已扣 ')+b.charge+' 元 · 余额 '+(demo?demo.wallet.balance:purse.balance)+' 元 · '+left+' 秒后返回原停车点')
 }
 function advance(dt){
  if(!job)return
  const b=job
  if(stage==='dispatch'||stage==='tow'){
   dt*=multiplier
   audio.sound('siren')
  }
  if(stage==='couple'&&time>=2.6)audio.sound('')
  time+=dt
  if(stage==='done'){countdown(b);return}
  if(stage==='return'||stage==='merge'){mergeBack(b);return}
  const blink=Math.floor((demo?demo.clock:simTime)*4)%2
  for(const lamp of b.lamps)lamp.material.color.setHex(blink?0xffae20:0x702c12)
  if(stage==='waiting'||stage==='coast')return
  if(stage==='pull'){
   const t=Math.min(1,time/3.6),u=1-(1-t)**2
   const lane=b.fromLane+(5.85-b.fromLane)*smooth(u,0,1)
   shoulder(b,b.pullLength*(1-u),lane,Math.atan(6*u*(1-u)*(5.85-b.fromLane)/b.pullLength))
   b.v=2*b.pullLength*(1-t)/3.6
   if(lane>=5.25)b.phase='stranded'
   if(t===1)wait()
   return
  }
  if(!truck)return
  truck.light.material.color.setHex(blink?0xff7800:0xffed89)
  const hitch=9.1
  if(stage==='dispatch'){
   const left=outbound.metres-progress
   progress+=dt*signalSpeed(outbound,progress,Math.min(18,5+progress*.4,3+left*.45))
   position(truck.g,outbound,progress)
   if(progress>=outbound.metres){
    phase('couple');label('倒车对准，连接牵引杆')
   }
  }else if(stage==='couple'){
   position(truck.g,outbound,outbound.metres-(12-hitch)*smooth(time,.4,2.6))
   if(time>=2.6)link.visible=true
   if(time>=4){phase('tow');label('已挂接 · 正在拖回维修站')}
  }else if(stage==='tow'){
   const left=inbound.metres-hitch-progress
   const speed=signalSpeed(inbound,progress+hitch,Math.min(14,2+progress*.42,2+left*.26,Math.sqrt(5*left)))
   progress+=Math.min(left,dt*speed)
   position(b.g,inbound,progress)
   position(truck.g,inbound,progress+hitch)
   for(const w of b.wheels)w.rotation.x-=speed*dt*2
   if(left<.04)pay()
  }
  if(link.visible){
   const a=V(0,.68,3.2).applyQuaternion(truck.g.quaternion).add(truck.g.position)
   const end=V(0,.65,-3.95).applyQuaternion(b.g.quaternion).add(b.g.position)
   link.position.lerpVectors(a,end,.5);link.scale.z=a.distanceTo(end);link.lookAt(end)
  }
 }
 function cameraView(){
  const g=stage==='dispatch'?truck.g:job.g
  const p=g.position,yaw=g.rotation.y
  const focus=p.clone()
  const closing=stage==='couple'||stage==='waiting'||stage==='pull'||stage==='tow'&&progress<12
  const yard=p.z>76&&p.x>135&&p.x<195
  if(scenic()&&p.z<-82){
   const road=stage==='dispatch'?outbound:stage==='tow'?inbound:null
   const location=stage==='coast'||stage==='pull'?job.fault.d-remaining(job,job.fault):job.fault.d
   const sample=delta=>road?road.getPointAt(T.MathUtils.clamp((progress+delta)/road.metres,0,1)):
    serviceRoad(job.fault.shore,location+delta,0).p
   const eye=sample(job.trailer&&g===job.g?-21:-14),ahead=sample(5)
   if(!road)ahead.lerp(p,.42)
   const tunnel=(1-smooth(Math.abs(eye.x+110),4,10))*smooth(-eye.z,201,219)*(1-smooth(-eye.z,269,287))
   eye.y+=7.8-2.4*tunnel
   camera.position.copy(eye)
   camera.lookAt(ahead.x,ahead.y+1.5,ahead.z)
   return
  }
  if(yard){
   camera.position.set(165,12,85)
   camera.lookAt(p.x,1,Math.min(113,p.z+4))
  }else{
   const side=closing?9:1,behind=job.trailer&&g===job.g?20:closing?12:13
   camera.position.set(p.x+Math.sin(yaw)*behind-Math.cos(yaw)*side,closing?8:10,p.z+Math.cos(yaw)*behind+Math.sin(yaw)*side)
   focus.x-=Math.sin(yaw)*4;focus.z-=Math.cos(yaw)*4
   camera.lookAt(focus.x,1.3,focus.z)
  }
 }
 function parkForRepair(b){
  b.phase='repair';b.fault=null;b.runs=0;b.roadSeconds=0
  b.yard.visible=false;b.g.scale.setScalar(1)
  // Keep the two middle lanes clear for the next arrival.
  const slot=[145,185].find(x=>!buses.some(o=>o!==b&&o.phase==='repair'&&o.g.position.x===x))
  b.g.visible=!!slot
  if(slot){b.g.position.set(slot,0,117);b.g.rotation.set(0,Math.PI,0)}
 }
 function skip(b){
  if(b===job){b.g.visible=true;return stage!=='coast'}
  if(b.phase!=='repair')return false
  if(repairLeft(b))return true
  if(b.resume){
   if(!job&&mode&&!explorer&&b===buses[current]){
    job=b;b.fault=b.resume;b.resume=null
    follow();returnToRoad(b)
   }
   return true
  }
  b.phase='parked';b.yard.visible=b.g.visible=true;b.ready=simTime+5
  b.duty.state='rest';b.duty.time=0;b.duty.z=108.95;b.empty=true
  b.last=null;b.v=0;b.home=null;b.waitForGas=false
  const plan=b.pending||b
  setTrip(b,plan.trip,plan.depot)
  if($('dispatch').open)renderRoutes()
  return false
 }
 function yieldLane(g,reverse,d){
  if(!truck||!(stage==='dispatch'||stage==='tow'))return
  const distance=Math.min(g.position.distanceToSquared(truck.g.position),stage==='tow'?g.position.distanceToSquared(job.g.position):Infinity)
  if(distance>900)return
  const side=reverse?-1:1
  const shoulder=pose(d,side*(3.18+widening(d))).p
  g.position.lerp(shoulder,1-smooth(distance,100,900))
 }
 function makeRoom(p,path,k,side){
  if(stage!=='dispatch'&&stage!=='tow')return
  const distance=Math.min(p.distanceToSquared(truck.g.position),stage==='tow'?p.distanceToSquared(job.g.position):Infinity)
  if(distance<784)p.lerp(path(k,side*3.01).p,1-smooth(distance,100,784))
 }
 return {makeRoom,get speaking(){return audio.speaking},get testing(){return !!demo},endTest,rehearseFrame,init,depart,finish,check,advance,skip,cameraView,yieldLane,crossingOccupied,get locked(){return locked()},get waiting(){return stage==='waiting'}}
}
