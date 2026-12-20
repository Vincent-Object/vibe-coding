'use strict'

// Distances use the same centreline as the buses. Each city sidewalk is a
// closed path, the garden is a spur and the seven scenic platforms are local.
function createRiderWalk(){
 const {clamp,smoothstep}=T.MathUtils
 const eye=1.44,porch=8.62,corner=44.05,join=5.78
 const walk={pos:V(),yaw:0,pitch:0,d:0,side:1,station:null,atHome:false,
  update,navigate,walkToDoor,alight,reset,spawn}
 const pos=walk.pos
 let garden,scenic,lane,offset
 const shortest=delta=>wrap(delta+length/2)-length/2
 const heading=(x,z)=>Math.atan2(-x,-z)
 function turn(yaw,dt){
  const diff=yaw-walk.yaw
  walk.yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-7*dt))
 }
 function gardenPoint(x,z){
  garden=true;scenic=null
  pos.set(x,eye,z)
  walk.side=1;walk.d=join
  walk.atHome=x>=10
  // The stop board opens only in front of the shelter, beyond the glass.
  walk.station=x<5.8?stops[0]:null
 }
 function reset(){
  gardenPoint(14,48)
  walk.yaw=Math.PI/2;walk.pitch=0
 }
 function frame(d,l){
  if(!scenic)return pose(d,walk.side*(l+widening(wrap(d))))
  if(scenic.shore)return lake.shore.point(lake.shore.progress(lake.shore.miles(scenic.d)+d),l)
  return lake.at(scenic.d+d,l)
 }
 function pavement(d,l){
  garden=false;walk.atHome=false
  if(scenic){
   offset=clamp(d,-4.6,4.6)
   walk.d=scenic.shore?lake.shore.progress(lake.shore.miles(scenic.d)+offset):scenic.d+offset
   walk.station=scenic
  }else{
   offset=walk.d=wrap(d)
   const list=walk.side===1?stops:reverseStops
   walk.station=list.find(s=>gapAt(s.d,walk.d)<=7.8)||null
  }
  // Pass in front of the benches and the extra supports on scenic roofs.
  let outer=5.99
  if(walk.station){
   const gap=scenic?Math.abs(offset):gapAt(walk.station.d,walk.d)
   outer=5.78+.21*smoothstep(gap,3.3,4.5)
   if(scenic)outer=5.78-.74*smoothstep(gap,1.35,2.45)
  }
  if(!scenic){
   const lamp=wrap(Math.round(offset/lampSpacing)*lampSpacing)
   if(!lampByStop(lamp,walk.side))outer-=.85*(1-smoothstep(gapAt(offset,lamp),.5,1.7))
  }
  lane=clamp(l,scenic?4.91:4.86,outer)
  pos.copy(frame(offset,lane).p);pos.y+=eye
 }
 function spawn(s){
  scenic=s.lake?s:null
  walk.side=s.reverse?-1:1
  pavement((scenic?0:s.d)-walk.side*.78,5.72)
  walk.yaw=frame(offset,lane).yaw+(s.reverse?Math.PI:0)+.58
  walk.pitch=0
 }
 function alight(bus){
  const s=bus.last
  scenic=s.lake?s:null;walk.side=s.reverse?-1:1
  // Use the moving door's actual position on bends. The next step stays
  // on the same side of the road, even near the start of the city loop.
  bus.g.updateMatrixWorld(true)
  const rearZ=bus.model==='mini'?-.8814+.74*1.26:1.26
  const door=bus.g.localToWorld(V(3.52,eye,rearZ))
  let d=(scenic?0:s.d)-walk.side*rearZ
  for(let i=0;i<3;i++){
   const a=frame(d,5.8),u=door.clone().sub(a.p)
   d-=Math.sin(a.yaw)*u.x+Math.cos(a.yaw)*u.z
  }
  const f=frame(d,5.8)
  pavement(d,5.8+walk.side*((door.x-f.p.x)*Math.cos(f.yaw)-(door.z-f.p.z)*Math.sin(f.yaw)))
  pos.copy(door)
  walk.yaw=bus.g.rotation.y-Math.PI/2;walk.pitch=0
 }
 function gardenStep(dx,dz){
  let x=pos.x+dx,z=pos.z+dz
  // The garden path turns at the north end of the shelter. A child who
  // keeps walking straight out of the house slides around its glass wall.
  if(Math.abs(dz)<Math.abs(dx)*.45){
   if(x<porch&&z>corner+.35&&dx<0){
    z=Math.max(corner,pos.z+dx);x=Math.min(pos.x,porch)
   }else if(x>porch&&z<47.8&&dx>0&&pos.x<=9.12){
    z=Math.min(48,pos.z+dx);x=Math.max(pos.x,porch)
   }
  }
  if(x>9.12&&pos.x<=9.12&&Math.abs(pos.z-48)>1.03)x=9.12
  if(x>9.12){
   gardenPoint(Math.min(x,15.9),clamp(z,46.99,49.01))
  }else if(x>=8.15||pos.x>=8.15&&pos.z>corner+.55){
   gardenPoint(Math.max(x,8.15),clamp(z,corner-.5,49.01))
  }else if(x>5.38){
   gardenPoint(x,clamp(z,corner-.5,corner+.55))
  }else pavement(join,5.83)
 }
 function update(dt,keys){
  if(!dt)return
  walk.yaw+=dt*2*(Number(keys.has('a'))-Number(keys.has('d')))
  const forward=Number(keys.has('w'))-Number(keys.has('s'))
  const strafe=Number(keys.has('e'))-Number(keys.has('q'))
  if(!forward&&!strafe)return
  const speed=dt*(garden||scenic?3:4)/Math.hypot(forward,strafe)
  const c=Math.cos(walk.yaw),s=Math.sin(walk.yaw)
  const dx=(strafe*c-forward*s)*speed,dz=(-strafe*s-forward*c)*speed
  if(garden){gardenStep(dx,dz);return}
  if(!scenic&&walk.side===1&&dx>speed*.1&&Math.abs(pos.z-corner)<.65&&pos.x<7&&pos.x+dx>5.37){
   gardenPoint(pos.x+dx,pos.z);return
  }
  const a=frame(offset,lane).yaw
  const along=-Math.sin(a)*dx-Math.cos(a)*dz
  const across=(Math.cos(a)*dx-Math.sin(a)*dz)*walk.side
  const stride=offset+along
  pavement(stride,lane+across)
  // Follow curved pavement with a held forward key, without rotating
  // the camera while the child is looking sideways or strafing.
  if(forward&&!strafe&&Math.abs(along)>speed*.52){
   const delta=frame(offset,lane).yaw-a
   walk.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))
  }
 }
 function gardenGuide(out,dt){
  let x=porch,z=corner
  if(out){
   if(pos.x>9.12)z=48
   else if(pos.z<=corner+.02)x=5.27
  }else{
   if(pos.x<8.15)z=corner
   else if(pos.x<=9.12&&pos.z<47.98)z=48
   else{x=14;z=48}
  }
  const dx=x-pos.x,dz=z-pos.z,dist=Math.hypot(dx,dz)
  if(dist<.01){
   if(!out)walk.yaw=Math.PI/2
   return !out
  }
  turn(!out&&pos.x>11?Math.PI/2:heading(dx,dz),dt)
  const f=Math.min(dt*3.5/dist,1)
  gardenPoint(pos.x+dx*f,pos.z+dz*f)
  if(out&&pos.x<5.3)pavement(join,5.83)
  return false
 }
 function guide(s,dt,door){
  if(!dt)return false
  if(scenic&&s!==scenic||!scenic&&s?.lake||walk.side!==(s?.reverse?-1:1))return false
  walk.pitch*=Math.exp(-6*dt)
  if(garden)return gardenGuide(!!s,dt)
  const target=s?(scenic?0:s.d)+walk.side*(door?3.39:-.78):join
  const delta=scenic?target-offset:shortest(target-offset)
  const speed=dt*(3.2+5.8*smoothstep(Math.abs(delta),5,20))
  const l=door?(scenic?5.04:5.27):5.72
  pavement(offset+clamp(delta,-speed,speed),lane+clamp(l-lane,-dt*2,dt*2))
  const facing=frame(offset,lane).yaw
  const arrival=facing+(s?.reverse?Math.PI:0)+(door?Math.PI/2:.58)
  if(Math.abs(delta)>speed||Math.abs(lane-l)>.01){
   turn(s&&Math.abs(delta)<1.5?arrival:facing+(delta<0?Math.PI:0),dt)
   return false
  }
  if(!s){gardenPoint(pos.x,corner);return false}
  walk.yaw=arrival
  return true
 }
 function navigate(s,dt){return guide(s,dt,false)}
 function walkToDoor(bus,dt){return guide(bus.last,dt,true)}
 reset()
 return walk
}
