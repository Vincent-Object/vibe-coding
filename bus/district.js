'use strict'
// Reusable cut-stone trim, storefronts and roofs. Everything except shop lettering
// is batched with the rest of the city.
const roofGeo=new T.CylinderGeometry(.16,1,1,4,1,false,Math.PI/4)
const darkGlass=new T.MeshPhongMaterial({color:0x324861,shininess:48})
const tileRoof=new T.MeshLambertMaterial()
const lampShade=new T.CylinderGeometry(.34,.21,1,6)
const conifer=new T.ConeGeometry(1,1,8)
function townHouse(x,z,levels){
 shadeSites.push([x,z,21,22])
 const col=[0xf4be85,0xd48464,0x9ccac9,0xffe3ae,0xffbd93,0xb2c2d4,0xf5d39a][Math.floor(rand()*7)]
 const h=levels*3.15, pitched=rand()<.45
 const roof=[0x587d97,0xae5946,0x394b64,0x398888][Math.floor(rand()*4)]
 const front=rand()<.55
 put(x,h/2-.12,z,9,h,9.8,col)
 put(x,.27,z,9.3,.7,10.1,0x80796f)
 put(x,h-.25,z,9.5,.25,10.25,0x805951)
 put(x,h,z,9.8,.38,10.55,cream)
 if(pitched){
  put(x,h+1.45,z,7.1,2.8,7.6,roof,roofGeo,tileRoof)
  put(x+2.4,h+1.85,z-1,.86,2.55,.91,col)
  put(x+2.4,h+3.18,z-1,1.03,.18,1.08,cream)
  for(let k of [-2,2]){
   put(x+k,h+.68,z+3.8,1.55,1.45,1.85,cream)
   put(x+k,h+.75,z+4.74,1,.86,.05,0xffdfb5,cube,windows)
   put(x+k,h+1.58,z+3.8,1.5,.51,1.65,roof,roofGeo)
  }
 }else{
  put(x,h+.16,z,9,.27,9.7,0xb4a597)
  for(let s of [-1,1]){
   put(x+4.5*s,h+.38,z,.24,.49,10,cream)
   put(x,h+.38,z+4.94*s,9,.49,.21,cream)
  }
  put(x+2,h+.87,z-2.5,3.3,1.55,3,col)
  put(x+2,h+1.69,z-2.5,3.6,.2,3.4,cream)
  for(let i=0;i<3;i++){
   put(x-2.2,h+.55,z+1.5*i,2.4,.44,1.25,metal)
   put(x-2.2,h+.8,z+1.5*i,2.14,.06,1.1,0x3a556d)
  }
 }
 for(let side of [-1,1]){
  for(let k of [-4.25,4.25])put(x+4.48*side,h*.5,z+k,.25,h,.32,cream)
  for(let j=0;j<levels;j++){
   const y=1.52+3.15*j
   const balcony=j>0&&front&&j%2===1
   for(let k of [-2.83,0,2.83]){
    let mat=rand()<.25?darkGlass:windows
    const tint=rand()<.45?0xffdcbd:0xfff7e9
    put(x+side*4.52,y,z+k,.15,2.15,1.96,0x625758)
    put(x+side*4.61,y,z+k,.08,1.89,1.74,tint,cube,mat)
    put(x+side*4.68,y,z+k,.08,1.95,.09,cream)
    put(x+k,y,z+side*4.96,1.84,2.1,.14,0x695854)
    put(x+k,y,z+side*5.05,1.64,1.85,.06,tint,cube,mat)
    put(x+k,y,z+side*5.11,.09,1.92,.08,cream)
    if(k===0&&j>0){
     put(x,y-.82,z+side*5.28,2.46,.42,.55,cream)
     put(x,y-.55,z+side*5.28,2.3,.32,.58,0x518548)
    }
   }
   put(x+side*4.62,y-1.11,z,balcony?2.1:.45,.22,9.85,cream)
   put(x,y-1.11,z+side*4.98,9.2,.2,.46,cream)
   if(balcony){
    put(x+side*5.54,y-.64,z,.16,.68,9.6,col)
    put(x+side*5.54,y-.26,z,.25,.12,9.7,cream)
    for(let dz of [-3,3])put(x+side*5.34,y-.1,z+dz,.55,.55,1.9,0x57853d)
   }
  }
  for(let k=-5;k<=5;k++){
   const c=k%2?cream:(levels%2?teal:0xcc493c)
   put(x+side*5.25,2.91,z+k*.86,1.72,.17,.87,c,cube,solid,0,-side*.22)
   put(x+side*6.05,2.58,z+k*.86,.13,.34,.87,c)
  }
 }
 if(x===15||x===75){
  const shop=['云湾书店','花  房','BAKERY','小满茶社','COFFEE','邮  局'][Math.abs(z/12)%6]
  const board=sign(scene,shop,x-4.8,3.52,z,5.6,.99,front?'#164957':'#893e2d','#fff1bb')
  board.rotation.y=-Math.PI/2
 }
}
function lantern(x,z){
 put(x,2.37,z,.074,4.85,.074,0x23334a,cylinder)
 for(const [y,w,h] of [[.4,.19,.87],[.94,.14,.24],[4.37,.125,.29],[4.54,.25,.1],[5.38,.42,.12],[5.71,.066,.23]])
  put(x,y,z,w,h,w,0x273141,cylinder)
 put(x,4.95,z,1,.77,1,0xffe6a1,lampShade,glow)
 for(let j=0;j<6;j++){
  const a=j*Math.PI/3
  put(x+.29*Math.sin(a),4.95,z+.29*Math.cos(a),.045,.82,.045,navy,cube,solid,a,-.15)
 }
 put(x,5.52,z,.46,.32,.46,navy,conifer)
}
function clockTower(x,z){
 const brick=0xc66747
 put(x,12,z,6.8,24,6.8,brick)
 for(let y of [1,6,12,18,23.9]){
  put(x,y,z,7.6,.38,7.6,cream)
  put(x,y-.36,z,7.1,.31,7.1,0x93452c)
 }
 for(let s of [-1,1]){
  for(let k of [-3.22,3.22])put(x+k,12,z+s*3.25,.48,24,.48,cream)
  for(let y of [3.4,9,15]){
   for(let k of [-1.4,0,1.4]){
    put(x+k,y,z+s*3.45,.76,3,.12,0xffefa5,cube,windows)
    put(x+s*3.45,y,z+k,.12,3,.76,0xffe594,cube,windows)
   }
  }
 }
 for(let j=0;j<4;j++){
  const dial=new T.Group()
  scene.add(dial);dial.position.set(x,21,z);dial.rotation.y=j*Math.PI/2
  for(const [r,d,c] of [[2.49,3.49,0x673331],[2.29,3.59,0xffcf72],[2.07,3.68,0xffedab]]){
   part(dial,0,0,d,r,.13,r,c,new T.CylinderGeometry(1,1,1,40),true).rotation.x=Math.PI/2
  }
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6
   part(dial,1.78*Math.sin(a),1.78*Math.cos(a),3.77,.12,.32,.1,navy).rotation.z=-a
  }
  part(dial,.68,.4,3.84,1.7,.15,.12,navy).rotation.z=.54
  part(dial,-.42,.39,3.84,1.3,.17,.12,navy).rotation.z=-.74
  joinParts(dial)
 }
 put(x,25.3,z,3.25,2.4,3.25,brick,cylinder)
 put(x,26.5,z,3.6,.45,3.6,cream,cylinder)
 put(x,26.6,z,3.45,3.91,3.45,0xa74c35,new T.SphereGeometry(1,24,12))
 put(x,31,z,.13,4,.13,gold,cylinder)
 put(x,31,z,.55,.55,.55,gold,ball,glow)
}
function archBridge(cx,z){
 for(let j=-80;j<=80;j++){
  let t=j/80,x=cx+21*t,y=.1+2*(1-t*t),arch=6.7*(1-t*t)
  put(x,y,z,.31,.55,5,cream,cube,solid,0,-.19*t)
  for(let s of [-1,1]){
   put(x,y+1,z+s*2.3,.3,.105,.15,gold,cube,glow)
   put(x,y+arch,z+s*2.3,.38,.56,.57,cream,cube,solid,0,-.74*t)
   put(x,y+arch,z+s*2.62,.37,.22,.09,0xffdb83,cube,glow,0,-.74*t)
   if(j%6===0)put(x,y+arch*.5,z+s*2.3,.11,Math.max(2,arch),.11,cream)
  }
 }
}

// Waterfront and park landmarks, seen from either camera.
function landmarks(){
 // Pagoda on the opposite bank.
 for(let i=0;i<5;i++){
  const r=8-i, y=2+i*4.6
  put(-70,y,-39,r,4.6,r,0xae4930)
  for(let s of [-1,1]){
   for(let j=-1;j<=1;j++){
    put(-70+s*r*.51,y,-39+j*1.4,.16,2.5,.71,0xffd38a,cube,windows)
    put(-70+j*1.4,y,-39+s*r*.51,.71,2.5,.16,0xffd38a,cube,windows)
   }
  }
  put(-70,y+1.46,-39,r+3,.37,r+3,0xeeb56e)
  put(-70,y+2.5,-39,r+2,2.4,r+2,0x234756,roofGeo)
 }
 put(-70,25,-39,.22,6,.22,gold,cylinder)
 put(-70,28,-39,.56,.56,.56,gold,ball)
 // Pier, boats and floats
 for(const z of [35,62,-55]){
  put(-46,.04,z,11,.4,3.3,0xb38562)
  for(let x=-51;x<-40;x+=2){
   for(let s of [-1,1])put(x,.05,z+s*1.6,.16,1.65,.16,0x674935,cylinder)
  }
  for(let i=0;i<2;i++){
   let x=-43-i*5
   put(x,-.42,z+6,1.6,.79,3.55,cream,ball)
   put(x,.14,z+6,2,.79,3.2,i?0x207c99:0xe14737)
   put(x,.78,z+6,1.8,.69,2.85,navy)
   put(x,1.2,z+6,2.32,.19,3.27,cream)
   put(x,1.8,z+6,.045,1.22,.045,navy)
  }
 }
 // Park footbridge, fountain, water lilies and strolling paths.
 for(let j=0;j<70;j++){
  let a=rand()*6.28
  put(34+Math.sin(a)*7.9,.03,Math.cos(a)*15,.46,.045,.37,0x4f9140,cylinder)
 }
 for(let j=0;j<16;j++){
  let a=j*.393
  put(34+Math.sin(a)*2,.67,-7+Math.cos(a)*2,.19,2.3,.19,0xb5ffff,ball)
 }
 put(34,1.6,-7,.44,2.6,.44,0x97eef7,ball)
 // Perimeter blocks and streets with marked parking bays.
 for(const x of [66,45,22,-70,153+cityExtension]){
  if(x!==22)put(x,-.2,0,6,.17,129,0x707982)
  for(let j=-60;j<=60;j+=5){
   if(x!==22)put(x,-.08,j,.12,.03,2,cream)
   if(rand()>.35||x===22||(x===45&&Math.abs(j)<22))continue
   smallCar(x+1.55,j)
  }
 }
 for(let z of [-56,-30,26,58]){
  put(45,-.19,z,75,.19,4.6,0x707982)
  for(let j=11;j<=80;j+=5)put(j,-.055,z,.97,.03,.11,cream)
 }
 for(let x of [65,81,97]){

  townHouse(x,-86,2+Math.floor(rand()*3))
 }
 for(let z=-60;z<=60;z+=13)townHouse(cityExtension+(z>=-45&&z<=22?161:121),z,2+Math.floor(rand()*3))
 buildTerminal()
 buildTerminal(true)
}
function smallCar(x,z){
 const color=[0xc5493f,0x4f8496,cream,0xf0aa43][Math.floor(rand()*4)]
 put(x,.56,z,1.7,.78,3.7,color)
 put(x,1.01,z,1.56,.76,2.53,navy)
 put(x,1.44,z,1.58,.16,2.48,color)
 for(let s of [-1,1])for(let j of [-1,1])put(x+.84*s,.31,z+j*1.16,.19,.53,.5,0x233142)
}
function groundShadows(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#0b1629cc');grad.addColorStop(.48,'#11253966');grad.addColorStop(1,'#13293700')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.83})
 const geo=new T.PlaneGeometry().rotateX(-Math.PI/2)
 for(const [x,z,w,d] of shadeSites)put(x,-.176,z,w,.01,d,0xffffff,geo,mat)
 return mat
}
const shadeSites=[]

// Merge rigid parts in parent-local space. Doors, wheels, lights and moving
// passengers retain their individual transforms and materials.
function joinParts(group, moving=[]){
 const buckets=new Map()
 for(const obj of group.children){
  if(!obj.isMesh||moving.includes(obj)||obj.children.length||obj.material.map||obj.material.transparent)continue
  const key=obj.material.type
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(obj)
 }
 for(const items of buckets.values()){
  if(items.length<2)continue
  const pos=[],normal=[],colors=[],indices=[]
  const v=V(), normalMatrix=new T.Matrix3()
  for(const obj of items){
   obj.updateMatrix()
   const geo=obj.geometry,attr=geo.attributes,offset=pos.length/3
   normalMatrix.getNormalMatrix(obj.matrix)
   for(let i=0;i<attr.position.count;i++){
    v.fromBufferAttribute(attr.position,i).applyMatrix4(obj.matrix)
    pos.push(v.x,v.y,v.z)
    v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normalMatrix)
    normal.push(v.x,v.y,v.z)
    const {r,g,b}=obj.material.color
    colors.push(r,g,b)
   }
   const count=geo.index?geo.index.count:attr.position.count
   for(let j=0;j<count;j++)indices.push(offset+(geo.index?geo.index.getX(j):j))
   group.remove(obj)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const mat=items[0].material.clone()
  mat.vertexColors=true
  mat.color.setHex(0xffffff)
  const mesh=new T.Mesh(geo,mat)
  mesh.castShadow=items[0].castShadow
  group.add(mesh)
 }
}
function mountainRange(){
 const positions=[],colors=[],indices=[]
 const count=180
 for(let i=0;i<=count;i++){
  const a=i*2*Math.PI/count
  const taper=T.MathUtils.smoothstep(Math.sin(a),-.53,-.22)
  const ridge=23+10*Math.sin(7*a)+8*Math.sin(12*a)+5*Math.sin(29*a)
  for(let j=0;j<6;j++){
   const r=124+j*17+Math.cos(a*17+j)*5
   positions.push(30+Math.cos(a)*r*1.12+cityExtension*T.MathUtils.smoothstep(Math.cos(a),0,.65),([-4,7,ridge*.62,ridge,ridge*.75,ridge+21][j]+5)*taper-5,Math.sin(a)*(r+35*taper))
   const shade=new T.Color([0x579961,0x479166,0x3b836c,0x3f827f,0x407880,0x608c94][j])
   colors.push(shade.r,shade.g,shade.b)
   if(j&&i&&Math.sin(a)>-.52){
    const n=i*6+j
    indices.push(n-7,n-6,n,n,n-1,n-7)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 const flat=geo.toNonIndexed()
 flat.computeVertexNormals()
 scene.add(new T.Mesh(flat,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
}

// Passenger boats use the centre channel to clear the arched bridge.
function riverTraffic(){
 const boats=[]
 for(let i=0;i<2;i++){
  const boat=new T.Group()
  scene.add(boat)
  const paint=i?0xc94434:0x186891
  bodyPanel(boat,-.38,0,3.12,.95,9.6,.44,paint)
  bodyPanel(boat,.06,0,3.14,.22,9.56,.1,cream)
  bodyPanel(boat,.76,.34,2.62,1.38,6.8,.19,navy)
  bodyPanel(boat,1.49,.34,2.94,.19,7.36,.09,cream)
  part(boat,0,1.72,1.4,1.62,.39,2.81,paint)
  for(let s of [-1,1]){
   for(let j=0;j<6;j++){
    part(boat,s*1.32,.8,j*1.04-2.28,.04,.83,.86,0xffdd95,cube,true)
   }
   for(let j=0;j<24;j++){
    part(boat,s*(1.48+j*.16+rand()*.38),-.685,3+j*.43,.1+rand()*.26,.04,.31,0x79c3cf,ball)
   }
  }
  joinParts(boat)
  boat.rotation.y=i*Math.PI
  boats.push(boat)
 }
 return time=>{
  boats.forEach((boat,i)=>{
   const dir=i?1:-1
   boat.position.set(-30+dir*2.6,.055*Math.sin(time*2+i),dir*((time*3.3+130+i*20)%202-101))
  })
 }
}
function garden(){
 for(let z of [-66,-58,-37,-28,-18,63,69]){
  tree(-6.8,z,z===69)
 }
 for(let z=-66;z<=69;z+=9){
  if(z===-3)continue
  for(let j=0;j<6;j++){
   put(-50.6,-.51,z+j*1.4,1.1,.68,1.17,j%2?0x738e83:0x9fa391,ball)
  }
 }
 for(let x of [-56,-41,-27,-10,4,20,35,53,68,83,98]){
  for(let z of [-113,112]){
   if(x<-50||x>-9)tree(x,z,rand()<.21)
  }
 }
 for(let x of [19,52,69]){
  for(let z of [60,-60]){
   for(let j=0;j<6;j++)tree(x+j*2.55,z*.9,j%3===0)
  }
 }
 for(let z=-48;z<52;z+=8){
  for(let s of [-1,1]){
   if(s===-1&&z>-6&&z<16)continue
   const x=s===-1?.94:90
   if(s===1)continue
   if(platforms.some(p=>Math.abs(p.x-x-7.55)<2.5&&Math.abs(p.z-z)<6.5))continue
   for(let j of [-2,2]){
    put(x+7.55,j===2?.39:.15,z,1.15,.48,4,j===2?0x549240:0xdeba95)
   }
  }
 }
 // Narrow raised borders and planted beds around the sports field.
 for(let x of [25,43]){
  for(let z=30;z<=53;z+=2){
   put(x,.53,z,.59,.8,.97,0x79a947,ball)
  }
 }
 for(let k=0;k<40;k++){
  const a=k*Math.PI/20
  put(34+Math.cos(a)*3.27,.002,41+Math.sin(a)*3.27,.12,.014,.54,cream,cube,solid,-a)
 }
}

function willow(x,z){
 put(x,2.28,z,.25,4.92,.25,0x795743,cylinder)
 put(x,5.15,z,2.38,1.71,2.24,0x80b842,ball)
 for(let k=0;k<17;k++){
  const a=k*2.4, r=1.6+rand()*.85, h=1.4+rand()*1.16
  put(x+r*Math.sin(a),5.8-h,z+r*Math.cos(a),.47,h,.51,[0x639c38,0x96c94b,0xa9cd58][k%3],ball)
 }
 shadeSites.push([x,z,8,8])
}
function waterfront(){
 // Retaining walls and a raised promenade around the inlet.
 for(const z of [-4.15,11.2]){
  put(-6.1,-.35,z,6.5,1.1,.64,0xb5a187)
  for(let x=-9;x<-3;x+=1.5){
   put(x,.41,z,.22,1.05,.22,cream)
   put(x+.7,.88,z,1.6,.11,.11,cream)
  }
 }
 for(let k=0;k<5;k++){
  const z=14+k*9
  put(-9.72,-.5,z,.65,1.1,9.2,0x977b60)
 }

 // Balustrades along the bus bridge.
 for(let d=36;d<=56;d++){
  for(const side of [-1,1]){
   const {p,yaw}=pose(d,side*5.08)
   put(p.x,.2,p.z,.52,.64,1.12,0xb8ab91,cube,solid,yaw)
   put(p.x,.81,p.z,.12,1,.12,cream)
   put(p.x,1.22,p.z,.24,.18,1.18,cream,cube,solid,yaw)
   if(d%4===0){
    put(p.x,.77,p.z,.52,1.54,.52,cream)
    put(p.x,1.56,p.z,.52,.12,.52,0xffda83,cube,glow)
   }
  }
 }
 // Limestone footbridge over the canal.
 for(let j=-28;j<=28;j++){
  const t=j/28,y=.23+3.1*(1-t*t), z=3.5+9*t
  put(22,y,z,5,.35,.39,0xd7c6ac)
  for(let side of [-1,1]){
   const x=22+side*2.45
   put(x,y-.6,z,.46,1.4,.42,cream)
   put(x,y+1,z,.23,.16,.46,cream)
   if(j%2===0)put(x,y+.46,z,.15,1.1,.15,cream)
   if(j%7===0)put(x,y+.57,z,.36,1.47,.36,cream)
  }
 }
 for(const x of [12,15,18,26,29]){
  for(let z of [-4.2,11.3])put(x,-.3,z,3,.79,1.36,0xc3b39b)
 }
 for(let [x,z] of [[-7,67],[-7,-48],[12,13],[18,14],[26,-6],[24,14],[42,8],[41,-10],[-7,-27],[-7,19],[-52,12],[-53,25]])willow(x,z)
 // Lakeside tea pavilion.
 const x=35,z=11
 put(x,.12,z,4.65,.46,4.65,0xd6b992,cylinder)
 for(let j=0;j<8;j++){
  let a=j*Math.PI/4
  put(x+3.3*Math.sin(a),2.26,z+3.3*Math.cos(a),.18,4.16,.18,0xa74028,cylinder)
  put(x+3.85*Math.sin(a),3.6,z+3.85*Math.cos(a),.28,.48,.28,0xff9143,ball,glow)
 }
 put(x,4.39,z,5.44,.39,5.44,0xc04d27,cylinder)
 put(x,5.62,z,5.81,2.42,5.81,0x2c4359,conifer)
 put(x,6.97,z,2.91,2.34,2.91,0x344e64,conifer)
 put(x,8.18,z,.32,.63,.32,gold,ball)
}

// Passengers face down the platform while waiting and turn toward the front door.
// Original animal passengers face -Z in the cabin and -X on the pavement.
const animalStyles=[
 {fur:0xffb619,coat:0x006d78,accent:0xff9f23},
 {fur:0xffaaa3,coat:0x9761cc,accent:0x11988d,skirt:0xde1434},
 {fur:0xceaff5,coat:0x1768ad,accent:0xfa5170},
 {fur:0xffbd65,coat:0xe36625,accent:0x18548a}
]
function animalHead(head,kind){
 const sphere=new T.SphereGeometry(1,10,7),small=new T.SphereGeometry(1,7,5)
 const dark=0x22213d,white=0xfff7df
 const {fur,accent}=animalStyles[kind]
 const oval=(x,y,z,w,h,d,c)=>part(head,x,y,z,w,h,d,c,Math.max(w,h,d)<.145?small:sphere)
 oval(0,0,0,.333,.301,.293,fur)
 const stripe=0x433042
 for(const s of [-1,1]){
  if(kind===0){
   oval(s*.233,.211,0,.13,.129,.092,stripe)
   oval(s*.233,.211,-.057,.087,.086,.049,0xff9872)
   for(const y of [.008,.108])oval(.268*s,y,-.141,.041,.024,.104,stripe).rotation.y=s*.55
   oval(.091*s,.203,-.19,.023,.076,.034,stripe).rotation.z=-s*.38
  }else if(kind===1){
   const ear=new T.ConeGeometry(.109,.21,7)
   part(head,s*.22,.253,0,1,1,.8,fur,ear).rotation.z=-s*.36
   part(head,s*.22,.251,-.038,.66,.67,.58,0xdc5977,ear).rotation.z=-s*.36
  }else if(kind===2){
   const angle=s>0?-.36:.12
   oval(s*.142,.33,0,.095,.216,.081,fur).rotation.z=angle
   oval(s*.142,.34,-.052,.054,.155,.037,0xf483ab).rotation.z=angle
  }else{
   oval(s*.303,-.02,.012,.116,.237,.124,0x6a372b).rotation.z=s*.32
   if(s===1)oval(.145,.052,-.226,.134,.153,.065,0x94462a)
  }
  const eye=s*.135
  oval(eye,.041,-.277,.047,.064,.031,dark)
  oval(eye-.011,.064,-.305,.015,.018,.009,0xffffff)
  oval(s*.201,-.049,-.214,.057,.029,.028,0xff7b76)
 }
 if(kind===1){
  oval(0,-.031,-.282,.143,.084,.081,0xf76784)
  for(const s of [-1,1])oval(s*.054,-.029,-.357,.021,.033,.012,0x99324b)
  oval(-.018,.296,.007,.201,.095,.205,accent).rotation.z=.16
  oval(-.055,.39,.006,.035,.038,.039,gold)
 }else{
  if(kind===0)oval(0,.212,-.181,.028,.085,.048,stripe)
  if(kind===2){
   for(const s of [-1,1])oval(.173+s*.059,.25,-.112,.076,.057,.042,accent).rotation.z=s*.36
   oval(.173,.25,-.147,.041,.041,.033,gold)
  }
  for(const s of [-1,1])oval(.059*s,-.061,-.268,.098,.082,.069,white)
  oval(0,-.03,-.337,kind===3?.064:.042,.033,.026,kind===2?0xe45378:dark)
 }
 // Recess the smile between the cheeks, with a small tongue.
 const z=kind===1?-.26:-.287
 oval(0,-.128,z,.067,.047,.024,0x692439)
 oval(0,-.15,z-.016,.041,.022,.012,0xff7e86)
 head.userData.animal=kind
}
// Accessory positions in seated coordinates, adapted to the walking torso.
function animalOutfit(parent,kind,seated){
 const {accent,skirt}=animalStyles[kind]
 const ball=new T.SphereGeometry(1,8,5)
 function mark(x,y,z,w,h,d,c,tilt=0){
  if(seated)part(parent,x,y,z,w,h,d,c,ball).rotation.z=tilt
  else part(parent,z,y+.586,-x,d,h,w,c,ball).rotation.x=tilt
 }
 if(skirt){
  if(seated)mark(0,.137,-.131,.322,.158,.349,skirt)
  else part(parent,0,.712,0,1,1,1,skirt,new T.CylinderGeometry(.272,.383,.424,16))
  const y=seated?.186:.053,z=seated?-.452:-.345
  for(let i=0;i<5;i++){
   const angle=i*Math.PI*.4
   mark(.05*Math.sin(angle),y+.05*Math.cos(angle),z,.033,.033,.024,0xfff9e8)
  }
  mark(0,y,z-.016,.029,.029,.021,gold)
  for(const s of [-1,1])mark(.164*s,y,z+.044,.027,.027,.025,cream)
 }
 if(kind===0||kind===3){
  mark(0,.609,0,.269,.083,.264,accent)
  if(kind===0){
   mark(.119,.452,-.223,.068,.197,.04,accent,-.25)
   mark(.136,.333,-.251,.065,.029,.02,cream,-.25)
  }else{
   mark(0,.505,-.218,.117,.12,.041,accent)
   mark(0,.478,-.253,.054,.053,.018,gold)
  }
 }else{
  for(const s of [-1,1]){
   mark(s*.131,.507,-.19,.04,.138,.051,accent,s*.12)
   mark(s*.116,.432,-.235,.027,.027,.016,gold)
  }
  mark(0,.294,-.221,.147,.095,.047,accent)
  mark(0,.317,-.264,.053,.038,.017,cream)
 }
}
function traveller(index,paying=false,coat=[0x3976a4,0xe36942,0xffbb28][index],animal=-1){
 if(animal>=0)coat=animalStyles[animal].coat
 const a=new T.Group()
 const skin=animalStyles[animal]?.fur??[0xe5a375,0xffbe86,0xffc592][index]
 const arm=paying?new T.Group():null
 const hair=[0x312736,0x62382c,0x422638][index]
 const round=new T.SphereGeometry(1,12,8)
 const shape=(x,y,z,w,h,d,color)=>part(a,x,y,z,w,h,d,color,round)
 const legs=[]
 for(const sign of [-1,1]){
  const leg=new T.Group()
  leg.position.set(0,.63,sign*.136)
  a.add(leg)
  part(leg,0,-.27,0,.105,.54,.105,0x33435a,cylinder)
  part(leg,0,-.43,0,.11,.2,.11,coat,cylinder)
  part(leg,-.044,-.55,0,.172,.09,.12,0x313048,round)
  joinParts(leg)
  legs.push(leg)
 }
 part(a,0,.91,0,1,.78,1,coat,new T.CylinderGeometry(.196,.32,1,12))
 shape(0,1.24,0,.244,.09,.245,index===2?0xd75b30:cream)
 if(animal>=0){
  const head=new T.Group()
  animalHead(head,animal)
  head.position.y=1.57;head.rotation.y=Math.PI/2;head.scale.setScalar(1.22)
  head.updateMatrix()
  for(const mesh of [...head.children]){
   mesh.applyMatrix4(head.matrix)
   a.add(mesh)
  }
  animalOutfit(a,animal,false)
  a.userData.animal=animal
 }else{
 shape(0,1.56,0,.322,.342,.343,skin)
 shape(.062,1.72,0,.347,.286,.383,hair)
 }
 for(let side of [-1,1]){
  if(animal<0){
  shape(-.218,1.79,side*.125,.119,.135,.185,hair)
  shape(-.299,1.56,side*.115,.034,.059,.032,navy)
  shape(-.268,1.466,side*.174,.025,.035,.052,0xe48a68)
  shape(.014,1.54,side*.323,.086,.082,.07,skin)
  }
  if(arm&&side===1){
   arm.position.set(0,1.22,.25)
   a.add(arm)
   part(arm,0,-.23,0,.112,.27,.104,coat,round)
   part(arm,0,-.47,0,.09,.11,.1,skin,round)
   part(arm,0,-.565,0,.21,.035,.31,0xffbd33)
   part(arm,0,-.59,0,.18,.018,.28,0xffd34d,cube,true)
   part(arm,.036,-.605,0,.038,.01,.24,navy)
   joinParts(arm)
  }else{
   shape(-.054,1.065,side*.246,.122,.231,.104,coat).rotation.z=-.32
   shape(-.185,.927,side*.25,.09,.094,.09,skin)
  }
  if(animal<0&&index===1)shape(.23,1.47,side*.26,.153,.245,.127,hair)
 }
 if(animal<0)for(let j=0;j<3;j++)shape(-.28+j*.027,.76+j*.15,0,.029,.029,.029,cream)
 shape(.29,1.024,0,.162,.281,.232,index===2?0xc64535:0x374b72)
 const umbrella=new T.Group()
 a.add(umbrella)
 part(umbrella,-.2,1.64,.25,.019,1.53,.019,metal,cylinder)
 const canopy=new T.SphereGeometry(1,16,6,0,Math.PI*2,0,Math.PI*.46)
 part(umbrella,-.2,2.09,.25,.85,.37,.85,index===1?0xff9326:0xffca3d,canopy)
 part(umbrella,-.2,2.48,.25,.045,.061,.045,metal,cylinder)
 for(let k=0;k<8;k++){
  const angle=k*Math.PI/4
  part(umbrella,-.2+Math.cos(angle)*.767,2.144,.25+Math.sin(angle)*.767,.11,.08,.312,index===1?0xf98b21:0xffc031,round).rotation.y=-angle
 }
 joinParts(umbrella)
 joinParts(a)
 a.scale.setScalar(animal>=0?.83:[1,.92,.77][index])
 return {a,umbrella,legs,arm}
}

// Covered market: ridged tiled roofs, recessed timber fronts and paper lanterns.
function marketRow(){
 for(let i=0;i<5;i++){
  const x=54+i*9.8,z=86+(i%2)*1.35
  const h=i===2?9.5:6.9
  shadeSites.push([x,z,17,16])
  put(x,h*.5,z,8.8,h,8.6,i%2?0xf9daa0:cream)
  for(let y of [3.25,h]){
   for(let s of [-1,1]){
    for(let j=0;j<10;j++){
     put(x,y+1.82-j*.172,z+s*(j*.57+.15),9.76,.31,.66,j%2?0x445869:0x566c80)
    }
    put(x,y+.15,z+s*5.43,9.76,.2,.2,0x9b3924)
   }
   put(x,y+1.98,z,10.12,.33,.34,0x293e51)
   for(let k of [-4,-2,0,2,4])put(x+k,y-1.5,z-4.36,.22,3.2,.38,0x83352a)
   for(let k of [-3,-1,1,3]){
    put(x+k,y-1.6,z-4.31,1.7,2.48,.12,0xffd892,cube,windows)
    put(x+k,y-1.6,z-4.46,.09,2.48,.12,0x572e23)
    put(x+k,y-1.35,z-4.46,1.79,.12,.12,0x572e23)
   }
  }
  for(let k of [-4,-2,2,4]){
   put(x+k,2.88,z-5.18,.36,.46,.36,0xff5536,ball,glow)
   put(x+k,2.49,z-5.18,.08,.37,.08,gold,cylinder)
  }
  sign(scene,['春茶','花铺','云湾集市','点心','果园'][i],x,3.3,z-5.61,3.5,.94,'#4b2920','#ffdd94').rotation.y=Math.PI
  const cloth=[0xd74734,0xe6aa32,0x358a84,0xe3724a,0xcb3934][i]
  const stallZ=i<2?79.5:77
  for(let k=-4;k<=4;k++)put(x+k*.6,2.75,stallZ,.63,.26,3.4,k%2?cream:cloth)
  for(let k of [-2.4,2.4])put(x+k,1.32,stallZ,.12,2.66,.12,0x674734)
  put(x,.57,stallZ-.4,4.86,1.2,1.3,0xab6131)
  for(let j=0;j<26;j++)put(x+rand()*4.5-2.25,1.25+rand()*.25,stallZ-.7+rand()*.65,.21,.19,.21,[0xfa8430,0xd93d34,0x8bb544][j%3],ball)
 }
}


// Eastward expansion. Keep the bus ring clear of the interior local streets.
function buildNewTown(){
 const stone=0xffecd1,ink=0x224258,aqua=0x308a91,clay=0xd9673f
 const block=(x,y,z,w,h,d,c)=>put(x,y,z,w,h,d,c)
 const panel=(x,y,z,title,bg,flip=false)=>{
  const s=sign(scene,title,x,y,z,8.8,1.55,bg,'#fff8de')
  if(flip)s.rotation.y=Math.PI
 }
 const street=0x637383
 for(const x of [85,147,219]){
  block(x,-.14,0,7,.14,139,street)
  for(let z=-60;z<63;z+=6)block(x,-.058,z,.12,.013,2.5,stone)
 }
 for(const z of [-29,26]){
  block(152,-.14,z,138,.14,6.6,street)
  for(let x=91;x<219;x+=6)block(x,-.057,z,2.5,.015,.12,stone)
 }
 // Towers with stepped parapets, continuous window bands and roof gardens.
 function tower(x,z,w,h,color){
  block(x,-.15,z,w+3,.16,16,0xdabda1)
  block(x,h/2,z,w,h,11,color)
  block(x,h+.32,z,w+.7,.65,11.7,stone)
  block(x,h+1,z,w*.48,1.2,5.2,aqua)
  for(let y=2;y<h;y+=3.2){
   block(x,y,z,w+.1,1.5,11.12,ink)
   for(const side of [-1,1])block(x+side*(w/2-.9),y,z,.63,1.56,11.28,color)
  }
  for(const side of [-1,1]){
   block(x,3.4,z+side*5.9,w+.4,.3,1.8,aqua)
   block(x,1.6,z+side*5.64,3.2,3.2,.22,0x365e6d)
  }
  shadeSites.push([x,z,w+10,22])
 }
 const tones=[0xefba83,0xa3d0cd,stone,0xd58c6b,0xb7c5dc]
 for(const [j,z] of [-16,12].entries()){
  for(let i=0;i<6;i++){
   const x=98+i*19+(i>=3?9:0)
   tower(x,z,13,10+((i*3+j*2)%5)*3,tones[(i+j)%5])
  }
 }
 for(let i=0;i<5;i++)tower(93+i*17,-86,12,7+i%3*3,tones[i%5])
 for(const x of [96,135,160,207])tower(x,-44,10,9,stone)
 // Planetarium, with a tilted orbital ring and a gold satellite.
 const dome=new T.SphereGeometry(1,18,8,0,Math.PI*2,0,Math.PI/2)
 block(115,.1,-49,24,.44,24,0xd8cdb4)
 put(115,2.8,-49,10,5.5,10,0x38758c,cylinder)
 for(const y of [.6,4.8,5.6])put(115,y,-49,10.55,.48,10.55,stone,cylinder)
 put(115,5.7,-49,9.6,8.5,9.6,0x63bbce,dome)
 put(115,9.3,-49,12.6,12.6,12.6,gold,new T.TorusGeometry(1,.024,5,36),solid,0,.2,1.16)
 put(127,9.4,-49,1.45,1.45,1.45,clay,ball)
 block(115,3,-58.7,8,4,.85,ink)
 panel(115,5,-59.5,'云湾科技馆','#176078',true)
 // Academy courtyard and two storeys of terracotta eaves.
 block(183,-.14,-48,30,.24,24,0xf4ca96)
 for(const x of [173,183,193]){
  const h=x===183?9:6
  block(x,h/2,-48,9.6,h,13,stone)
  for(let y=3;y<=h;y+=3){
   block(x,y-1.44,-54.55,8,2,.18,0x765045)
   block(x,y,-48,10.6,.48,15,clay)
   for(let i=-3;i<=3;i+=2)block(x+i,y-1.45,-54.85,.23,2.9,.28,clay)
  }
  put(x,h+1.35,-48,7.6,2.5,10.6,ink,roofGeo)
 }
 panel(183,4,-55.66,'东城书院','#903b29',true)
 // Stadium grandstand, track and football pitch.
 block(190,-.14,47,49,.22,29,0xc26d4e)
 block(190,-.05,47,42,.09,22,0x48a774)
 for(const x of [170,190,210])block(x,.022,47,.14,.03,20,stone)
 for(const z of [37,57])block(190,.022,z,40,.03,.15,stone)
 put(190,.036,47,3.2,3.2,3.2,stone,new T.TorusGeometry(1,.024,4,28),solid,0,0,Math.PI/2)
 for(const x of [170,210]){
  for(const z of [44,50])block(x,1.05,z,.13,2.1,.13,stone)
  block(x,2.1,47,.13,.14,6,stone)
 }
 for(const side of [-1,1]){
  for(let j=0;j<4;j++)block(190,.42+j*.65,47+side*(11.6+j),32,.78,1.08,j%2?aqua:stone)
  for(const x of [174,182,198,206])block(x,2.7,47+side*14.6,.22,5.4,.22,ink)
  block(190,5.38,47+side*13.2,34,.36,4.8,stone)
 }
 panel(190,4,62.06,'东城体育场','#117679')
 for(const x of [97,113,129])tower(x,45,12,10+(x%3)*3,tones[x%5])
 tower(113,90,15,12,0xffcf97)
 for(let x=91;x<223;x+=6){
  for(const z of [-62,61,-36,33])if(Math.abs(x-147)>5&&!(z>0&&x>=165&&x<=215))tree(x,z,x%5===0)
 }
 // Open-front workshop, parts office and inspection lanes.
 block(165,4,131,56,8,1,ink)
 block(165,8.5,121,57,.8,22,stone)
 block(165,7.62,110,57,1.4,.52,0xff9f29)
 for(const x of [137,153,165,177,193]){
  block(x,3.6,120,.65,7.2,20,ink)
  for(let j=0;j<6;j++)block(x,j*.46+.23,109.9,.72,.46,.34,j%2?ink:0xffbf21)
 }
 for(const x of [145,159,171,185]){
  block(x,3,130,9,5.6,.4,0x396470)
  for(const s of [-1,1]){
   block(x+s*2.7,.023,113,.15,.04,26,0xffd567)
   block(x+s*2.4,1.9,120,.5,3.8,.6,0xef7731)
   block(x+s*1.85,.22,120,1.6,.34,.72,ink)
  }
  block(x,6.65,114,6,.2,.6,0xffefbf)
  block(x,.025,101,5.4,.04,.2,stone)
 }
 for(const x of [139,191]){
  block(x,2,93,6,4,10,aqua)
  block(x,4.1,93,6.6,.38,10.7,stone)
  block(x,2.5,87.95,5,1.6,.18,ink)
  for(const dx of [-1.8,0,1.8])block(x+dx,2.5,87.8,1.45,1.2,.2,0x99e1eb)
 }
 sign(scene,'云湾公交  ·  维修中心',165,7.6,109.68,20,1.55,'#134456','#ffdd79').rotation.y=Math.PI
 block(165,-.145,106,60,.26,56,0x899599)
 for(const x of [143,187]){
  block(x,-.08,77,10,.15,11,street)
  for(const s of [-1,1])block(x+4.85*s,.015,77,.14,.025,10,stone)
 }
 for(const x of [135,195])block(x,.39,106,.36,.92,56,ink)
 block(165,.39,134,60,.92,.36,ink)
 for(const [x,w] of [[136.5,3],[165,34],[193.5,3]])block(x,.39,78,w,.92,.36,ink)
 for(let x=135;x<=195;x+=6){
  block(x,.68,134,.61,1.5,.61,stone)
  tree(x,142)
 }
 for(const x of [159,171])block(x,1.8,78,.28,3.6,.28,ink)
 block(165,3,78,14,2.46,.4,ink)
 sign(scene,'公交维修站',165,3,77.77,13.8,2.36,'#1b4758','#ffdf82').rotation.y=Math.PI
 for(const z of [91,99,107,115,123,131]){
  tree(129,z)
  tree(201,z)
 }
 for(const x of [138,148,182,192])block(x,.7,78,.38,1.45,.38,gold)
}
