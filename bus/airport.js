'use strict'
// The airport fills the flat strip between the north boulevard and the lake hills.
// Use the city's instanced batches for the terminal and approach lights.
function buildAirfield(){
 const white=0xfff8e9,glass=0x36758c,skyglass=0x66b6c1,blue=0x17446c,amber=0xffac3c
 const light=(x,y,z,w,h,d,c)=>put(x,y,z,w,h,d,c,cube,glow)
 const stripe=(x,z,w,d,c=white)=>put(x,.011,z,w,.018,d,c)
 // Apron and the east-west runway. Keep both thresholds clear of the taxiway.
 put(244,-.148,-123,158,.27,15,0x475566)
 put(244,-.17,-101,149,.28,23,0x8c9ca3)
 for(const x of [181,307]){
  put(x,-.113,-114,8,.21,4,0x637183)
  stripe(x,-109,.17,14,gold)
 }
 stripe(244,-102,126,.16,gold)
 for(const side of [-1,1]){
  stripe(244,-123+side*6.8,156,.13)
  for(let i=0;i<=26;i++)light(166+6*i,.11,-123+side*7.16,.32,.16,.3,i<3||i>23?0xff6443:0xffed9c)
  for(let j=-4;j<=4;j++)stripe(244+side*73,-123+j*1.32,6,.58)
  for(const k of [-1,1])stripe(244+side*52,-123+3.6*k,7,.81)
 }
 for(let x=184;x<=304;x+=10)stripe(x,-123,4.6,.25)
 for(let i=0;i<5;i++)stripe(182+i*8,-97,.17,10,gold)
 for(let i=0;i<4;i++)stripe(267+i*9,-97,.17,10,gold)
 // Windsock and low perimeter rails leave the approach visible from the bus.
 put(176,2.8,-92,.083,5.7,.083,metal,cylinder)
 for(let i=0;i<6;i++){
  const r=.43-i*.059
  put(176.29+i*.56,5.62-i*.1,-92,r,.62,r,i%2?white:0xff591a,cylinder,solid,0,1.39)
 }
 for(let j=0;j<=10;j++)put(169+j*4.2,.73,-88,.11,1.57,.11,blue)
 for(const y of [.36,1.36])put(190,y,-88,42,.088,.11,white)
 // Baggage tractor and two linked carts.
 put(206,.69,-91,3.27,.88,1.58,amber)
 put(205.76,1.4,-91,1.47,1.51,1.48,white)
 put(205.76,1.64,-91,1.49,.76,1.5,blue)
 light(205.76,2.24,-91,.36,.21,.35,amber)
 for(let i=0;i<2;i++){
  const tx=202.65-3.35*i
  put(tx,.48,-91,2.64,.39,1.6,blue)
  put(tx+1.64,.44,-91,.83,.12,.12,metal)
  for(const k of [-1,0,1])put(tx+.77*k,.99,-91,.68,.62+(i?0:.17),1.38,[amber,teal,white][k+1])
 }
 for(let i=0;i<3;i++)for(const s of [-1,1])put(206-3.35*i+s*.91,.34,-91,.36,1.74,.36,navy,cylinder,solid,0,0,Math.PI/2)

 // Glazed departures hall, curved wing roof and street-side drop-off shelter.
 const x=231
 put(x,-.12,-86.7,40,.21,17,0xe3cfb2)
 put(x,3.26,-90,31,6.55,12,glass)
 for(const s of [-1,1]){
  put(x+s*11.4,3.27,-90,9,6.55,11.95,skyglass)
  put(x+s*11.4,3.45,-83.91,9,.45,.18,white)
  put(x+s*11.4,1.65,-83.91,9,2.75,.16,blue)
  for(const k of [0,1,2,3,4])put(x+s*(7+2.25*k),3.35,-83.79,.18,6.7,.3,white)
  for(let k=0;k<4;k++)put(x+s*(8.1+2.25*k),5,-83.83,1.97,2.6,.12,glass)
  put(x+s*11.5,2.9,-83.77,8.7,.1,.18,amber)
  put(x+s*11.5,2,-82.94,.45,4.3,.44,white,cube,solid,0,s*.59)
  put(x+s*13.65,2,-82.94,.45,4.3,.44,white,cube,solid,0,-s*.59)
  for(let i=0;i<6;i++){
   const t=(i+.5)/6,h=7.09+1.5*t*t,tilt=s*Math.atan(.16*t)
   put(x+s*t*18,h,-89,3.2,.56,16.6,white,cube,solid,0,tilt)
   put(x+s*t*18,h-.11,-80.61,3.16,.3,.18,blue,cube,solid,0,tilt)
   put(x+s*t*18,h+.19,-89,3.2,.42,14,skyglass,cube,solid,0,tilt)
  }
  // Gate and articulated passenger bridge on the airfield side.
  put(x+s*10,2.3,-98,2.3,2.1,6,white)
  put(x+s*10,2.47,-98,2.36,.78,5.9,blue)
  put(x+s*11,2.21,-100,4.4,2.05,2.36,white,cube,solid,s*.34)
  put(x+s*11,.8,-100,.33,1.6,.33,metal,cylinder)
 }
 put(x,1.7,-83.91,13.9,3.4,.22,blue)
 for(let j=-2;j<=2;j++){
  put(x+j*2.56,1.53,-83.75,2.3,3.04,.1,skyglass)
  put(x+j*2.56,1.53,-83.64,.09,3.04,.1,white)
  put(x+j*2.56,1.21,-83.64,2.29,.14,.12,amber)
 }
 put(x,3.65,-82,16,.34,5.2,blue)
 light(x,3.65,-79.34,16,.16,.15,amber)
 for(const s of [-1,1])put(x+s*6.7,1.8,-80,.18,3.6,.18,white,cylinder)
 for(let i=-3;i<=3;i++)put(x+i*2,3.48,-82,.2,.12,5,white)
 put(x,5.39,-83.27,13.74,2.69,.35,blue)
 sign(scene,'云湾机场',x+1.33,5.42,-83.055,9.85,2.54,'#17446c','#fff8e9')
 // A swept-wing airliner pictogram, angled across the fascia.
 for(const [dx,dy,w,h,r] of [[0,0,2.37,.29,.47],[0,0,.3,2.26,.16],[-.82,-.41,.24,.91,-.15]]){
  put(x-5+dx,5.45+dy,-83.03,w,h,.09,amber,cube,glow,0,r)
 }
 for(let i=-5;i<=5;i++){
  if(Math.abs(i)<2)continue
  put(x+i*2,.42,-79,.115,.88,.115,amber,cylinder)
  put(x+i*2,.65,-79,.12,.14,.12,white,cylinder)
 }
 for(const s of [-1,1]){
  put(x+15.36*s,.1,-80.53,6.4,.42,1.8,white)
  put(x+15.36*s,.48,-80.53,6,.53,1.54,0x548851)
 }

 // Tapered control tower with a wraparound observation gallery.
 const tx=256,tz=-92
 put(tx,1.36,tz,7,2.9,6.3,blue)
 put(tx,7.4,tz,1.74,12.4,1.74,white,cylinder)
 put(tx,7.6,tz+1.64,.84,11,.24,blue)
 for(const [y,r,h,c] of [[3.1,2.06,.44,amber],[13,2.3,.7,blue],[13.66,3.2,.81,white],
  [14.24,4,.34,amber],[15.7,3.46,2.64,glass],[17.2,3.94,.44,blue],[17.58,3.42,.34,white],[18.2,1.84,.97,white]]){
  put(tx,y,tz,r,h,r,c,cylinder)
 }
 for(let j=0;j<12;j++){
  const a=Math.PI*j/6
  put(tx+3.45*Math.sin(a),15.7,tz+3.45*Math.cos(a),.22,2.68,.22,blue)
 }
 put(tx,20.5,tz,.11,4,.11,metal,cylinder)
 for(let i=0;i<3;i++)put(tx,19.4+i*1.2,tz,.125,.61,.125,0xf95240,cylinder)
 light(tx,22.6,tz,.36,.29,.36,0xff6642)
}

// Local +X points to the nose. Each rigid subassembly is merged once.
function airportJet(){
 const body=new T.Group(),gear=new T.Group()
 const white=0xfffbef,blue=0x1556a2,orange=0xff7a2d,ink=0x142b4a
 const small=typeof tvPixelBudget==='function'
 // Variable cross-section keeps the lower nose and tail cone distinct.
 function shell(profile,color,from=0,to=2*Math.PI,slices=small?10:16){
  const points=[],faces=[]
  for(const [x,y,r] of profile){
   for(let j=0;j<=slices;j++){
    const a=from+(to-from)*j/slices
    points.push(x,y+r*Math.cos(a),r*Math.sin(a))
    const i=points.length/3-1
    if(j&&i>slices)faces.push(i-slices-2,i-slices-1,i-1,i-slices-1,i,i-1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  part(body,0,0,0,1,1,1,color,geo)
 }
 const rings=[[-12,.72,.04],[-9,.48,.74],[-6.2,.1,1.28],[-4,0,1.42],
              [6.85,0,1.42],[8.05,0,1.39],[9,.01,1.2],[10,-.18,.89],[10.98,-.25,.46],[11.35,-.25,.02]]
 shell(rings,white)
 shell(rings.map(([x,y,r])=>[x,y,r+.022]),blue,1.9,4.38,8)
 shell([[8.38,.01,1.39],[9,.01,1.24],[9.86,-.18,.99]],ink,-1.43,1.43,10)
 function foil(outline,thickness,color,flat=false){
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false})
  geo.translate(0,0,-thickness/2)
  if(flat)geo.rotateX(Math.PI/2)
  return part(body,0,0,0,1,1,1,color,geo)
 }
 foil([[-11.7,.67],[-6,.59],[-10.29,5.08],[-11.8,5.08]],.34,blue)
 foil([[-11.73,2.13],[-8.5,3],[-9.3,3.95],[-11.76,3.01]],.37,orange)
 for(const s of [-1,1]){
  for(let i=0;i<16;i++)part(body,-4.63+i*.736,.29,s*1.387,.18,.235,.067,ink,ball)
  part(body,1,-.28,1.395*s,12.5,.106,.066,orange)
  // Pair of swept wings, turned-up ends and horizontal stabilisers.
  const wing=foil([[2.8,0],[-3.9,11.24*s],[-5.36,11.24*s],[-2.43,0]],.25,white,true)
  wing.rotation.x=-.095*s;wing.position.y=-.56
  foil([[-5.4,.4],[-3.88,.4],[-4.68,1.9],[-5.44,1.9]],.23,orange).position.z=s*11.21
  const stabiliser=foil([[-7.5,0],[-10.3,4.4*s],[-11.58,4.4*s],[-10.72,0]],.22,white,true)
  stabiliser.position.y=.94
  // Turbofan nacelle, intake ring, fan face and spinner.
  part(body,1.4,-.63,s*4.16,.42,1.28,.32,metal)
  for(const [x,r,w,c] of [[1.12,.87,2.58,blue],[2.42,.9,.25,white],[2.55,.72,.08,ink],[2.65,.19,.26,metal],[-.43,.63,.74,metal]]){
   part(body,x,-1.15,s*4.16,r,w,r,c,cylinder).rotation.z=-Math.PI/2
  }
 }
 part(body,-4.65,1.98,11.2,.44,.2,.26,0xec5845,cube,true)
 part(body,-4.65,1.98,-11.2,.44,.2,.26,0x3fffba,cube,true)
 for(const [x,z] of [[7.8,0],[-1.55,-2.02],[-1.55,2.02]]){
  part(gear,x,-1.14,z,.18,2.11,.18,metal)
  for(const k of [-1,1])part(gear,x,-2.06,z+k*.22,.383,.28,.383,0x1c2531,cylinder).rotation.x=Math.PI/2
 }
 joinParts(body);joinParts(gear)
 body.add(gear)
 return {body,gear}
}

function createAirport(){
 buildAirfield()
 const {body,gear}=airportJet()
 scene.add(body)
 // Share the merged aircraft geometry for a smaller plane at the apron.
 // Its materials stay opaque while the departing aircraft fades into the fog.
 if(typeof tvPixelBudget==='undefined'){
  const parked=body.clone()
  parked.scale.setScalar(.68)
  parked.position.set(193,1.64,-99)
  parked.rotation.y=-.52
  for(const mesh of parked.children)if(mesh.isMesh)mesh.material=mesh.material.clone()
  scene.add(parked)
 }
 const roll=4.5,speed=14,end=18
 const flight={
  active:false,landing:false,elapsed:0,position:body.position,
  launch(landing,replay=false){
   if(flight.active&&!replay)return
   flight.landing=!!landing
   flight.active=true
   flight.elapsed=0
   flight.update(0)
  },
  update(dt){
   if(!flight.active)return
   flight.elapsed=Math.min(end,flight.elapsed+dt)
   // Reverse the motion profile on approach. Both the distance and its
   // derivative are continuous at rotation and flare.
   const t=flight.landing?Math.max(0,14-flight.elapsed):flight.elapsed
   const groundTime=Math.min(t,roll),airTime=t-groundTime
   const distance=airTime*speed+3*Math.max(0,airTime-6)**2
   const climb=.41*distance*distance/(distance+11)
   const angle=T.MathUtils.smoothstep(t,roll-.66,roll+1.2)
   const pitch=angle*(flight.landing?.13:.25)
   body.position.set(278-.5*speed/roll*groundTime**2-distance,2.46+climb+pitch*1.55,-123)
   body.rotation.set(0,flight.landing?0:Math.PI,pitch,'YXZ')
   gear.scale.y=1-T.MathUtils.smoothstep(airTime,1.1,3.2)*.86
   gear.visible=gear.scale.y>.2
   const alpha=flight.landing?T.MathUtils.smoothstep(flight.elapsed,0,1.6):1-T.MathUtils.smoothstep(t,15,end)
   body.visible=alpha>0
   for(const mesh of body.children)if(mesh.isMesh){
    mesh.material.transparent=alpha<1
    mesh.material.opacity=alpha
   }
   if(flight.elapsed>=(flight.landing?14:end))flight.active=false
  }
 }
 body.visible=false
 return flight
}
