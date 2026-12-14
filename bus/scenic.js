// Scenery uses the same centreline and terrain sampler as the bus.
function buildScenicDistrict({at,closest}){
 const smooth=T.MathUtils.smoothstep
 const timber=0x885235,ivory=0xf7e5c4,roof=0xb94e31
 const updates=[]
 function beam(a,b,w,h,color,mat=solid){
  const v=b.clone().sub(a),p=a.clone().lerp(b,.5)
  put(p.x,p.y,p.z,w,h,v.length()+.04,color,cube,mat,Math.atan2(v.x,v.z),0,-Math.atan2(v.y,Math.hypot(v.x,v.z)))
 }
 // Two curved slip roads feed the lower carriageways under the bus viaduct.
 const loop=new T.CatmullRomCurve3([
  [12,0,-120],[53,0,-120],[68,1,-126],[83,2,-138],[98,2,-133],
  [99,1,-116],[85,0,-109],[66,0,-114],[18,0,-114],[7,1,-108],
  [-6,2,-97],[-20,2,-101],[-21,1,-116],[-7,0,-124]
 ].map(v=>V(...v)),true)
 loop.arcLengthDivisions=900
 const n=Math.ceil(loop.getLength())
 function lane(t,offset){
  const p=loop.getPointAt(t),v=loop.getTangentAt(t)
  return p.addScaledVector(V(-v.z,0,v.x).normalize(),offset)
 }
 for(let i=0;i<n;i++){
  const a=i/n,b=(i+1)/n,p=lane(a,0),q=lane(b,0)
  beam(p.clone().add(V(0,-.28,0)),q.clone().add(V(0,-.28,0)),5.9,.45,0xd2c9b6)
  beam(p,q,5.5,.17,0xffffff,asphalt)
  if(i%8===0&&p.y>.45)put(p.x,p.y/2-.9,p.z,1.3,p.y+1.5,1.3,0xb4b3a8,cylinder)
  for(const s of [-1,1]){
   const l=lane(a,s*2.38),r=lane(b,s*2.38)
   beam(l.clone().add(V(0,.1,0)),r.clone().add(V(0,.1,0)),.12,.024,cream)
   if(i%2===0)put(l.x,l.y+.45,l.z,.07,.85,.07,metal,cylinder)
   beam(l.add(V(0,.78,0)),r.add(V(0,.78,0)),.17,.15,teal)
  }
 }
 for(let i=0;i<10;i++){
  const g=new T.Group(),color=[0xef6346,teal,0xfeb332,cream,0x4577aa][i%5]
  scene.add(g)
  bodyPanel(g,.61,0,1.83,.86,3.95,.19,color)
  bodyPanel(g,1.19,.14,1.6,.68,2.48,.15,navy)
  part(g,0,1.54,.16,1.49,.1,2,color)
  for(const s of [-1,1]){
   part(g,s*.57,.64,-1.98,.46,.18,.07,cream,cube,true)
   part(g,s*.63,.64,1.98,.36,.19,.07,0xff4422,cube,true)
   for(const z of [-1.22,1.22])part(g,s*.89,.36,z,.15,.63,.63,navy)
  }
  joinParts(g)
  updates.push(time=>{
   const t=(time*7/n+i/10)%1,v=loop.getTangentAt(t)
   g.position.copy(loop.getPointAt(t));g.position.y+=.08
   g.rotation.set(Math.asin(v.y),Math.atan2(-v.x,-v.z),0,'YXZ')
  })
 }
 for(const [x,z] of [[-5,-110],[85,-124],[16,-131],[52,-99]]){
  put(x,-.46,z,6.6,.63,5.4,0x7eb64b,ball)
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8
   put(x+4*Math.cos(a),.42,z+3*Math.sin(a),1.24,.68,1.1,j%2?0x43924d:0x93c348,ball)
   put(x+4*Math.cos(a),1,z+3*Math.sin(a),.45,.34,.46,j%3?0xffbd55:0xff7884,ball)
  }
 }
 // Tapered buttresses and double fascia along the lake crossing.
 for(let d=42;d<182;d+=2){
  for(const s of [-1,1])for(const [h,c] of [[-.68,0x15656d],[-.22,0xffdb93]]){
   const delta=V(0,h,0)
   beam(at(d,s*5.29).p.add(delta),at(d+2,s*5.29).p.add(delta),.18,.16,c)
  }
 }
 for(let d=59;d<180;d+=12){
  const p=at(d).p
  if(Math.abs(p.z+117)<10)continue
  for(const s of [-1,1])beam(p.clone().add(V(0,-3.9,0)),at(d,3.7*s).p.add(V(0,-1,0)),1.15,1.12,0xd1c8b2)
 }
 // A vaulted bore with alternating stone voussoirs and illuminated edge guides.
 const arc=(i,z,r=5.34)=>V(-110+Math.cos(i*Math.PI/20)*r,9.46+Math.sin(i*Math.PI/20)*r*.78,z)
 for(let i=0;i<20;i++){
  const a=arc(i,-244.5),b=arc(i+1,-244.5),angle=Math.atan2(b.y-a.y,b.x-a.x)
  put((a.x+b.x)/2,(a.y+b.y)/2,-244.5,a.distanceTo(b)+.06,.45,46,0x464956,cube,solid,0,angle)
  for(const z of [-267.6,-221.4]){
   const p=arc(i,z,5.9),q=arc(i+1,z,5.9)
   put((p.x+q.x)/2,(p.y+q.y)/2,z,p.distanceTo(q)+.12,1.48,1.72,i%2?0xe2d3b6:0xf3e5cb,cube,solid,0,angle)
  }
 }
 for(const z of [-267.6,-221.4]){
  for(const s of [-1,1]){
   put(-110+s*5.88,7.65,z,1.54,3.94,1.75,ivory)
   put(-110+s*5.88,6.5,z,1.86,1.22,2.05,0x736e63)
   put(-110+s*5.88,9.36,z,1.87,.36,2,0xa79c88)
  }
  for(let j=-3;j<=3;j++)put(-110+j*2.8,15.6-Math.abs(j)*.43,z+(z<-240?2.6:-2.6),3.6,1.45,3,0x6aa14b,ball)
 }
 for(const s of [-1,1]){
  put(-110+s*5.64,7.65,-244.5,1.03,3.9,46,0x484c59)
  put(-110+s*5.07,7.4,-244.5,.1,.15,46,0xfca742,cube,glow)
  put(-110+s*5.06,6.5,-244.5,.19,.8,46,0x858783)
  for(let z=-265;z<-221;z+=4){
   put(-110+s*2.15,12.98,z,.46,.14,2.64,0xffefc1,cube,glow)
   put(-110+s*4.95,6.8,z,.08,.23,.45,cream,cube,glow)
  }
 }
 const lamp=new T.PointLight(0xffce87,0,16,1.5)
 scene.add(lamp)
 function exposure(camera){
  const p=camera.position
  const t=(1-smooth(Math.abs(p.x+110),4.7,6.8))*smooth(-p.z,218,225)*(1-smooth(-p.z,264,271))*(1-smooth(p.y,12,15))
  lamp.position.set(-110,11.8,p.z-5);lamp.intensity=2.15*t
  return t
 }
 // Timber cottages, a stepped village green and a working windmill.
 function cottage(x,y,z,i,scale=1){
  const tile=[roof,0x35557a,0xe47937,0x32837b][i%4]
  put(x,y-4,z,9*scale,8,7.8*scale,0xc5ac89)
  put(x,y+2.15,z,7.8*scale,4.3,6*scale,i%2?0xffdfab:0xfff1d7)
  put(x,y+5.35,z,6.84*scale,2.9,5.61*scale,tile,roofGeo)
  put(x+2*scale,y+5.7,z-1,.89,2,.88,timber)
  put(x,y+1.33,z+3.05*scale,1.26,2.67,.2,timber)
  for(const s of [-1,1]){
   const wx=x+s*2.39*scale,wz=z+3.06*scale
   put(wx,y+2.35,wz,1.65,1.89,.13,0xffffff,cube,windows)
   put(wx,y+2.35,wz+.1,.09,1.87,.12,ivory)
   put(wx,y+2.35,wz+.1,1.64,.09,.12,ivory)
   put(wx,y+1.37,wz+.18,1.95,.25,.49,timber)
   for(let j=-2;j<3;j++)put(wx+j*.34,y+1.65,wz+.33,.2,.2,.2,j%2?0xf86964:0xfeba26,ball)
   for(let j=-1;j<=1;j++)put(x+s*3.91*scale,y+2.52,z+j*1.72, .1,1.67,1.02,0xffffff,cube,windows)
  }
 }
 function fence(x,y,z,n){
  for(let j=0;j<=n;j++)put(x+j*2,y+.63,z,.18,1.36,.19,timber)
  for(const h of [.44,1.04])put(x+n,y+h,z,2*n,.15,.13,0xd69c61)
 }
 function mill(x,y,z){
  put(x,y+5,z,3.9,10,3.9,ivory,new T.CylinderGeometry(.61,1,1,10))
  put(x,y+11,z,3.41,3.9,3.41,roof,new T.ConeGeometry(1,1,10))
  put(x,y+2,z+3.57,1.7,3.8,.3,timber)
  const wheel=new T.Group();scene.add(wheel);wheel.position.set(x,y+9,z+4.14)
  part(wheel,0,0,.4,.7,.7,.6,gold,ball)
  for(let i=0;i<4;i++){
   const blade=new T.Group();wheel.add(blade);blade.rotation.z=i*Math.PI/2
   part(blade,0,3.63,0,.19,7.25,.18,timber)
   part(blade,.78,4.69,0,1.45,5,.1,ivory)
   for(let j=0;j<6;j++)part(blade,.78,2.3+j*.94,.09,1.5,.075,.1,timber)
  }
  joinParts(wheel)
  updates.push(t=>wheel.rotation.z=-t*.43)
 }
 put(151,24,-372,59,11.9,22,0x8fb44b)
 put(154,29.97,-365,53,.08,3.7,0xd0b789)
 for(const [i,x] of [130,141,153,165,176].entries())cottage(x,30,-372,i)
 for(const [i,x] of [141,154,166,178].entries())cottage(x,31,-382,i+1,.87)
 mill(119,29.5,-368)
 put(119,24,-368,12,11,14,0x91b751)
 fence(126,30,-362,12);fence(156,30,-362,10)
 for(let j=0;j<6;j++){
  put(96+j*3,24,-359,2.9,6,18,0x977346)
  for(let k=0;k<13;k++)put(96+j*3,27.3,-367+k*1.32,2.6,.78,1.11,j%2?0xf7c448:0xaace3b)
 }
 fence(95,27,-350,9)
 for(const [x,z,y] of [[-49,-357,16],[-63,-349,16],[157,-210,15]])cottage(x,y,z,0)
 // The lake-facing side of the ridge has a fenced observation deck.
 const lookout=closest(91,-335),deck=at(lookout,11)
 function local(x,y,z){
  return V(x,y,z).applyAxisAngle(V(0,1,0),deck.yaw).add(deck.p)
 }
 function board(x,y,z,w,h,d,color){
  const p=local(x,y,z)
  put(p.x,p.y,p.z,w,h,d,color,cube,solid,deck.yaw)
 }
 for(let j=-10;j<=10;j++)board(0,-.08,j*.7,11,.26,.68,0xb77c49)
 for(const z of [-7,7]){
  for(const x of [-4,4])board(x,-6,z,1,12,1,0x908476)
  board(.4,.65,z,10.1,1,.18,timber)
 }
 for(let i=-7;i<=7;i+=2)board(5.3,.72,i,.16,1.54,.16,timber)
 for(const h of [.64,1.42])board(5.3,h,0,.18,.16,14.4,timber)
 for(const z of [-4,4]){
  board(1,.59,z,1.05,.18,3.7,timber)
  board(.55,1.01,z,.16,.76,3.7,timber)
  for(const dz of [-1,1])board(1,.26,z+dz,.76,.56,.19,metal)
 }
 const name=local(-3,2.8,5.8)
 sign(scene,'云顶观景台',name.x,name.y,name.z,4.5,1.2,'#67412a','#ffe6af').rotation.y=deck.yaw
 board(-3,1.23,5.8,.18,2.46,.2,timber)
 for(const [d,dir] of [[closest(171,-345),-1],[closest(133,-297),1],[closest(184,-265),-1]]){
  for(let j=-2;j<=2;j++){
   const {p,yaw}=at(d+j*5,dir*5.06)
   put(p.x,p.y+1.76,p.z,.06,1.63,.06,metal,cylinder)
   put(p.x,p.y+2.43,p.z,1.27,1.45,.12,0xffb91c,cube,solid,yaw)
   for(const s of [-1,1])put(p.x+.09*Math.sin(yaw),p.y+2.43+s*.26,p.z+.09*Math.cos(yaw),.85,.21,.08,navy,cube,solid,yaw,dir*s*.68)
  }
 }
 // Sandy cove, timber landing and lakeside inn.
 for(let j=0;j<8;j++)put(-83+j*2,-1.15,-184+Math.sin(j)*2,8,1.85,8,0xeec784,ball)
 cottage(-68,1,-184,0,.84)
 for(let j=0;j<3;j++){
  const x=-84+j*4
  put(x,1.11,-188,.07,2.35,.07,ivory,cylinder)
  put(x,2.45,-188,1.9,1,1.9,[0xe85c3a,teal,gold][j],roofGeo)
  put(x,.63,-189.3,.93,.23,2.4,cream)
 }
 for(let j=0;j<28;j++)put(-78,.24,-182-j*.76,3.2,.28,.74,0xcd9058)
 for(let j=0;j<=7;j++)for(const x of [-79.5,-76.5])put(x,-.2,-182-j*3,.15,2.5,.15,timber,cylinder)
 put(-78,.26,-202,11,.3,3.4,timber)
 for(let j=0;j<90;j++){
  const a=j*2.4,r=8+rand()*5,x=-11+Math.cos(a)*r,z=-245+Math.sin(a)*r*.8
  put(x,-.51,z,1.1,.56+rand(),1.3,j%3?0xd7b578:0x9c9375,ball)
 }
 put(51,4,-270,1.57,6.5,1.57,cream,cylinder)
 put(51,5,-270,1.58,1.33,1.58,roof,cylinder)
 put(51,7.7,-270,1.89,.39,1.89,navy,cylinder)
 put(51,8.68,-270,1.08,1.72,1.08,0xffef9b,cylinder,glow)
 put(51,10,-270,1.69,1.35,1.69,roof,new T.ConeGeometry(1,1,10))
 for(let j=0;j<3;j++){
  const boat=new T.Group();scene.add(boat)
  part(boat,0,0,0,1.87,.76,4.67,j===0?roof:teal,ball)
  part(boat,0,.68,0,3,.34,7.55,cream)
  part(boat,0,1.52,.24,2.62,1.59,5.44,navy)
  part(boat,0,2.4,.24,3.13,.25,5.91,j===0?gold:cream)
  for(let s=-2;s<=2;s++)part(boat,0,1.6,.28+s*1.21,2.71,1.51,.12,ivory)
  joinParts(boat)
  updates.push(time=>{
   const a=time*.056+j*2.1
   boat.position.set(10+78*Math.cos(a),-.62+.08*Math.sin(time*2+j),-251+45*Math.sin(a))
   boat.rotation.y=Math.atan2(78*Math.sin(a),-45*Math.cos(a))
  })
 }
 return {exposure,animate(time){for(const fn of updates)fn(time)}}
}

