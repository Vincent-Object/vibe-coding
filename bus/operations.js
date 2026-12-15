'use strict'

// Distances along the ring, in metres. Cars travel in decreasing order.
const entry=366, exitGate=405, exit=410
const terminal={name:'云湾公交总站',d:entry,terminal:true}
const origin={name:'云湾公交总站',origin:true}
const bayX=i=>34-i*4.8
const onRing=b=>b.phase==='road'
const gapAt=(a,b)=>Math.min(wrap(a-b),wrap(b-a))

function crossingCrowd(group){
 const walkers=[]
 for(let i=0;i<5;i++){
  const person=traveller(i%3)
  person.a.visible=false
  group.add(person.a)
  if(i===3){
   part(person.a,0,1.78,0,.324,.251,.362,0xcacbd2,ball)
   person.a.scale.setScalar(.9)
  }
  if(i===4)person.a.scale.setScalar(.73)
  walkers.push(person)
 }
 return walkers
}
function updateCrossing(s,dt){
 if(!dt)return
 const approaching=buses.filter(b=>onRing(b)&&b.k===null&&wrap(s.d-b.d)<33&&wrap(s.d-b.d)>11)
 for(const b of buses){
  if(!onRing(b)||wrap(s.d-b.d)>50)s.seen.delete(b)
 }
 for(const b of approaching){
  if(s.seen.has(b))continue
  s.seen.add(b)
  if(s.stage||Math.random()>.68)continue
  s.stage='waiting'
  s.elapsed=0
  const n=1+Math.floor(Math.random()*5)
  const choices=s.walkers.slice()
  s.people=Array.from({length:n},()=>choices.splice(Math.floor(Math.random()*choices.length),1)[0])
  s.people.forEach((person,i)=>{
   person.direction=Math.random()<.5?1:-1
   person.speed=person===s.walkers[3]?1.12:1.36+Math.random()*.68
   person.lane=(i-(n-1)/2)*.49
  })
 }
 if(s.stage==='waiting'){
  // Vehicles already beyond their stop line must clear the stripes first.
  const clear=!buses.some(b=>onRing(b)&&b.k===null&&(gapAt(b.d,s.d)<6.75||wrap(s.d-b.d)<11))
   && !traffic.some(c=>gapAt(c.d,s.d)<5)
  const stopped=buses.some(b=>onRing(b)&&b.k===null&&b.v===0&&wrap(s.d-b.d)<12)
  if(clear&&stopped)s.stage='walking'
 }
 if(s.stage){
  const walking=s.stage==='walking'
  if(walking)s.elapsed+=dt
  let done=true
  for(const person of s.people){
   const {a,legs,direction,speed,lane,umbrella}=person
   const progress=s.elapsed*speed
   a.visible=progress<10.8
   if(!a.visible)continue
   done=false
   const stride=walking?Math.sin(progress*6):0
   a.position.set(direction*(progress-5.4),Math.abs(stride)*.045,lane)
   a.rotation.y=direction>0?Math.PI:0
   legs[0].rotation.z=stride*.54
   legs[1].rotation.z=-stride*.54
   umbrella.visible=rain.visible
  }
  if(done)s.stage=null
 }
 s.stop=!!s.stage||(simTime+s.d)%21<6
 s.red.visible=s.stop
 s.green.visible=!s.stop
}
function pedestrianAhead(bus){
 return onRing(bus)&&bus.k===null&&crossings.find(s=>s.stage&&wrap(s.d-bus.d)>=6.99&&wrap(s.d-bus.d)<33)
}

function buildTerminal(){
 put(22,-.23,92,55,.42,47,0x566879)
 put(25,-.11,72,49,.21,9,0x566879)
 // Painted circulation arrows, driveway edges and the rear turning lane.
 for(const [x,z,dir] of [[43,76,1],[43,96,1],[6,74,-1]]){
  put(x,.042,z,.25,.018,2.6,cream)
  for(const k of [-1,1])put(x+k*.43,.042,z+.81*dir,.22,.018,1.42,cream,cube,solid,-k*dir*.76)
 }
 for(let x=8;x<=37;x+=4){
  put(x,.029,103,2,.016,.11,cream)
  put(x,.029,78,2,.016,.11,cream)
 }
 for(let x of [40,46,3,9])put(x,.034,72,.12,.015,7.5,gold)
 for(let x of [48,-4])put(x,.23,91,.21,.55,42,cream)
 for(let x of [12,26,38]){
  for(let z of [106,74]){
   put(x,.55,z,.78,1.1,.78,0xc88f58,cylinder)
   put(x,1.39,z,.78,.81,.78,0x589443,ball)
  }
 }
 for(let i=0;i<8;i++){
  const x=bayX(i)
  put(x,.006,91,4.45,.034,12,0x48737b)
  for(const side of [-1,1])put(x+side*2.22,.036,91,.11,.024,12,cream)
  put(x,.036,85,4.45,.03,.13,gold)
  const tile=sign(scene,String(i+1),x,.06,83,2,1.66,'#265565','#fff5c6')
  tile.rotation.x=-Math.PI/2
  put(x+1.92,.16,91,.83,.27,10,0xead7b3)
  put(x+1.94,1.35,94,.07,2.7,.07,navy,cylinder)
  sign(scene,String(i+1)+' 号',x+1.94,2.59,94,1.18,.56,'#077e85','#ffffff')
 }
 // Dispatch office and clock.
 put(20,2.36,112,38,4.8,6,0xede6ce)
 put(20,4.93,112,40,.48,7,teal)
 for(let i=0;i<12;i++)put(3+i*3,2.43,108.93,2.67,2.75,.16,0xffe6bc,cube,windows)
 sign(scene,'云湾公交  ·  调度中心',20,5.92,108.45,18,2,'#134858','#fff7c9').rotation.y=Math.PI
 for(let x of [1,39]){
  put(x,3.42,73,.2,6.84,.2,navy,cylinder)
 }
 put(20,6.88,73,38.8,.28,.42,teal)
 put(20,6.88,73,19.15,2.5,.44,teal)
 for(const side of [-1,1]){
  const panel=sign(scene,'云 湾 公 交 总 站',20,6.84,73+side*.25,19,2.45,'#075469','#ffe797')
  if(side<0)panel.rotation.y=Math.PI
 }
 for(let x of [6,43]){
  const label=sign(scene,x===6?'出  口':'入  口',x,5.52,74,4.4,1.21,x===6?'#047764':'#ac4d38','#ffffff')
  if(x===43)label.rotation.y=Math.PI
  put(x+2.4,2.82,74,.104,5.65,.104,navy,cylinder)
 }
 put(39,.19,86,3.9,.39,13,0xc7bea0)
 put(38,3.78,86,2.55,.3,13,teal)
 for(const z of [80,86,92])put(37.5,1.84,z,.1,3.8,.1,navy,cylinder)
 sign(scene,'终点 · 下客区',38,3.2,79.4,4.12,.91).rotation.y=Math.PI
 for(let z=74;z<111;z+=6){
  tree(50,z,z%12===2)
  lantern(-4,z)
 }
}


function yardCurve(points){
 const path=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)))
 path.metres=path.getLength()
 return path
}
function yardPaths(bus){
 const x=bayX(bus.bay)
 const start=pose(entry,1.95).p, {p:end,yaw}=pose(exit,1.95)
 // End the driveway tangent to the road, beyond the crossing lane.
 const approach=V(end.x+3*Math.sin(yaw),0,end.z+3*Math.cos(yaw))
 return {
  inbound:yardCurve([[start.x,start.z],[43,67],[43,74],[43,86]]),
  parking:yardCurve([[43,86],[43,96],[41,101],[(41+x)/2,104],[x+2,102],[x,98],[x,91]]),
  outbound:yardCurve([[x,91],[x,82],...(x>12?[[x-3,78],[10,77]]:[]),[6,73],[6.4,67],[approach.x,approach.z],[end.x,end.z]])
 }
}
function movingOn(bus,phase){
 bus.phase=phase
 bus.progress=0
 bus.v=0
 bus.hold=0
}
function yardPose(bus){
 const path=bus.paths[bus.phase]
 if(!path)return
 const t=Math.min(1,bus.progress/path.metres)
 const p=path.getPointAt(t),dir=path.getTangentAt(t)
 const yaw=Math.atan2(-dir.x,-dir.z)
 bus.g.position.copy(p)
 bus.g.rotation.y=yaw
}
function startFleet(){
 buses.forEach((b,i)=>{
  b.bay=i
  b.paths=yardPaths(b)
  b.phase='parked'
  b.g.position.set(bayX(i),0,91)
  b.ready=6+wrapIndex(i-current)*6
  b.laps=0
  b.empty=true
  b.waiters=[0,1,2].map((j)=>{
   const p=traveller(j,true)
   scene.add(p.a)
   return p
  })
 })
 function wrapIndex(n){return (n+buses.length)%buses.length}
}
function entering(b){
 return b.phase==='inbound'||b.phase==='unload'||b.phase==='parking'
}
function gateBusy(d){
 return traffic.some(car=>gapAt(d,car.d)<6)
}
function reserveLane(d){
 // Hold cars on the opposite lane before either driveway.
 for(const [gate,busy] of [[entry,buses.some(b=>b.phase==='inbound'||(onRing(b)&&b.k===null&&wrap(entry-b.d)<13))],
  [exitGate,buses.some(b=>b.phase==='outbound')]]){
  if(!busy)continue
  const gap=wrap(d-gate)-10
  if(gap>=0&&gap<24)return Math.min(6,gap*2)
 }
 return Infinity
}
function serviceYard(b,dt){
 const queue=buses.filter(o=>o.phase==='parked').sort((a,b)=>a.ready-b.ready)
 if(b.phase==='parked'){
  if(b===queue[0]&&simTime>=b.ready&&!buses.some(o=>['loading','outbound'].includes(o.phase))){
   b.phase='loading'
   b.last=origin
   beginBoarding(b)
  }
 }else if(b.phase==='loading'||b.phase==='unload'){
  b.hold=Math.max(0,b.hold-dt)
  if(b.phase==='loading'&&b.paid>0)b.empty=false
  if(b.phase==='unload'&&b.hold<2)b.empty=true
  if(!b.hold&&b.door<.05)movingOn(b,b.phase==='loading'?'outbound':'parking')
 }else{
  const path=b.paths[b.phase],left=path.metres-b.progress
  const blocked=b.phase==='outbound'&&left<16&&
   (gateBusy(exitGate)||buses.some(o=>onRing(o)&&wrap(o.d-exit)<14))
  b.v=blocked?0:Math.min(5,b.v+dt*3,b.phase==='outbound'?Infinity:Math.sqrt(6*left))
  b.progress=Math.min(path.metres,b.progress+dt*b.v)
  yardPose(b)
  if(b.progress>=path.metres){
   if(b.phase!=='outbound')b.v=0
   if(b.phase==='inbound'){
    b.phase='unload';b.last=terminal;b.hold=7;b.laps++
   }else if(b.phase==='parking'){
    b.phase='parked';b.ready=simTime+5
   }else{
    b.phase='road';b.d=exit;b.lane=1.95;b.last=origin
   }
  }
 }
 b.waiters.forEach(({a,legs,umbrella,arm},i)=>{
  const loading=b.phase==='loading',out=b.phase==='unload'
  const t=out?T.MathUtils.clamp((6.4-b.hold-i*.85)/2.4,0,1):
   loading?boardingPose(b,i,arm):0
  a.visible=b.phase==='parked'||(loading&&t<1)||(out&&t>0&&t<1)
  if(!a.visible)return
  umbrella.visible=false
  if(!loading)arm.rotation.z=-.3
  const walk=t>0&&t<1
  const stride=walk?Math.sin(t*17)*.48:0
  legs[0].rotation.z=stride;legs[1].rotation.z=-stride
  if(out){
   a.position.set(41.7-t*3,0,89.36-t*(2+i*2));a.rotation.y=-.75
  }else{
   const enter=T.MathUtils.smoothstep(t,.75,1)
   a.position.set(bayX(b.bay)+2.37-(.23+i*.08)*Math.min(1,t/.75)-enter,.29+.18*enter,87.6+(1-Math.min(t/.68,1))*i*1.49)
   a.rotation.y=walk?-.74*(1-T.MathUtils.smoothstep(t,.35,.65)):0
  }
 })
}
function yardLabel(bus){
 const wait=Math.ceil(bus.ready-simTime)
 return {parked:(bus.bay+1)+' 号车位 · '+(wait>0?wait+' 秒后排班':'发车排队中'),loading:'始发站 · 上客',outbound:'驶出总站',inbound:'驶入总站',unload:'终点站 · 全员下车',parking:'回到 '+(bus.bay+1)+' 号车位'}[bus.phase]
}

