'use strict'
const $=id=>document.getElementById(id), V=(...a)=>new T.Vector3(...a)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.06,600)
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
const dome=new T.Mesh(new T.SphereGeometry(480,32,20),new T.ShaderMaterial({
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
function put(x,y,z,w,h,d,color,geo=cube,mat=solid,yaw=0,roll=0){
 transform.position.set(x,y,z)
 transform.rotation.set(0,yaw,roll)
 transform.scale.set(w,h,d)
 transform.updateMatrix()
 const key=geo.uuid+mat.uuid
 if(!batches.has(key))batches.set(key,{geo,mat,items:[]})
 batches.get(key).items.push([transform.matrix.clone(),new T.Color(color)])
}
function bake(){
 for(const {geo,mat,items} of batches.values()){
  const mesh=new T.InstancedMesh(geo,mat,items.length)
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.frustumCulled=false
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
for(const z of [-87.5,94.5])put(78,-1.24,z,176,2,168,0x84b967)
put(100,-1.24,3.5,132,2,14,0x84b967)
put(-110,-1.25,0,118,2,350,0x74ab64)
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
 if(x<-51||x>-9)put(x,.8,z,4+rand()*6,3+rand()*8,6,i%2?0x5b974f:0x3b895d,ball)
}
mountainRange()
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
 return side>0&&stopDistances.some(s=>Math.abs(wrap(d-s+length/2)-length/2)<5)
}
for(let i=0;i<length-.01;i+=lampSpacing){
 for(let s of [-1,1]){
 if(lampByStop(i,s))continue
 const {p}=pose(i,s*5.6)
 lantern(p.x,p.z)
 }
}
const stops=['阳光站','钟楼站','花园站','学校站','公园站','中央站'].map((name,i)=>{
 const d=stopDistances[i],g=new T.Group()
 place(g,d,6.8);scene.add(g)
 for(let z of [-3,0,3])part(g,.65,1.6,z,.1,3.3,.1,metal)
 bodyPanel(g,3.3,0,2.95,.28,7.3,.115,0x35595d)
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
 const person=traveller(k)
 g.add(person.a)
 people.push(person)
 }
 joinParts(g)
 const exiting=traveller(0).a
 exiting.rotation.y=-1.8
 exiting.visible=false
 g.add(exiting)
 return {d,name,people,exiting}
})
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
let fleet=JSON.parse(transfer||localStorage.getItem('dispatchBuses')||'[]')
if(!fleet.length)fleet=[{route:'101',color:'#ef5048'}]
fleet=fleet.slice(0,8).map(b=>({...b,route:String(b.route).slice(0,6),color:/^#[a-f0-9]{6}$/i.test(b.color)?b.color:'#ef5048'}))
let current=Math.max(0,fleet.findIndex(b=>String(b.id)===query.get('id')))
const buses=fleet.map(({route,color},i)=>{
 const model=buildBus({route,color})
 joinParts(model.g,[...model.doors,...model.wheels,...model.lamps])
 scene.add(model.g)
 return {...model,d:i*length/fleet.length,v:0,lane:1.95,hold:0,door:0,last:null}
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
 return {d,red,green,stop:false}
})
function limitAtSignal(d,reverse=false){
 let speed=Infinity
 for(const signal of crossings){
 if(!signal.stop)continue
 const distance=wrap(reverse?d-signal.d:signal.d-d)-(reverse?4:6)
 if(distance>=0)speed=Math.min(speed,Math.sqrt(5*distance),distance*2)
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
const shelterLight=new T.PointLight(0xffce8d,1.65,8)
const rimLight=new T.PointLight(0xffdaa2,.48,9)
scene.add(shelterLight,rimLight)
const light=new T.PointLight(0xffce86,1.25,18),tail=new T.PointLight(0xff2020,.55,4)
scene.add(light,tail)
let climate=0,mode=query.has('drive')?1:0,paused=false,rate=1,auto=true,zoom=1,orbit=0
function forecast(n){
 climate=n%5
 const night=climate===2||climate===3
 $('weather').textContent=['晴天','黄昏','夜晚','雨夜','小雪'][climate]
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
 for(const stop of stops)for(const p of stop.people)p.umbrella.visible=rain.visible
}
forecast(mode?3:0)
$('weather').onclick=()=>forecast(climate+1)
let ctx,osc,gain
const announcer=createAnnouncer(()=>ctx)
window.addEventListener('pagehide',announcer.cancel)
$('sound').onclick=async()=>{
 if(!ctx){
 ctx=new AudioContext();osc=ctx.createOscillator();gain=ctx.createGain()
 gain.gain.value=.025;osc.connect(gain).connect(ctx.destination);osc.start()
 }else if(ctx.state==='running'){announcer.cancel();await ctx.suspend()}else await ctx.resume()
 $('sound').textContent=ctx.state==='running'?'关闭声音':'开启声音'
 if(!paused && ctx.state==='running'){
  const b=buses[current], {target,dist}=next(b)
  announcer.update(b,target,dist,rate)
 }
}
function updateUI(){
 $('go').textContent=!mode?'驾驶此车':auto?'接管驾驶':'自动驾驶'
 $('view').textContent=['跟车','驾驶舱','沙盘'][mode]
 $('pad').hidden=$('meter').hidden=$('mini').hidden=!mode
 $('rate').hidden=!!mode
 cabin.visible=mode===2
 $('route').replaceChildren()
 const badge=document.createElement('b');badge.textContent=buses[current].route
 $('route').append(badge,document.createElement('span'))
}
function changeView(m){mode=m;zoom=1;orbit=0;rate=1;$('rate').textContent='1×';if(!m)auto=true;updateUI()}
$('view').onclick=()=>changeView((mode+1)%3)
$('go').onclick=()=>{if(!mode)changeView(1);else auto=!auto;updateUI()}
$('route').onclick=()=>{current=(current+1)%buses.length;auto=true;updateUI()}
$('rate').onclick=()=>{rate=3-rate;$('rate').textContent=rate+'×'}
$('pause').onclick=()=>{paused=!paused;if(paused)announcer.cancel();$('pause').textContent=paused?'继续':'暂停'}
updateUI()
const keys=new Set()
function press(k){
 if(mode&&'wasd'.split('').includes(k)){keys.add(k);auto=false;updateUI()}
}
const key=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[e.key]||e.key.toLowerCase())
onkeydown=e=>{if(!e.repeat){press(key(e));if(e.code==='Space'){e.preventDefault();$('pause').click()}}}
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
 const dx=e.clientX-finger.x
 finger.x=e.clientX;finger.y=e.clientY
 if(distance>0){
  changeZoom(distance/Math.max(1,pinchDistance()))
  gesture=true
 }else if(fingers.size===1){
  orbit+=dx*.006
  if(Math.abs(dx)>1)gesture=true
 }
}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.onwheel=e=>changeZoom(Math.exp(e.deltaY*.001))
canvas.onclick=e=>{
 if(mode||gesture)return
 let best=50
 buses.forEach((b,i)=>{
 const p=b.g.position.clone().project(camera),dist=Math.hypot((p.x+1)*innerWidth/2-e.clientX,(1-p.y)*innerHeight/2-e.clientY)
 if(dist<best){best=dist;current=i;updateUI()}
 })
}
const line=new T.Mesh(new T.TubeGeometry(curve,320,1.13,8,true),new T.MeshBasicMaterial({color:0x00f6ef}))
scene.add(line)
const dots=stops.map(s=>{
 const dot=part(scene,0,0,0,2.4,1.23,2.4,0xffffff,cylinder,true);place(dot,s.d,0);return dot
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
 for(let i=0;i<=240;i++){const p=curve.getPointAt(i/240);map.lineTo(p.x,p.z)}
 map.strokeStyle='#39f0eb';map.lineWidth=3;map.stroke()
 for(let s of stops){let p=pose(s.d,0).p;map.fillStyle='white';map.beginPath();map.arc(p.x,p.z,3,0,7);map.fill()}
 map.restore();map.fillStyle='white';map.beginPath();map.moveTo(120,99);map.lineTo(133,133);map.lineTo(120,126);map.lineTo(107,133);map.fill()
}
function next(b){
 let target,dist=Infinity
 for(let s of stops){
 let delta=wrap(s.d-b.d)
 if(delta>length-3&&s!==b.last)delta-=length
 if(delta<dist){dist=delta;target=s}
 }
 return {target,dist}
}
function step(b,dt){
 const player=b===buses[current],manual=player&&!auto
 let {target,dist}=next(b)
 if(b.hold>0)b.hold=Math.max(0,b.hold-dt)
 else if(dt&&Math.abs(dist)<2.5&&b.v<.35&&b.lane>=1.3){
 b.hold=4;b.last=target;b.d=target.d+.01;b.v=0

 }
 const steer=Number(keys.has('d'))-Number(keys.has('a'))
 const before=b.v
 if(b.hold>0||b.door>.05)b.v=0
 else if(manual)b.v=T.MathUtils.clamp(b.v+dt*(keys.has('s')?-7:keys.has('w')?3:-.65),0,14)
 else{
 const desired=Math.min(9,Math.sqrt(Math.max(0,5*(dist-.25))))
 b.v+=T.MathUtils.clamp(desired-b.v,-4*dt,2.8*dt)
 }
 b.v=Math.min(b.v,limitAtSignal(b.d))
 for(let other of buses)if(other!==b)b.v=Math.min(b.v,Math.max(0,(wrap(other.d-b.d)-10)*.7))
 b.d=wrap(b.d+b.v*dt)
 b.lane=manual?T.MathUtils.clamp(b.lane+steer*dt*2,1.3,2.77):T.MathUtils.damp(b.lane,dist<16||b.hold?2.7:1.95,3,dt)
 place(b.g,b.d,b.lane)
 b.g.scale.setScalar(mode?1:1.25)
 b.g.rotation.x=T.MathUtils.damp(b.g.rotation.x,b.v<before?-.018:0,6,dt)
 b.door=T.MathUtils.damp(b.door,b.hold>.6?1:0,8,dt)
 b.doors.forEach((door,i)=>door.position.z=-3.39+(i?1:-1)*(.34+b.door*.62))
 for(let w of b.wheels)w.rotation.x-=b.v*dt*2
 for(let lamp of b.lamps)lamp.material.color.setHex(b.v<before||b.hold?0xff733a:0xff4827)
 b.g.visible=!player||mode!==2
 if(player){
 $('route').lastChild.textContent=!mode?'滨河环线 ▾':b.hold?b.last.name+' · '+(b.hold>.6?'上下客':'关门'):'下一站 · '+target.name+' '+Math.max(0,Math.round(dist))+' m'
 $('speed').textContent=Math.round(b.v*3.6)
 const announcement=paused?'':announcer.update(b,target,dist,rate)
 $('note').hidden=!announcement&&!paused&&(!mode||auto)
 const drivingHint=b.hold ? b.last.name+' · '+(b.hold>.6?'乘客上下车':'关门出发') : 'W 加速 · S 刹车 · A / D 调整车位'
 $('note').textContent=paused ? '已暂停' : announcement || drivingHint
 wheel.rotation.z=-steer*.45
 if(osc)osc.frequency.value=paused?0:45+b.v*10
 }
}
const lens=cityLens(renderer,scene,camera)
const clock=new T.Clock()
function frame(){
 requestAnimationFrame(frame)
 const elapsed=clock.getDelta()
 const dt=paused?0:Math.min(.1,elapsed)*rate
 simulate(dt)
 drawFrame(dt)
}
function simulate(dt){
 simTime+=dt
 sail(simTime)
 for(const s of crossings){
 s.stop=(simTime+s.d)%21<6
 s.red.visible=s.stop;s.green.visible=!s.stop
 }
 for(const b of buses)step(b,dt)
 for(const s of stops){
 const bus=buses.find(b=>b.last===s&&b.hold)
 const out=bus?T.MathUtils.clamp((3.6-bus.hold)/2.5,0,1):0
 s.exiting.visible=out>0&&out<1
 s.exiting.position.set(-2.86+out*2,0,1+out*3)
 s.people.forEach(({a,legs,umbrella},i)=>{
 let t=bus?T.MathUtils.clamp((3.6-bus.hold-i*.56)/1.5,0,1):0
 a.visible=t<1
 const waitingX=[-1.72,-.65,-1.76][i]
 const dx=T.MathUtils.smoothstep(t,.62,1)
 a.position.set(T.MathUtils.lerp(waitingX,-2.93,dx),.024*Math.abs(Math.sin(simTime*10))*Number(t>0),T.MathUtils.lerp(i*2.23-1.9,-3.4,Math.min(1,t*1.32)))
 a.rotation.y=t>0?-1.32+dx*1.32:.83+.11*i
 legs.forEach((leg,k)=>leg.rotation.z=t>0?Math.sin(simTime*10+k*Math.PI)*.43:0)
 umbrella.visible=rain.visible&&t<.15
 umbrella.rotation.x=.06*Math.sin(simTime*1.7+i)
 })
 }
 for(const car of traffic){let speed=Math.min(6,limitAtSignal(car.d,true))
 for(const other of traffic)if(other!==car)speed=Math.min(speed,Math.max(0,wrap(car.d-other.d)-6))
 car.d-=speed*dt;place(car.g,car.d,-2);car.g.rotation.y+=Math.PI}
}
function drawFrame(dt){
 const near=mode===2?.06:mode===1?.36:4
 if(camera.near!==near){
  camera.near=near
  camera.updateProjectionMatrix()
 }
 const bus=buses[current],g=bus.g,p=g.position

 marker.position.copy(p);marker.position.y=7
 marker.visible=line.visible=!mode
 dots.forEach(m=>m.visible=!mode)
 if(!mode){
 const portrait=camera.aspect<.9
 const focus=portrait?44:39
 const a=orbit-(portrait ? .035 : 2.12),r=zoom*Math.max(144,Math.min(332,125/camera.aspect))
 camera.position.set(focus+Math.sin(a)*r*.82,r*(portrait?.8:.62),Math.cos(a)*r*(portrait?.63:.82))
 camera.lookAt(focus,0,0)
 }else if(mode===1){
 const a=g.rotation.y+orbit
 camera.position.copy(p).add(V(Math.sin(a)*16*zoom-.62*Math.cos(a),2.33+1.85*zoom,Math.cos(a)*16*zoom+.62*Math.sin(a)))
 camera.lookAt(g.localToWorld(V(camera.aspect<.9?.14:-2.21,1.98,-8)))
 }else{
 camera.position.copy(g.localToWorld(V(-.45,2.3,-3.6)))
 camera.lookAt(g.localToWorld(V(-.45,1.65,-18)))
 }
 scene.fog.near=mode?64:camera.position.y+58
 scene.fog.far=mode?235:scene.fog.near+145
 sun.target.position.set(32,0,0)
 sun.position.copy(sun.target.position).add(V(-66,91,55))
 light.position.copy(g.localToWorld(V(0,3,-9)))
 tail.position.copy(g.localToWorld(V(0,1,5)))
 rimLight.position.copy(g.localToWorld(V(0,4,7)))
 const nearest=stops.reduce((a,b)=>Math.abs(wrap(a.d-bus.d+length/2)-length/2)<Math.abs(wrap(b.d-bus.d+length/2)-length/2)?a:b)
 shelterLight.position.copy(pose(nearest.d-2.35,5.33).p);shelterLight.position.y=2.44
 rain.position.copy(camera.position)
 if(rain.visible||snow.visible){
 snow.position.copy(camera.position)
 for(let j=1;j<drops.length;j+=6){
 drops[j]-=dt*(snow.visible?3:16);if(drops[j]<-22)drops[j]+=44
 drops[j+2]=drops[j-1]+.075;drops[j+3]=drops[j]+.61;drops[j+4]=drops[j+1]
 }
 rainGeo.attributes.position.needsUpdate=true
 }
 if(mode)mini(bus)
 pin.hidden=!!mode
 if(!mode){
 camera.updateMatrixWorld()
 const q=marker.position.clone().project(camera)
 pin.style.left=(q.x+1)*50+'%'
 pin.style.top=(1-q.y)*50+'%'
 pin.textContent=bus.route
 }
 dome.position.copy(camera.position)
 reflect(simTime,!!mode,rain.visible,[...groundMeshes,cabin,rain,snow])
 renderer.shadowMap.needsUpdate=true
 lens(climate===2||climate===3,!mode)
}
frame()
