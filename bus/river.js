'use strict'
const $=id=>document.getElementById(id), V=(...a)=>new T.Vector3(...a)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.06,1400)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
renderer.shadowMap.type=T.PCFSoftShadowMap
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2450000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight)
}
onresize=resize
resize()
const dome=new T.Mesh(new T.SphereGeometry(1150,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{horizon:{value:new T.Color()},zenith:{value:new T.Color()}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 ray;
 uniform vec3 horizon,zenith;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.2,67.8)))*12453.87);}
 float field(vec2 p){
  vec2 cell=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
 }
 void main(){
  vec3 v=normalize(ray);
  vec2 p=v.xz*3.4/max(.065,v.y+.12);
  float cloud=field(p)*.55+field(2.2*p)*.27+field(p*4.7)*.12+field(p*9.)*.06;
  vec3 base=mix(horizon,zenith,smoothstep(-.03,.53,v.y));
  base+=smoothstep(.42,.77,cloud)*vec3(.16,.17,.19)*smoothstep(.015,.2,v.y);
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
const length=curve.getLength(), wrap=d=>(d%length+length)%length
function pose(d,lane=1.85){
 const t=wrap(d)/length,p=curve.getPointAt(t),v=curve.getTangentAt(t)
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
put(-110,-1.25,17.5,118,2,315,0x74ab64)
const water=new T.MeshPhongMaterial({color:0x29aabd,shininess:80})
put(-30,-.85,0,42,.25,450,0xffffff,cube,water)
put(12.5,-.85,3.5,43,.25,14,0xffffff,cube,water)
const reflect=createWaterPass(renderer,scene,camera,[asphalt,water,pavement])
for(let i=0;i<length;i++){
 const {p,yaw}=pose(i,0)
 for(const [width,y,col,mat] of [[14,-.154,0xdcbf9e,pavement],[8.6,-.09,0xffffff,asphalt]]){
 put(p.x,y,p.z,width,.18,1.46,col,cube,mat,yaw)
 }
 for(const lane of [-4,0,4]){
 if(!lane&&i%5>1)continue
 const q=pose(i,lane).p
 put(q.x,.012,q.z,.105,.016,1.04,0xfff4d9,cube,solid,yaw)
 }
}
const roadSamples=Array.from({length:Math.ceil(length)},(_,i)=>pose(i,0).p)
const stopDistances=Array.from({length:6},(_,i)=>1+i*length/6)
const platforms=stopDistances.map(d=>pose(d,6.8).p)
function tree(x,z,pink=false){
 if(x>=-6&&x<49&&z>69&&z<117)return
 if(z< -94&&x<109)return
 if(z< -70&&(lake.samples.some(p=>(p.x-x)**2+(p.z-z)**2<90)||Math.abs(z+117)<7&&x<72))return
 if(roadSamples.some(p=>(p.x-x)**2+(p.z-z)**2<39)||platforms.some(p=>(p.x-x)**2+(p.z-z)**2<17))return
 shadeSites.push([x,z,7,7])
 put(x,1.7,z,.22,3.7,.22,0x714531,cylinder)
 for(let k of [-1,1])put(x+k*.53,2.7,z,.13,2.15,.13,0x714531,cylinder,solid,0,-k*.6)
 for(let j=0;j<4;j++){
 let r=1.16+rand()*.84
 put(x+Math.cos(j*2),3.4+j*.48,z+Math.sin(j*2),r,r*1.06,r,pink?[0xed8d9f,0xffbdc9][j%2]:[0x308963,0x60a54e,0x83bd50,0xabc954][j],ball)
 }
}
for(let z=-72;z<=72;z+=12){
 for(let x of [-61,-78,15,75,101,32,56]){
 if(Math.abs(z)>54&&Math.abs(z)<80&&x>0)continue
 if(x===15&&[-12,0,12].includes(z))continue
 if(x===32&&z>=-26&&z<55)continue
 townHouse(x,z,2+Math.floor(rand()*(x===15?2:x===-61?3:5)))
 }
 for(let x of [-54,9,82,98,25,49])if(!(x>0&&x<32&&Math.abs(z+3-3.5)<8)&&Math.abs(z)<55&&!(x===9&&z===48))tree(x,z+3,x===25||rand()<.15)
}
for(let i=0;i<240;i++){
 const a=i*6.28/240
 const x=31+Math.cos(a)*(118+rand()*35),z=Math.sin(a)*(97+rand()*43)
 if(x>-16&&x<63&&z>78&&z<127)continue
 if(z>-86&&(x<-51||x>-9))put(x,.8,z,4+rand()*6,3+rand()*8,6,i%2?0x5b974f:0x3b895d,ball)
}
mountainRange()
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
const lampSpacing=length/31
function lampByStop(d,side){
 return (side<0&&((d>107&&d<126)||(d>155&&d<177)))||(side<0&&((d>357&&d<379)||(d>393&&d<415)))||side>0&&stopDistances.some(s=>Math.abs(wrap(d-s+length/2)-length/2)<5)
}
for(let i=0;i<length-.01;i+=lampSpacing){
 for(let s of [-1,1]){
 if(lampByStop(i,s))continue
 const {p}=pose(i,s*5.6)
 lantern(p.x,p.z)
 }
}
const stops=['阳光站','钟楼站','花园站','学校站','公园站','中央站'].map((name,i)=>({name,d:stopDistances[i]}))
const allStops=stops.concat(lake.stations)
for(const station of allStops){
 const {d,name}=station,g=new T.Group()
 if(station.lake){
  const {p,yaw}=(station.shore?lake.shore.point:lake.at)(d,6.8)
  g.position.copy(p);g.rotation.y=yaw
 }else place(g,d,6.8)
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
 sign(g,name,0,2.84,3.38,2.26,.49)
 for(const z of [-2.5,0,2.5])part(g,.36,.29,z,.12,.61,.44,metal)
 for(const z of [-2.92,2.92])part(g,.63,1.7,z,.13,2.7,.14,navy)
 for(let j=-2;j<=2;j++)part(g,.55,1.06+j*.135,0,.12,.102,5,0xbc7951)
 part(g,0,3.26,3.656,2.65,.066,.04,0xffdb86,cube,true)
 for(let z of [-2.6,-1.3,0,1.3,2.6])part(g,-1.19,3.13,z,.31,.045,.57,0xffdf98,cube,true)
 part(g,-1.35,3.3,0,.18,.31,7.25,0x263743)
 const people=[]
 for(let k=0;k<3;k++){
 const person=traveller(k,true)
 g.add(person.a)
 people.push(person)
 }
 joinParts(g)
 const exiting=traveller(0).a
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
 if(i%3===0)tree(126+rand()*14,rand()*164-82)
}
for(let i=0;i<50;i++){
 const x=rand()*86,z=rand()*90-45
 if(x>41&&x<49)tree(49,z)
}
for(let z=-54;z<58;z+=8){
 for(let x of [81]){
 put(x,.14,z,1.5,.55,5,0x468652)
 for(let j=-2;j<=2;j++)put(x,.6,z+j,.47,.44,.58,j%2?0x7ea934:0x509342,ball)
 }
}
landmarks()
garden()
waterfront()
marketRow()
const sail=riverTraffic()
groundShadows()
bake()
const query=new URLSearchParams(location.search)
const transfer=new URLSearchParams(location.hash.slice(1)).get('fleet')
const embedded=query.has('embed')&&parent!==window
let purse=embedded?JSON.parse(new URLSearchParams(location.hash.slice(1)).get('wallet')):Wallet.read()
let lastTap=null
if(embedded){
 document.querySelector('nav a').onclick=e=>{e.preventDefault();parent.postMessage('garage','*')}
 window.addEventListener('message',e=>{
  if(e.source===parent&&e.data==='save-error')$('storageError').hidden=false
 })
}else{
 const refreshWallet=()=>{purse=Wallet.read();lastTap=null;$('income').dataset.state=''}
 window.addEventListener('pageshow',refreshWallet)
 window.addEventListener('storage',e=>{if(e.key==='yunwan.collection.1')refreshWallet()})
}
const requested=query.get('id')??purse.selected
let fleet=embedded&&transfer?JSON.parse(transfer):Wallet.active(purse,requested)
const ownedCount=fleet.length
function configureBus(i,trip){
 if(i>=ownedCount)return
 const id=fleet[i].id
 if(embedded)parent.postMessage({type:'configure',id,trip},'*')
 else try{
  Wallet.configure(id,trip)
  if(trip===undefined){
   const url=new URL(location.href)
   url.searchParams.set('id',id)
   history.replaceState(null,'',url)
  }
 }catch{$('storageError').hidden=false}
}
if(!fleet.length)fleet=[{route:'101',color:'#ef5048'}]
fleet=fleet.slice(0,8).map(b=>({...b,route:String(b.route).slice(0,6),color:/^#[a-f0-9]{6}$/i.test(b.color)?b.color:'#ef5048'}))
// Reserve vehicles are local to the simulation; the garage remains unchanged.
for(const [route,color] of [['102','#229984'],['103','#ef9d2a'],['105','#4588cc']]){
 if(fleet.length>=3)break
 if(!fleet.some(b=>b.route===route))fleet.push({id:'reserve'+route,route,color})
}
let current=Math.max(0,fleet.findIndex(b=>String(b.id)===String(requested)))
const buses=fleet.map((config,i)=>{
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
 scene.add(model.g)
 return {...model,paid:0,d:i*length/fleet.length,v:0,lane:1.95,hold:0,door:0,last:null}
})
// Signal-controlled crossings on straight sections of the loop.
let simTime=0
const crossings=[91,193,263].map(d=>{
 const group=new T.Group()
 place(group,d,0)
 scene.add(group)
 for(let i=-4;i<=4;i++)part(group,i*.94,.028,0,.58,.015,2.5,cream)
 for(let side of [-1,1]){
 part(group,side*4.6,2.65,0,.09,5.5,.09,metal,cylinder)
 }
 part(group,0,5.36,0,9.3,.14,.14,metal)
 part(group,1.9,4.88,0,2,.78,.33,navy)
 const red=part(group,1.46,4.88,.19,.24,.24,.12,0xff3526,ball,true)
 const green=part(group,2.34,4.88,.19,.24,.24,.12,0x20ff9a,ball,true)
 joinParts(group,[red,green])
 return {d,red,green,stop:false,seen:new Set(),walkers:crossingCrowd(group)}
})
function limitAtSignal(d,reverse=false){
 let speed=Infinity
 for(const signal of crossings){
 if(!signal.stop)continue
 const distance=wrap(reverse?d-signal.d:signal.d-d)-(reverse?5:11)
 if(distance>=0)speed=Math.min(speed,distance<.08?0:Math.min(Math.sqrt(5*distance),distance*2))
 }
 return speed
}
const traffic=Array.from({length:10},(_,i)=>{
 const g=new T.Group(); scene.add(g)
 const paint=[cream,teal,gold,0xdf6055][i%4]
 bodyPanel(g,.64,0,1.84,.83,3.9,.22,paint)
 bodyPanel(g,1.17,.11,1.65,.77,2.58,.34,0x24394e)
 bodyPanel(g,1.52,.17,1.35,.11,1.97,.05,paint)
 part(g,0,.61,-1.96,.89,.28,.06,navy)
 part(g,0,.46,-2,.41,.12,.04,cream)

 for(let s of [-1,1]){
 part(g,s*.62,.75,-1.97,.38,.2,.08,cream,cube,true)
 for(let z of [-1.23,1.23])part(g,s*.88,.33,z,.16,.58,.58,navy)
 }
 joinParts(g)
 return {g,d:i*length/10+27}
})
startFleet()
initTrips()
const country=countryTraffic()
function lineLocked(b){return !['parked','loading'].includes(b.phase)}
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
 if(lampByStop(d,side))continue
 const lamp=new T.Sprite(haloMat), {p,yaw}=pose(d,side*5.6)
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
  shader.fragmentShader='varying vec3 busPoint; uniform float insideBus;\n'+shader.fragmentShader.replace('void main() {','void main() { if(insideBus>.5 && all(lessThan(abs(busPoint.xz),vec2(1.4,4.3))))discard;')
 }
}
const shelterLight=new T.PointLight(0xffce8d,1.65,8)
const rimLight=new T.PointLight(0xffdaa2,.48,9)
scene.add(shelterLight,rimLight)
const light=new T.PointLight(0xffce86,1.25,18),tail=new T.PointLight(0xff2020,.55,4)
scene.add(light,tail)
let climate=0,mode=query.has('drive')?1:0,paused=false,rate=1,auto=true,zoom=1,orbit=0
function forecast(n){
 climate=n%5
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
 keys.clear()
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
const announcer=createAnnouncer(()=>ctx,introEnabled)
window.addEventListener('pagehide',announcer.cancel)
$('sound').onclick=async()=>{
 if(!ctx){
 ctx=new AudioContext();osc=ctx.createOscillator();gain=ctx.createGain()
 gain.gain.value=.025;osc.connect(gain).connect(ctx.destination);osc.start()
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
 $('aisle').textContent=['移到中段 B','移到后排 B','回到前排 B'][aisle]
 $('mini').hidden=!mode||mode===3
 $('rate').hidden=!!mode
 cabin.visible=mode===2
 $('route').replaceChildren()
 const badge=document.createElement('b');badge.textContent=buses[current].route
 $('route').append(badge,document.createElement('span'))
}
function changeView(m){
 depotView=false
 $('depot').textContent='总站'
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
 aisle=(aisle+1)%3
 orbit=aisle===2?Math.PI:0
 tilt=-.09
 zoom=1
 updateUI()
}
$('inside').onclick=()=>changeView(mode===3?returnMode:3)
$('view').onclick=()=>changeView((mode+1)%4)
$('depot').onclick=()=>{
 const show=!depotView
 changeView(0)
 depotView=show
 $('depot').textContent=show?'全城':'总站'
}
$('go').onclick=()=>{
 const b=buses[current]
 if(!mode)changeView(1)
 else if(b.phase==='parked')b.ready=-1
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
 if(explorer&&['w','a','s','d','e','q'].includes(k)){keys.add(k);return}
 if(mode&&'wasd'.split('').includes(k)){
  const b=buses[current]
  if(k==='w'&&!keys.has(k)&&!b.hold&&b.door<=.05&&!paused)b.waitForGas=false
  keys.add(k);auto=false;updateUI()
 }
}
const key=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[e.key]||e.key.toLowerCase())
onkeydown=e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 if(settings.open||$('dispatch').open)return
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
 if(i<ownedCount&&dist<best){best=dist;hit=i}
 })
 if(hit>=0)openRoutes(hit)
}
const serviceRoute=new T.CatmullRomCurve3(Array.from({length:145},(_,i)=>pose(exit+i*(length+entry-exit)/144,0).p))
const line=new T.Mesh(new T.TubeGeometry(serviceRoute,320,1.13,8,false),new T.MeshBasicMaterial({color:0x00f6ef}))
scene.add(line)
const tourPoints=[]
for(let d=exit;d<length+lake.fork;d++)tourPoints.push(pose(d,0).p)
tourPoints.push(...lake.samples)
for(let d=lake.merge+1;d<=entry;d++)tourPoints.push(pose(d,0).p)
const scenicLine=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tourPoints),850,.78,6,false),line.material)
scene.add(scenicLine)
const shoreStart=tourPoints.indexOf(lake.samples[0])
const shorePoints=tourPoints.slice()
shorePoints.splice(shoreStart+lake.shore.start,lake.shore.end-lake.shore.start+1,...lake.shore.samples)
const shoreLine=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(shorePoints),660,.78,6,false),line.material)
scene.add(shoreLine)
const dots=allStops.map(s=>{
 const dot=part(scene,0,0,0,2.4,1.23,2.4,0xffffff,cylinder,true);if(s.lake)dot.position.copy((s.shore?lake.shore.point:lake.at)(s.d).p);else place(dot,s.d,0);return dot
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
 for(let i=-120;i<140;i+=25){map.strokeRect(i,-140,25,280);map.strokeRect(-140,i,280,25)}
 map.beginPath()
 const routePoints=bus.trip==='lake'?shorePoints:bus.scenic?tourPoints:serviceRoute.points
 for(const p of routePoints)map.lineTo(p.x,p.z)
 for(const path of [bus.paths.inbound,bus.paths.parking,bus.paths.outbound])for(const p of path.getPoints(30))map.lineTo(p.x,p.z)
 map.strokeStyle='#39f0eb';map.lineWidth=3;map.stroke()
 for(let s of allStops){if(!serves(bus,s))continue;let p=s.lake?bus.path(s.d).p:pose(s.d,0).p;map.fillStyle='white';map.beginPath();map.arc(p.x,p.z,3,0,7);map.fill()}
 map.restore();map.fillStyle='white';map.beginPath();map.moveTo(120,99);map.lineTo(133,133);map.lineTo(120,126);map.lineTo(107,133);map.fill()
}
function next(b){
 if(!onRing(b))return {target:b.phase==='inbound'||b.phase==='unload'?terminal:stops[0],dist:0}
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
 for(let s of stops){
 let delta=wrap(s.d-b.d)
 if(delta>length-3&&s!==b.last)delta-=length
 if(delta<dist){dist=delta;target=s}
 }
 const gate=wrap(entry-b.d)
 if(gate<dist)return {target:terminal,dist:gate}
 return {target,dist}
}
// Blend by distance so stopping or pausing also holds the camera still.
function roadBlend(b){
 if(b.phase==='outbound')return T.MathUtils.smoothstep(b.progress-b.paths.outbound.metres,-6,12)
 if(!onRing(b))return 0
 return T.MathUtils.smoothstep(wrap(b.d-exit),-6,12)*T.MathUtils.smoothstep(wrap(entry-b.d),0,15)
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
function deposit(amount){
 if(embedded){
  parent.postMessage({fare:amount},'*')
  purse.balance+=amount
 }else purse=Wallet.credit(amount)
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
  if(!player||explorer)continue
  try{
   deposit(amount)
   lastTap={b,amount,cards:b.cards,index:b.paid}
  }catch{
   $('saving').textContent='钱包保存失败，请检查存储空间'
   continue
  }
  if(!paused&&!$('dispatch').open)announcer.payment(amount,b.cards[b.paid-1],rate>1)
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
 const {p,yaw,pitch=0}=stop.lake?b.path(stop.d,2.15):pose(stop.d,2.15)
 bay.position.copy(p);bay.position.y+=.085
 bay.rotation.set(pitch,yaw,0,'YXZ')
 bayFill.color.setHex(parked?0x319fff:dist<=15?0x13ef88:0xffc431)
}
function step(b,dt){
 const player=b===buses[current],manual=player&&!auto
 if(b.phase==='parked'&&b.pending)setTrip(b,b.pending)
 let {target,dist}=next(b)
 const grade=Math.sin(b.grade||0)
 const steer=Number(keys.has('d'))-Number(keys.has('a'))
 const before=b.v
 const help=manual&&assisted&&onRing(b)
 if(!help){
  b.waitForGas=false;b.brakeTime=0;b.brakeError=null
 }else if(b.hold>0)b.waitForGas=true
 if(!onRing(b)){
  if(dt)serviceYard(b,dt)
 }else{
 if(b.hold>0)b.hold=Math.max(0,b.hold-(b===viewHold?0:dt))
 else if(dt&&!target.terminal&&(help?dist<=.23:Math.abs(dist)<2.5)&&b.v<.35&&b.lane>=1.3){
 if(help){
  b.waitForGas=true
  parkingResult(b)
  b.brakeTime=0;b.brakeError=null
 }
 beginBoarding(b,target.lookout?14:13);b.last=target;if(target.lake)b.k=target.d+.01;else b.d=target.d+.01;b.v=0

 }
 if(b.hold>0||b.door>.05||b.waitForGas)b.v=0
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
 if(!touring)b.v=Math.min(b.v,limitAtSignal(b.d))
 for(const o of buses){
  if(o===b||!onRing(o))continue
  const gap=routeSeparation(b,o)
  b.v=Math.min(b.v,Math.max(0,(gap-10)*.7))
 }
 const move=b.v*dt
 if(touring){
  b.k=b.progressAt(b.miles(b.k)+move)
  if(b.k>=lake.metres){b.d=lake.merge+b.k-lake.metres;b.k=null}
 }else{
  b.d=wrap(b.d+move)
  if(b.scenic&&b.d>=lake.fork&&b.d<lake.merge){b.k=b.d-lake.fork;b.d=lake.fork}
 }
 b.lane=manual?T.MathUtils.clamp(b.lane+steer*dt*2,1.3,2.77):T.MathUtils.damp(b.lane,dist<16||b.hold?1.95+.75*T.MathUtils.smoothstep(wrap(b.d-exit),0,8):1.95,3,dt)
 b.grade=0
 if(b.k!==null){
  const {p,yaw,pitch}=b.path(b.k,b.lane)
  b.g.position.copy(p);b.g.rotation.y=yaw;b.grade=pitch
 }else place(b.g,b.d,b.lane)
 if(dt&&target.terminal&&dist<.3&&!buses.some(entering)&&!gateBusy(entry)){
  movingOn(b,'inbound');yardPose(b)
 }
 }
 collectFares(b,player)
 if(b.animateDeck){
  if(b.empty&&b.phase!=='loading')b.deckCount=0
  b.animateDeck(b,simTime)
 }
 b.g.scale.setScalar(mode?1:1+.25*roadBlend(b))
 b.g.rotation.x=T.MathUtils.damp(b.g.rotation.x,(b.grade||0)+(b.v<before?-.018:0),10,dt)
 b.door=T.MathUtils.damp(b.door,b.hold>.6?1:0,8,dt)
 b.doors.forEach((door,i)=>door.position.z=-3.39+(i?1:-1)*(.34+b.door*.62))
 for(let w of b.wheels)w.rotation.x-=b.v*dt*2
 for(let lamp of b.lamps)lamp.material.color.setHex(b.v<before||b.hold?0xff733a:0xff4827)
 b.g.visible=!player||mode<2
 if(player){
 showBay(b,target,dist,help)
 const crossing=pedestrianAhead(b)
 const status=yardLabel(b)
 $('tour').textContent=itineraries[b.trip].short+'线 ▾'
 $('lookout').hidden=!(b.paid===3&&b.hold>1.2&&b.last?.lookout&&!explorer)
 $('route').lastChild.textContent=itineraries[b.trip].name+(!mode?'':' · ')+(status||(!mode?'':b.hold?b.last.name+' · '+(b.hold>.6?'上下客':'关门'):'下一站 · '+target.name+' '+Math.max(0,Math.round(dist))+' m'))
 $('speed').textContent=Math.round(b.v*3.6)
 $('go').textContent=!mode?'驾驶此车':b.phase==='parked'?(b.ready<0?'已排队':'现在发车'):auto?'接管驾驶':'自动驾驶'
 const announcement=paused||explorer||$('dispatch').open?'':announcer.update(b,target,dist,rate)
 $('note').hidden=!announcement&&!paused&&!crossing&&!status&&(!mode||auto)
 const drivingHint=b.hold ? b.last.name+' · '+(b.hold>.6?'乘客上下车':'关门出发') : 'W 加速 · S 刹车 · A / D 调整车位'
 const hint=crossing?(crossing.stage==='walking'?'礼让行人 · 等待行人通过':'斑马线前 · 自动减速'):status?'云湾公交总站 · '+(b.laps?'已完成 '+b.laps+' 趟':'自动调度中'):drivingHint
 const assistHint=!help?'':b.waitForGas?
  (b.hold||b.door>.05?'':keys.has('w')?'松开加速，再按一次出发':'按加速出发 · W'):
  target.terminal||dist>50?'':dist<=5&&keys.has('s')&&b.v<.35?'松开刹车，自动靠站':
  dist<=15?'绿色停车区 · 轻踩刹车试试':'即将进站 · 辅助减速'
 $('note').textContent=paused?'已暂停':crossing?hint:assistHint||announcement||hint
 wheel.rotation.z=-steer*.45
 if(osc)osc.frequency.value=paused?0:45+b.v*10
 }
}
const entryCamera=new T.PerspectiveCamera(43,1,.05,40)
function drawBoardingView(bus){
 const box=$('boardingView')
 const show=!explorer&&bus.hold>1.45&&(bus.phase==='loading'||onRing(bus))&&bus.boardingDuration-bus.hold>2.75&&innerHeight>315
 if(box.hidden===show)box.hidden=!show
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
 const dt=paused||$('dispatch').open?0:Math.min(.1,elapsed)*rate
 simulate(dt)
 drawFrame(dt,Math.min(.1,elapsed))
}
function simulate(dt){
 simTime+=dt
 sail(simTime)
 lake.traffic(simTime)
 country(simTime)
 for(const s of crossings)updateCrossing(s,dt)
 for(const b of buses)step(b,dt)
 for(const s of allStops){
 const bus=buses.find(b=>b.last===s&&b.hold)
 const out=bus?T.MathUtils.clamp((bus.boardingDuration-bus.hold-.4)/2.5,0,1):0
 const tap=bus?s.platform.worldToLocal(bus.g.localToWorld(V(2.14,.3,-3.39))):null
 s.exiting.visible=out>0&&out<1
 s.exiting.position.set(-2.86+out*2,0,1+out*3)
 s.people.forEach(({a,legs,umbrella,arm},i)=>{
 const t=bus?boardingPose(bus,i,arm):0
 if(!bus)arm.rotation.z=-.3
 a.visible=t<1
 const waitingX=[-1.72,-.65,-1.76][i]
 const walk=Math.min(1,t/.75),enter=T.MathUtils.smoothstep(t,.75,1)
 a.position.set(T.MathUtils.lerp(waitingX,(tap?.x??0)-i*.08,walk)-enter,
  .024*Math.abs(Math.sin(simTime*10))*Number(t>0)+(tap?.y??0)*walk+.16*enter,
  T.MathUtils.lerp(i*2.23-1.9,tap?.z??0,Math.min(1,t/.68)))
 a.rotation.y=t>0?-1.32*(1-T.MathUtils.smoothstep(t,.35,.7)):.83+.11*i
 legs.forEach((leg,k)=>leg.rotation.z=t>0?Math.sin(simTime*10+k*Math.PI)*.43:0)
 umbrella.visible=rain.visible&&t<.15
 umbrella.rotation.x=.06*Math.sin(simTime*1.7+i)
 })
 }
 for(const car of traffic){let speed=Math.min(6,limitAtSignal(car.d,true),reserveLane(car.d))
 for(const other of traffic)if(other!==car)speed=Math.min(speed,Math.max(0,wrap(car.d-other.d)-6))
 car.d-=speed*dt;place(car.g,car.d,-2);car.g.rotation.y+=Math.PI}
}
function drawFrame(dt,elapsed=dt){
 const near=explorer?.12:mode>=2?.06:mode===1?.36:4
 const fov=mode===3?T.MathUtils.clamp((camera.aspect<.9?112:74)*zoom,44,114):54
 if(camera.near!==near||camera.fov!==fov){
  camera.fov=fov
  camera.near=near
  camera.updateProjectionMatrix()
 }
 const bus=buses[current],g=bus.g,p=g.position
 g.updateMatrixWorld(true)
 lookAhead=T.MathUtils.damp(lookAhead,pedestrianAhead(bus)?1:0,3,dt)

 marker.position.copy(p);marker.position.y+=7
 const overview=!mode&&!explorer
 marker.visible=overview
 line.visible=overview&&!bus.scenic
 scenicLine.visible=overview&&bus.scenic&&bus.trip!=='lake'
 shoreLine.visible=overview&&bus.trip==='lake'
 dots.forEach((m,i)=>m.visible=overview&&serves(bus,allStops[i]))
 if(explorer)freeCamera(elapsed)
 else if(depotView){
 const r=zoom*Math.max(55,65/camera.aspect)
 camera.position.set(21+Math.sin(orbit+.21)*r*.76,r*.65,90-Math.cos(orbit+.21)*r*.76)
 camera.lookAt(21,0,89)
 }else if(!mode){
 const portrait=camera.aspect<.9
 const focus=portrait?44:39
 if(bus.scenic){
 const r=zoom*Math.max(482,428/camera.aspect)
 camera.position.set(22+Math.sin(orbit)*r*.82,r*.74,-105+Math.cos(orbit)*r*.82)
 camera.lookAt(22,0,-105)
 }else{
 const a=orbit-(portrait ? .035 : 2.12),r=zoom*Math.max(144,Math.min(332,125/camera.aspect))
 camera.position.set(focus+Math.sin(a)*r*.82,r*(portrait?.8:.62),Math.cos(a)*r*(portrait?.63:.82))
 camera.lookAt(focus,0,0)
 }
 }else if(mode===1){
 const a=g.rotation.y+orbit
 const blend=roadBlend(bus)
 const chase=V(Math.sin(a)*16*zoom-.62*Math.cos(a),(bus.model==='open'?6.5:bus.tall?4:2.33)+1.85*zoom,Math.cos(a)*16*zoom+.62*Math.sin(a)).add(p)
 chase.lerp(g.localToWorld(V(-3.5,11.5,11.5)),lookAhead)
 if(bus.k!==null){
  const k=bus.k
  const tunnel=T.MathUtils.smoothstep(k,lake.tunnelStart-19,lake.tunnelStart-1)*(1-T.MathUtils.smoothstep(k,lake.tunnelEnd+16,lake.tunnelEnd+32))
  const behind=(n,l)=>bus.path(bus.progressAt(bus.miles(k)-n),l)
  const back=behind(14,bus.lane-.75).p
  back.y+=4.8
  // Track the actual arc through hairpins instead of sweeping into the hillside.
  const bend=T.MathUtils.smoothstep(Math.abs(Math.sin(behind(12).yaw-bus.path(k).yaw)),.18,.8)
  const follow=T.MathUtils.smoothstep(k,14,32)*(1-T.MathUtils.smoothstep(k,lake.metres-34,lake.metres-12))
  const arc=behind(15*zoom,bus.lane-.6).p
  arc.y=p.y+(bus.tall?6:4.7)
  chase.lerp(arc,bend*follow*(1-T.MathUtils.smoothstep(Math.abs(orbit),0,.66)))
  chase.lerp(back,tunnel)
  const open=T.MathUtils.smoothstep(Math.min(k,lake.metres-k),0,22)*(1-tunnel)
  chase.y+=open*(2.3-8*bus.grade)
 }
 const target=g.localToWorld(V(camera.aspect<.9?.14:-2.21,bus.tall?2.82:1.98,-8).lerp(V(-1.5,.8,-6),lookAhead))
 camera.position.copy(p).add(V(Math.sin(orbit+.31)*13*zoom,10*zoom,Math.cos(orbit+.31)*13*zoom)).lerp(chase,blend)
 camera.lookAt(V(p.x,1,p.z-2).lerp(target,blend))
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
 sun.target.position.copy(mode?p:V(32,0,0))
 sun.position.copy(sun.target.position).add(V(-66,91,55))
 light.position.copy(g.localToWorld(V(0,3,-9)))
 tail.position.copy(g.localToWorld(V(0,1,5)))
 rimLight.position.copy(g.localToWorld(V(0,4,7)))
 const nearest=stops.reduce((a,b)=>Math.abs(wrap(a.d-bus.d+length/2)-length/2)<Math.abs(wrap(b.d-bus.d+length/2)-length/2)?a:b)
 shelterLight.position.copy(pose(nearest.d-2.35,5.33).p);shelterLight.position.y=2.44
 if(bus.k!==null){
  const stop=bus.destinations.reduce((a,b)=>Math.abs(a.d-bus.k)<Math.abs(b.d-bus.k)?a:b)
  shelterLight.position.copy(bus.path(stop.d-2.35,5.33).p)
  shelterLight.position.y+=2.44
 }
 insideBus.value=mode>=2?1:0
 if(mode>=2)toBus.value.copy(g.matrixWorld).invert()
 rain.position.copy(camera.position)
 if(rain.visible||snow.visible){
 snow.position.copy(camera.position)
 for(let j=1;j<drops.length;j+=6){
 drops[j]-=dt*(snow.visible?3:16);if(drops[j]<-22)drops[j]+=44
 drops[j+2]=drops[j-1]+.075;drops[j+3]=drops[j]+.61;drops[j+4]=drops[j+1]
 }
 rainGeo.attributes.position.needsUpdate=true
 }
 if(mode===1||mode===2)mini(bus)
 pin.hidden=!!explorer||!!mode||(depotView&&onRing(bus))
 if(!mode){
 camera.updateMatrixWorld()
 const q=marker.position.clone().project(camera)
 pin.style.left=(q.x+1)*50+'%'
 pin.style.top=(1-q.y)*50+'%'
 pin.textContent=bus.route
 }
 drawBeacon()
 dome.position.copy(camera.position)
 updateScenery()
 reflect(simTime,!!mode||!!explorer,rain.visible,[...groundMeshes,cabin,rain,snow,beacon])
 renderer.shadowMap.needsUpdate=true
 lens(climate===2||climate===3,!mode,mode===3?salon.room:null)
 drawBoardingView(bus)
}
frame()
