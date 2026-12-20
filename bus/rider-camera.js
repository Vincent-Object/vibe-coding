'use strict'

// Index street-level walls and trunks while their individual transforms are
// still available. The camera only queries the 12 m cell it is standing in.
function riderStreetObstacles(batches){
 const cells=new Map()
 const cell=n=>Math.floor(n/12)
 for(const {geo,mat,items} of batches.values()){
  if(mat!==solid||geo!==cube&&geo!==cylinder)continue
  for(const [matrix] of items){
   const e=matrix.elements,x=e[12],y=e[13],z=e[14]
   const h=Math.abs(e[5])*.5
   if(h<.55||y+h<1.35||y-h>2.6)continue
   const r=geo===cube?.5:1
   const w=r*(Math.abs(e[0])+Math.abs(e[8])),d=r*(Math.abs(e[2])+Math.abs(e[10]))
   if(w>14||d>14)continue
   const block={x,z,w,d}
   for(let u=cell(x-w-3.5);u<=cell(x+w+3.5);u++)
    for(let v=cell(z-d-3.5);v<=cell(z+d+3.5);v++){
     const key=u*1024+v
     if(!cells.has(key))cells.set(key,[])
     cells.get(key).push(block)
    }
  }
 }
 const empty=[]
 return p=>cells.get(cell(p.x)*1024+cell(p.z))||empty
}

function createRiderCamera(walk,obstacles){
 const {clamp,lerp,smoothstep,damp}=T.MathUtils
 const entry=riderDoorView(false),exit=riderDoorView(true)
 const aim=V(),eye=V(),here=V(),start=V(),local=V(),q=new T.Quaternion()
 const direction=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
 let actor=null,bodyYaw=walk.yaw,orbit=false,stride=0,amount=0
 let lastTime=-10,reach=1,previousYaw=walk.yaw,alighted=-10
 // A soft contact shadow also works with shadow maps disabled on television.
 const shadow=new T.Mesh(new T.CircleGeometry(.34,16),
  new T.MeshBasicMaterial({color:0x142638,transparent:true,opacity:.23,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2
 shadow.scale.y=.77
 shadow.visible=false
 scene.add(shadow)

 function movement(dt,dx,dz){
  const distance=Math.hypot(dx,dz)
  if(distance>.0001){
   orbit=false
   stride+=Math.min(distance*6.3,dt*17)
  }
  amount=damp(amount,Math.min(1,distance/(dt*2.7)),14,dt)
  if(!orbit){
   // Face the garden path even when a held forward key rounds the shelter.
   const angle=distance>.0001?Math.atan2(-dx,-dz):walk.yaw
   const reverse=keys.has('s')&&!keys.has('w')
   const yaw=angle+(reverse&&distance>.0001?Math.PI:0)
   bodyYaw+=direction(bodyYaw,yaw)*(1-Math.exp(-12*dt))
  }
 }

 // Clip the segment from the child to the camera in each obstacle's own
 // horizontal frame. The roof and ground stay outside the camera's height.
 let allowed,dx,dz
 function clip(x,z,w,d,u=dx,v=dz){
  w+=.16;d+=.16
  if(Math.abs(x)>w+Math.abs(u)||Math.abs(z)>d+Math.abs(v))return
  if(Math.abs(x)<w&&Math.abs(z)<d)return
  if(Math.abs(u)<1e-7)u=1e-7
  if(Math.abs(v)<1e-7)v=1e-7
  const ax=(-w-x)/u,bx=(w-x)/u,az=(-d-z)/v,bz=(d-z)/v
  const hit=Math.max(Math.min(ax,bx),Math.min(az,bz))
  if(hit>=0&&hit<=Math.min(Math.max(ax,bx),Math.max(az,bz)))allowed=Math.min(allowed,hit)
 }
 function follow(p,yaw,pitch){
  const dt=simTime-lastTime
  const reset=dt<0||dt>.4||start.distanceToSquared(p)>20
  if(reset)previousYaw=yaw
  // Ease automatic turns, but leave first-person controls untouched.
  previousYaw+=direction(previousYaw,yaw)*(1-Math.exp(-14*Math.max(0,dt)))
  const s=Math.sin(previousYaw),c=Math.cos(previousYaw)
  const back=2.64,side=camera.aspect<.96?.12:.42
  dx=s*back+c*side;dz=c*back-s*side
  allowed=1
  if(!walk.station?.lake){
   for(const o of obstacles(p))clip(p.x-o.x,p.z-o.z,o.w,o.d)
  }
  if(p.x>5&&p.x<23&&p.z>39&&p.z<57){
   // The sliding doors remain open while the camera crosses the threshold.
   for(const sign of [-1,1]){
    clip(p.x-10.1,p.z-48-sign*3.18,.18,1.62)
    clip(p.x-14.9,p.z-48-sign*4.76,4.9,.14)
   }
   clip(p.x-19.76,p.z-48,.11,4.8)
  }
  const shelter=walk.station||(p.x>5&&p.x<11&&p.z>42&&p.z<55?stops[0]:null)
  if(shelter){
   const platform=shelter.platform,a=platform.rotation.y
   const cos=Math.cos(a),sin=Math.sin(a)
   const x=p.x-platform.position.x,z=p.z-platform.position.z
   const across=cos*x-sin*z,along=sin*x+cos*z
   const u=dx*cos-dz*sin,v=dx*sin+dz*cos
   clip(across-.65,along,.14,3.24,u,v)
   for(const end of [-3,3]){
    clip(across+.38,along-end,.043,.043,u,v)
    if(shelter.lake)clip(across+1.21,along-end,.075,.075,u,v)
   }
  }
  for(const b of buses){
   const g=b.g
   if(p.distanceToSquared(g.position)>81)continue
   const a=g.rotation.y,cos=Math.cos(a),sin=Math.sin(a)
   const x=p.x-g.position.x,z=p.z-g.position.z
   clip(cos*x-sin*z,sin*x+cos*z,1.49,4.3,dx*cos-dz*sin,dx*sin+dz*cos)
  }
  reach=reset?allowed:Math.min(allowed,damp(reach,1,6,dt))
  start.copy(p);lastTime=simTime
  const lift=1-smoothstep(reach,.18,.95)
  const tilt=clamp(pitch,-.9,.85)
  camera.position.set(p.x+dx*reach,p.y+clamp(2.13+.37*lift-tilt*.89,1.25,2.56),p.z+dz*reach)
  aim.set(p.x+(.27*c-.26*s)*reach,p.y+1.04+tilt*.53*reach,p.z-(.27*s+.26*c)*reach)
  if(walk.atHome)aim.y+=.18*smoothstep(p.x,10.1,13.6)*reach
  camera.lookAt(aim)
 }
 function mixDoor(b,endpoint,t){
  eye.copy(endpoint.eye).applyQuaternion(b.g.quaternion).add(b.g.position)
  aim.copy(endpoint.aim).applyQuaternion(b.g.quaternion).add(b.g.position)
  q.copy(camera.quaternion)
  camera.position.lerp(eye,t)
  local.copy(camera.position);camera.position.copy(eye);camera.lookAt(aim)
  camera.position.copy(local)
  camera.quaternion.slerp(q,1-t)
 }
 function floor(){
  const p=walk.pos
  if(walk.station?.lake)return p.y-1.47
  if(walk.atHome)return .07
  if(walk.station&&widening(walk.station.d)>0)return -.006
  return p.x>7&&p.x<=10&&Math.abs(p.z-48)<1.6?-.012:-.06
 }
 // Only consider people at this shelter. Hide a figure while its head or
 // umbrella crosses the sight line, without disrupting its boarding motion.
 function clearSight(stop){
  const platform=stop.platform
  const eye=platform.worldToLocal(aim.copy(camera.position))
  const feet=platform.worldToLocal(local.copy(here))
  const vx=eye.x-feet.x,vz=eye.z-feet.z
  const span=vx*vx+vz*vz||1
  function check(person){
   if(!person.visible)return
   const x=person.position.x-feet.x,z=person.position.z-feet.z
   const t=clamp((x*vx+z*vz)/span,0,1)
   const width=rain.visible?1.12:.57+.22*t
   if((x-t*vx)**2+(z-t*vz)**2<width*width)person.visible=false
  }
  for(const {a} of stop.people)check(a)
  check(stop.exiting)
 }
 function street(bus,approach,time,leaving){
  const child=show()
  const root=child.root
  if(root.parent!==scene)scene.add(root)
  here.copy(walk.pos);here.y=floor()
  follow(here,walk.yaw,walk.pitch)
  let facing=bodyYaw,step=stride,weight=amount
  if(approach){
   const t=smoothstep(time,0,1)
   mixDoor(bus,entry,t)
   local.set(2.55,0,-3.39).applyQuaternion(bus.g.quaternion).add(bus.g.position)
   step+=here.distanceTo(local)*t*6.3
   weight=lerp(weight,1,smoothstep(t,0,.12))*(1-smoothstep(t,.8,1))
   here.lerp(local,t)
   facing+=direction(facing,bus.g.rotation.y+Math.PI/2)*t
  }else if(leaving&&simTime-alighted<.84){
   exit.eye.z=exit.aim.z=leaving.model==='mini'?-.8814+.74*1.26:1.26
   mixDoor(leaving,exit,1-smoothstep(simTime-alighted,0,.84))
  }
  root.position.copy(here)
  root.rotation.set(0,facing,0)
  child.pose(simTime,step,weight,0,0,approach||orbit?0:clamp(direction(facing,walk.yaw),-.6,.6))
  if(walk.station)clearSight(walk.station)
  shadow.visible=true;shadow.position.copy(here);shadow.position.y+=.014
 }
 function show(){
  if(!actor)actor=createRiderAvatar()
  actor.root.visible=true
  shadow.visible=false
  return actor
 }
 function hide(){
  shadow.visible=false
  if(actor)actor.root.visible=false
 }
 function reset(){
  lastTime=alighted=-10
  amount=0;orbit=false;bodyYaw=walk.yaw
 }
 return {movement,street,show,hide,reset,
  orbit(){orbit=true},resume(){orbit=false},
  alight(){reset();alighted=simTime},
  get avatar(){return actor?.root}
 }
}
