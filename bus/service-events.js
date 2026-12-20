'use strict'

// Wide, swept bands run across the entire brush so the rotation is visible
// even from a distance. Batch the bristles once, then only move their parent.
function washBrush(radius,length,rows){
 const brush=new T.Group()
 const colours=[0x174ac1,0x176cde,0x18caef,0xf2ffff,0xf2ffff,0x12bee6,
                0x174ac1,0x176cde,0x18caef,0xffa32c,0xffd944,0x12bee6]
 const pitch=length/rows
 part(brush,0,0,0,radius*.76,length,radius*.76,0x154799,cylinder)
 for(let i=0;i<rows;i++){
  const y=(i+.5)*pitch-length/2
  for(let j=0;j<colours.length;j++){
   const a=j*Math.PI/6+y*1.5
   const r=radius*(.81+.065*Math.cos(i*3+j))
   part(brush,r*Math.sin(a),y,r*Math.cos(a),radius*.51,pitch*.9,radius*.36,colours[j]).rotation.set(.07,a,.11,'YXZ')
  }
 }
 joinParts(brush)
 return brush
}

// Reuse one buffer for all the drops and foam. No per-frame geometry allocation.
function washSpray(tv){
 const count=tv?80:240,geometry=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(count*3),3)
 const spread=Float32Array.from({length:count},(_,i)=>Math.sin(i*2.73))
 const reach=Float32Array.from({length:count},(_,i)=>Math.cos(i*5.3))
 geometry.setAttribute('position',points)
 const sprite=document.createElement('canvas')
 sprite.width=sprite.height=32
 const ctx=sprite.getContext('2d')
 ctx.fillStyle='#9aeaff';ctx.beginPath();ctx.arc(16,16,15,0,Math.PI*2);ctx.fill()
 ctx.fillStyle='white';ctx.beginPath();ctx.arc(12,11,7,0,Math.PI*2);ctx.fill()
 const drops=new T.Points(geometry,new T.PointsMaterial({size:.21,map:new T.CanvasTexture(sprite),alphaTest:.4}))
 drops.frustumCulled=false
 drops.visible=false
 return {drops,update(t,top){
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,phase=(i*.618+t*1.52)%1
   if(i%4<2){
    points.setXYZ(i,side*(1.84+phase*(.63+spread[i]*.68)),.13+phase*(1-phase)*2,1.37+reach[i]*phase*1.8)
   }else{
    points.setXYZ(i,side*(1.36+phase*(.54+spread[i]*.46)),top*(1-phase*phase),1.54+phase*(.96+reach[i]*.54))
   }
  }
  points.needsUpdate=true
 }}
}

// The moving gantry runs along the straight between unloading and the parking turn.
function buildWashBay(labels,east){
 const base=new T.Group(),gate=new T.Group(),rollers=[]
 labels.add(base);base.position.x=43
 const paint=east?0xe66624:0x037c98,ice=0x92ecff,tv=typeof tvPixelBudget==='function'
 for(const s of [-1,1]){
  part(base,s*2.14,.063,91.3,.17,.09,17.4,metal)
  part(base,s*2.14,.116,91.3,.044,.02,17.4,gold)
  for(let j=0;j<9;j++)part(base,s*1.72,.054,94+j*.25,.53,.026,.092,navy)
  part(gate,s*2.14,3.39,0,.32,6.68,1.04,paint)
  part(gate,s*2.14,.31,0,.55,.55,1.66,navy)
  part(gate,s*2.14,6.55,0,.59,.83,1.25,navy)
  for(let j=0;j<4;j++)part(gate,s*2.318,1+j*1.17,0,.045,.7,.37,ice)
  for(const z of [-.54,.54])part(gate,s*2.14,3.06,z,.09,4.5,.05,cream)
  part(gate,s*1.94,5.44,.71,.51,.34,1.65,navy)
  part(gate,s*1.94,5.02,1.25,.105,.67,.105,metal,cylinder)
  part(gate,s*1.18,6.5,.8,.28,.31,1.36,paint)
 }
 // Leave the sign visible above the raised brush for the tallest vehicles.
 part(gate,0,6.8,0,4.83,.74,1.3,paint)
 part(gate,0,7.21,0,4.95,.12,1.36,cream)
 part(gate,0,6.36,0,3.83,.19,.58,navy)
 joinParts(base);joinParts(gate)
 base.add(gate);gate.position.z=98.6
 const sideBrush=washBrush(.665,4.52,tv?10:19)
 for(const s of [-1,1]){
  sign(gate,'自动洗车',0,6.82,s*.661,2.82,.62,'#123551','#bcffff').rotation.y=s<0?Math.PI:0
  const roller=s<0?sideBrush:sideBrush.clone()
  gate.add(roller);rollers.push(roller)
  roller.position.set(s*2.14,2.55,1.25)
 }
 const roof=washBrush(.52,2.26,tv?7:12)
 roof.rotation.z=Math.PI/2
 roof.position.set(0,5.82,1.25)
 const arms=new T.Group()
 for(const s of [-1,1])part(arms,s*1.18,-.5,0,.12,1,.12,metal,cylinder)
 joinParts(arms);arms.position.set(0,6.5,1.25);arms.scale.y=.68
 const spray=washSpray(tv)
 gate.add(roof,arms,spray.drops)
 return {gate,update(b,t){
  const reach=b.trailer?15:b.model==='mini'?8.5:b.model==='dino'?11.7:9.6
  gate.position.z=98.6-reach*(.5-.5*Math.cos(Math.PI*2*t/12))
  const active=t>0&&t<12
  const height={digger:5.38,rocket:4.6,dino:4.97,double:4.79,open:4.98,coach:3.66}[b.model]||3.48
  const lowered=T.MathUtils.smoothstep(Math.min(t,12-t),0,1.2)
  roof.position.y=5.82-(5.82-Math.min(5.82,height+.48))*lowered
  arms.scale.y=arms.position.y-roof.position.y
  roof.rotation.x=t*5.6
  spray.drops.visible=active
  if(active)spray.update(t,roof.position.y)
  for(let i=0;i<2;i++){
   const side=i?1:-1
   rollers[i].position.x=side*(2.14-.24*lowered)
   rollers[i].rotation.y=side*t*4.5
  }
 }}
}

function buildWorkSite(){
 const root=new T.Group(),orange=0xff641b,vest=0xffbc15,white=0xfffbe0,asphalt=0x344354
 const ball=new T.SphereGeometry(1,9,6)
 const box=(...args)=>part(root,...args)
 function fence(x,z,yaw){
  const bar=(u,y,w,h,c)=>box(x+u*Math.cos(yaw),y,z-u*Math.sin(yaw),w,h,c===orange?.13:.1,c).rotation.y=yaw
  for(const s of [-1,1]){
   bar(s*1.12,.62,.105,1.24,orange)
   bar(s*1.12,.1,.42,.19,navy)
  }
  for(const y of [.48,.88]){
   bar(0,y,2.36,.25,white)
   for(let i=-2;i<=2;i++)bar(i*.48,y,.235,.26,0xef4920)
  }
 }
 fence(0,2.6,0);fence(0,-2.6,0)
 for(const s of [-1,1]){
  for(const z of [-1.23,1.23])fence(s*1.42,z,Math.PI/2)
  for(const z of [3.32,4.76,-3.3]){
   box(s*1.25,.092,z,.49,.14,.49,asphalt)
   box(s*1.25,.47,z,.23,.76,.23,orange,new T.ConeGeometry(1,1,9))
   box(s*1.25,.49,z,.135,.126,.135,white,cylinder)
  }
 }
 box(0,.055,0,2.32,.09,3.91,asphalt)
 for(let i=0;i<9;i++)box(.78*Math.cos(i*4),.18,-1.24+.61*Math.sin(i),.26,.12+.13*(i%3),.28,i%2?0x997351:0x7c6653,new T.DodecahedronGeometry(1))
 const arms=[]
 for(const side of [-1,1]){
  const x=side*.65,z=side===1?1.57:.05
  for(const s of [-1,1]){
   box(x+s*.145,.53,z,.214,.79,.27,navy)
   box(x+s*.145,.41,z,.224,.093,.28,vest)
   box(x+s*.145,.205,z+.053,.25,.22,.39,0x243140)
   box(x+s*.152,1.19,z+.184,.074,.5,.037,white)
  }
  box(x,1.1,z,.57,.74,.36,orange)
  box(x,.99,z,.59,.087,.39,white)
  box(x,1.708,z,.286,.31,.26,0xffbe89,ball)
  for(const s of [-1,1])box(x+s*.106,1.719,z+.24,.026,.044,.03,navy,ball)
  box(x,1.91,z,.347,.244,.342,vest,ball)
  box(x,1.857,z+.06,.377,.044,.41,vest,cylinder)
  box(x,2.066,z,.09,.205,.487,0xffda4d)
  const armsRig=new T.Group()
  armsRig.position.set(x,1.36,z)
  for(const s of [-1,1]){
   part(armsRig,s*.319,-.193,.149,.157,.53,.19,navy).rotation.x=-.61
   part(armsRig,s*.312,-.382,.289,.107,.124,.115,vest,ball)
  }
  if(side===1){
   part(armsRig,.307,-.06,.38,.036,.76,.036,cream,cylinder)
   part(armsRig,.31,.43,.39,.282,.064,.282,0xe43c36,cylinder).rotation.x=Math.PI/2
   part(armsRig,.31,.43,.46,.39,.086,.035,white)
  }else{
   part(armsRig,0,-.375,.353,.83,.1,.12,metal)
   part(armsRig,0,-.565,.353,.32,.43,.33,vest)
   part(armsRig,0,-.942,.353,.069,.61,.069,metal,cylinder)
  }
  joinParts(armsRig);root.add(armsRig);arms.push(armsRig)
 }
 joinParts(root)
 sign(root,'道路施工',0,.71,2.68,1.89,.61,'#b73913','#ffffff')
 scene.add(root)
 return {root,animate(t){
  arms[0].position.y=1.36+.046*Math.sin(t*39)
  arms[1].rotation.z=.3*Math.sin(t*4)
 }}
}

function createServiceEvents(){
 const bays=yardSigns.map(({labels},i)=>buildWashBay(labels,!!i))
 let completed=purse.washTrips||0,site,owner,remaining
 function plan(b){
  b.workD=null
  if(!mode||explorer||b!==buses[current])return
  // These straight sections lie on every route, outside the scenic fork and depot gates.
  const slots=[35,195,324,467,579,641].filter(d=>!b.breakAt||b.incident.area!=='city'||gapAt(d,b.breakAt)>50)
  b.workD=slots[Math.floor(Math.random()*slots.length)]
 }
 function finish(b){
  completed=(completed+1)%2
  b.washDue=completed===0
 }
 function wash(b,dt){
  if(!b.washing)return false
  b.washing=Math.min(12,b.washing+dt)
  bays[Number(b.east)].update(b,b.washing)
  if(b.washing>=12){
   b.washing=0;b.washDue=false
   if(b===buses[current])showReward('洗车完成，回车位休息啦！')
  }
  return true
 }
 function open(b){
  if(!site)site=buildWorkSite()
  owner=b;remaining=null
  const d=b.workD
  place(site.root,d,b.reverse?-1.95:1.95)
  if(b.reverse)site.root.rotation.y+=Math.PI
  site.root.updateMatrixWorld(true)
  site.root.visible=false
 }
 function limit(vehicle){
  if(!owner||vehicle.reverse!==owner.reverse)return Infinity
  const gap=ahead(vehicle,owner.workD)
  if(gap>42)return Infinity
  // Let vehicles that have already crossed the stop line leave before setting out fences.
  if(!site.root.visible&&vehicle!==owner&&gap<(vehicle.wheels?10:7))return Infinity
  const left=Math.max(0,gap-(vehicle===owner||vehicle.wheels?11:8))
  return left<.08?0:Math.min(Math.sqrt(7*left),left*2.5)
 }
 function road(b,dt){
  if(b.k!==null||b.fault)return
  if(!owner&&b.workD&&!b.hold&&ahead(b,b.workD)<30)open(b)
  if(!owner)return
  b.v=Math.min(b.v,limit(b))
  if(b!==owner)return
  if(!site.root.visible){
   const occupied=o=>o!==b&&o.reverse===b.reverse&&
    (ahead(o,b.workD)<(o.wheels?10:7)||ahead({d:b.workD,reverse:b.reverse},o.d)<(o.trailer?14:o.wheels?8:6))
   if(traffic.some(occupied)||buses.some(o=>onRing(o)&&o.k===null&&occupied(o)))return
   site.root.visible=true
  }
  site.animate(simTime)
  if(remaining===null&&b.v<.12){b.v=0;remaining=10;return}
  if(remaining===null)return
  b.v=0
  remaining-=dt
  if(remaining>1e-6)return
  b.workD=null;site.root.visible=false;owner=null;remaining=null
  if(b===buses[current])showReward('施工结束，可以通行啦！')
 }
 function notice(b){
  if(b.washing)return '自动洗车中 · '+Math.ceil(12-b.washing)+' 秒'
  if(owner!==b)return ''
  return remaining===null?'前方道路施工 · 正在减速':'工人正在修路 · '+Math.ceil(remaining)+' 秒后通行'
 }
 function cameraView(b){
  if(b.washing){
   const z=bays[Number(b.east)].gate.position.z
   const sweep=98.6-z
   const focus=z*.28+(b.trailer?92:94.5)*.72
   camera.position.copy(yardPoint(b.east,47.3+sweep*.34,6.85+sweep*.1,107.4+(b.trailer ? .8 : 0)-sweep*.27))
   camera.lookAt(yardPoint(b.east,43,3.08,focus))
  }else{
   camera.position.copy(site.root.localToWorld(V(-3.6,3.8,8.6)))
   camera.lookAt(site.root.localToWorld(V(0,1.09,.65)))
  }
 }
 return {plan,finish,wash,road,limit,notice,cameraView,
  show:b=>!!b.washing||owner===b&&remaining!==null}
}
