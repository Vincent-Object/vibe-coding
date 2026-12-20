'use strict'
const $=id=>document.getElementById(id), V=(...a)=>new T.Vector3(...a)
const passengerMode=new URLSearchParams(location.search).has('passenger')
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.06,1400)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
renderer.shadowMap.type=T.PCFSoftShadowMap
let redrawOnResize=true
function resize(){
 redrawOnResize=true
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2450000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight)
}
onresize=resize
resize()
const dome=new T.Mesh(new T.SphereGeometry(1150,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 defines:typeof tvPixelBudget==='function'?{}:{DESKTOP_SKY:1},
 uniforms:{horizon:{value:new T.Color()},zenith:{value:new T.Color()},weather:{value:0},elapsed:{value:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 ray;
 uniform vec3 horizon,zenith;
 uniform float weather,elapsed;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.2,67.8)))*12453.87);}
 float field(vec2 p){
  vec2 cell=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
 }
 void main(){
  vec3 v=normalize(ray);
  vec2 p=v.xz*3.4/max(.065,v.y+.12);
  #ifdef DESKTOP_SKY
  p+=vec2(.024,-.006)*elapsed;
  #endif
  float cloud=field(p)*.55+field(2.2*p)*.27+field(p*4.7)*.12+field(p*9.)*.06;
  vec3 base=mix(horizon,zenith,smoothstep(-.03,.53,v.y));
  #ifdef DESKTOP_SKY
  float mist=smoothstep(.02,.22,v.y);
  float cover=smoothstep(.39,.745,cloud)*mist;
  vec3 cloudLight=vec3(.19,.18,.17);
  if(weather==1.)cloudLight=vec3(.25,.135,.075);
  if(weather>1.5&&weather<3.5)cloudLight=vec3(.055,.065,.11);
  if(weather<2.5&&v.y>.0){
   bool dusk=weather==1.;
   bool moon=weather==2.;
   vec3 dir=normalize(vec3(-.91,dusk?.21:moon?.36:.57,.41));
   float radius=length(v-dir);
   vec3 tint=moon?vec3(.72,.87,1.):dusk?vec3(1.,.67,.28):vec3(1.,.93,.73);
   float halo=exp(-radius*(dusk?3.3:6.3));
   base+=tint*halo*(moon?.18:.55);
   base=mix(base,tint+(moon?.1:.33),1.-smoothstep(.033,.037,radius));
   if(moon){
    vec2 cell=v.xz*93./(.8+v.y);
    float seed=hash(floor(cell));
    float star=1.-smoothstep(.02,.18,length(fract(cell)-.5));
    base+=step(.961,seed)*star*(.55+.19*sin(elapsed*1.4+seed*384.))*mist;
   }
  }
  base+=cover*cloudLight;
  #else
  base+=smoothstep(.42,.77,cloud)*vec3(.16,.17,.19)*smoothstep(.015,.2,v.y);
  #endif
  gl_FragColor=vec4(base,1.);
 }`
}))
scene.add(dome)
const sky=new T.HemisphereLight(0xfffaff,0xbfb4ba,.82), sun=new T.DirectionalLight(0xffe3bc,.77)
scene.add(sky,sun,sun.target)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,far:300})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048)
sun.shadow.bias=-.00009
sun.shadow.normalBias=.06
const ball=new T.DodecahedronGeometry(1)
const solid=new T.MeshLambertMaterial(), glow=new T.MeshBasicMaterial()
const windows=new T.MeshBasicMaterial(), asphalt=new T.MeshPhongMaterial({color:0x434e62,shininess:18})
const pavement=new T.MeshLambertMaterial(), groundMeshes=[]
const batches=new Map(), transform=new T.Object3D()
let seed=121
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function put(x,y,z,w,h,d,color,geo=cube,mat=solid,yaw=0,roll=0,pitch=0){
 transform.position.set(x,y,z)
 transform.rotation.set(pitch,yaw,roll,"YXZ")
 transform.scale.set(w,h,d)
 transform.updateMatrix()
 // Split dense static scenery into districts for view culling. Keep large
 // terrain and reflective surfaces intact for the mirror pass.
 const tile=mat===solid&&Math.max(w,h,d)<32?Math.floor(x/120)+','+Math.floor(z/120):''
 const key=geo.uuid+mat.uuid+tile
 if(!batches.has(key))batches.set(key,{geo,mat,tile,items:[]})
 batches.get(key).items.push([transform.matrix.clone(),new T.Color(color)])
}
const sceneryTiles=[],viewVolume=new T.Frustum(),viewProjection=new T.Matrix4()
function updateScenery(){
 camera.updateMatrixWorld()
 viewVolume.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(const {labels,centre} of yardSigns)labels.visible=camera.position.distanceToSquared(centre)<10000
 for(const {mesh,bounds} of sceneryTiles)mesh.visible=viewVolume.intersectsBox(bounds)
}
function bake(){
 for(const {geo,mat,tile,items} of batches.values()){
  const mesh=new T.InstancedMesh(geo,mat,items.length)
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.frustumCulled=false
  if(tile){
   const bounds=new T.Box3(),box=new T.Box3()
   if(!geo.boundingBox)geo.computeBoundingBox()
   for(const [matrix] of items)bounds.union(box.copy(geo.boundingBox).applyMatrix4(matrix))
   // Include nearby shadow casters outside the camera.
   sceneryTiles.push({mesh,bounds:bounds.expandByScalar(18)})
  }
  if([asphalt,water,pavement].includes(mat))groundMeshes.push(mesh)
  mesh.castShadow=mat===solid
  mesh.receiveShadow=true
  scene.add(mesh)
 }
 batches.clear()
}
// One closed centreline, measured in metres, shared by the fleet, stops and navigation.
const points=[[0,50],[0,29],[3,13],[3,1],[0,-22],[0,-47],[5,-62],[19,-67],[35,-65],[57,-70],[77,-68],[88,-58],[90,-35],[88,-10],[90,12],[91,37],[87,56],[75,67],[53,69],[35,65],[17,68],[5,64]]
const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)),true)
curve.arcLengthDivisions=1600
const originalLength=curve.getLength(), length=originalLength+2*cityExtension
const wrap=d=>(d%length+length)%length
const northJoin=176,southJoin=350+cityExtension
// Blend each short tangent into the straight without moving the lake junctions.
function streetFrame(d){
 const north=d>=northJoin&&d<northJoin+cityExtension
 const south=d>=southJoin&&d<southJoin+cityExtension
 const shift=d<southJoin?cityExtension:2*cityExtension
 const base=north?northJoin:south?southJoin-cityExtension:d<northJoin?d:d-shift
 const t=base/originalLength,p=curve.getPointAt(t),v=curve.getTangentAt(t)
 if(north||south){
  const u=d-(north?northJoin:southJoin)
  p.x+=north?u:cityExtension-u
  const edge=u<cityExtension/2?u:u-cityExtension
  const f=Math.max(0,1-Math.abs(edge)/10)
  p.z+=v.z*edge*f*f
  v.z*=f*(3*f-2)
  v.x=(north?1:-1)*Math.sqrt(1-v.z*v.z)
 }else if(d>northJoin&&d<southJoin)p.x+=cityExtension
 return {p,v}
}
function pose(d,lane=1.85){
 const {p,v}=streetFrame(wrap(d))
 p.x-=lane*v.z;p.z+=lane*v.x
 return {p,yaw:Math.atan2(-v.x,-v.z)}
}
function place(g,d,lane){
 const {p,yaw}=pose(d,lane)
 g.position.copy(p);g.rotation.y=yaw
}

// The inlet is cut out of the ground, with two street crossings above the water.
for(const z of [94.5])put(78,-1.24,z,176,2,168,0x84b967)
put(78,-1.24,-71.75,176,2,136.5,0x84b967)
put(100,-1.24,3.5,132,2,14,0x84b967)
put(166+cityExtension/2,-1.24,19.25,cityExtension,2,318.5,0x84b967)
put(-110,-1.25,17.5,118,2,315,0x74ab64)
const water=new T.MeshPhongMaterial({color:0x29aabd,shininess:80})
put(-30,-.85,0,42,.25,450,0xffffff,cube,water)
put(12.5,-.85,3.5,43,.25,14,0xffffff,cube,water)
const reflect=createWaterPass(renderer,scene,camera,[asphalt,water,pavement])
// East boulevard. The outer bus lanes taper into the existing two-lane ring.
function widening(d){
 d-=cityExtension
 return 3.5*T.MathUtils.smoothstep(d,191,209)*(1-T.MathUtils.smoothstep(d,288,307))
}
function curb(d){return 6.8+widening(d)}
for(let i=0;i<length;i++){
 const {p,yaw}=pose(i,0),extra=widening(i)
 for(const [width,y,col,mat] of [[14,-.154,0xdcbf9e,pavement],[8.6,-.09,0xffffff,asphalt]]){
  put(p.x,y,p.z,width+2*extra,.18,extra?1.95:1.46,col,cube,mat,yaw)
 }
 function stripeAt(lane,color,angle=yaw){
  const q=pose(i,lane).p
  put(q.x,.014,q.z,.105,.016,1.18,color,cube,solid,angle)
 }
 if(!extra){
  if(i%5<=1)stripeAt(0,0xfff4d9)
 }else{
  stripeAt(-.13,0xffc850);stripeAt(.13,0xffc850)
 }
 for(const side of [-1,1]){
  if(!(side<0&&(Math.abs(i-reverseEntry)<=5||Math.abs(i-reverseExit)<=5||Math.abs(i-southJoin-33)<5||Math.abs(i-southJoin-80)<5)))stripeAt(side*(4+extra),0xfff4d9,yaw-side*(widening(i+.5)-widening(i-.5)))
  if(extra>1&&i%5<=1)stripeAt(side*3.8,0xffffff)
 }
}
const roadSamples=Array.from({length:Math.ceil(length)},(_,i)=>pose(i,0).p)
const oldStop=i=>1+i*originalLength/6
const stopDistances=[oldStop(0),oldStop(1),oldStop(2),northJoin+48,northJoin+118,
 oldStop(3)+cityExtension,oldStop(4)+cityExtension,southJoin+14,southJoin+100,oldStop(5)+2*cityExtension]
const hubs=[
 {name:'机场站',d:340,hub:'airport'},
 {name:'高铁站',d:490,hub:'rail'}
]
const shelterDistances=stopDistances.concat(hubs.map(s=>s.d))
const platforms=shelterDistances.flatMap(d=>[pose(d,curb(d)).p,pose(d,-curb(d)).p])
function tree(x,z,pink=false){
 if(passengerMode&&x>=7&&x<22&&z>42&&z<56)return
 if((x>=195&&x<312&&z>76&&z<151)||(x>166&&x<322&&z< -78))return
 if(x>=223&&x<241&&z>43&&z<59)return
 if(laybys.some(d=>Math.abs(x-roadSamples[d].x)<21&&Math.abs(z-roadSamples[d].z)<11))return
 if(x>96+cityExtension&&x<152+cityExtension&&z>-46&&z<21)return
 if(x>130&&x<201&&z>72&&z<141)return
 if(x>=-6&&x<49&&z>69&&z<117)return
 if(z< -94&&x<109)return
 if(z< -70&&(lake.samples.some(p=>(p.x-x)**2+(p.z-z)**2<90)||Math.abs(z+117)<7&&x<72))return
 if(roadSamples.some(p=>(p.x-x)**2+(p.z-z)**2<39)||platforms.some(p=>(p.x-x)**2+(p.z-z)**2<32))return
 shadeSites.push([x,z,7,7])
 put(x,1.7,z,.22,3.7,.22,0x714531,cylinder)
 for(let k of [-1,1])put(x+k*.53,2.7,z,.13,2.15,.13,0x714531,cylinder,solid,0,-k*.6)
 for(let j=0;j<4;j++){
 let r=1.16+rand()*.84
 put(x+Math.cos(j*2),3.4+j*.48,z+Math.sin(j*2),r,r*1.06,r,pink?[0xed8d9f,0xffbdc9][j%2]:[0x308963,0x60a54e,0x83bd50,0xabc954][j],ball)
 }
}
for(let z=-72;z<=72;z+=12){
 for(let x of [-61,-78,15,73,105,32,56]){
 if(Math.abs(z)>54&&Math.abs(z)<80&&x>0)continue
 if(x===105&&z>=-48&&z<=24)continue
 // Open the two corner plots for the interchange sightlines.
 if(x===73&&Math.abs(z)===48)continue
 if(x===15&&([-12,0,12].includes(z)||passengerMode&&z===48))continue
 if(x===32&&z>=-26&&z<55)continue
 townHouse(x>=73?x+cityExtension:x,z,2+Math.floor(rand()*(x===15?2:x===-61?3:5)))
 }
 for(let x of [-54,9,78,102,25,49])if(!(x>0&&x<32&&Math.abs(z+3-3.5)<8)&&Math.abs(z)<55&&!(x===9&&z===48))tree(x>=78?x+cityExtension:x,z+3,x===25||rand()<.15)
}
for(let i=0;i<240;i++){
 const a=i*6.28/240
 const x=31+Math.cos(a)*(118+rand()*35)+cityExtension*T.MathUtils.smoothstep(Math.cos(a),0,.65),z=Math.sin(a)*(97+rand()*43)
 if(x>94&&x<155+cityExtension&&z>-90&&z<145)continue
 if(x>-16&&x<63&&z>78&&z<127)continue
 if(z>-86&&(x<-51||x>-9))put(x,.8,z,4+rand()*6,3+rand()*8,6,i%2?0x5b974f:0x3b895d,ball)
}
mountainRange()
// Keep the original landscape independent of additions to city blocks.
seed=1408660122
const lake=buildLake()
// Riverside promenade, arched footbridge and clock tower.
for(const z of [-38,41])put(-7,-.36,z,6,.6,z<0?68:61,0xd8bb9f,cube,pavement)
for(let z=-69;z<70;z+=3){
 if(z>-5&&z<12)continue
 put(-9,.55,z,.35,1.4,.35,cream)
 for(let y of [.45,1])put(-9,y,z,.1,.1,3,cream)
 if(z%6===0){
 put(-7.9,.76,z,.76,.14,.76,0xcd9363,cylinder)
 put(-7.9,.37,z,.68,.8,.68,0xaa6651,cylinder)
 for(let j=0;j<22;j++)put(-8+rand()-.65,.83+rand()*.52,z+rand()*1.25-.65,.19,.18,.19,j%3?0x55943c:0xff6789,ball)
 for(let j=0;j<14;j++)put(-8+rand()-.5,1.31+rand()*.26,z+rand()-.5,.12,.15,.12,j%2?0xff496c:0xffb196,ball)
 }
}
archBridge(-30,-11)
clockTower(15,-13)
for(let z=-72;z<=72;z+=12)lantern(-52,z)
const lampSpacing=length/54
function lampByStop(d,side){
 if(laybys.some(x=>Math.abs(x-d)<19)||hubs.some(s=>Math.abs(s.d-d)<17))return true
 return (side<0&&(Math.abs(d-southJoin-33)<7||Math.abs(d-southJoin-80)<7))||(side<0&&((d>107&&d<126)||(d>155&&d<177)))||(side<0&&(Math.abs(d-entry)<13||Math.abs(d-exitGate)<13))||shelterDistances.some(s=>Math.abs(wrap(d-s+length/2)-length/2)<5)
}
for(let i=0;i<length-.01;i+=lampSpacing){
 for(let s of [-1,1]){
 if(lampByStop(i,s)||s<0&&i>reverseEntry-10&&i<reverseExit+9)continue
 const {p}=pose(i,s*(5.6+widening(i)))
 lantern(p.x,p.z)
 }
}
const stops=['阳光站','钟楼站','花园站','科技馆站','书院站','学校站','公园站','体育场站','新城站','中央站'].map((name,i)=>({name,d:stopDistances[i]}))
const reverseStops=stops.map(s=>({...s,reverse:true})).reverse()
// Keep the old indices in rescue saves. The map and stop finder use distances.
const allStops=stops.concat(lake.stations,reverseStops)
for(const station of hubs){
 const opposite={...station,reverse:true}
 stops.push(station);reverseStops.push(opposite)
 allStops.push(station,opposite)
}
const reverseAirport=reverseStops.find(s=>s.hub==='airport')
for(const station of allStops){
 const {d,name}=station,g=new T.Group()
 if(!station.lake&&widening(d)>0){
  const pad=pose(d,(station.reverse?-1:1)*curb(d))
  put(pad.p.x,-.052,pad.p.z,4.6,.09,9.5,0xe7d1af,cube,solid,pad.yaw)
 }
 if(station.reverse){
  // Share the shelter, sign textures and passenger geometry across the road.
  const original=stops.find(s=>s.d===d)
  const platform=original.platform.clone()
  const copies=new Map()
  function match(source,copy){
   copies.set(source,copy)
   source.children.forEach((child,i)=>match(child,copy.children[i]))
  }
  match(original.platform,platform)
  place(platform,d,-curb(d))
  platform.rotation.set(0,platform.rotation.y+Math.PI,0,'YXZ')
  scene.add(platform)
  station.platform=platform
  station.exiting=copies.get(original.exiting)
  station.exitCover=copies.get(original.exitCover)
  station.tvCrowd=copies.get(original.tvCrowd)
  station.people=original.people.map(({a,legs,arm,umbrella})=>({
   a:copies.get(a),legs:legs.map(leg=>copies.get(leg)),arm:copies.get(arm),umbrella:copies.get(umbrella)
  }))
  continue
 }
 if(station.lake){
  const {p,yaw}=(station.shore?lake.shore.point:lake.at)(d,6.8)
  g.position.copy(p);g.rotation.y=yaw
 }else place(g,d,curb(d))
 scene.add(g)
 for(let z of [-3,0,3])part(g,.65,1.6,z,.1,3.3,.1,metal)
 if(station.lake){
  for(const side of [-1,1]){
   const panel=part(g,side*.85,3.6,0,1.95,.17,7.85,station.name==='云顶村'?0xb84728:0x23636a)
   panel.rotation.z=-side*.35
   for(const z of [-3,3])part(g,side*1.21,1.63,z,.15,3.27,.15,0x794530)
  }
  part(g,0,3.93,0,.23,.22,8,0xf3c275)
 }else bodyPanel(g,3.3,0,2.95,.28,7.3,.115,0x35595d)
 for(let z of [-2.55,0,2.55])part(g,0,3.11,z,1.8,.09,.54,0xffcc72,cube,true)
 const glass=part(g,.65,1.67,0,.05,2.85,6,0x78b0ca)
 glass.material.depthWrite=false;glass.material.transparent=true;glass.material.opacity=.31
 for(let z of [-3,3])part(g,-.38,1.6,z,.085,3.3,.085,metal)
 
 part(g,.4,.65,0,.6,.16,5,0xc38859)
 if(station.hub){
  const color=station.hub==='airport'?'#00689b':'#a63e22'
  sign(g,name,0,3.73,3.65,3.28,.79,color,'#ffffff')
  for(const side of [-1,1]){
   const face=sign(g,name,side*1.51,3.3,0,4.28,.65,color,'#ffffff')
   face.rotation.y=side*Math.PI/2
  }
 }else sign(g,name,0,2.84,3.38,2.26,.49)
 for(const z of [-2.5,0,2.5])part(g,.36,.29,z,.12,.61,.44,metal)
 for(const z of [-2.92,2.92])part(g,.63,1.7,z,.13,2.7,.14,navy)
 for(let j=-2;j<=2;j++)part(g,.55,1.06+j*.135,0,.12,.102,5,0xbc7951)
 part(g,0,3.26,3.656,2.65,.066,.04,0xffdb86,cube,true)
 for(let z of [-2.6,-1.3,0,1.3,2.6])part(g,-1.19,3.13,z,.31,.045,.57,0xffdf98,cube,true)
 part(g,-1.35,3.3,0,.18,.31,7.25,0x263743)
 const people=[]
 for(let k=0;k<3;k++){
 const person=traveller(k,true,undefined,k===1?allStops.indexOf(station)%4:-1)
 g.add(person.a)
 people.push(person)
 }
 joinParts(g)
 const {a:exiting,umbrella:exitCover}=traveller(0)
 station.exitCover=exitCover
 exiting.rotation.y=-1.8
 exiting.visible=false
 g.add(exiting)
 Object.assign(station,{people,exiting,platform:g})
}
// Park pond, walking paths, sports ground and planted riverbanks.
put(34,-.18,0,11,.2,21,0xf1d597,cylinder)
put(34,-.13,0,10,.2,19,0xffffff,cylinder,water)
for(let i=0;i<38;i++){
 const a=i*Math.PI/19
 if(Math.sin(a)>0||Math.abs(Math.cos(a)*21-3.5)>8)tree(34+Math.sin(a)*9.5,Math.cos(a)*21,i%4===0)
}
for(let z=-69;z<=70;z+=6){
 tree(-54,z,rand()<.16)
 if(Math.abs(z)<52)tree(70,z,rand()<.3)
 if(Math.abs(z)<51&&Math.abs(z-45)>4){if(z>17||z<-19)tree(8,z,rand()<.26)}
}
for(let x=-5;x<100;x+=6)for(let z of [-79,79])if(z<0)tree(x,z,rand()<.2)
put(34,-.17,41,18,.19,26,0xe28664)
put(34,-.1,41,14,.12,25,0x65ae6a)
for(let z of [29,41,53])put(34,-.018,z,13,.02,.18,cream)
for(let x of [27.5,40.5])put(x,-.018,41,.18,.02,24,cream)
for(let z of [29,53]){
 put(34,1.6,z,4,.15,.15,cream)
 for(let x of [32,36])put(x,.8,z,.15,1.6,.15,cream)
}
// Pedestrian path on either side of the footbridge.
put(22,-.16,-34,4,.2,58,0xd8bf98)
put(22,-.16,37,4,.2,49,0xd8bf98)
// Interior streets and landscaped outskirts.
for(const x of [45,66]){
 put(x,-.205,0,3,.1,124,0xc5ad91)
 for(let z=-60;z<62;z+=6)put(x,-.14,z,.085,.03,2,cream)
}
for(const z of [-57,-30,29,57])put(45,-.206,z,78,.104,2.4,0xc5ad91)
for(let i=0;i<140;i++){
 const x=rand()*143-20,z=(rand()<.5?-1:1)*(90+rand()*32)
 if(x>-8&&(z<0||z>103))tree(x,z,i%9===0)
 if(i%3===0)tree(cityExtension+126+rand()*14,rand()*164-82)
}
for(let i=0;i<50;i++){
 const x=rand()*86,z=rand()*90-45
 if(x>41&&x<49)tree(49,z)
}
for(let z=-54;z<58;z+=8){
 for(let x of [78+cityExtension]){
 if(platforms.some(p=>Math.abs(p.x-x)<3&&Math.abs(p.z-z)<7))continue
 put(x,.14,z,1.5,.55,5,0x468652)
 for(let j=-2;j<=2;j++)put(x,.6,z+j,.47,.44,.58,j%2?0x7ea934:0x509342,ball)
 }
}
landmarks()
garden()
waterfront()
marketRow()
buildNewTown()
const riderHome=passengerMode?buildRiderHome():null
// Join the runway horizon to the eastern hills behind the control tower.
for(let j=0;j<9;j++)put(268+j*14,-4,-184+9*Math.cos(j),31,13+6*Math.sin(j*2),34,j%2?0x659e80:0x61a083,ball)
const airport=createAirport()
const rail=createRail()
buildLaybys()
buildScenicBays()
const sail=riverTraffic()
groundShadows()
const riderObstacles=passengerMode?riderStreetObstacles(batches):null
bake()
const query=new URLSearchParams(location.search)
const transfer=new URLSearchParams(location.hash.slice(1)).get('fleet')
const embedded=query.has('embed')&&parent!==window
let purse=passengerMode?{balance:0}:embedded?JSON.parse(new URLSearchParams(location.hash.slice(1)).get('wallet')):Wallet.read()
let lastTap=null
if(embedded){
 document.querySelector('nav a').onclick=e=>{e.preventDefault();parent.postMessage('garage','*')}
 window.addEventListener('message',e=>{
  if(e.source===parent&&e.data==='save-error')$('storageError').hidden=false
 })
}else if(!passengerMode){
 const refreshWallet=()=>{purse=Wallet.read();lastTap=null;$('income').dataset.state=''}
 window.addEventListener('pageshow',refreshWallet)
 window.addEventListener('storage',e=>{if(e.key==='yunwan.collection.1')refreshWallet()})
}
const requested=query.get('id')??purse.selected
let fleet=passengerMode?riderFleet():embedded&&transfer?JSON.parse(transfer):Wallet.active(purse,requested)
const ownedCount=fleet.length
function configureBus(i,trip,depot){
 if(i>=ownedCount)return
 const id=fleet[i].id
 if(embedded)parent.postMessage({type:'configure',id,trip,depot},'*')
 else try{
  Wallet.configure(id,trip,depot)
  if(trip===undefined){
   const url=new URL(location.href)
   url.searchParams.set('id',id)
   history.replaceState(null,'',url)
  }
 }catch{$('storageError').hidden=false}
}
if(!fleet.length)fleet=[{route:'101',color:'#ef5048'}]
fleet=fleet.slice(0,8).map(b=>({...b,route:String(b.route).slice(0,6),color:/^#[a-f0-9]{6}$/i.test(b.color)?b.color:'#ef5048'}))
let current=Math.max(0,fleet.findIndex(b=>String(b.id)===String(requested)))
function serviceBody(config){
 const model=buildBus(config)
 // Contactless reader on the entry handrail.
 part(model.g,1.42,1.01,-3.14,.067,.93,.067,metal,cylinder)
 part(model.g,1.43,1.46,-3.14,.16,.46,.37,navy)
 part(model.g,1.52,1.46,-3.14,.024,.32,.27,0x43f5ca,cube,true)
 joinParts(model.g,[...model.doors,...model.wheels,...model.lamps])
 if(model.model==='open'){
  model.deckCount=0
  model.animateDeck=openDeck(model)
 }
 return model
}
const buses=fleet.map((config,i)=>{
 const model=serviceBody(config)
 scene.add(model.g)
 return {...model,paid:0,d:i*length/fleet.length,v:0,lane:1.95,hold:0,door:0,last:null}
})
// Signal-controlled crossings on straight sections of the loop.
let simTime=0
const crossings=[91,northJoin+82,196+cityExtension,246+cityExtension,southJoin+40].map(d=>{
 const group=new T.Group()
 place(group,d,0)
 scene.add(group)
 const half=widening(d)+4.6,n=Math.floor(half-.3)
 for(let i=-n;i<=n;i++)part(group,i*.94,.028,0,.58,.015,2.5,cream)
 for(let side of [-1,1]){
 part(group,side*half,2.65,0,.09,5.5,.09,metal,cylinder)
 }
 part(group,0,5.36,0,2*half+.1,.14,.14,metal)
 part(group,1.9,4.88,0,2,.78,.33,navy)
 const red=part(group,1.46,4.88,.19,.24,.24,.12,0xff3526,ball,true)
 const green=part(group,2.34,4.88,.19,.24,.24,.12,0x20ff9a,ball,true)
 joinParts(group,[red,green])
 return {d,red,green,span:2*half+1.6,stop:false,seen:new Set(),walkers:crossingCrowd(group)}
})
function limitAtSignal(d,reverse=false,clearance=11){
 let speed=Infinity
 for(const signal of crossings){
 if(!signal.stop)continue
 const distance=wrap(reverse?d-signal.d:signal.d-d)-clearance
 if(distance>=0)speed=Math.min(speed,distance<.08?0:Math.min(Math.sqrt(5*distance),distance*2))
 }
 return speed
}
// Reuse the ten traffic slots. Each vehicle is batched once, including its trim.
const trafficWheel=new T.CylinderGeometry(1,1,1,8)
const traffic=['taxi','box','car','ambulance','pickup','car','tanker','taxi','van','car'].map((kind,i)=>{
 const g=new T.Group(); scene.add(g)
 const paint=kind==='taxi'?0xffc425:kind==='ambulance'?0xf9faf5:[cream,teal,0x6899eb,0xdf6055][i%4]
 const box=(x,y,z,w,h,d,c)=>part(g,x,y,z,w,h,d,c)
 const red=0xeb403b
 if(kind==='car'||kind==='taxi'){
 bodyPanel(g,.64,0,1.84,.83,3.9,.22,paint)
 bodyPanel(g,1.17,.11,1.65,.77,2.58,.34,0x24394e)
 bodyPanel(g,1.52,.17,1.35,.11,1.97,.05,paint)
 if(kind==='taxi'){
  box(0,1.69,0,.65,.22,.32,cream)
  box(0,1.7,0,.49,.1,.34,teal)
  for(const side of [-1,1])box(side*.92,.81,0,.035,.14,2.95,navy)
 }
 }else{
  const van=kind==='ambulance'||kind==='van'
  box(0,.61,.22,1.86,.56,4.46,paint)
  box(0,1.28,-1.21,1.83,1.24,1.57,paint)
  box(0,1.52,-1.25,1.86,.6,1.55,navy)
  box(0,1.91,-1.21,1.91,.15,1.68,paint)
  for(const side of [-1,1]){
   box(side*.9,1.51,-1.91,.085,.66,.1,paint)
   box(side*.68,.7,2.47,.41,.22,.06,red)
  }
  if(kind==='pickup'){
   box(0,.92,1,1.7,.12,2.78,navy)
   box(0,1.1,2.36,1.85,.46,.16,paint)
   for(const side of [-1,1])box(side*.85,1.1,1,.16,.46,2.88,paint)
  }else if(kind==='tanker'){
   part(g,0,1.72,1,.92,2.87,.92,0xd6e5ed,cylinder).rotation.x=Math.PI/2
   for(const z of [.12,1.88])part(g,0,1.72,z,.94,.19,.94,0xff8540,cylinder).rotation.x=Math.PI/2
   box(0,2.65,1,.55,.14,.55,navy)
  }else{
   box(0,van?1.48:1.77,1,1.93,van?1.55:2.03,2.87,cream)
   box(0,1.13,1,1.96,.21,2.91,kind==='ambulance'?red:paint)
   box(0,1.71,2.45,.045,1.14,.04,navy)
   if(kind==='ambulance'){
    box(0,2.09,-1.25,1.17,.2,.32,red)
    for(const side of [-1,1]){
     box(side*.97,1.74,1,.05,.19,.77,red)
     box(side*.97,1.74,1,.05,.77,.19,red)
    }
   }else if(van)box(0,1.73,1,1.95,.59,2.46,navy)
   else for(let j=0;j<3;j++)box(0,1.62+j*.27,1,1.95,.15,1.8-j*.38,teal)
  }
 }
 part(g,0,.61,-1.96,.89,.28,.06,navy)
 part(g,0,.46,-2,.41,.12,.04,cream)

 for(let s of [-1,1]){
 part(g,s*.62,.75,-1.97,.38,.2,.08,cream,cube,true)
 for(let z of [-1.23,1.23])part(g,s*.91,.33,z,.35,.19,.35,navy,trafficWheel).rotation.z=Math.PI/2
 }
 joinParts(g)
 return {g,kind,reverse:i%3!==1,d:i*length/10+27}
})
startFleet()
initTrips()
const country=countryTraffic()
function lineLocked(b){return b.phase!=='parked'||b.duty.state!=='rest'}
const cabin=new T.Group();camera.add(cabin);scene.add(camera)
part(cabin,0,-.48,-.86,2,.47,.22,navy)
const wheel=part(cabin,0,-.225,-.7,1,1,1,0x101f35,new T.TorusGeometry(.154,.021,8,32))
part(cabin,0,-.225,-.68,.095,.07,.04,metal)
part(cabin,0,-.225,-.68,.3,.022,.02,metal)
for(let i=0;i<6;i++)part(cabin,.22+i*.045,-.2,-.53,.033,.026,.03,i%3===0?gold:teal,cube,true)
for(let s of [-1,1])part(cabin,s*.66,0,-.69,.052,1.2,.1,navy)
part(cabin,0,.39,-.7,2,.12,.1,navy)
sign(cabin,'云湾公交',.32,-.26,-.69,.23,.06)
// Soft pools of lamplight and broken vertical reflections on wet pavement.
const halos=new T.Group()
scene.add(halos)
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff6d5');grad.addColorStop(.24,'#ffc56d88');grad.addColorStop(1,'#ffb25700')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)

 return new T.CanvasTexture(c)
}
const haloMat=new T.SpriteMaterial({map:glowTexture(),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
const brakeGlow=haloMat.clone()
brakeGlow.color.setHex(0xff1b11)
for(const b of buses){
 for(const side of [-1,1]){
  const flare=new T.Sprite(brakeGlow)
  flare.position.set(side*1.11,.98,4.38)
  flare.scale.set(1.21,1.67,1)
  b.g.add(flare)
 }
}
for(let d=0;d<length-.01;d+=lampSpacing)for(let side of [-1,1]){
 if(lampByStop(d,side)||side<0&&d>reverseEntry-10&&d<reverseExit+9)continue
 const lamp=new T.Sprite(haloMat), {p,yaw}=pose(d,side*(5.6+widening(d)))
 lamp.position.copy(p);lamp.position.y=4.9;lamp.scale.setScalar(2.4)
 halos.add(lamp)
}
for(let i=-20;i<=20;i+=2){
 const corona=new T.Sprite(haloMat)
 corona.position.set(-30+i,1.1+8.7*(1-(i/21)**2),-8.29)
 corona.scale.setScalar(1.46)
 halos.add(corona)
}
const drops=new Float32Array(27000)
for(let i=0;i<drops.length;i++)drops[i]=(rand()-.5)*44
const rainGeo=new T.BufferGeometry()
rainGeo.setAttribute('position',new T.BufferAttribute(drops,3))
rainGeo.boundingSphere=new T.Sphere(V(),40)
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbadfff,transparent:true,depthWrite:false,opacity:.27}))
const snow=new T.Points(rainGeo,new T.PointsMaterial({color:0xffffff,size:.105}))
scene.add(snow)
scene.add(rain)
// Clip precipitation in bus-local space, keeping the street visible through the glazing.
const insideBus={value:0},toBus={value:new T.Matrix4()}
for(const weather of [rain,snow]){
 weather.material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{insideBus,toBus})
  shader.vertexShader='varying vec3 busPoint; uniform mat4 toBus;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n busPoint=(toBus*modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 busPoint; uniform float insideBus;\n'+shader.fragmentShader.replace('void main() {','void main() { if(insideBus>1.5 && all(lessThan(abs(busPoint.xz),vec2(3.1,4.1))))discard; if(insideBus>.5 && all(lessThan(abs(busPoint.xz),vec2(1.4,4.3))))discard;')
 }
}
const shelterLight=new T.PointLight(0xffce8d,1.65,8)
const rimLight=new T.PointLight(0xffdaa2,.48,9)
scene.add(shelterLight,rimLight)
const light=new T.PointLight(0xffce86,1.25,18),tail=new T.PointLight(0xff2020,.55,4)
scene.add(light,tail)
let climate=0,mode=passengerMode||query.has('drive')?1:0,paused=false,rate=1,auto=true,zoom=1,orbit=0
function forecast(n){
 climate=n%5
 dome.material.uniforms.weather.value=climate
 const night=climate===2||climate===3
 $('weather').selectedIndex=climate
 scene.background=new T.Color([0xb7dceb,0xffba86,0x253864,0x2a487c,0xbbd2df][climate])
 dome.material.uniforms.horizon.value.copy(scene.background)
 dome.material.uniforms.zenith.value.setHex([0x297ed1,0x8d699a,0x081023,0x0d193c,0x889daa][climate])
 scene.fog=new T.Fog(scene.background,night?65:105,night?205:265)
 sky.intensity=night?.42:.72;sun.intensity=night?.15:.6
 sky.color.setHex(night?0x809fff:0xffffff)
 sun.color.setHex(climate===1?0xff934e:0xffe6c4)
 windows.color.setHex(night?0xffcf83:0x53748a)
 rain.visible=climate===3
 brakeGlow.opacity=night?.73:.18
 water.color.setHex(night?0x164977:0x15acc3)
 halos.visible=night
 snow.visible=climate===4
 solid.color.setHex(snow.visible?0xddefff:0xffffff)
 asphalt.specular.setHex(rain.visible?0xaaaaaa:0x151515)
 shelterLight.visible=rimLight.visible=light.visible=tail.visible=night
 for(const stop of allStops)for(const p of stop.people)p.umbrella.visible=rain.visible
}
forecast(0)
$('weather').onchange=()=>forecast($('weather').selectedIndex)
const settings=$('settings'),driverIntro=$('driverIntro')
$('settingsButton').onclick=()=>{
 keys.clear();quietEngine()
 settings.showModal()
}
settings.onclick=e=>{
 if(e.target!==settings)return
 const r=settings.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settings.close()
}
const introEnabled=()=>driverIntro.getAttribute('aria-checked')==='true'
try{driverIntro.setAttribute('aria-checked',localStorage.getItem('yunwan.driverIntro')!=='false')}catch{}
driverIntro.onclick=()=>{
 driverIntro.setAttribute('aria-checked',!introEnabled())
 try{localStorage.setItem('yunwan.driverIntro',String(introEnabled()))}catch{}
}
const childMode=$('childMode')
let assisted=true
try{assisted=localStorage.getItem('yunwan.childMode')!=='false'}catch{}
childMode.setAttribute('aria-checked',assisted)
childMode.onclick=()=>{
 assisted=!assisted
 childMode.setAttribute('aria-checked',assisted)
 try{localStorage.setItem('yunwan.childMode',String(assisted))}catch{}
}
const subtraction=$('subtraction')
function showSubtraction(enabled){
 subtraction.setAttribute('aria-checked',enabled)
 $('inverse').hidden=!enabled
}
try{showSubtraction(localStorage.getItem('yunwan.subtraction')==='true')}catch{showSubtraction(false)}
subtraction.onclick=()=>{
 showSubtraction($('inverse').hidden)
 try{localStorage.setItem('yunwan.subtraction',String(!$('inverse').hidden))}catch{}
}
let ctx,osc,gain
// Starter pulses, ignition, a short rev and the handoff to the running motor.
let ignition
function quietEngine(){
 if(gain)gain.gain.setTargetAtTime(0,ctx.currentTime,.045)
}
function startEngine(){
 if(ctx?.state!=='running')return
 const audio=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.8),ctx.sampleRate)
 const samples=audio.getChannelData(0)
 let phase=0,rumble=0
 for(let i=0;i<samples.length;i++){
  const t=i/ctx.sampleRate
  const fired=T.MathUtils.smoothstep(t,.48,.68)
  const rev=T.MathUtils.smoothstep(t,.49,.91)-T.MathUtils.smoothstep(t,.91,1.8)
  phase+=2*Math.PI*(16+29*fired+49*rev)/ctx.sampleRate
  const pulse=.5+.5*Math.sin(39*t)
  rumble=.91*rumble+.09*(Math.random()*2-1)
  const starter=(1-fired)*pulse*(.08*Math.sin(phase*12)+.48*rumble)
  const motor=Math.sin(phase)+.62*Math.sin(2*phase)+.36*Math.sin(3*phase)+rumble
  const envelope=Math.min(1,t*40,(1.8-t)*5)
  samples[i]=envelope*(starter+(.036+.085*fired)*motor)
 }
 ignition=ctx.createBufferSource()
 ignition.buffer=audio
 ignition.connect(ctx.destination)
 ignition.start()
}
const announcer=createAnnouncer(()=>ctx,introEnabled)
const lateRider=createLateRider()
window.addEventListener('pagehide',announcer.cancel)
$('sound').onclick=async()=>{
 if(!ctx){
 ctx=new AudioContext();osc=ctx.createOscillator();gain=ctx.createGain()
 gain.gain.value=0;osc.connect(gain).connect(ctx.destination);osc.start()
 }else if(ctx.state==='running'){announcer.cancel();await ctx.suspend()}else await ctx.resume()
 $('sound').setAttribute('aria-checked',ctx.state==='running')
 if(!paused && ctx.state==='running'){
  const b=buses[current], {target,dist}=next(b)
  announcer.update(b,target,dist,rate)
 }
}
let depotView=false,lookAhead=0
const cabins=new WeakMap()
let upper=false,salon,returnMode=1,tilt=-.09,aisle=0
function updateUI(){
 if(auto||!mode)lateRider.clear()
 $('go').textContent=!mode?'驾驶此车':auto?'接管驾驶':'自动驾驶'
 $('view').textContent=['跟车','驾驶舱','车厢','沙盘'][mode]
 $('pad').hidden=$('meter').hidden=$('mini').hidden=!mode
 $('inside').textContent=mode===3?'退出 C':'车厢 C'
 $('inside').setAttribute('aria-pressed',String(mode===3))
 $('inside').hidden=mode===2
 if(!buses[current].tall)upper=false
 $('deck').hidden=mode!==3||!buses[current].tall
 $('deck').textContent=upper?'下楼':'上楼'
 $('aisle').hidden=mode!==3
 if(!buses[current].trailer&&aisle===3)aisle=0
 $('aisle').textContent=['移到中段 B','移到后排 B',buses[current].trailer?'去后车厢 B':'回到前排 B','回到前排 B'][aisle]
 $('mini').hidden=!mode||mode===3
 $('rate').hidden=!!mode
 cabin.visible=mode===2
 $('route').replaceChildren()
 const badge=document.createElement('b');badge.textContent=buses[current].route
 $('route').append(badge,document.createElement('span'))
}
function changeView(m){
 depotView=false
 $('depot').textContent='云湾总站'
 if(m===3){
  upper=false
  returnMode=mode
  aisle=0
  tilt=-.09
 }
 mode=m;zoom=1;orbit=0;rate=1;$('rate').textContent='沙盘速度 1×';if(!m)auto=true;updateUI()}
$('deck').onclick=()=>{
 upper=!upper;aisle=0;tilt=-.07;orbit=upper&&buses[current].model!=='open'?Math.PI:0;zoom=1;updateUI()
}
$('aisle').onclick=()=>{
 if(mode!==3)return
 aisle=(aisle+1)%(buses[current].trailer?4:3)
 orbit=aisle>=2?Math.PI:0
 tilt=-.09
 zoom=1
 updateUI()
}
$('inside').onclick=()=>changeView(mode===3?returnMode:3)
$('view').onclick=()=>changeView((mode+1)%4)
$('depot').onclick=()=>{
 const show=(Number(depotView)+1)%3
 changeView(0)
 depotView=show
 $('depot').textContent=['云湾总站','东城总站','全城'][show]
}
$('go').onclick=()=>{
 const b=buses[current]
 if(!mode)changeView(1)
 else if(b.phase==='parked'){auto=false;requestDeparture(b)}
 else auto=!auto
 updateUI()
}
$('route').onclick=()=>openRoutes()
$('rate').onclick=()=>{rate=3-rate;$('rate').textContent='沙盘速度 '+rate+'×'}
$('pause').onclick=()=>{paused=!paused;if(paused)announcer.cancel();$('pause').textContent=paused?'继续':'暂停'}
updateUI()
const keys=new Set()
installTrips()
function press(k){
 if(passengerMode){rider.press(k);return}
 if(rescue.locked)return
 if(explorer&&['w','a','s','d','e','q'].includes(k)){keys.add(k);return}
 if(mode&&'wasd'.split('').includes(k)){
  const b=buses[current]
  if(k==='s'&&!keys.has(k)&&!paused&&!auto)lateRider.brake(b)
  if(k==='w'&&!keys.has(k)&&!b.hold&&b.door<=.05&&!paused)b.waitForGas=false
  keys.add(k);auto=false;updateUI()
 }
}
const key=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[e.key]||e.key.toLowerCase())
onkeydown=e=>{
 if(passengerMode){rider.keydown(e);return}
 if(rescue.testing&&e.key==='Escape'){rescue.endTest();return}
 if(rescue.locked){
  if(e.key==='Enter'&&!e.repeat){
   if(!$('repair').hidden)$('repair').click()
   else if(!$('towSpeed').hidden)$('towSpeed').click()
  }
  e.preventDefault();return
 }
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 if(settings.open||$('dispatch').open||$('quiz').open)return
 if(explorer){if(e.code==='Escape')leaveExplore();else press(key(e));return}
 if(e.code==='KeyC')changeView(mode===3?returnMode:3)
 else if(e.code==='KeyB'&&mode===3)$('aisle').click()
 else if(e.code==='KeyV')$('view').click()
 else if(e.code==='Escape'&&mode===3)changeView(returnMode)
 else if(e.code==='Space'){e.preventDefault();$('pause').click()}
 else press(key(e))
}
onkeyup=e=>keys.delete(key(e))
onblur=()=>keys.clear()
for(const btn of document.querySelectorAll('#pad button')){
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);press(btn.dataset.key)}
 btn.onlostpointercapture=()=>keys.delete(btn.dataset.key)
}
const canvas=renderer.domElement
const fingers=new Map()
let gesture=false
function pinchDistance(){
 const [a,b]=fingers.values()
 return Math.hypot(a.x-b.x,a.y-b.y)
}
function changeZoom(factor){
 zoom=T.MathUtils.clamp(zoom*factor,mode?.68:.55,1.6)
}
canvas.onpointerdown=e=>{
 if(fingers.size===0)gesture=false
 canvas.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
}
canvas.onpointermove=e=>{
 const finger=fingers.get(e.pointerId)
 if(!finger)return
 const distance=fingers.size===2?pinchDistance():0
 const dx=e.clientX-finger.x,dy=e.clientY-finger.y
 finger.x=e.clientX;finger.y=e.clientY
 if(passengerMode){rider.drag(dx,dy);return}
 if(distance>0){
  changeZoom(distance/Math.max(1,pinchDistance()))
  gesture=true
 }else if(fingers.size===1){
  orbit+=dx*.006
  if(explorer)explorer.pitch=T.MathUtils.clamp(explorer.pitch+dy*.005,.08,1.48)
  if(mode===3)tilt=T.MathUtils.clamp(tilt+dy*.005,-.97,.86)
  if(Math.abs(dx)>1)gesture=true
 }
}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.onwheel=e=>changeZoom(Math.exp(e.deltaY*.001))
canvas.onclick=e=>{
 if(explorer||mode||gesture)return
 let best=50,hit=-1
 buses.forEach((b,i)=>{
 const p=b.g.position.clone().project(camera),dist=Math.hypot((p.x+1)*innerWidth/2-e.clientX,(1-p.y)*innerHeight/2-e.clientY)
 if(i<ownedCount&&!b.fault&&!repairLeft(b)&&dist<best){best=dist;hit=i}
 })
 if(hit>=0)openRoutes(hit)
}
// Build only the selected vehicle's map. Changing its home changes the two
// approach roads; changing direction changes the order around the ring.
const routeLine=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x00f6ef}))
scene.add(routeLine)
let routeKey='',routePoints=[]
function updateRoute(bus){
 const key=bus.depot+'/'+bus.trip
 if(routeKey===key)return
 routeKey=key
 const points=[]
 function ring(from,to,reverse=false){
  const span=reverse?length+from-to:wrap(to-from)
  const count=Math.ceil(span/3)
  for(let i=0;i<=count;i++){
   const d=wrap(from+(reverse?-1:1)*span*i/count)
   points.push(pose(d,(reverse?-1:1)*(1.95+widening(d))).p)
  }
 }
 if(bus.scenic){
  ring(bus.exitD,lake.fork)
  const miles=bus.miles(lake.metres)
  for(let m=2;m<miles;m+=2)points.push(bus.path(bus.progressAt(m),1.95).p)
  ring(lake.merge,bus.terminal.d)
 }else ring(bus.exitD,bus.terminal.d,bus.reverse)
 routePoints=points
 routeLine.geometry.dispose()
 routeLine.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length,.82,6,false)
}
const dots=allStops.map(s=>{
 const dot=part(scene,0,0,0,2.4,1.23,2.4,s.hub==='airport'?0x58adff:s.hub?0xff873c:0xffffff,cylinder,true);if(s.lake)dot.position.copy((s.shore?lake.shore.point:lake.at)(s.d).p);else place(dot,s.d,0);return dot
})
const marker=part(scene,0,0,0,2,3,2,0xff503c,new T.ConeGeometry(1,1,8),true)
marker.rotation.x=Math.PI
const pin=document.createElement('button')
pin.style.cssText='position:fixed;transform:translate(-50%,-100%);background:#ee5147;padding:4px 12px;border:2px solid white;z-index:1'
pin.onclick=()=>changeView(1)
document.body.appendChild(pin)
const map=$('mini').getContext('2d')
function mini(bus){
 map.fillStyle='#112747';map.fillRect(0,0,240,240)
 map.save();map.translate(120,120);map.rotate(bus.g.rotation.y);map.scale(2,2)
 map.translate(-bus.g.position.x,-bus.g.position.z)
 map.fillStyle='#28567a';map.fillRect(-32,-160,22,320)
 map.strokeStyle='#415472';map.lineWidth=4
 for(let i=-120;i<80;i+=25)map.strokeRect(i,-140,25,280)
 for(let i=-120;i<140;i+=25)map.strokeRect(-140,i,220,25)
 map.fillStyle='#415472'
 for(const x of [85,147,219])map.fillRect(x-2,-70,4,140)
 for(const z of [-29,26])map.fillRect(85,z-2,134,4)
 map.fillStyle='#895b39';map.fillRect(135,78,60,56)
 map.fillStyle='#3b7866';map.fillRect(166,32,48,30)
 map.fillStyle='#815a3f';map.fillRect(99+cityExtension,-36,50,51)
 map.fillStyle='#2879ab';map.fillRect(168,-126,149,7);map.fillRect(208,-100,43,18)
 map.fillStyle='#be5836';map.fillRect(215,80,54,16)
 map.beginPath()
 updateRoute(bus)
 for(const p of routePoints)map.lineTo(p.x,p.z)
 for(const path of [bus.paths.inbound,bus.paths.parking,bus.paths.outbound])for(const p of path.getPoints(30))map.lineTo(p.x,p.z)
 map.strokeStyle='#39f0eb';map.lineWidth=3;map.stroke()
 for(let s of allStops){if(!serves(bus,s))continue;let p=s.lake?bus.path(s.d).p:pose(s.d,bus.reverse?-1.95-widening(s.d):0).p;map.fillStyle=s.hub==='airport'?'#7acfff':s.hub?'#ffb16a':'white';map.beginPath();map.arc(p.x,p.z,s.hub?4:3,0,7);map.fill()}
 map.restore();map.fillStyle='white';map.beginPath();map.moveTo(120,99);map.lineTo(133,133);map.lineTo(120,126);map.lineTo(107,133);map.fill()
}
function next(b){
 if(!onRing(b))return {target:b.phase==='inbound'||b.phase==='unload'?b.terminal:b.firstStop,dist:0}
 if(b.k!==null){
  for(const target of b.destinations){
   const dist=b.miles(target.d)-b.miles(b.k)
   if(dist>=0||dist>-3&&target!==b.last)return {target,dist}
  }
  return {target:stops[3],dist:b.miles(lake.metres)-b.miles(b.k)+stops[3].d-lake.merge}
 }
 if(b.scenic&&b.d<=lake.fork&&b.d>stops[1].d&&(b.last===stops[1]||b.d>stops[1].d+3))
  return {target:b.destinations[0],dist:lake.fork-b.d+b.miles(b.destinations[0].d)}
 let target,dist=Infinity
 for(let s of b.reverse?reverseStops:stops){
 if(!serves(b,s))continue
 let delta=ahead(b,s.d)
 if(delta>length-3&&s!==b.last)delta-=length
 if(delta<dist){dist=delta;target=s}
 }
 const gate=passengerMode||b.reverse&&!b.returning?Infinity:ahead(b,b.terminal.d)
 if(gate<dist)return {target:b.terminal,dist:gate}
 return {target,dist}
}
// Blend by distance so stopping or pausing also holds the camera still.
function roadBlend(b){
 if(b.phase==='outbound')return T.MathUtils.smoothstep(b.progress-b.paths.outbound.metres,-6,12)
 if(!onRing(b))return 0
 if(b.reverse)return (b.returning?1:T.MathUtils.smoothstep(wrap(b.exitD-b.d),-6,12))*(b.returning?T.MathUtils.smoothstep(ahead(b,b.terminal.d),0,15):1)
 return T.MathUtils.smoothstep(wrap(b.d-b.exitD),-6,12)*T.MathUtils.smoothstep(ahead(b,b.terminal.d),0,15)
}
// Use elapsed simulation time for both the animation and the fare ledger.
const tapTime=i=>4.9+i*2.45
function beginBoarding(b,duration=13){
 b.hold=b.boardingDuration=duration
 b.paid=0

 b.cards=Math.random()<.5?['普通卡','老年卡','学生卡']:['老年卡','普通卡','学生卡']
}
function boardingPose(b,i,arm){
 const t=b.boardingDuration-b.hold-tapTime(i)
 const raise=T.MathUtils.smoothstep(t,-.5,-.04)*(1-T.MathUtils.smoothstep(t,.19,.49))
 arm.rotation.z=-.3-raise*(1.22+(1-arm.parent.scale.x)*2)
 return .75*T.MathUtils.smoothstep(t,-1.39,-.38)+.25*T.MathUtils.smoothstep(t,.22,.58)
}
let rewardTimer
function showReward(text){
 clearTimeout(rewardTimer)
 $('reward').textContent=text
 $('reward').hidden=false
 rewardTimer=setTimeout(()=>$('reward').hidden=true,3800)
}
function deposit(fare,bonus=0){
 const amount=fare+bonus
 lastTap=null
 if(embedded){
  parent.postMessage({fare,bonus},'*')
  purse.balance+=amount
 }else Object.assign(purse,Wallet.credit(amount))
 if(purse.wish){
  const goal=Wallet.design(purse.wish)
  if(purse.balance>=goal.price&&purse.balance-amount<goal.price)
   showReward('★ 攒够啦！可以去买'+goal.name+'了')
 }
}
function collectFares(b,player){
 const boarding=b.hold>0&&(b.phase==='loading'||onRing(b))
 const elapsed=boarding?b.boardingDuration-b.hold:0
 const count=b.phase==='loading'?b.waiters.length:b.last?.people?.length||0
 while(boarding&&b.paid<count&&elapsed>=tapTime(b.paid)){
  const amount=1+Math.floor(Math.random()*10)
  b.paid++
  if(b.animateDeck)b.deckCount=Math.min(8,b.deckCount+1)
  if(!player||!mode||auto||explorer)continue
  try{
   deposit(amount)
   lastTap={b,amount,cards:b.cards,index:b.paid}
  }catch{
   $('saving').textContent='钱包保存失败，请检查存储空间'
   continue
  }
  if(!rescue.speaking){
   if(!paused&&!settings.open&&!$('dispatch').open)announcer.payment(amount,b.cards[b.paid-1],rate>1)
  }
 }
 if(!player)return
 const amount=lastTap?.b===b?lastTap.amount:0
 const since=elapsed-tapTime(b.paid-1)
 const upcoming=boarding&&b.paid<count&&tapTime(b.paid)-elapsed<.69
 const received=boarding&&amount>0&&lastTap.cards===b.cards&&lastTap.index===b.paid&&since<1.7
 const panel=$('income')
 panel.classList.toggle('tapping',upcoming)
 panel.classList.toggle('received',received)
 const key=[current,purse.balance,b.paid,upcoming,received,boarding].join('/')
 if(panel.dataset.state===key)return
 panel.dataset.state=key
 if(purse.wish){
  const v=Wallet.design(purse.wish),left=v.price-purse.balance
  $('saving').innerHTML='♥ '+v.name+(left>0?' · 还差 '+left+' 元':' · 攒够啦！')+'<progress value="'+purse.balance+'" max="'+v.price+'"></progress>'
 }else $('saving').replaceChildren()
 $('total').textContent=purse.balance.toLocaleString('zh-CN')+' 元'
 $('fareStatus').textContent=upcoming?'请刷卡':received?b.cards[b.paid-1]+' · 到账 '+amount+' 元':'我的钱包'
 $('inverse').textContent=amount?purse.balance+' − '+amount+' = '+(purse.balance-amount)+' 元':''
 $('equation').textContent=amount?(purse.balance-amount)+' + '+amount+' = '+purse.balance+' 元':'等待乘客刷卡'
}
// The last few metres are a slow approach. All traffic limits still apply afterwards.
function approachSpeed(b,dist,dt,speed){
 if(dist>50)return speed
 const d=Math.max(0,dist)
 if(keys.has('s')){
  if(dt&&b.v>0&&d<=15)b.brakeTime=(b.brakeTime||0)+dt
  if(speed<.35&&b.brakeTime>=.08&&d<=5)b.brakeError=Math.min(b.brakeError??Infinity,d)
 }else if(d<=5&&!keys.has('w')){
  speed=Math.max(speed,Math.min(1.3,b.v+1.5*dt))
 }
 // v² = 2as, taper to a walking pace near the centre of the bay.
 return Math.min(speed,Math.sqrt(4*d),.32*d+.85,1.25*d)
}
function parkingResult(b){
 const error=b.brakeError??Infinity
 const amount=error<=1?3:error<=5?2:0
 showReward(amount===3?'★★★ 完美停车  +3 元':amount===2?'★★ 主动刹车  +2 元':'★ 平稳到站')
 if(amount)try{deposit(amount)}catch{$('storageError').hidden=false}
}
const bay=new T.Group()
const bayFill=new T.MeshBasicMaterial({transparent:true,opacity:.35,depthWrite:false})
const bayEdge=new T.MeshBasicMaterial({color:0xffffff})
function stripe(x,z,w,h,mat){
 const tile=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 tile.rotation.x=-Math.PI/2
 tile.position.set(x,mat===bayFill?0:.012,z)
 bay.add(tile)
}
stripe(0,0,3.2,10,bayFill)
for(const side of [-1,1]){
 stripe(side*1.55,0,.1,10,bayEdge)
 stripe(0,side*4.94,3.2,.12,bayEdge)
}
bay.visible=false
scene.add(bay)
// Raised chevrons face the camera so they stay readable around bends.
const beacon=new T.Group()
scene.add(beacon)
beacon.visible=false
const arrowShape=new T.Shape()
arrowShape.moveTo(-1,.53)
for(const [x,y] of [[0,.06],[1,.53],[1,.02],[0,-.52],[-1,.02]])arrowShape.lineTo(x,y)
arrowShape.closePath()
const arrowGeo=new T.ExtrudeGeometry(arrowShape,{depth:.18,bevelThickness:.035,bevelSize:.035,bevelSegments:2})
const arrowFace=new T.MeshBasicMaterial()
const arrowRim=new T.MeshBasicMaterial({color:0xffffff})
const arrowBack=new T.MeshBasicMaterial({color:0x093341})
for(const y of [0,.89]){
 for(const [material,width,height,z] of [[arrowBack,1.14,1.34,-.17],[arrowRim,1.075,1.18,-.08],[arrowFace,1,1,0]]){
  const layer=new T.Mesh(arrowGeo,material)
  layer.scale.set(width,height,1)
  layer.position.set(0,y,z)
  beacon.add(layer)
 }
}
const aura=new T.Sprite(new T.SpriteMaterial({map:haloMat.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
aura.position.set(0,.45,.29)
beacon.add(aura)
const gentleMotion=matchMedia('(prefers-reduced-motion: reduce)')
function drawBeacon(){
 beacon.visible=bay.visible&&(mode===1||mode===2)&&!explorer
 $('note').classList.toggle('approaching',beacon.visible&&!buses[current].hold&&!buses[current].waitForGas)
 if(!beacon.visible)return
 const wave=gentleMotion.matches ? .5 : .5+.5*Math.sin(simTime*4)
 beacon.position.copy(bay.position)
 beacon.position.addScaledVector(baySide.set(1,0,0).applyQuaternion(bay.quaternion),1.64)
 beacon.position.y+=4.5+wave*.42
 beacon.quaternion.copy(camera.quaternion)
 const scale=T.MathUtils.clamp(camera.position.distanceTo(beacon.position)/25,.82,2.1)
 beacon.scale.setScalar(scale)
 arrowFace.color.copy(bayFill.color).multiplyScalar(.86+.45*wave)
 aura.material.color.copy(bayFill.color)
 aura.material.opacity=.24+wave*.42
 aura.scale.setScalar(4.3+wave*.85)
}
const baySide=new T.Vector3()
function showBay(b,target,dist,enabled){
 const parked=b.hold>0||b.waitForGas
 const stop=parked?b.last:target
 bay.visible=!!(enabled&&onRing(b)&&stop&&!stop.terminal&&(parked||dist<=50))
 if(!bay.visible)return
 const {p,yaw,pitch=0}=stop.lake?b.path(stop.d,2.15):pose(stop.d,(b.reverse?-1:1)*(2.15+widening(stop.d)))
 bay.position.copy(p);bay.position.y+=.085
 bay.rotation.set(pitch,yaw+(b.reverse?Math.PI:0),0,'YXZ')
 bayFill.color.setHex(parked?0x319fff:dist<=15?0x13ef88:0xffc431)
}
function step(b,dt){
 if(rescue.skip(b))return
 const player=b===buses[current],manual=player&&!auto
 if(b.phase==='parked'&&b.duty.state==='rest'&&b.pending)setTrip(b,b.pending.trip,b.pending.depot)
 let {target,dist}=next(b)
 const grade=Math.sin(b.grade||0)
 const steer=Number(keys.has('d'))-Number(keys.has('a'))
 const before=b.v
 if(b.resumeBrake&&(!manual||keys.has('w')))b.resumeBrake=false
 const help=manual&&assisted&&onRing(b)
 if(!help){
  b.waitForGas=false;b.brakeTime=0;b.brakeError=null
 }else if(b.hold>0)b.waitForGas=true
 if(!onRing(b)){
  if(dt)serviceYard(b,dt)
 }else{
 if(b.hold>0){
  // Public services keep their dwell time when a passenger boards. Only
  // hold the last part of the stop if the child is still in the doorway.
  if(passengerMode&&b===viewHold)b.hold=Math.max(1.4,b.hold-dt)
  else b.hold=Math.max(0,b.hold-(b===viewHold?0:dt))
  if(!b.hold&&manual&&mode&&!explorer)lateRider.depart(b)
 }
 else if(dt&&!target.terminal&&(help?dist<=.23:Math.abs(dist)<2.5)&&b.v<.35&&b.lane>=1.3){
 if(help){
  b.waitForGas=true
  parkingResult(b)
  b.brakeTime=0;b.brakeError=null
 }
 if(passengerMode&&target.d===stops[0].d)b.laps++
 beginBoarding(b,passengerMode?18:target.lookout?14:13);b.last=target;if(target.lake)b.k=target.d+.01;else b.d=target.d+(b.reverse?-.01:.01);b.v=0

 }
 if(manual&&lateRider.stopping(b))b.v=Math.max(0,b.v-7*dt)
 else if(b.hold>0||b.door>.05||b.waitForGas||b.resumeBrake)b.v=0
 else if(manual){
  const speed=T.MathUtils.clamp(b.v+dt*((keys.has('s')?-7:keys.has('w')?3:-.45)-9.81*grade),0,14)
  b.v=help&&!target.terminal?approachSpeed(b,dist,dt,speed):speed
 }
 else{
 const shortcut=b.trip==='lake'&&b.k>lake.shore.start&&b.k<lake.shore.end
 const speedLimit=shortcut?lake.shore.speeds[Math.floor(b.miles(b.k)-lake.shore.start)]:
  b.k===null?9:lake.speeds[Math.floor(b.k)]
 const desired=Math.min(speedLimit,9-8*Math.max(0,grade),Math.sqrt(Math.max(0,5*(dist-.25))))
 b.v+=T.MathUtils.clamp(desired-b.v,-4*dt,(2.8-9.81*grade)*dt)
 }
 if(target.terminal)b.v=Math.min(b.v,Math.sqrt(6*dist),dist*2)
 const touring=b.k!==null
 b.v=Math.min(b.v,mergeLimit(b),shoreLimit(b))
 if(!touring)b.v=Math.min(b.v,limitAtSignal(b.d,b.reverse))
 if(!touring){
  if(!passengerMode)b.v=Math.min(b.v,reserveLane(b))
  for(const car of traffic)if(sharesLane(b,car))b.v=Math.min(b.v,Math.max(0,(ahead(b,car.d)-8)*.8))
 }
 for(const o of buses){
  if(o===b||!onRing(o))continue
  const gap=routeSeparation(b,o)
  b.v=Math.min(b.v,Math.max(0,(gap-(o.trailer?16:passengerMode?12:10))*.7))
 }
 serviceEvents.road(b,dt)
 if(b.fault)b.v=Math.min(b.v,5)
 const move=b.v*dt
 if(touring){
  b.k=b.progressAt(b.miles(b.k)+move)
  if(b.k>=lake.metres){b.d=lake.merge+b.k-lake.metres;b.k=null}
 }else{
  b.d=wrap(b.d+(b.reverse?-move:move))
  if(b.reverse&&b.d<b.terminal.d)b.returning=true
  if(b.scenic&&b.d>=lake.fork&&b.d<lake.merge){b.k=b.d-lake.fork;b.d=lake.fork}
 }
 if(!manual||!lateRider.stopping(b))
  b.lane=manual?T.MathUtils.clamp(b.lane+steer*dt*2,1.3,2.77):T.MathUtils.damp(b.lane,dist<16||b.hold?1.95+.75*T.MathUtils.smoothstep(wrap(b.d-b.exitD),0,8):1.95,3,dt)
 b.grade=0
 if(b.k!==null){
  const {p,yaw,pitch}=b.path(b.k,b.lane)
  rescue.makeRoom(p,b.path,b.k,1)
  b.g.position.copy(p);b.g.rotation.y=yaw;b.grade=pitch
 }else{
  place(b.g,b.d,(b.reverse?-1:1)*(b.lane+widening(b.d)))
  if(b.reverse)b.g.rotation.y+=Math.PI
 }
 if(player&&!passengerMode)lateRider.update(b,move,dt)
 if(b.k===null)rescue.yieldLane(b.g,b.reverse,b.d)
 if(dt)rescue.check(b)
 if(dt&&target.terminal&&dist<.3&&!(manual&&lateRider.stopping(b))&&!buses.some(o=>o.depot===b.depot&&entering(o))&&(b.reverse||!gateBusy(b,b.terminal.d))){
  movingOn(b,'inbound');yardPose(b)
 }
 }
 if(!passengerMode)collectFares(b,player)
 if(b.animateDeck){
  if(b.empty&&b.phase!=='loading')b.deckCount=0
  b.animateDeck(b,simTime)
 }
 b.g.scale.setScalar(mode?1:1+.25*roadBlend(b))
 b.g.rotation.x=T.MathUtils.damp(b.g.rotation.x,(b.grade||0)+(b.v<before?-.018:0),10,dt)
 const driverDoor=b.phase==='parked'&&(b.duty.state==='leave'&&b.duty.time<1.5||
  b.duty.state==='return'&&b.duty.z<89.8||b.duty.state==='starting')
 b.door=T.MathUtils.damp(b.door,b.hold>.6||driverDoor||player&&lateRider.opening(b)?1:0,8,dt)
 b.doors.forEach((door,i)=>door.position.z=-3.39+(i?1:-1)*(.34+b.door*.62))
 for(let w of b.wheels)w.rotation.x-=b.v*dt*2
 if(!b.fault)for(let lamp of b.lamps)lamp.material.color.setHex(b.v<before||b.hold?0xff733a:0xff4827)
 b.g.visible=!player||mode<2
 if(passengerMode)return
 if(player&&!rescue.locked){
 showBay(b,target,dist,help)
 const crossing=pedestrianAhead(b)
 const status=yardLabel(b)
 $('tour').textContent=itineraries[b.trip].short+'线 ▾'
 $('lookout').hidden=!(b.paid===3&&b.hold>1.2&&b.last?.lookout&&!explorer)
 $('route').lastChild.textContent=itineraries[b.trip].name+(!mode&&!status?'':' · ')+(status||(!mode?'':b.hold?b.last.name+' · '+(b.hold>.6?'上下客':'关门'):'下一站 · '+target.name+' '+Math.max(0,Math.round(dist))+' m'))
 $('speed').textContent=Math.round(b.v*3.6)
 const resting=b.phase==='parked'&&b.duty.state==='rest'
 $('go').classList.toggle('resting',resting)
 $('go').textContent=!mode?'驾驶此车':resting?'现在发车':b.phase==='parked'?status:auto?'接管驾驶':'自动驾驶'
 const chase=lateRider.hint()
 const announcement=paused||explorer||settings.open||$('dispatch').open||$('quiz').open||rescue.speaking?'':chase||announcer.update(b,target,dist,rate)
 $('note').hidden=!!depotView||!announcement&&!paused&&!crossing&&!status&&(!mode||auto)
 const drivingHint=b.hold ? b.last.name+' · '+(b.hold>.6?'乘客上下车':'关门出发') : 'W 加速 · S 刹车 · A / D 调整车位'
 const hint=crossing?(crossing.stage==='walking'?'礼让行人 · 等待行人通过':'斑马线前 · 自动减速'):status?b.terminal.name+' · '+(b.laps?'已完成 '+b.laps+' 趟':'自动调度中'):drivingHint
 const assistHint=b.resumeBrake?'已修好 · 按加速继续本趟':!help?'':b.waitForGas?
  (b.hold||b.door>.05?'':keys.has('w')?'松开加速，再按一次出发':'按加速出发 · W'):
  target.terminal||dist>50?'':dist<=5&&keys.has('s')&&b.v<.35?'松开刹车，自动靠站':
  dist<=15?'绿色停车区 · 轻踩刹车试试':'即将进站 · 辅助减速'
 $('note').textContent=paused?'已暂停':resting&&mode?'司机在休息室 · 按「现在发车」出发':chase||(crossing?hint:assistHint||announcement||hint)
 const serviceNotice=serviceEvents.notice(b)
 if(serviceNotice&&mode&&!paused){$('note').hidden=false;$('note').textContent=serviceNotice}
 wheel.rotation.z=-steer*.45
 if(osc){
  osc.frequency.value=45+b.v*10
  gain.gain.setTargetAtTime(paused||b.phase==='parked'?0:.025,ctx.currentTime,.045)
  if(ignition&&(b.duty.state!=='starting'||paused)){ignition.stop();ignition=null}
 }
 }
}
const entryCamera=new T.PerspectiveCamera(43,1,.05,40)
function drawBoardingView(bus){
 const box=$('boardingView')
 const show=!passengerMode&&!explorer&&mode!==0&&bus.hold>1.45&&(bus.phase==='loading'||onRing(bus))&&bus.boardingDuration-bus.hold>2.75&&innerHeight>315
 if(box.hidden===show)box.hidden=!show
 if(show)box.classList.toggle('compact',mode===1&&!!bus.last?.hub)
 if(!show)return
 const r=box.getBoundingClientRect()
 entryCamera.aspect=r.width/r.height
 entryCamera.updateProjectionMatrix()
 entryCamera.position.copy(bus.g.localToWorld(V(3.45,2.3,-1.44)))
 entryCamera.lookAt(bus.g.localToWorld(V(1.84,1.38,-3.3)))
 const visible=bus.g.visible,driver=cabin.visible
 bus.g.visible=true;cabin.visible=false
 const rect=new T.Vector4(r.left,innerHeight-r.bottom,r.width,r.height)
 renderer.setViewport(rect);renderer.setScissor(rect);renderer.setScissorTest(true)
 renderer.render(scene,entryCamera)
 renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
 bus.g.visible=visible;cabin.visible=driver
}
const lens=cityLens(renderer,scene,camera)
const clock=new T.Clock()
function frame(){
 requestAnimationFrame(frame)
 const elapsed=clock.getDelta()
 // The quiz is a DOM overlay on a frozen scene. Keep the clock current without
 // rerendering the same WebGL frame (including reflections and the door camera).
 if(($('quiz').open||rider?.frozen)&&!redrawOnResize)return
 redrawOnResize=false
 const dt=paused||$('dispatch').open||settings.open?0:Math.min(.1,elapsed)*rate
 if(rider?.fastWait&&dt){
  // Advance the whole city, preserving lights, queues and timetables. Bound
  // the extra work on slower WebViews and stop at the first real approach.
  const deadline=performance.now()+2.5
  for(let i=0;i<12&&rider.fastWait;i++){
   simulate(.1)
   if(performance.now()>=deadline)break
  }
 }else if(rider){
  for(let i=0,n=rider.speed;i<n;i++)simulate(dt)
 }else simulate(dt)
 drawFrame(dt,Math.min(.1,elapsed))
}
// Roll once as the bus pulls up, early enough to see the aircraft coming
// in while moving. A through bus gets a longer approach instead.
function watchFlight(bus){
 if(!mode||explorer||rescue.locked||bus.k!==null||!onRing(bus)||bus.flightLap===bus.laps)return
 const stop=bus.reverse?reverseAirport:hubs[0]
 if(serves(bus,stop)){
  if(!(bus.hold&&bus.last===stop)&&!(bus.v>0&&ahead(bus,stop.d)<=4))return
 }else if(ahead(bus,stop.d)>60)return
 bus.flightLap=bus.laps
 if(Math.random()<.75)airport.launch(Math.random()<.5)
}
function sharesLane(bus,car){
 if(bus.reverse!==car.reverse||bus.k!==null||!onRing(bus))return false
 // Start leaving room for the merge while both lanes are still full width.
 const d=bus.d-cityExtension,c=car.d-cityExtension
 return d<214||d>283||c<209||c>288
}
function simulate(dt){
 if($('quiz').open||settings.open||rider?.frozen)return
 if(rescue.testing){rescue.rehearseFrame(dt);return}
 simTime+=dt
 airport.update(dt)
 rail.update(dt)
 sail(simTime)
 lake.traffic(simTime)
 country(simTime)
 for(const s of crossings)updateCrossing(s,dt)
 rescue.advance(dt)
 for(const b of buses){
  step(b,dt)
  if(b.trailer&&(b.g.visible||b===buses[current]))trackTrailer(b)
 }
 if(dt){
  if(rider)rider.update(dt)
  watchFlight(buses[current])
  if(!passengerMode)offerQuiz()
 }
 for(const s of allStops){
 const bus=buses.find(b=>b.last===s&&b.hold)
 const ridingHere=bus&&rider?.room&&bus===rider.bus
 if(!s.lake||passengerMode){
  const range=s.platform.position.distanceToSquared(camera.position)
  s.platform.visible=!!bus&&!passengerMode||range<88*88||(!mode&&!explorer&&!depotView&&!s.reverse)
  if(!s.platform.visible)continue
 }
 const out=bus?T.MathUtils.clamp((bus.boardingDuration-bus.hold-.4)/2.5,0,1):0
 const child=passengerMode&&!rider.room&&rider.walk.station===s?s.platform.worldToLocal(rider.walk.pos.clone()):null
 const tap=bus?s.platform.worldToLocal(bus.g.localToWorld(V(2.14,.3,-3.39))):null
 s.exiting.visible=out>0&&out<1&&!ridingHere
 s.exitCover.visible=rain.visible
 s.exiting.position.set(-2.86+out*2,0,1+out*3)
 s.people.forEach(({a,legs,umbrella,arm},i)=>{
 const t=bus?boardingPose(bus,i,arm):0
 if(!bus)arm.rotation.z=-.3
 a.visible=t<1&&!ridingHere
 const waitingX=(passengerMode?[-.42,-.28,-.42]:[-1.72,-.65,-1.76])[i]
 const walk=Math.min(1,t/.75),enter=T.MathUtils.smoothstep(t,.75,1)
 a.position.set(T.MathUtils.lerp(waitingX,(tap?.x??0)-i*.08,walk)-enter,
  .024*Math.abs(Math.sin(simTime*10))*Number(t>0)+(tap?.y??0)*walk+.16*enter,
  T.MathUtils.lerp(i*2.23-1.9,tap?.z??0,Math.min(1,t/.68)))
 // Leave the child's view clear when other passengers pass right by.
 if(child&&(a.position.x-child.x)**2+(a.position.z-child.z)**2<.92**2)a.visible=false
 a.rotation.y=t>0?-1.32*(1-T.MathUtils.smoothstep(t,.35,.7)):.83+.11*i
 legs.forEach((leg,k)=>leg.rotation.z=t>0?Math.sin(simTime*10+k*Math.PI)*.43:0)
 umbrella.visible=rain.visible&&t<.15
 umbrella.rotation.x=.06*Math.sin(simTime*1.7+i)
 })
 }
 for(const car of traffic){
  let speed=Math.min(6,serviceEvents.limit(car),limitAtSignal(car.d,car.reverse,5),passengerMode?mergeLimit(car):reserveLane(car))
  for(const bus of buses)if(sharesLane(bus,car))speed=Math.min(speed,Math.max(0,(ahead(car,bus.d)-(bus.trailer?14:8))*.8))
  for(const other of traffic)if(other!==car&&other.reverse===car.reverse)speed=Math.min(speed,Math.max(0,ahead(car,other.d)-6))
  car.d=wrap(car.d+(car.reverse?-1:1)*speed*dt)
  place(car.g,car.d,car.reverse?-2:2)
  rescue.yieldLane(car.g,car.reverse,car.d)
  if(car.reverse)car.g.rotation.y+=Math.PI
 }
}
// During the dwell only, ease the default chase camera out to include the
// interchange. Leave the cab, passenger views and user-controlled orbit alone.
function interchangeView(bus,eye,aim){
 if(!bus.hold||!bus.last?.hub||!onRing(bus))return
 const smooth=T.MathUtils.smoothstep
 const amount=smooth(Math.min(bus.hold,bus.boardingDuration-bus.hold),0,2.1)*
  (1-smooth(Math.abs(orbit),.02,.28))*(1-smooth(Math.abs(zoom-1),.02,.24))
 if(!amount)return
 if(bus.last.hub==='airport'){
  const height=9.6+(airport.active?13.8*smooth(airport.position.x,183,246):0)
  eye.lerp(V(bus.reverse?236:218,height,-42),amount)
  const aircraft=airport.position
  const track=airport.active?smooth(aircraft.x,102,181)*(1-smooth(aircraft.x,248,290)):0
  const focal=V(229,2.75,-85)
  focal.lerp(aircraft,.23*track)
  aim.lerp(focal,amount)
 }else{
  eye.lerp(V(bus.reverse?232:247,7.7,44),amount)
  aim.lerp(rail.focus,amount)
 }
 eye.y+=14*amount*(1-amount)
}
function drawFrame(dt,elapsed=dt){
 const bus=buses[current],g=bus.g,p=g.position
 const serviceView=mode&&!explorer&&!rescue.locked&&serviceEvents.show(bus)
 const followDriver=mode&&bus.phase==='parked'&&!explorer
 if(followDriver||serviceView)g.visible=true
 cabin.visible=mode===2&&!followDriver&&!serviceView
 const near=passengerMode?.06:explorer?.12:mode>=2?.06:mode===1?.36:4
 const fov=passengerMode?(camera.aspect<.95?87:74):serviceView?54:followDriver?60:mode===3?T.MathUtils.clamp((camera.aspect<.9?112:74)*zoom,44,114):54
 if(camera.near!==near||camera.fov!==fov){
  camera.fov=fov
  camera.near=near
  camera.updateProjectionMatrix()
 }
 g.updateMatrixWorld(true)
 lookAhead=T.MathUtils.damp(lookAhead,pedestrianAhead(bus)?1:0,3,dt)

 marker.position.copy(p);marker.position.y+=7
 const overview=!mode&&!explorer&&!depotView
 marker.visible=overview
 if(overview)updateRoute(bus)
 routeLine.visible=overview
 dots.forEach((m,i)=>m.visible=overview&&serves(bus,allStops[i]))
 if(rider)rider.cameraView()
 else if(rescue.locked)rescue.cameraView()
 else if(serviceView)serviceEvents.cameraView(bus)
 else if(explorer)freeCamera(elapsed)
 else if(followDriver){
  const x=bayX(bus.bay),z=bus.duty.z
  const office=T.MathUtils.smoothstep(z,96,106)
  camera.position.copy(yardPoint(bus.east,x+2.26+office*2.29,2.75+office*.55,z-4.25-office*1.5))
  camera.lookAt(yardPoint(bus.east,x+1.85,1.41+office*.54,z))
 }
 else if(depotView){
 const r=zoom*Math.max(55,65/camera.aspect)
 const east=depotView===2
 camera.position.copy(yardPoint(east,21+Math.sin(orbit+.21)*r*.76,r*.65,90-Math.cos(orbit+.21)*r*.76))
 camera.lookAt(yardPoint(east,21,0,89))
 }else if(!mode){
 const portrait=camera.aspect<.9
 const focus=136
 if(bus.scenic){
 const r=zoom*Math.max(526,535/camera.aspect)
 camera.position.set(66+Math.sin(orbit)*r*.82,r*.74,-105+Math.cos(orbit)*r*.82)
 camera.lookAt(66,0,-105)
 }else{
 const a=orbit-.14,r=zoom*Math.max(278,Math.min(725,380/camera.aspect))
 camera.position.set(focus+Math.sin(a)*r*.82,r*(portrait?.8:.62),20+Math.cos(a)*r*(portrait?.63:.82))
 camera.lookAt(focus,0,20)
 }
 }else if(mode===1){
 const a=g.rotation.y+orbit
 const blend=roadBlend(bus)
 const chaseDistance=bus.trailer?23:16
 const chase=V(Math.sin(a)*chaseDistance*zoom-.62*Math.cos(a),(bus.model==='open'?6.5:bus.trailer?5:bus.tall||['rocket','digger','dino'].includes(bus.model)?4:2.33)+1.85*zoom,Math.cos(a)*chaseDistance*zoom+.62*Math.sin(a)).add(p)
 chase.lerp(g.localToWorld(V(-3.5,11.5,11.5)),lookAhead)
 if(bus.k!==null){
  const k=bus.k
  const tunnel=T.MathUtils.smoothstep(k,lake.tunnelStart-19,lake.tunnelStart-1)*(1-T.MathUtils.smoothstep(k,lake.tunnelEnd+16,lake.tunnelEnd+32))
  const behind=(n,l)=>bus.path(bus.progressAt(bus.miles(k)-n),l)
  const back=behind(bus.trailer?21:14,bus.lane-.75).p
  back.y+=4.8
  // Track the actual arc through hairpins instead of sweeping into the hillside.
  const bend=T.MathUtils.smoothstep(Math.abs(Math.sin(behind(12).yaw-bus.path(k).yaw)),.18,.8)
  const follow=T.MathUtils.smoothstep(k,14,32)*(1-T.MathUtils.smoothstep(k,lake.metres-34,lake.metres-12))
  const arc=behind((bus.trailer?22:15)*zoom,bus.lane-.6).p
  arc.y=p.y+(bus.tall?6:4.7)
  chase.lerp(arc,bend*follow*(1-T.MathUtils.smoothstep(Math.abs(orbit),0,.66)))
  chase.lerp(back,tunnel)
  const open=T.MathUtils.smoothstep(Math.min(k,lake.metres-k),0,22)*(1-tunnel)
  chase.y+=open*(2.3-8*bus.grade)
 }
 const target=g.localToWorld(V(camera.aspect<.9?.14:-2.21,bus.tall?2.82:1.98,-8).lerp(V(-1.5,.8,-6),lookAhead))
 camera.position.copy(p).add(V(Math.sin(orbit+.31)*13*zoom,10*zoom,Math.cos(orbit+.31)*13*zoom)).lerp(chase,blend)
 const aim=V(p.x,1,p.z-2).lerp(target,blend)
 interchangeView(bus,camera.position,aim)
 camera.lookAt(aim)
 }else if(mode===3){
 if(!cabins.has(bus))cabins.set(bus,[])
 const decks=cabins.get(bus)
 salon=decks[Number(upper)]??=passengerCabin(bus,upper)
 salon.update(bus,simTime,orbit,tilt,aisle)
 }else{
 camera.position.copy(g.localToWorld(V(-.45,2.3,-3.6)))
 camera.lookAt(g.localToWorld(V(-.45,1.65,-18)))
 }
 const shade=lake.exposure(camera),night=climate===2||climate===3
 sky.intensity=(night?.42:.72)*(1-.29*shade)
 sun.intensity=(night?.15:.6)*(1-.35*shade)
 scene.fog.near=mode?92:camera.position.y+290
 scene.fog.far=mode?402:scene.fog.near+380
 sun.target.position.copy(rider?camera.position:mode?p:V(depotView===2?eastOffset+91:32,0,0))
 sun.position.copy(sun.target.position).add(V(-66,91,55))
 light.position.copy(g.localToWorld(V(0,3,-9)))
 tail.position.copy(g.localToWorld(V(0,1,5)))
 rimLight.position.copy(g.localToWorld(V(0,4,7)))
 const nearest=stops.reduce((a,b)=>Math.abs(wrap(a.d-bus.d+length/2)-length/2)<Math.abs(wrap(b.d-bus.d+length/2)-length/2)?a:b)
 shelterLight.position.copy(pose(nearest.d+(bus.reverse?2.35:-2.35),(bus.reverse?-1:1)*(5.33+widening(nearest.d))).p);shelterLight.position.y=2.44
 if(bus.k!==null&&!rescue.locked){
  const stop=bus.destinations.reduce((a,b)=>Math.abs(a.d-bus.k)<Math.abs(b.d-bus.k)?a:b)
  shelterLight.position.copy(bus.path(stop.d-2.35,5.33).p)
  shelterLight.position.y+=2.44
 }
 insideBus.value=rider?.indoors?2:rider?.room||mode>=2&&!followDriver?1:0
 if(insideBus.value===2)toBus.value.makeTranslation(-13,0,-48)
 else if(insideBus.value===1)toBus.value.copy(g.matrixWorld).invert()
 rain.position.copy(camera.position)
 if(rain.visible||snow.visible){
 snow.position.copy(camera.position)
 for(let j=1;j<drops.length;j+=6){
 drops[j]-=dt*(snow.visible?3:16);if(drops[j]<-22)drops[j]+=44
 drops[j+2]=drops[j-1]+.075;drops[j+3]=drops[j]+.61;drops[j+4]=drops[j+1]
 }
 rainGeo.attributes.position.needsUpdate=true
 }
 if(!rescue.locked&&!passengerMode){
 if(mode===1||mode===2)mini(bus)
 }
 pin.hidden=!!explorer||!!mode||(depotView&&(onRing(bus)||bus.east!==(depotView===2)))
 if(!mode){
 camera.updateMatrixWorld()
 const q=marker.position.clone().project(camera)
 pin.style.left=(q.x+1)*50+'%'
 pin.style.top=(1-q.y)*50+'%'
 pin.textContent=bus.route
 }
 drawBeacon()
 dome.material.uniforms.elapsed.value=simTime
 dome.position.copy(camera.position)
 updateScenery()
 reflect(simTime,!!mode||!!explorer,rain.visible,[...groundMeshes,cabin,rain,snow,beacon])
 renderer.shadowMap.needsUpdate=true
 lens(climate===2||climate===3,!mode,rider?rider.room:mode===3&&!followDriver&&!serviceView?salon.room:null)
 drawBoardingView(bus)
}
const offerQuiz=createQuiz()
const serviceEvents=createServiceEvents()
const rescue=createRescue()
const rider=passengerMode?createRider(riderHome,riderObstacles):null
if(!rider)rescue.init()
frame()
