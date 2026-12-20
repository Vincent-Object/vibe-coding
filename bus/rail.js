'use strict'
// The viaduct is separate from the traffic spline. Distances here are metres
// measured along the track from the centre of the elevated platform.
function createRail(){
 const x0=243.6,z0=89,level=7.6,straight=21.5,radius=23
 const quarter=radius*Math.PI/2
 const ivory=0xfff7e5,ink=0x19364f,red=0xd93242,steel=0x567081,glass=0x378697
 const slab=0xb8c7c5,concrete=0xe2e4d9,amber=0xffb75b
 function at(d,p){
  const side=Math.sign(d),r=Math.abs(d)-straight
  if(r<=0)return p.set(x0+d,level,z0)
  const a=Math.min(Math.PI/2,r/radius)
  return p.set(x0+side*(straight+radius*Math.sin(a)),level,
   z0+radius*(1-Math.cos(a))+Math.max(0,r-quarter))
 }
 const station=new T.Group()
 const box=(x,y,z,w,h,l,c,lit)=>part(station,x,y,z,w,h,l,c,cube,lit)
 // Glazed concourse below the line. The front canopy leaves the track in
 // full view from the bus stop, including the low driving camera.
 box(241,-.17,83.8,56,.25,16.7,0xe3d6b9)
 box(242,-.18,73.2,7.4,.19,6.4,0xe3d6b9)
 for(const side of [-1,1])box(241+side*2.8,-.033,78.65,.31,.015,6.3,amber)
 box(241,3.1,88.9,38,6.5,10.6,ink)
 for(let j=-6;j<=6;j++){
  const x=241+j*2.84
  box(x,2.25,83.54,2.67,4.6,.22,j%2?glass:0x297388)
  box(x,1.95,83.37,2.68,.15,.17,0x83dcde)
  box(x+1.4,2.25,83.42,.16,4.6,.28,ivory)
  if(j%4===0){
   box(x,1.48,83.28,2.64,3,.2,ink)
   box(x,3.04,83.17,2.83,.15,.18,amber,true)
   for(const s of [-1,1])box(x+s*.62,1.44,83.12,1.15,2.73,.15,0x358ea2)
  }
 }
 for(const s of [-1,1]){
  for(const z of [85,88.4,91.8])box(241+19.84*s,2.56,z,.09,3.7,2.77,glass)
  box(241+18.7*s,3.15,87.3,2.2,6.51,11,concrete)
  box(241+18.7*s,3.15,81.77,.73,6.51,.22,red)
  box(241+13.4*s,4.78,82.12,10,.27,1.36,red)
  for(let i=0;i<2;i++){
   const x=241+s*(16-7*i)
   box(x,1.91,81.7,.32,3.97,.32,steel)
   for(const k of [-1,1])box(x+.6*k,3.21,81.7,.24,2.15,.24,ivory).rotation.z=-.65*k
  }
  for(const sx of [10,18]){
   const x=241+s*sx
   box(x,.19,78.5,4.9,.51,1.27,steel)
   box(x,.7,78.5,4.6,.65,1.08,0x458758)
   for(let j=-2;j<=2;j++)box(x+j*.81,1.04,78.39,.58,.29,.51,j%2?gold:red)
  }
 }
 box(241,4.1,83,41,.38,5.3,ivory)
 box(241,4.1,80.32,41,.17,.08,0xffe6ab,true)
 box(241,5.44,83.36,39,2.32,1.26,ink)
 box(241,6.55,83,40,.33,2.32,ivory)
 sign(station,'云湾高铁站',241,5.42,82.7,11.5,2.05,'#19364f','#fff8e1').rotation.y=Math.PI
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)box(241+s*(7.2+.67*i),5.4,82.67,.38,1.17,.23,i===2?amber:red).rotation.z=-s*.46
 }
 // Lifted roof ridges and a clear front edge over the platform.
 box(x0,7.03,z0+2,45,1.04,10.6,slab)
 box(x0,7.54,z0+3.75,44,.13,3.86,steel)
 box(x0,7.64,z0+2.08,44,.065,.22,amber,true)
 box(x0,7.26,z0-3.32,45,.44,.19,ink)
 for(let i=-2;i<=2;i++){
  const x=x0+i*9
  box(x,10,94,.36,5.2,.35,steel)
  box(x,12.4,90.52,.29,.25,8.15,steel)
  box(x,11.25,92.1,.28,.28,4.5,steel).rotation.x=.52
  box(x,5.8,94.24,.42,11.8,.44,concrete)
  box(x,9.58,95,8.95,4.3,.2,glass)
  for(const side of [-1,1]){
   const a=x+2.26*side
   box(a,13,90.9,4.8,.34,9.3,ivory).rotation.z=side*.22
   box(a,12.98,86.14,4.78,.43,.25,red).rotation.z=side*.22
   box(a,12.62,88.6,3.55,.12,.32,0xffedbe,true).rotation.z=side*.22
  }
 }
 // The rails, kerbs, deck, and sleepers follow exactly the same tangents
 // as the train. Short chords on the bends avoid gaps in the viaduct.
 const a=V(),b=V(),from=-84,to=75
 for(let d=from;d<to;d+=3){
  at(d,a);at(d+3,b)
  const yaw=Math.atan2(a.z-b.z,b.x-a.x),x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
  function beam(dz,h,w,y,c){
   const scale=1-dz*(Math.abs(d+1.5)>straight&&Math.abs(d+1.5)<straight+quarter?1/radius:0)
   box(x+dz*Math.sin(yaw),level+y,z+dz*Math.cos(yaw),3*scale+.055,h,w,c).rotation.y=yaw
  }
  if(Math.abs(d+1.5)>straight){
   beam(0,1.2,5.5,-.8,concrete)
   for(const side of [-1,1])beam(side*2.59,.74,.31,-.04,steel)
   if(d%12===0){
    box(x,2.52,z,1.78,7.55,2.02,slab).rotation.y=yaw
    box(x,5.74,z,2.04,1.2,3.93,concrete).rotation.y=yaw
   }
  }
  box(x,level-.14,z,.48,.2,2.9,steel).rotation.y=yaw
  for(const side of [-1,1])beam(side*.82,.16,.14,0,0x485863)
 }
 for(const side of [-1,1]){
  const x=x0+side*(straight+radius),z=side<0?137:127
  // Portals in the hills shield the hidden ends of the shuttle.
  part(station,x,2,z+13,15,16,12,0x47805e,ball)
  box(x,5.56,z+5,10,13.6,9.5,slab)
  box(x,9.75,z+.17,6.2,5.63,.3,0x0d2333)
  box(x,12.73,z,8.3,.56,1.1,ivory)
  for(const k of [-1,1])box(x+3.32*k,9.3,z,.41,6.67,1.2,ivory)
 }
 joinParts(station)
 for(const m of station.children)if(m.material.isMeshLambertMaterial)m.receiveShadow=true
 scene.add(station)

 // Loft rounded cross-sections along each car. The end cars taper into
 // a low nose with a sloping windscreen, instead of a box-shaped cab.
 function carriage(end){
  const car=new T.Group(),white=0xf5fafc
  const cross=[[-.8,-.72],[-.8,.72],[-.63,.94],[-.35,1],[.47,1],[.74,.93],
   [.93,.69],[1,.31],[1,-.31],[.93,-.69],[.74,-.93],[.47,-1],[-.35,-1],[-.63,-.94]]
  const sections=[[-5.04,1.61,1.5,1.43],[end?1.42:5.04,1.61,1.5,1.43]]
  if(end)sections.push([2.14,1.56,1.44,1.38],[3.31,1.37,1.21,1.19],
   [4.53,1.15,.89,.9],[5.32,1,.64,.58],[5.77,.98,.42,.31],[5.92,.98,.12,.09])
  const positions=[],faces=[],n=cross.length
  for(const [x,y,w,h] of sections){
   const start=positions.length/3
   for(let j=0;j<n;j++){
    const [v,u]=cross[j]
    positions.push(x,y+v*h,u*w)
    if(start){
     const k=start+j,l=start+(j+1)%n
     faces.push(k-n,k,l,l,l-n,k-n)
    }
   }
  }
  const top=positions.length/3-n
  for(let i=1;i<n-1;i++)faces.push(0,i,i+1,top,top+i+1,top+i)
  const hull=new T.BufferGeometry()
  hull.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  hull.setIndex(faces);hull.computeVertexNormals()
  part(car,0,0,0,1,1,1,white,hull)
  part(car,-5.18,1.62,0,.55,2.22,2.32,steel)
  if(!end)part(car,5.18,1.62,0,.55,2.22,2.32,steel)
  part(car,end?-1:0,.45,0,end?8:10,.43,2.4,steel)
  for(const side of [-1,1]){
   const mid=end?-1.85:0,len=end?6.4:10.06
   part(car,mid,1.87,side*1.492,len,.86,.056,ink)
   part(car,mid,1.25,side*1.495,len,.21,.047,red)
   for(let i=0;i<(end?4:7);i++){
    const x=-3.16+i*1.18
    part(car,x,1.9,side*1.527,1.03,.63,.02,0x376581)
    part(car,x,2.14,side*1.542,.97,.09,.015,0xb4eff3,cube,true)
   }
   part(car,-4.28,1.54,side*1.513,1.04,1.87,.072,steel)
   part(car,-4.28,1.54,side*1.56,.92,1.79,.038,ivory)
   part(car,-4.28,1.88,side*1.586,.54,.79,.041,ink)
   for(const x of [-3.5,end?1.6:3.5])part(car,x,.44,side,.36,.31,.36,ink,cylinder).rotation.x=Math.PI/2
   if(!end)continue
   part(car,1.85,1.3,side*1.465,1.1,.2,.075,red).rotation.y=side*.085
   part(car,3.39,1.3,side*1.162,2.08,.2,.1,red).rotation.y=side*.24
   part(car,2.28,2.05,side*1.39,1.44,.63,.12,ink).rotation.y=side*.2
   part(car,4.51,1.47,side*.83,.68,.22,.18,0xfff4bc,cube,true).rotation.y=side*.28
  }
  if(end){
   const wind=part(car,2.94,2.52,0,1.27,.33,1.24,ink,ball)
   wind.rotation.z=-.5
  }
  joinParts(car)
  return car
 }
 const nose=carriage(true),coach=carriage(false),train=[nose,coach,coach.clone(),nose.clone()]
 scene.add(...train)
 // The whole 43 m train is below the hills when directions change.
 // Join the constant-speed curve to a uniform five-second deceleration.
 const cruise=17.6,braking=5,run=8.55,pause=2.5,period=run*2+pause
 let time=0,direction=1
 const focus=V(242,6.2,87)
 function update(dt){
  time+=dt
  while(time>=period){time-=period;direction=-direction}
  const t=time<run?time-run:Math.max(0,time-run-pause)
  const u=Math.abs(t)
  const centre=Math.sign(t)*cruise*(u<braking?u*u/(2*braking):u-braking/2)
  for(let i=0;i<train.length;i++){
   const car=train[i],d=direction*(centre+(1.5-i)*10.57)
   car.visible=d>from-5&&d<to+4
   if(!car.visible)continue
   // Orient from the two bogie contacts on the curve, without stretching.
   at(d-3.55,a);at(d+3.55,b)
   car.position.lerpVectors(a,b,.5)
   car.rotation.y=Math.atan2(a.z-b.z,b.x-a.x)+((direction<0)!==(i===3)?Math.PI:0)
  }
 }
 update(0)
 return {update,focus,train}
}
