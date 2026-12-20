'use strict'

// Local coordinates match buildBus: front -Z, rear +Z, boarding side +X.
// Keep lighting independent from the street so faces stay readable at night.
// A single strip mesh spans the gap. Every rib connects the fixed front
// cross-section to the current trailer transform, including changes in slope.
function cabinJoint(shell,rear){
 const pivot=rear.position.z,folds=20
 const geo=new T.BufferGeometry(),indices=[],colors=[]
 const positions=new T.BufferAttribute(new Float32Array((folds+1)*8*3),3)
 positions.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<=folds;i++){
  for(let side=0;side<4;side++){
   const ink=side===0?0x395568:i%2?0x344e61:0x93afbd
   const c=new T.Color(ink)
   colors.push(c.r,c.g,c.b,c.r,c.g,c.b)
   const k=i*8+side*2
   if(i)indices.push(k-8,k-7,k,k,k-7,k+1)
  }
 }
 geo.setAttribute('position',positions)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 const fabric=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 fabric.name='jointBellows'
 fabric.frustumCulled=false
 shell.add(fabric)
 const disc=new T.Group()
 shell.add(disc);disc.position.set(0,.475,pivot)
 part(disc,0,0,0,.94,.045,.94,0x1e3348,cylinder)
 part(disc,0,.024,0,.87,.022,.87,0xffbf39,cylinder)
 part(disc,0,.04,0,.79,.02,.79,0x547384,cylinder)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  part(disc,.72*Math.sin(a),.053,.72*Math.cos(a),.029,.008,.105,0xd5eff5,cube,true).rotation.y=a
 }
 // The two chevrons follow different bodies so a bend is visible from above.
 function pointer(parent,d,color){
  for(const side of [-1,1])
   part(parent,side*.12,0,d*.38,.095,.015,.39,color,cube,true).rotation.y=-side*d*.83
 }
 const arrow=new T.Group()
 disc.add(arrow);arrow.position.y=.064
 const tealArrow=new T.Group();tealArrow.position.y=.064;disc.add(tealArrow)
 pointer(tealArrow,1,0x55eddf);pointer(arrow,-1,0xffcc38)
 joinParts(arrow);joinParts(tealArrow);joinParts(disc)
 const last=new T.Quaternion(0,0,0,0),end=V()
 return ()=>{
  const q=rear.quaternion
  if(last.equals(q))return
  last.copy(q)
  const pitch=rear.rotation.x
  disc.rotation.set(pitch*.5,rear.rotation.y,0,'YXZ')
  arrow.rotation.y=-rear.rotation.y
  for(let i=0;i<=folds;i++){
   const t=i/folds
   const w=i%2?1.11:1.24,top=i%2?2.82:2.98
   for(let j=0;j<4;j++){
    const x=j===0||j===3?-w:w,y=j<2?.45:top
    end.set(x,y,1.08).applyQuaternion(q)
    const xx=x+(end.x-x)*t,yy=y+(end.y-y)*t,zz=pivot-1.03+(end.z+1.03)*t
    positions.setXYZ(8*i+j*2,xx,yy,zz)
    positions.setXYZ(8*i+(j*2+7)%8,xx,yy,zz)
   }
  }
  positions.needsUpdate=true
 }
}

function passengerCabin(config,upper){
 const outdoor=upper&&config.model==='open'
 const short=config.model==='mini'
 const rider=config.rider

 const room=new T.Scene(), shell=new T.Group(), fittings=new T.Group()
 room.add(shell)
 shell.add(fittings)
 const tv=typeof tvPixelBudget==='function'
 const sphere=tv?new T.SphereGeometry(1,10,8):new T.SphereGeometry(1,16,12)
 const ring=tv?new T.TorusGeometry(1,.115,6,16):new T.TorusGeometry(1,.115,8,24)
 const seats=[],straps=[],doors=[]
 const amber=config.mods.rail||0xffb12c, trim=0x23455c, ivory=0xf3eee0
 const rear=config.trailer?new T.Group():null
 let section=fittings
 const articulated=rider&&rear
 const box=(x,y,z,w,h,d,...args)=>{
  if(outdoor&&y>1.45)return {}
  if(articulated&&section===fittings&&z+d/2>3.19){
   if(z-d/2>=3.19)return {rotation:{}}
   const cut=z+d/2-3.19
   z-=cut/2;d-=cut
  }
  return part(section,x,y,z,w,h,d,...args)
 }
 function oval(parent,x,y,z,w,h,d,c){
  return part(parent,x,y,z,w,h,d,c,sphere)
 }
 function cushion(parent,x,y,z,w,h,d,r,c){
  const panel=bodyPanel(parent,y,z,w,h,d,r,c)
  panel.position.x=x
  return panel
 }
 function pole(x,y,z,h,r=.024){
  box(x,y,z,r,h,r,amber,cylinder)
 }
 // Anti-slip floor, boarding strips, skylight and the longitudinal LED channels.
 box(0,.39,0,2.72,.12,8.36,0x395568)
 box(0,3.01,0,2.72,.14,8.36,ivory)
 for(let i=-20;i<=20;i++)box(0,.451,i*.2,2.61,.003,.006,0x304b60)
 for(let i=-2;i<=2;i++){
  box(0,2.927,i*1.52,.56,.035,1.34,0xd2dadb)
  for(let j=-3;j<=3;j++)box(0,2.902,i*1.52+j*.047,.34,.013,.019,trim)
 }
 for(const side of [-1,1]){
  box(side*.432,.455,0,.028,.006,8.24,amber)
  box(side*.72,2.9,0,.25,.08,8.25,trim)
  box(side*.72,2.85,0,.182,.028,8.19,0xfff6da,cube,true)
  box(side*1.18,2.78,0,.37,.31,8.3,0xd7e2e2)
  box(side*1.21,2.604,0,.28,.04,8.28,teal)
  const panels=rider&&!upper&&side>0?[[-1.06,3.28],[3.03,2.22]]:[[side>0?.72:0,side>0?6.84:8.31]]
  for(const [z,depth] of panels){
   box(side*1.293,.93,z,.095,.96,depth,0xc3d6db)
   box(side*1.23,1.42,z,.17,.09,depth,trim)
  }
  for(const z of [-4.08,-2.75,-1.2,.38,1.96,3.54,4.08]){
   box(side*1.285,2.02,z,.105,1.27,.1,trim)
   box(side*1.22,2.02,z,.054,1.27,.055,ivory)
  }
  if(!outdoor)box(side*.47,2.68,articulated?-.45:0,.026,articulated?7.2:8.12,.026,amber,cylinder).rotation.x=Math.PI/2
  const boardingSide=rider&&!upper&&side>0
  for(const z of [boardingSide?-2.52:-2.94,-.2,boardingSide?3.05:2.42,3.92]){
   pole(side*.47,1.58,z,2.28)
   for(const y of [.5,2.66])box(side*.47,y,z,.044,.089,.044,trim,cylinder)
  }
 }
 // Both rows sway independently but share a single draw and one geometry.
 let handles
 if(!outdoor){
  const handle=new T.Group()
  part(handle,0,-.092,0,.04,.22,.022,trim)
  part(handle,0,-.267,0,.094,.095,.1,amber,ring)
  joinParts(handle)
  for(const side of [-1,1])for(let i=0;i<(articulated?6:7);i++){
   const pivot=new T.Object3D()
   pivot.position.set(side*.47,2.68,-1.96+i*.91)
   straps.push(pivot)
  }
  const {geometry,material}=handle.children[0]
  handles=new T.InstancedMesh(geometry,material,straps.length)
  handles.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shell.add(handles)
 }
 for(const z of rear?[-4.12]:[-4.12,4.12]){
  box(0,.95,z,2.63,1,.08,0xbad1d6)
  box(0,2.738,z,2.67,.46,.12,trim)
  box(0,1.42,z,2.65,.08,.12,trim)
  for(const x of [-1.18,1.18])box(x,2,z,.16,1.2,.1,trim)
 }
 if(!upper){
 // Sliding glass doors, ticket reader and driver console.
 for(const s of [-1,1]){
  const door=new T.Group()
  for(const edge of [-1,1])part(door,0,1.58,edge*.31,.059,2.25,.054,trim)
  for(const y of [.62,1.51,2.58])part(door,0,y,0,.055,.105,.65,trim)
  part(door,0,1.25,0,.077,.05,.65,amber)
  joinParts(door);shell.add(door);doors.push(door)
 }
 if(rider){
  for(const door of doors.slice()){
   const leaf=door.clone()
   shell.add(leaf);doors.push(leaf)
  }
  box(1.16,.46,1.26,.28,.025,1.34,amber)
  for(const z of [.58,1.94])box(1.273,1.57,z,.12,2.27,.09,trim)
  sign(shell,'后门下车',1.156,2.75,1.26,1.61,.31,'#af4428','#ffffff').rotation.y=-Math.PI/2
 }
 box(1.16,.46,-3.42,.27,.025,1.38,amber)
 cushion(fittings,-.6,1.2,-3.93,1.48,.52,.49,.1,trim)
 box(-.65,1.61,-3.72,.26,.26,.26,0x1b2735,ring).rotation.x=-.44
 if(rider){
  pole(.45,1.02,-3.64,1.14)
  cushion(fittings,.45,1.55,-3.64,.185,.37,.28,.046,teal)
  box(.547,1.595,-3.64,.015,.168,.207,trim)
  box(.554,1.48,-3.64,.016,.042,.156,amber)
 }else{
 pole(.39,1.51,-3.37,2.12)
 cushion(fittings,.39,1.56,-3.37,.26,.4,.18,.04,teal)
 box(.39,1.61,-3.27,.2,.17,.015,0x8affea,cube,true)
 }
 }else{
  box(1.29,.93,-3.42,.095,.96,1.38,0xc3d6db)
  box(1.23,1.42,-3.42,.17,.09,1.38,trim)
 }
 // Wide individual seats and a three-place rear bench.
 function seat(x,z,priority=false){
  const color=config.mods.seat||(priority?0xf07947:0x188bad)
  box(x,.675,z,.15,.45,.19,trim)
  box(x,.49,z,.47,.065,.4,trim)
  cushion(section,x,.87,z,.702,.165,.68,.075,color)
  cushion(section,x,1.318,z+.285,.699,.97,.154,.074,trim).rotation.x=.1
  cushion(section,x,1.36,z+.19,.62,.82,.125,.058,color).rotation.x=.1
  cushion(section,x,1.69,z+.22,.53,.15,.116,.05,priority?0xffb04e:0x62c7d6)
  for(const offset of [-.19,.19])box(x+offset,1.838,z+.32,.035,.13,.04,amber)
  box(x,1.893,z+.32,.42,.043,.043,amber)
  seats.push({x,z,parent:section===rear?rear:shell})
 }
 if(outdoor)openSeats.forEach(({x,z})=>seat(x,z))
 else for(const z of [-1.31,-.02,1.26,2.48])for(const s of [1,-1]){
  if(rider&&s>0&&z===1.26)continue // A clear aisle across to the rear door.
  seat(.85*s,rider&&s>0&&z===2.48?2.75:z,z< -1)
 }
 if(rear){
  rear.position.copy(config.trailer.position)
  shell.add(rear)
  section=rear
  const centre=rider?3.39:2.52,span=rider?4.62:6.36
  box(0,.39,centre,2.64,.12,span,0x395568)
  box(0,3.01,centre,2.64,.14,span,ivory)
  box(0,.94,5.66,2.64,1,.08,trim)
  box(0,2.77,5.66,2.64,.4,.08,trim)
  for(const s of [-1,1]){
   if(!rider)for(let i=0;i<11;i++)box(s*1.18,1.68,.1*i,.15,2.53,.104,i%2?0x53616b:trim)
   box(s*1.29,.93,3.34,.1,.96,4.72,0xc3d6db)
   box(s*1.21,2.76,3.34,.26,.35,4.72,teal)
   box(s*.72,2.87,3.34,.18,.08,4.72,0xfff6da,cube,true)
   for(const z of [1.1,2.6,4.1,5.6]){
    box(s*1.29,2,z,.12,1.32,.1,trim)
    if(!rider||z>1.2)pole(s*.47,1.68,z,2.5)
   }
  }
  for(const z of [1.93,3.44,4.94])for(const s of [-1,1])seat(s*.85,z)
  joinParts(rear)
  section=fittings
 }else if(!outdoor)for(const x of [-.84,0,.84])seat(x,3.67)
 const display=document.createElement('canvas')
 display.width=768;display.height=128
 const boardTexture=new T.CanvasTexture(display)
 const board=new T.Mesh(new T.PlaneGeometry(2.18,.362),new T.MeshBasicMaterial({map:boardTexture}))
 board.position.set(0,2.72,3.94);board.rotation.y=Math.PI
 shell.add(board)
 const frontBoard=board.clone()
 frontBoard.rotation.y=0
 frontBoard.position.z=-3.94
 shell.add(frontBoard)
 board.visible=!outdoor&&!articulated;frontBoard.visible=!upper
 // Driver and partition viewed from the aisle.
 let jacket,cap,lastDepot=null
 if(!upper){
  cushion(fittings,-.76,.89,-3.16,.65,.15,.64,.061,trim)
  cushion(fittings,-.76,1.28,-2.91,.69,.87,.14,.06,trim)
  oval(fittings,-.76,1.947,-3.19,.278,.297,.254,0xe7a573)
  oval(fittings,-.76,2.04,-3.11,.29,.257,.229,0x433030)
  if(rider){
   box(-.76,.64,-3.13,.28,.46,.32,trim)
   box(-.76,.46,-3.13,.53,.07,.47,trim)
   for(const side of [-1,1]){
    const x=-.76+side*.124
    oval(fittings,x,1.002,-3.36,.135,.104,.279,navy)
    oval(fittings,x,.791,-3.54,.095,.249,.102,navy)
    oval(fittings,x,.536,-3.61,.112,.084,.181,trim)
    oval(fittings,-.76+side*.092,1.938,-3.428,.024,.04,.023,navy)
    oval(fittings,-.76+side*.245,1.889,-3.25,.048,.069,.052,0xe7a573)
   }
  }
  // A cached cabin can move to a different terminal. Tint the two pieces independently.
  jacket=new T.Group();cap=new T.Group()
  oval(jacket,-.76,1.41,-3.17,.266,.419,.19,0xffffff)
  for(const side of [-1,1])oval(jacket,-.76+side*.24,1.57,-3.413,.077,.097,.283,0xffffff)
  oval(cap,-.76,2.211,-3.19,.315,.162,.305,0xffffff)
  oval(cap,-.76,2.174,-3.41,.28,.037,.199,0xe4e4e4)
  joinParts(jacket);joinParts(cap)
  shell.add(jacket,cap)
 }
 let lastText=''
 function updateBoard(text){
  if(lastText===text)return
  lastText=text
  const pen=display.getContext('2d')
  pen.fillStyle='#061f30';pen.fillRect(0,0,768,128)
  pen.fillStyle='#ffcb53';pen.font='bold 68px system-ui';pen.textAlign='center'
  pen.fillText(text,384,89,737);boardTexture.needsUpdate=true
 }
 joinParts(fittings)
 const keyLight=new T.DirectionalLight(0xffecd2,.48)
 keyLight.position.set(-1,4,-3)
 shell.add(keyLight,keyLight.target)
 room.add(new T.HemisphereLight(0xfffaf0,0xbcdfff,.81))

 // Both front seats and the right rear window are reserved for the player.
 const options=rider?[seats[1],seats[0],seats[outdoor?6:5]]:null
 const joint=articulated?cabinJoint(shell,rear):null
 const rearSeats=articulated?[seats[8],seats[7],seats[11]]:null
 const animateRiders=seatedRiders(shell,seats,amber,outdoor,false,articulated?[3,2,4,6,9,12]:rider?outdoor?[3,2,4,7,9]:[3,2,4,6,7]:null)
 function animate(bus,time){
  if(jacket&&lastDepot!==bus.east){
   jacket.children[0].material.color.setHex(bus.east?0xf37122:0x3976a4)
   cap.children[0].material.color.setHex(bus.east?0x913314:navy)
   lastDepot=bus.east
  }
  shell.position.copy(bus.g.position)
  shell.quaternion.copy(bus.g.quaternion)
  shell.scale.set(1,upper?(rider?1:.68):1,short?.74:1)
  shell.position.add(V(0,upper?2.58:0,short?-.8814:0).applyQuaternion(shell.quaternion))
  if(rear)rear.rotation.copy(bus.trailer.rotation)
  if(joint)joint()
  shell.updateMatrixWorld(true)
  const sway=Math.sin(time*2.4)*bus.v*.003
  for(let i=0;i<straps.length;i++){
   const h=straps[i]
   h.rotation.z=sway+.015*Math.sin(i+time*2)
   h.updateMatrix()
   handles.setMatrixAt(i,h.matrix)
  }
  if(handles)handles.instanceMatrix.needsUpdate=true
  animateRiders(bus,time)
  doors.forEach((d,i)=>d.position.set(1.295,0,(i<2?-3.414:1.26)+(i%2?1:-1)*(.319+bus.door*.62)))
  const stop=bus.hold?bus.last:next(bus).target
  updateBoard(bus.route+'  ·  '+(!onRing(bus)?bus.terminal.name:(bus.hold?'到站 ':'下一站 ')+stop.name))
 }
 function update(bus,time,yaw,pitch,aisle){
  animate(bus,time)
  const portrait=camera.aspect<.9
  const z=[portrait?-3.29:-3.1,portrait?-.86:-.33,2.01,4.51][aisle]
  const frame=aisle===3?rear:shell
  const eye=aisle===0?1.999:2.15
  const pos=V(0,eye,z)
  camera.position.copy(frame.localToWorld(pos))
  camera.lookAt(frame.localToWorld(V(Math.sin(yaw),eye+Math.tan(pitch),z+Math.cos(yaw))))
 }
 return {room,update,ride:rider?rideView(shell,options,animate,rear,rearSeats):undefined}
}

// Both the street and cabin use these poses at the two door thresholds.
// The staircase is its own short shot. Only the current floor or the
// stairwell is drawn, even when both passenger decks have been visited.
function riderStairs(){
 const room=new T.Scene(),shell=new T.Group()
 room.add(shell,new T.HemisphereLight(0xfff8e6,0xadceef,.8))
 const sun=new T.DirectionalLight(0xfff0cf,.45)
 sun.position.set(-2,5,3);room.add(sun)
 const tread=.29,rise=.204
 for(let i=0;i<=12;i++){
  const z=(i-6)*tread,y=.46+i*rise
  part(shell,0,y-.135,z,1.38,.22,tread+.01,0x21495d)
  part(shell,0,y-.01,z,1.38,.02,tread,0x6196a1)
  part(shell,0,y,z-.129,1.38,.024,.032,0xffc13e)
  for(const side of [-1,1])if(i%3===0)
   part(shell,side*.64,y+.47,z,.032,.94,.032,0xf4b340,cylinder)
 }
 for(const side of [-1,1]){
  part(shell,side*.65,2.62,0,.068,.068,4.52,0xffb525).rotation.x=-Math.atan(rise/tread)
  part(shell,side*.79,1.57,0,.1,2.1,4.65,0x187782).rotation.x=-Math.atan(rise/tread)
  part(shell,side*1.27,1.65,0,.15,3.2,8.4,0x277689)
  part(shell,side*1.27,3.22,0,.18,.095,8.4,0xffbe36)
  for(const z of [-4,-2,0,2,4])part(shell,side*1.27,3.91,z,.09,1.5,.09,navy)
  part(shell,side*1.27,4.65,0,.1,.08,8.4,navy)
 }
 part(shell,0,2.82,3,2.6,.16,2.5,0x375267)
 part(shell,0,3.42,4.14,2.6,1.06,.11,0x268193)
 part(shell,0,1.21,-4.14,2.6,1.52,.11,0x268193)
 part(shell,0,.37,-3,2.6,.16,2.5,0x375267)
 joinParts(shell)
 const eye=V(),aim=V()
 function draw(bus,t,up,avatar){
  shell.position.copy(bus.g.position);shell.quaternion.copy(bus.g.quaternion)
  shell.updateMatrixWorld(true)
  const n=(up?t:1-t)*12,dir=up?1:-1
  const y=.46+n*rise,z=(n-6)*tread
  if(avatar){
   const root=avatar.root
   if(root.parent!==shell)shell.add(root)
   root.position.set(0,y+.045*Math.sin(n*Math.PI)**2,z)
   root.rotation.set(0,up?Math.PI:0,0)
   avatar.pose(simTime,n*Math.PI,.9,0,0,0)
  }
  eye.set(avatar?.32:0,y+(avatar?(up?1.66:2.74):1.34),z-(avatar?1.87:0)*dir)
  aim.set(0,y+(avatar?1.03:up?1.76:.34),z+(avatar?.25:1.28)*dir)
  camera.position.copy(shell.localToWorld(eye));camera.lookAt(shell.localToWorld(aim))
 }
 return {room,draw}
}

function riderDoorView(exit){
 return exit?{eye:V(1.64,2.14,1.26),aim:V(4.62,1.08,1.26)}
            :{eye:V(4.38,2.14,-3.12),aim:V(1.45,1.08,-3.39)}
}

// Passenger eye positions follow the aisle rather than interpolating through seats.
// All coordinates are local to the bus so pitches, turns and a moving stop match.
function rideView(shell,frontSeats,animate,rear,rearSeats){
 let seats=frontSeats,frame=shell,origin=-2.48
 const markers=new T.Group(),card=new T.Group()
 shell.add(markers,card)
 // During the step up the outside model has been hidden, but a trailing
 // camera can still see the livery and front wheel next to the doorway.
 const skirt=new T.Group(),wheel=new T.Group()
 const panel=part(skirt,1.355,.91,-1.06,.028,1.01,3.27,0xffffff)
 part(wheel,1.245,.49,-2.65,.5,.36,.5,0x141e2b,cylinder).rotation.z=Math.PI/2
 part(wheel,1.44,.49,-2.65,.25,.05,.25,0xbcc5ce,cylinder).rotation.z=Math.PI/2
 part(wheel,1.48,.49,-2.65,.04,.37,.07,metal)
 part(wheel,1.26,.361,-3.39,.19,.17,1.35,navy)
 joinParts(wheel)
 skirt.add(wheel);shell.add(skirt)
 for(const [i,seat] of frontSeats.entries()){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const pen=c.getContext('2d')
  pen.fillStyle='#fff9e3';pen.beginPath();pen.arc(64,64,63,0,2*Math.PI);pen.fill()
  pen.fillStyle='#ffbe37';pen.beginPath();pen.arc(64,64,55,0,2*Math.PI);pen.fill()
  pen.fillStyle='#162d47';pen.font='bold 84px system-ui';pen.textAlign='center';pen.fillText(i+1,64,94)
  const mark=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false}))
  mark.position.set(seat.x*.88,i===2?2.15:1.725,seat.z)
  mark.scale.setScalar(i===2?.55:.21)
  markers.add(mark)
 }
 part(card,0,0,0,.012,.14,.225,0x176ea5)
 part(card,.008,.015,.046,.012,.049,.065,gold)
 part(card,.008,-.032,0,.012,.009,.19,cream)
 part(card,.008,.028,-.049,.012,.012,.058,0x68d6ce)
 // The fingers holding the card and the sleeve move with it.
 part(card,.009,-.072,.073,.05,.042,.058,0xffcc9c,ball)
 part(card,.039,-.103,.071,.063,.044,.049,0xffcc9c,ball)
 part(card,.22,-.31,.061,.068,.554,.065,0xf56d41,cylinder).rotation.z=.72
 joinParts(card)
 const led=part(shell,.558,1.595,-3.64,.01,.135,.179,0x72d7ff,cube,true)
 const eye=V(),target=V()
 const {smoothstep:s,lerp,clamp}=T.MathUtils
 const entrance=riderDoorView(false),exit=riderDoorView(true)
 const chooseEye=V(0,2.37,-3.57),chooseAim=V(0,1.51,-1.23)
 const shoulder=V(),mid=V()
 let child=null
 function follow(avatar,time,choice,yaw,pitch,phase,t,x,z){
  const {root}=avatar
  if(root.parent!==frame)frame.add(root)
  root.visible=true
  const seat=seats[choice],side=Math.sign(seat.x),back=choice===2||frame===rear
  let heading=Math.PI,height=.46,stride=0,amount=0,sit=0,tap=0,turn=0
  eye.copy(chooseEye);target.copy(chooseAim)
  if(phase==='board'){
   // Follow through the opening, then round the reader on its aisle side.
   const step=s(t,.16,.43),round=s(t,.54,.985),lean=s(t,0,.48)
   height=.46*step+.034*Math.sin(step*Math.PI)
   // Step round the reader after the tap, clear of the front handrail.
   x+=.056*s(t,.16,.43)*(1-s(t,.62,.88))
   z+=.35*(s(t,.59,.735)-s(t,.76,1))
   heading=Math.PI/2*(1+s(t,.65,.92))
   tap=s(t,.27,.52)*(1-s(t,.59,.73))
   stride=(2.55-x+z+3.39)*7
   amount=s(t,0,.08)*(1-s(t,.29,.43))+s(t,.61,.73)*(1-s(t,.91,1))
   mid.set(1.5,1.82,-3.965)
   eye.lerpVectors(entrance.eye,mid,lean).lerp(chooseEye,round)
   const corner=s(t,.55,.75)*(1-s(t,.84,1))
   eye.z-=.18*corner
   mid.set(.73,1.54,-3.43)
   target.lerpVectors(entrance.aim,mid,lean).lerp(chooseAim,s(t,.60,.96))
   target.lerp(mid.set(x,1.52,z),corner*.88)
  }else if(phase==='exit'){
   const step=s(t,.32,.57),out=s(t,0,1)
   height=.46*(1-step)+.034*Math.sin(step*Math.PI)
   heading=-Math.PI/2
   stride=(x-.46)*7
   amount=s(t,0,.13)*(1-s(t,.87,1))
   eye.set(-.24,2.29,1.26+(back||rear&&fromRear?1:-1)).lerp(exit.eye,out)
   target.set(1.08,1.46,1.26).lerp(exit.aim,out)
  }else if(phase!=='choose'&&phase!=='floor'){
   // Use the free centre aisle for the shoulder camera, including when
   // looking around. The passenger sits facing forwards with a turned head.
   let seated=1
   if(phase==='sit'){
    const reach=choice===2?.52:.36
    sit=s(t,.73,1)
    heading=-side*Math.PI*(1-.5*s(t,reach*.68,reach+.14)-.5*s(t,.62,.86))
    stride=(z-origin+Math.abs(x))*7
    amount=s(t,0,.08)*(1-s(t,.69,.85))
    seated=s(t,reach+.09,1)
    eye.z+=z-origin
    target.z+=z-origin
    target.x=x
   }else if(phase==='stand'){
    const door=s(t,.61,1)
    sit=1-s(t,0,.25)
    const aisle=back?0:side*Math.PI
    heading=side*Math.PI/2*s(t,.05,.26)+(aisle-side*Math.PI/2)*s(t,.33,.5)
    if(frame!==rear)heading=lerp(heading,back||side<0?-Math.PI/2:1.5*Math.PI,door)
    stride=(Math.abs(seat.x-x)+Math.abs(z-seat.z+.16))*7
    amount=s(t,.13,.29)*(1-s(t,.89,1))
    seated=1-s(t,0,.39)
    if(frame===rear){
     eye.set(0,2.32,Math.min(5.43,z+1.24));target.set(x,1.55,z-.82)
    }else{
     eye.set(0,2.37,z+(back?1.3:-1.3)).lerp(mid.set(-.24,2.29,1.26+(back?1:-1)),door)
     target.set(x,1.56,z+(back?-.85:.85)).lerp(mid.set(1.08,1.46,1.26),door)
    }
   }else{sit=1;heading=0}
   const angle=(frame===rear?Math.PI-side*.12:side*2.32)+yaw
   turn=-Math.sin(angle)*sit
   if(frame===rear)shoulder.set(side*.09,2.28,Math.min(5.43,seat.z+.87))
   else shoulder.set(-side*.19,2.08,seat.z+.06)
   eye.lerp(shoulder,seated)
   // Unwrap from a fixed aisle direction. A moving reference can flip
   // the arc halfway through getting up after a full pan.
   const dx=target.x-eye.x,dz=target.z-eye.z
   const base=phase==='stand'&&back?Math.PI:0,delta=angle-base
   const pan=lerp(Math.atan2(dx,dz),base+Math.atan2(Math.sin(delta),Math.cos(delta)),seated)
   const tilt=lerp(Math.atan2(target.y-eye.y,Math.hypot(dx,dz)),pitch-(frame===rear&&choice!==2?.36:.16),seated)
   target.set(eye.x+Math.sin(pan),eye.y+Math.tan(tilt),eye.z+Math.cos(pan))
  }
  root.position.set(x,height,z)
  root.rotation.set(0,heading,0)
  avatar.pose(time,stride,amount,sit,tap,turn)
  camera.position.copy(frame.localToWorld(eye))
  camera.lookAt(frame.localToWorld(target))
 }
 let fromRear=false
 const crossingPoint=V()
 // Walk along the two local aisle axes. Blend only near the pivot.
 function crossJoint(avatar,time,t,outbound){
  const pivot=rear.position.z
  const travel=s(t,0,1)
  const z=outbound?lerp(-2.48,pivot+.74,travel):lerp(pivot+.74,1.26,travel)
  function aisle(v,x,y,z){
   v.set(x,y,z)
   crossingPoint.set(x,y,z-pivot).applyQuaternion(rear.quaternion).add(rear.position)
   return v.lerp(crossingPoint,s(z,pivot-.45,pivot+.45))
  }
  const dir=outbound?1:-1,door=outbound?0:s(t,.64,1)
  if(avatar){
   const root=avatar.root
   if(root.parent!==shell)shell.add(root)
   aisle(root.position,door*.46,.46+.085*(1-s(Math.abs(z-pivot),.68,1)),z)
   root.rotation.set(0,(outbound?Math.PI:0)+rear.rotation.y*s(z,pivot-.45,pivot+.45)-door*Math.PI/2,0)
   avatar.pose(time,z*6.3,s(t,0,.15)*(1-s(t,.86,1)),0,0,0)
   aisle(eye,0,outbound?2.37:2.32,z-dir*(outbound?1.09:1.24))
   aisle(target,0,outbound?1.51:1.55,z+dir*(outbound?1.25:.82))
   if(door){
    eye.lerp(mid.set(-.24,2.29,2.26),door)
    target.lerp(mid.set(1.08,1.46,1.26),door)
   }
  }else{
   aisle(eye,door*.46,2.01,z)
   aisle(target,door*.46+Math.sin(door*Math.PI/2),1.89,z+dir*Math.cos(door*Math.PI/2))
  }
  camera.position.copy(shell.localToWorld(eye))
  camera.lookAt(shell.localToWorld(target))
 }
 return function ride(bus,time,choice,yaw,pitch,phase,progress,avatar=null,inRear=false,watch=false){
  animate(bus,time)
  const t=clamp(progress,0,1)
  if(phase==='board')fromRear=false
  if(phase==='toFront')fromRear=true
  frame=inRear?rear:shell
  origin=inRear?.74:-2.48
  seats=inRear?rearSeats:frontSeats
  chooseEye.z=origin-1.09;chooseAim.z=origin+1.25
  if(markers.parent!==frame){
   frame.add(markers)
   markers.children.forEach((mark,i)=>{mark.position.z=seats[i].z})
  }
  const seat=seats[choice]||seats[0]
  const endZ=seat.z-.16
  const across=Math.sign(seat.x)*(inRear?Math.PI-.22:Math.PI/2+(choice===2?.45:.31))
  const seatedYaw=across+yaw,seatedPitch=clamp(pitch-(inRear&&choice!==2?.35:.058),-1.22,1.22)
  let x=0,y=2.01,z=origin,angle=0,tilt=-.118
  markers.visible=phase==='choose'
  skirt.visible=!!avatar&&phase==='board'&&t<.75
  if(skirt.visible)panel.material.color.set(fleet[bus.bay].color)
  if(child!==avatar){
   if(child)child.root.visible=false
   child=avatar
   markers.children.forEach((mark,i)=>{
    mark.material.depthTest=!avatar
    mark.scale.setScalar((i===2?.55:.21)*(avatar?1.4:1))
   })
  }
  if(phase==='toRear'||phase==='toFront'){
   card.visible=led.visible=false
   return crossJoint(avatar,time,t,phase==='toRear')
  }
  card.visible=!avatar&&phase==='board'&&t>.25&&t<.73
  led.visible=phase==='board'
  led.material.color.setHex(phase==='board'&&t>=.53?0x30ff7f:0x72d7ff)
  if(phase==='board'){
   const step=s(t,.16,.43),turn=s(t,.62,.98)
   const read=s(t,.13,.43)*(1-turn)
   x=2.55-1.57*s(t,0,.425)-.98*s(t,.62,.88)
   y=1.44+.57*step+.043*Math.sin(step*Math.PI)
   z=-3.39+.91*s(t,.76,1)
   angle=-(1-turn)*Math.PI/2-read*.47
   tilt-=read*.59
   const tap=s(t,.25,.52)*(1-s(t,.59,.73))
   card.position.set(.875-.271*tap,1.21+.322*tap,-3.42-.218*tap)
   card.rotation.set(.07,-.29*(1-tap),.13-.12*tap)
  }else if(phase==='sit'){
   const reach=choice===2?.52:.36
   const walk=s(t,0,reach),side=s(t,reach,.83),lower=s(t,.73,1)
   z=lerp(origin,endZ-.36,walk)+.36*lower
   x=seat.x*side
   angle=across*s(t,reach*.8,.94)+yaw*lower
   y+=.025*Math.sin(walk*Math.PI*(choice===2?8:2))-.17*lower
   tilt=lerp(tilt,seatedPitch,lower)-.12*Math.sin(side*Math.PI)
  }else if(phase==='ride'){
   x=seat.x;y=1.84;z=endZ
   angle=seatedYaw;tilt=seatedPitch
  }else if(phase==='stand'){
   const rise=s(t,0,.25),side=s(t,.17,.45),walk=s(t,.4,.87)
   x=seat.x*(1-side)+(inRear?0:.46*s(t,.84,1))
   z=lerp(endZ-.36*rise,inRear?origin:1.26,walk)
   y+=.025*Math.sin(walk*Math.PI*6)-.17*(1-rise)
   const turn=inRear||choice===2?Math.PI:0
   const delta=seatedYaw-turn
   angle=lerp(turn,inRear?Math.PI:Math.PI/2,s(t,.61,1))+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-s(t,0,.53))
   tilt=lerp(seatedPitch,tilt,side)
  }else if(phase==='exit'){
   x=.46+3.06*s(t,0,1);z=1.26
   const step=s(t,.32,.57)
   y-=.57*step
   tilt=lerp(tilt,0,s(t,.44,1))-.105*Math.sin(step*Math.PI)
   angle=Math.PI/2
  }
  if(avatar)follow(avatar,time,choice,yaw,pitch,phase,t,x,z)
  else{
   camera.position.copy(frame.localToWorld(eye.set(x,y,z)))
   camera.lookAt(frame.localToWorld(target.set(x+Math.sin(angle),y+Math.tan(tilt),z+Math.cos(angle))))
  }
  if(watch&&rear){
   camera.position.copy(rear.localToWorld(eye.set(0,2.62,2.41)))
   camera.lookAt(rear.localToWorld(target.set(0,.85,-.58)))
  }
 }
}

function openDeck(model){
 const deck=new T.Group()
 deck.position.y=3
 deck.scale.y=.84
 model.g.add(deck)
 return seatedRiders(deck,openSeats,model.mods.rail||0xffb12c,true,true)
}

function seatedRiders(shell,seats,amber,open,exterior=false,occupied=null){
 const tv=typeof tvPixelBudget==='function'
 const sphere=exterior?new T.SphereGeometry(1,9,7):tv?new T.SphereGeometry(1,10,8):new T.SphereGeometry(1,16,12)
 const ring=tv?new T.TorusGeometry(1,.115,6,16):new T.TorusGeometry(1,.115,8,24)
 const trim=0x23455c,ivory=0xf3eee0
 const oval=(parent,x,y,z,w,h,d,c)=>part(parent,x,y,z,w,h,d,c,sphere)
 // Seated riders have articulated heads, bent legs and distinct accessories.
 const riders=[]
 const outfits=[0x287b9c,0xeab036,0xbc4961,0x48a590,0x845ba0,0xc35d31,0x3682bc,0xd19744]
 function rider(index,seatIndex){
  const body=new T.Group(),head=new T.Group()
  const {x,z}=seats[seatIndex],side=Math.sign(x)
  body.position.set(x,.96,z-.064)
  const parent=seats[seatIndex].parent||shell
  parent.add(body);body.add(head)
  const child=index===1
  const animal=[0,-1,1,-1,2,-1,3,-1][index],style=animalStyles[animal]
  const coat=style?.coat??outfits[index],skin=style?.fur??[0xffc092,0xffca94,0xc88864,0xf8af83][index%4]
  const hair=[0x342331,0x532e23,0x322334,0xb7b3af,0x8c4931][index%5]
  const blob=(...args)=>oval(body,...args)
  const face=(...args)=>oval(head,...args)
  body.scale.setScalar(child?.81:.97)
  head.position.set(0,.865,-.047)
  blob(0,.339,0,.276,.41,.212,coat)
  blob(0,.616,-.01,.21,.078,.212,index%2?ivory:amber)
  if(!style)for(let j=0;j<3;j++)blob(0,.49-j*.109,-.199,.019,.019,.019,cream)
  for(const s of [-1,1]){
   blob(s*.131,.076,-.214,.125,.128,.325,navy)
   blob(s*.131,-.139,-.442,.094,.254,.093,navy)
   blob(s*.131,-.37,-.484,.113,.095,.174,0x173047)
   blob(s*.131,-.424,-.49,.12,.037,.18,cream)
   blob(s*.242,.398,-.064,.088,.236,.109,coat).rotation.x=.35
   blob(s*.19,.253,-.231,.089,.093,.184,coat)
   blob(s*.143,.247,-.361,.084,.079,.079,skin)
  }
  const eyes=[]
  if(animal>=0){
   animalHead(head,animal)
   animalOutfit(body,animal,true)
   body.scale.setScalar(.87)
  }else{
  face(0,0,0,.282,.294,.262,skin)
  face(0,.136,.044,.293,.242,.277,hair)
  for(const s of [-1,1]){
   face(.265*s,-.014,0,.056,.066,.051,skin)
   eyes.push(face(.104*s,-.001,-.246,.026,.043,.021,0x241f29))
   eyes.push(face(.104*s+.007,.014,-.265,.009,.01,.006,0xffffff))
   face(.16*s,-.068,-.21,.048,.023,.017,0xe98574)
   face(.11*s,.073,-.234,.052,.011,.016,hair)
   face(.215*s,.15,-.128,.078,.139,.104,hair)
   if(index===0||index===3)part(head,.104*s,0,-.278,.087,.081,.077,navy,ring)
  }
  if(index===0||index===3)part(head,0,0,-.28,.044,.013,.014,navy)
  const smile=new T.TorusGeometry(.054,.009,6,16,Math.PI*.72)
  part(head,0,-.058,-.253,1,1,1,0x9c483c,smile).rotation.z=Math.PI*1.14
  face(-.066,.209,-.177,.188,.095,.086,hair).rotation.z=-.24
  if(child){
   face(0,.26,0,.314,.181,.296,0xe75039)
   face(0,.214,-.218,.297,.034,.196,0xfa7354)
   face(0,.443,0,.043,.032,.043,amber)
   blob(0,.34,-.358,.14,.164,.12,0x9f572c)
   blob(0,.508,-.382,.167,.141,.126,0xc18346)
   for(const s of [-1,1]){
    blob(.129*s,.61,-.37,.056,.057,.049,0xbf773c)
    blob(.059*s,.525,-.5,.017,.021,.013,navy)
   }
   blob(0,.464,-.5,.064,.044,.033,cream)
   blob(0,.478,-.533,.021,.016,.014,navy)
  }else if(index===0||index===4){
   part(head,0,.107,0,.299,.293,.32,trim,new T.TorusGeometry(1,.092,8,28,Math.PI))
   for(const s of [-1,1]){
    face(.3*s,.005,0,.064,.136,.123,trim)
    face(.346*s,.005,0,.03,.097,.09,0x43c6c4)
   }
  }else if(index===2||index===5){
   face(0,.355,.087,.145,.122,.15,hair)
   for(const s of [-1,1]){
    part(body,.112*s,.357,-.385,.213,.233,.027,teal).rotation.y=.29*s
    part(body,.112*s,.363,-.356,.198,.21,.034,ivory).rotation.y=.29*s
   }
  }
  }
  joinParts(head,exterior?[]:eyes);joinParts(body)
  riders.push({body,head,side,index,eyes:exterior?[]:eyes})
 }
 const layout=occupied||(open?[4,7,1,2,9,6,5,0]:[0,1,3,4,6,7,8,10])
 layout.forEach((seat,i)=>rider(i,seat))
 return (bus,time)=>{
  const sway=Math.sin(time*2.4)*bus.v*.003
  for(const {body,head,side,index,eyes} of riders){
   body.visible=!bus.empty&&(!open||index<bus.deckCount)
   if(!body.visible)continue
   const blink=(time+index*1.61)%(3.7+index*.19)<.115
   eyes.forEach((eye,i)=>{
    eye.visible=!(blink&&i%2)
    eye.scale.y=blink?.006:i%2?.01:.043
   })
   body.rotation.z=sway*.55
   head.rotation.y=side*(bus.hold?.49:.16)+Math.sin(time*.7+index*2)*.17
   head.rotation.x=(index===2||index===5?-.24:0)+.036*Math.sin(time*1.6+index)
  }
 }
}
