'use strict'

// Distances along the ring, in metres. Each depot dispatches both directions.
// Two new straight sections join the unchanged river and eastern bends.
const cityExtension=160
const entry=366+2*cityExtension, exitGate=405+2*cityExtension, exit=410+2*cityExtension
const terminal={name:'云湾公交总站',d:entry,terminal:true}
const origin={name:'云湾公交总站',origin:true}
const bayX=i=>34-i*4.8
const onRing=b=>b.phase==='road'
const reverseExit=266+cityExtension,reverseEntry=230+cityExtension
const eastTerminal={name:'东城公交总站',d:reverseEntry,terminal:true}
const eastOrigin={name:eastTerminal.name,origin:true}
const ahead=(b,d)=>wrap(b.reverse?b.d-d:d-b.d)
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
 const approaching=buses.filter(b=>onRing(b)&&b.k===null&&ahead(b,s.d)<33&&ahead(b,s.d)>11)
 for(const b of buses){
  if(!onRing(b)||ahead(b,s.d)>50)s.seen.delete(b)
 }
 for(const b of approaching){
  if(s.seen.has(b))continue
  s.seen.add(b)
  if(s.stage||Math.random()>.68)continue
  s.stage='waiting'
  s.elapsed=0;s.waitTime=0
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
  const clear=!rescue.crossingOccupied(s)&&!buses.some(b=>onRing(b)&&b.k===null&&(gapAt(b.d,s.d)<6.75||ahead(b,s.d)<11))
   && !traffic.some(c=>gapAt(c.d,s.d)<5)
  const stopped=buses.some(b=>onRing(b)&&b.k===null&&b.v<.1&&ahead(b,s.d)<33)
  // A queue or a turn into the depot may prevent the bus reaching the line.
  s.waitTime+=dt
  if(clear&&(stopped||s.waitTime>=4))s.stage='walking'
 }
 if(s.stage){
  const walking=s.stage==='walking'
  if(walking)s.elapsed+=dt
  let done=true
  for(const person of s.people){
   const {a,legs,direction,speed,lane,umbrella}=person
   const progress=s.elapsed*speed
   a.visible=progress<s.span
   if(!a.visible)continue
   done=false
   const stride=walking?Math.sin(progress*6):0
   a.position.set(direction*(progress-s.span/2),Math.abs(stride)*.045,lane)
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
 return onRing(bus)&&bus.k===null&&crossings.find(s=>s.stage&&ahead(bus,s.d)>=6.99&&ahead(bus,s.d)<33)
}

// Both depots use the same bay coordinates. The eastern forecourt faces west.
const eastYaw=Math.PI/2,eastOffset=33+cityExtension
const yardPoint=(east,x,y,z)=>east?V(eastOffset+z,y,11-x):V(x,y,z)
const yardSigns=[]
function buildTerminal(east=false){
 const labels=new T.Group()
 labels.position.copy(yardPoint(east,0,0,0))
 if(east)labels.rotation.y=eastYaw
 scene.add(labels)
 yardSigns.push({labels,centre:yardPoint(east,20,3,91)})
 function block(x,y,z,w,h,d,color,geo,mat,yaw=0){
  if(!east)return put(x,y,z,w,h,d,color,geo,mat,yaw)
  const tint=color===teal?0xf47928:color===0x48737b?0xa55736:color===navy?0x652e25:color
  put(eastOffset+z,y,11-x,w,h,d,tint,geo,mat,yaw+eastYaw)
 }
 if(east){
  // Carry the two driveways across the pavement to the bus lane.
  block(23,-.19,67,52,.27,8,0xd6bf9b)
  for(const x of [6,43]){
   block(x,-.087,66,8.7,.15,10.5,0x566879)
   for(const side of [-1,1])block(x+side*4.25,.012,67,.12,.025,6.6,cream)
  }
 }
 block(22,-.23,92,55,.42,47,0x566879)
 block(25,-.11,72,49,.21,9,0x566879)
 // Painted circulation arrows, driveway edges and the rear turning lane.
 for(const [x,z,dir] of [[43,76,1],[43,96,1],[6,74,-1]]){
  block(x,.042,z,.25,.018,2.6,cream)
  for(const k of [-1,1])block(x+k*.43,.042,z+.81*dir,.22,.018,1.42,cream,cube,solid,-k*dir*.76)
 }
 for(let x=8;x<=37;x+=4){
  block(x,.029,103,2,.016,.11,cream)
  block(x,.029,78,2,.016,.11,cream)
 }
 for(let x of [40,46,3,9])block(x,.034,72,.12,.015,7.5,gold)
 for(let x of [48,-4])block(x,.23,91,.21,.55,42,cream)
 for(let x of [12,26,38]){
  block(x,.55,74,.78,1.1,.78,0xc88f58,cylinder)
  block(x,1.39,74,.78,.81,.78,0x589443,ball)
 }
 for(let i=0;i<8;i++){
  const x=bayX(i)
  block(x,.006,91,4.45,.034,12,0x48737b)
  for(const side of [-1,1])block(x+side*2.22,.036,91,.11,.024,12,cream)
  block(x,.036,85,4.45,.03,.13,gold)
  const tile=sign(labels,String(i+1),x,.06,83,2,1.66,east?'#9a431a':'#265565','#fff5c6')
  tile.rotation.x=-Math.PI/2
  block(x+2.35,.16,91,1.7,.27,10,0xead7b3)
  block(x+1.49,1.35,94,.07,2.7,.07,navy,cylinder)
  sign(labels,String(i+1)+' 号',x+1.49,2.59,94,1.18,.56,east?'#ad471c':'#077e85','#ffffff')
  const entrance=x+2.15
  block(entrance,1.46,108.68,2.12,2.92,.29,navy)
  block(entrance,1.37,108.5,1.76,2.74,.1,0x183039)
  block(entrance,3.64,108.13,3.76,.16,1.93,teal)
  block(entrance,3.51,107.55,2.56,.08,.14,0xffe4a1)
  sign(labels,(i+1)+'号 · 司机休息室',entrance,3.12,108.29,3.54,.78,east?'#ac461d':'#126362','#fff4c9').rotation.y=Math.PI
  block(entrance-1.48,.32,108,.65,.64,.65,0xc57948,cylinder)
  block(entrance-1.48,.97,108,.49,.63,.49,0x4c9864,ball)
 }
 // Dispatch office and clock.
 block(20,2.36,112,38,4.8,6,0xede6ce)
 block(20,4.93,112,40,.48,7,teal)
 for(let i=0;i<12;i++)block(3+i*3,2.43,108.93,2.67,2.75,.16,0xffe6bc,cube,windows)
 sign(labels,(east?'东城':'云湾') + '公交  ·  调度中心',20,5.92,108.45,18,2,east?'#8e371d':'#134858','#fff7c9').rotation.y=Math.PI
 for(let x of [1,39]){
  block(x,3.42,73,.2,6.84,.2,navy,cylinder)
 }
 block(20,6.88,73,38.8,.28,.42,teal)
 block(20,6.88,73,19.15,2.5,.44,teal)
 for(const side of [-1,1]){
  const panel=sign(labels,east?'东 城 公 交 总 站':'云 湾 公 交 总 站',20,6.84,73+side*.25,19,2.45,east?'#a84319':'#075469','#ffe797')
  if(side<0)panel.rotation.y=Math.PI
 }
 for(let x of [6,43]){
  const label=sign(labels,x===6?'出  口':'入  口',x,5.52,74,4.4,1.21,x===6?'#047764':'#ac4d38','#ffffff')
  if(x===43)label.rotation.y=Math.PI
  block(x+2.4,2.82,74,.104,5.65,.104,navy,cylinder)
 }
 block(39,.19,86,3.9,.39,13,0xc7bea0)
 block(38,3.78,86,2.55,.3,13,teal)
 for(const z of [80,86,92])block(37.5,1.84,z,.1,3.8,.1,navy,cylinder)
 sign(labels,'终点 · 下客区',38,3.2,79.4,4.12,.91).rotation.y=Math.PI
 if(!east)for(let z=74;z<111;z+=6){
  tree(z>=86&&z<=104?60:50,z,z%12===2)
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
 const east=bus.east
 const lane=(bus.reverse?-1:1)*(east?5.45:1.95)
 const start=pose(east?reverseEntry:entry,lane).p
 const {p:end,yaw}=pose(bus.exitD,lane)
 const tangent=bus.reverse?-3:3
 const approach=V(end.x+tangent*Math.sin(yaw),0,end.z+tangent*Math.cos(yaw))
 const path=points=>yardCurve(points.map(([x,z])=>east?[eastOffset+z,11-x]:[x,z]))
 // Convert the road endpoints back to bay coordinates before building the arcs.
 const local=p=>east?[11-p.z,p.x-eastOffset]:[p.x,p.z]
 return {
  inbound:path([local(start),east?[39,65]:[43,67],[43,74],[43,86]]),
  parking:path([[43,86],[43,96],[41,101],[(41+x)/2,104],[x+2,102],[x,98],[x,91]]),
  outbound:path([[x,91],[x,82],...(x>12?[[x-3,78],[10,77]]:[]),[6,73],east?[8,67]:[6.4,67],local(approach),local(end)])
 }
}
function assignDepot(b){
 b.east=b.depot==='east'
 b.exitD=b.east?reverseExit:b.reverse?exitGate-6:exit
 b.paths=yardPaths(b)
 if(b.home===b.depot)return
 b.home=b.depot
 b.terminal=b.east?eastTerminal:terminal
 b.origin=b.east?eastOrigin:origin
 b.yard.position.copy(yardPoint(b.east,0,0,0))
 b.yard.rotation.y=b.east?eastYaw:0
 b.yard.updateMatrixWorld(true)
 const previous=b.duty
 if(previous){
  previous.person.a.visible=false
  previous.door.visible=false
 }
 const index=Number(b.east)
 if(!b.duties[index])b.duties[index]=createDuty(b)
 b.duty=b.duties[index]
 b.duty.door.visible=true
 b.duty.state=previous?.state??'rest'
 b.duty.time=previous?.time??0
 b.duty.z=previous?.z??108.95
 if(b.phase==='loading')b.last=b.origin
 b.g.position.copy(yardPoint(b.east,bayX(b.bay),0,91))
 b.g.rotation.y=b.east?eastYaw:0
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
// The driver walks the same route in both directions, including the front step.
function createDuty(bus){
 const x=bayX(bus.bay)+2.15
 const person=traveller(0,false,bus.east?0xf37122:0x3976a4)
 const {a,umbrella}=person
 umbrella.visible=false
 a.visible=false
 part(a,0,1.9,0,.38,.23,.4,bus.east?0x913314:navy,cylinder)
 part(a,-.21,1.82,0,.3,.04,.36,bus.east?0x913314:navy,ball)
 part(a,-.38,1.93,0,.025,.077,.093,gold)
 part(a,-.235,1.06,.12,.034,.09,.14,cream)
 // The traveller's body already has baked vertex colours.
 joinParts(a,a.children.filter(child=>child.geometry?.attributes.color))
 bus.yard.add(a)
 const door=new T.Group()
 part(door,1.35,1.36,0,1.78,2.72,.08,bus.east?0xd45119:teal)
 part(door,1.35,1.76,-.05,1.54,1.62,.03,0xffdc99,cube,true)
 part(door,.63,1.1,-.1,.06,.43,.06,gold)
 joinParts(door)
 door.position.set(x-1.35,0,108.37)
 bus.yard.add(door)
 return {person,door,state:'rest',time:0,z:108.95}
}
function requestDeparture(bus){
 if(bus.phase==='parked'&&bus.duty.state==='rest'){
  bus.duty.state='return'
  bus.duty.time=0
 }
}
function updateDuty(bus,dt){
 const duty=bus.duty
 const {person,door,state}=duty
 const {a,legs}=person
 duty.time+=dt
 const player=bus===buses[current]&&mode
 if(state==='rest'){
  if(!player&&simTime>=bus.ready)requestDeparture(bus)
  return
 }
 if(state==='starting'){
  if(duty.time>=1.8){
   duty.state='seated'
   bus.phase='loading'
   bus.last=bus.origin
   beginBoarding(bus)
  }
  return
 }
 const leaving=state==='leave'
 const walkTime=7.2
 const t=T.MathUtils.clamp(leaving?duty.time:walkTime-duty.time,0,walkTime)
 const step=T.MathUtils.smoothstep(t,.42,1.18)
 const along=T.MathUtils.clamp((t-1.04)/5.76,0,1)
 const stride=Math.sin(t*13)*Math.min(1,t*3,(walkTime-t)*3)
 duty.z=87.61+21.34*along
 const open=T.MathUtils.smoothstep(t,5.82,6.47)*(1-T.MathUtils.smoothstep(t,6.8,walkTime))
 door.position.x=bayX(bus.bay)+.8+1.83*open
 a.visible=t>.43&&duty.z<108.82
 a.position.set(bayX(bus.bay)+1.05+1.1*step,
  .49-.2*step-.29*T.MathUtils.smoothstep(duty.z,95.7,96.4)+Math.abs(stride)*.048,duty.z)
 a.rotation.y=(leaving?Math.PI:0)-Math.PI/2*T.MathUtils.smoothstep(t,.89,1.43)
 legs[0].rotation.z=stride*.54
 legs[1].rotation.z=-stride*.54
 if(duty.time<walkTime)return
 duty.time=0
 duty.state=leaving?'rest':'starting'
 if(leaving){
  bus.ready=simTime+5
 }else if(bus===buses[current])startEngine()
}
function startFleet(){
 buses.forEach((b,i)=>{
  b.bay=i
  b.phase='parked'
  b.duties=[]
  b.yard=new T.Group()
  scene.add(b.yard)
  b.ready=6+wrapIndex(i-current)*6
  b.laps=0
  b.empty=true
  b.waiters=[0,1,2].map((j)=>{
   const p=traveller(j,true,undefined,j===1?i%4:-1)
   b.yard.add(p.a)
   return p
  })
 })
 function wrapIndex(n){return (n+buses.length)%buses.length}
}
function entering(b){
 return b.phase==='inbound'||b.phase==='unload'||b.phase==='parking'
}
// A bus turning across the opposing lane yields to traffic already in the gate.
function gateBusy(bus,d){
 return traffic.some(c=>c.reverse!==bus.reverse&&gapAt(c.d,d)<7)||
  buses.some(o=>o.reverse!==bus.reverse&&onRing(o)&&o.k===null&&gapAt(o.d,d)<8)
}
function reserveLane(vehicle){
 let limit=Infinity
 for(const b of buses){
  if(b===vehicle)continue
  const leaving=b.phase==='outbound'
  const arriving=b.phase==='inbound'||(onRing(b)&&b.k===null&&
   (!b.reverse||b.returning)&&ahead(b,b.terminal.d)<13)
  if(!leaving&&!arriving)continue
  if(!leaving&&vehicle.reverse===b.reverse)continue
  // Eastbound outer-lane movements do not cross the opposite lanes.
  if(b.east&&b.reverse&&!vehicle.reverse)continue
  const gate=leaving?(b.east?reverseExit:exitGate):b.terminal.d
  const gap=ahead(vehicle,gate)-(leaving?19:10)
  if(gap>=0&&gap<26)limit=Math.min(limit,gap*1.5)
 }
 return limit
}
function exitBlocked(b){
 if((!b.east||!b.reverse)&&gateBusy(b,b.east?reverseExit:exitGate))return true
 return traffic.some(c=>c.reverse===b.reverse&&gapAt(c.d,b.exitD)<9)||
  buses.some(o=>onRing(o)&&o.k===null&&o.reverse===b.reverse&&gapAt(o.d,b.exitD)<(o.trailer?17:11))
}
function serviceYard(b,dt){
 if(serviceEvents.wash(b,dt))return
 if(b.phase==='parked'){
  updateDuty(b,dt)
 }else if(b.phase==='loading'||b.phase==='unload'){
  b.hold=Math.max(0,b.hold-dt)
  if(b.phase==='loading'&&b.paid>0)b.empty=false
  if(b.phase==='unload'&&b.hold<2)b.empty=true
  if(!b.hold&&b.door<.05){
   if(b.phase==='unload')movingOn(b,'parking')
   else if(!buses.some(o=>o.depot===b.depot&&o.phase==='outbound'))movingOn(b,'outbound')
  }
 }else{
  const path=b.paths[b.phase],left=path.metres-b.progress
  const blocked=b.phase==='outbound'&&left<16&&exitBlocked(b)
  b.v=blocked?0:Math.min(5,b.v+dt*3,b.phase==='outbound'?Infinity:Math.sqrt(6*left))
  b.progress=Math.min(path.metres,b.progress+dt*b.v)
  if(b.phase==='parking'&&b.washDue&&b.progress>=8.4){
   b.progress=8.4;b.v=0;b.washing=.001
  }
  yardPose(b)
  if(b.progress>=path.metres){
   if(b.phase!=='outbound')b.v=0
   if(b.phase==='inbound'){
    b.phase='unload';b.last=b.terminal;b.hold=7;b.laps++;rescue.finish(b)
   }else if(b.phase==='parking'){
    b.phase='parked'
    b.duty.state='leave'
    b.duty.time=0
    b.duty.z=87.61
   }else{
    b.phase='road';b.asked=false;rescue.depart(b);serviceEvents.plan(b);b.returning=false;b.d=b.exitD;b.lane=1.95;b.last=b.origin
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
   const waiting=1-Math.min(t/.68,1)
   a.position.set(bayX(b.bay)+2.14+.77*waiting-enter,.29+.18*enter,87.6+waiting*(.5+i*1.22))
   a.rotation.y=walk?-.74*(1-T.MathUtils.smoothstep(t,.35,.65)):0
  }
 })
}
function yardLabel(bus){
 if(bus.washing)return '自动洗车中'
 if(bus.phase==='parking'&&bus.washDue)return '驶入洗车机'
 const duty={leave:'司机下车回办公室',rest:'司机休息中',return:'司机正在上车',starting:'引擎启动中'}
 return {parked:duty[bus.duty.state],loading:bus.hold?'始发站 · 扫码上车':'等候出站',outbound:'驶出总站',inbound:'驶入总站',unload:'终点站 · 全员下车',parking:'回到 '+(bus.bay+1)+' 号车位'}[bus.phase]
}

