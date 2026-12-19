'use strict'

// Local coordinates match buildBus: front -Z, rear +Z, boarding side +X.
// Keep lighting independent from the street so faces stay readable at night.
function passengerCabin(config,upper){
 const outdoor=upper&&config.model==='open'
 const short=config.model==='mini'

 const room=new T.Scene(), shell=new T.Group(), fittings=new T.Group()
 room.add(shell)
 shell.add(fittings)
 const sphere=new T.SphereGeometry(1,16,12)
 const ring=new T.TorusGeometry(1,.115,8,24)
 const seats=[],straps=[],doors=[]
 const amber=config.mods.rail||0xffb12c, trim=0x23455c, ivory=0xf3eee0
 const box=(...args)=>outdoor&&args[1]>1.45?{}:part(fittings,...args)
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
  box(side*1.293,.93,side>0?.72:0,.095,.96,side>0?6.84:8.31,0xc3d6db)
  box(side*1.23,1.42,side>0?.72:0,.17,.09,side>0?6.84:8.31,trim)
  for(const z of [-4.08,-2.75,-1.2,.38,1.96,3.54,4.08]){
   box(side*1.285,2.02,z,.105,1.27,.1,trim)
   box(side*1.22,2.02,z,.054,1.27,.055,ivory)
  }
  if(!outdoor)box(side*.47,2.68,0,.026,8.12,.026,amber,cylinder).rotation.x=Math.PI/2
  for(const z of [-2.94,-.2,2.42,3.92]){
   pole(side*.47,1.58,z,2.28)
   for(const y of [.5,2.66])box(side*.47,y,z,.044,.089,.044,trim,cylinder)
  }
  if(!outdoor)for(let i=0;i<7;i++){
   const handle=new T.Group()
   handle.position.set(side*.47,2.68,-1.96+i*.91)
   part(handle,0,-.092,0,.04,.22,.022,trim)
   part(handle,0,-.267,0,.094,.095,.1,amber,ring)
   joinParts(handle)
   shell.add(handle);straps.push(handle)
  }
 }
 for(const z of [-4.12,4.12]){
  box(0,.95,z,2.63,1,.08,0xbad1d6)
  box(0,2.738,z,2.67,.46,.12,trim)
  box(0,1.42,z,2.65,.08,.12,trim)
  for(const x of [-1.18,1.18])box(x,2,z,.16,1.2,.1,trim)
 }
 if(!upper){
 // Sliding glass front door, ticket reader and driver console.
 for(const s of [-1,1]){
  const door=new T.Group()
  for(const edge of [-1,1])part(door,0,1.58,edge*.31,.059,2.25,.054,trim)
  for(const y of [.62,1.51,2.58])part(door,0,y,0,.055,.105,.65,trim)
  part(door,0,1.25,0,.077,.05,.65,amber)
  joinParts(door);shell.add(door);doors.push(door)
 }
 box(1.16,.46,-3.42,.27,.025,1.38,amber)
 cushion(fittings,-.6,1.2,-3.93,1.48,.52,.49,.1,trim)
 box(-.65,1.61,-3.72,.26,.26,.26,0x1b2735,ring).rotation.x=-.44
 pole(.39,1.51,-3.37,2.12)
 cushion(fittings,.39,1.56,-3.37,.26,.4,.18,.04,teal)
 box(.39,1.61,-3.27,.2,.17,.015,0x8affea,cube,true)
 }else{
  box(1.29,.93,-3.42,.095,.96,1.38,0xc3d6db)
  box(1.23,1.42,-3.42,.17,.09,1.38,trim)
 }
 // Wide individual seats and a three-place rear bench.
 function seat(x,z,priority=false){
  const color=config.mods.seat||(priority?0xf07947:0x188bad)
  box(x,.675,z,.15,.45,.19,trim)
  box(x,.49,z,.47,.065,.4,trim)
  cushion(fittings,x,.87,z,.702,.165,.68,.075,color)
  cushion(fittings,x,1.318,z+.285,.699,.97,.154,.074,trim).rotation.x=.1
  cushion(fittings,x,1.36,z+.19,.62,.82,.125,.058,color).rotation.x=.1
  cushion(fittings,x,1.69,z+.22,.53,.15,.116,.05,priority?0xffb04e:0x62c7d6)
  for(const offset of [-.19,.19])box(x+offset,1.838,z+.32,.035,.13,.04,amber)
  box(x,1.893,z+.32,.42,.043,.043,amber)
  seats.push({x,z})
 }
 if(outdoor)openSeats.forEach(({x,z})=>seat(x,z))
 else for(const z of [-1.31,-.02,1.26,2.48])for(const s of [1,-1])seat(.85*s,z,z< -1)
 if(!outdoor)for(const x of [-.84,0,.84])seat(x,3.67)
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
 board.visible=!outdoor;frontBoard.visible=!upper
 // Driver and partition viewed from the aisle.
 if(!upper){
  cushion(fittings,-.76,.89,-3.16,.65,.15,.64,.061,trim)
  cushion(fittings,-.76,1.28,-2.91,.69,.87,.14,.06,trim)
  oval(fittings,-.76,1.41,-3.17,.266,.419,.19,0x216697)
  oval(fittings,-.76,1.947,-3.19,.278,.297,.254,0xe7a573)
  oval(fittings,-.76,2.04,-3.11,.29,.257,.229,0x433030)
  oval(fittings,-.76,2.211,-3.19,.315,.162,.305,navy)
  oval(fittings,-.76,2.174,-3.41,.28,.037,.199,0x1d4168)
  for(const side of [-1,1])oval(fittings,-.76+side*.24,1.57,-3.413,.077,.097,.283,0x216697)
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

 const animateRiders=seatedRiders(shell,seats,amber,outdoor)
 function update(bus,time,yaw,pitch,aisle){
  shell.position.copy(bus.g.position)
  shell.quaternion.copy(bus.g.quaternion)
  shell.scale.set(1,upper?.68:1,short?.74:1)
  shell.position.add(V(0,upper?2.58:0,short?-.8814:0).applyQuaternion(shell.quaternion))
  shell.updateMatrixWorld(true)
  const sway=Math.sin(time*2.4)*bus.v*.003
  for(const [i,h] of straps.entries())h.rotation.z=sway+.015*Math.sin(i+time*2)
  animateRiders(bus,time)
  doors.forEach((d,i)=>d.position.set(1.295,0,-3.414+(i?1:-1)*(.319+bus.door*.62)))
  const stop=bus.hold?bus.last:next(bus).target
  updateBoard(bus.route+'  ·  '+(!onRing(bus)?'云湾公交总站':(bus.hold?'到站 ':'下一站 ')+stop.name))
  const portrait=camera.aspect<.9
  const z=[portrait?-3.29:-3.1,portrait?-.86:-.33,2.01][aisle]
  const eye=aisle===0?1.999:2.15
  const pos=V(0,eye,z)
  camera.position.copy(shell.localToWorld(pos))
  camera.lookAt(shell.localToWorld(V(Math.sin(yaw),eye+Math.tan(pitch),z+Math.cos(yaw))))
 }
 return {room,update}
}

function openDeck(model){
 const deck=new T.Group()
 deck.position.y=3
 deck.scale.y=.84
 model.g.add(deck)
 return seatedRiders(deck,openSeats,model.mods.rail||0xffb12c,true,true)
}

function seatedRiders(shell,seats,amber,open,exterior=false){
 const sphere=new T.SphereGeometry(1,exterior?9:16,exterior?7:12)
 const ring=new T.TorusGeometry(1,.115,8,24)
 const trim=0x23455c,ivory=0xf3eee0
 const oval=(parent,x,y,z,w,h,d,c)=>part(parent,x,y,z,w,h,d,c,sphere)
 // Seated riders have articulated heads, bent legs and distinct accessories.
 const riders=[]
 const outfits=[0x287b9c,0xeab036,0xbc4961,0x48a590,0x845ba0,0xc35d31,0x3682bc,0xd19744]
 function rider(index,seatIndex){
  const body=new T.Group(),head=new T.Group()
  const {x,z}=seats[seatIndex],side=Math.sign(x)
  body.position.set(x,.96,z-.064)
  shell.add(body);body.add(head)
  const child=index===1
  const coat=outfits[index],skin=[0xffc092,0xffca94,0xc88864,0xf8af83][index%4]
  const hair=[0x342331,0x532e23,0x322334,0xb7b3af,0x8c4931][index%5]
  const blob=(...args)=>oval(body,...args)
  const face=(...args)=>oval(head,...args)
  body.scale.setScalar(child?.81:.97)
  head.position.set(0,.865,-.047)
  blob(0,.339,0,.276,.41,.212,coat)
  blob(0,.616,-.01,.21,.078,.212,index%2?ivory:amber)
  for(let j=0;j<3;j++)blob(0,.49-j*.109,-.199,.019,.019,.019,cream)
  for(const s of [-1,1]){
   blob(s*.131,.076,-.214,.125,.128,.325,navy)
   blob(s*.131,-.139,-.442,.094,.254,.093,navy)
   blob(s*.131,-.37,-.484,.113,.095,.174,0x173047)
   blob(s*.131,-.424,-.49,.12,.037,.18,cream)
   blob(s*.242,.398,-.064,.088,.236,.109,coat).rotation.x=.35
   blob(s*.19,.253,-.231,.089,.093,.184,coat)
   blob(s*.143,.247,-.361,.084,.079,.079,skin)
  }
  face(0,0,0,.282,.294,.262,skin)
  face(0,.136,.044,.293,.242,.277,hair)
  const eyes=[]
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
  joinParts(head,exterior?[]:eyes);joinParts(body)
  riders.push({body,head,side,index,eyes:exterior?[]:eyes})
 }
 ;(open?[4,7,1,2,9,6,5,0]:[0,1,3,4,6,7,8,10]).forEach((seat,i)=>rider(i,seat))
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
