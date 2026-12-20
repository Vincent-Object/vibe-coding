'use strict'
const T=THREE
const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,12)
const cream=0xffedcf, navy=0x203552, metal=0x405370, gold=0xffcc69, teal=0x168d99
function part(g,x,y,z,w,h,d,color,geo=cube,lit=false){
 const m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}))
 m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=!lit;g.add(m);return m
}
function sign(g,text,x,y,z,w,h,bg='#112745',ink='#ffe18a'){
 const c=document.createElement('canvas');c.width=512;c.height=128
 const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)
 ctx.fillStyle=ink;ctx.font='bold 98px sans-serif';ctx.textAlign='center';ctx.fillText(text,256,100,480)
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}))
 m.position.set(x,y,z);g.add(m);return m
}
const openSeats=[-1.65,-.32,1.01,2.34,3.54].flatMap(z=>[.8,-.8].map(x=>({x,z})))
// The head is the cab, the arched back surrounds the passenger windows.
function dinosaurBus(bus){
 const g=new T.Group(),wheels=[],doors=[],lamps=[]
 const {color,route,model,power,serial}=bus,mods=bus.mods||{}
 const skin=color,belly=0xffe29b,ink=0x123445,glass=0x246684,white=0xfff9e2
 const sphere=new T.SphereGeometry(1,16,10)
 const oval=(x,y,z,w,h,d,c)=>part(g,x,y,z,w,h,d,c,sphere)
 const pad=(x,y,z,w,h,d,r,c)=>{const m=bodyPanel(g,y,z,w,h,d,r,c);m.position.x=x;return m}
 // A continuous taper from the rump into a raised, curled tail.
 const tail=new T.CatmullRomCurve3([new T.Vector3(0,1.99,2.6),new T.Vector3(.24,2.1,3.94),new T.Vector3(.54,2.32,5.04),new T.Vector3(.55,3.08,5.94),new T.Vector3(.33,3.54,6.26)])
 const tube=new T.TubeGeometry(tail,18,1,12,false),pos=tube.attributes.position
 for(let i=0;i<pos.count;i++){
  const t=Math.floor(i/13)/18,p=tail.getPointAt(t),v=new T.Vector3().fromBufferAttribute(pos,i).sub(p)
  v.multiplyScalar(.04+1.24*(1-t)**1.45).add(p)
  pos.setXYZ(i,v.x,v.y,v.z)
 }
 tube.computeVertexNormals()
 part(g,0,0,0,1,1,1,skin,tube)
 oval(0,2.04,.25,1.52,1.86,4.05,skin)
 pad(0,1.79,.02,2.68,2.38,7.65,.83,skin)
 oval(0,1.04,.02,1.39,.75,3.84,belly)
 oval(0,2.34,-3.32,1.46,1.65,1.58,skin)
 oval(0,2.03,-4.31,1.41,.86,1.11,skin)
 oval(0,1.74,-4.36,1.34,.54,1.02,ink)
 oval(0,1.59,-4.32,1.36,.52,1.09,belly)
 pad(0,1.125,-4.33,2.21,.84,1.14,.34,skin)
 pad(0,3.17,-4.57,1.54,.62,.32,.15,glass)
 for(const s of [-1,1]){
  oval(s*.92,3.29,-3.85,.57,.71,.64,skin)
  oval(s*1.04,3.31,-4.09,.44,.53,.45,white)
  oval(s*1.17,3.29,-4.31,.31,.4,.28,ink)
  oval(s*1.27,3.44,-4.5,.094,.115,.093,white)
  oval(s*1.3,2.72,-3.98,.09,.145,.26,0xff977d)
  oval(s*.55,2.54,-5.054,.107,.082,.11,0x186452)
  oval(s*.81,1.26,-4.84,.19,.15,.11,white)
  // Big haunches and three ivory toes wrap each wheel.
  for(const z of [-2.19,2.54]){
   oval(s*1.13,1.04,z,.54,.91,.76,skin)
   oval(s*1.21,.51,z-.04,.54,.39,.82,skin)
   part(g,s*1.51,.48,z,.48,.33,.48,ink,cylinder).rotation.z=Math.PI/2
   part(g,s*1.69,.48,z,.315,.05,.315,mods.rim||gold,cylinder).rotation.z=Math.PI/2
   wheels.push(part(g,s*1.73,.48,z,.047,.32,.1,cream))
   for(let j=0;j<3;j++)oval(s*(1.05+.208*j),.34,z-.75+.043*j,.14,.17,.22,white)
  }
  for(let i=-2;i<=2;i++){
   const z=i*1.11+.19,x=s*(1.52-.036*i*i),y=2.41-.046*i*i
   oval(x,y,z,.102,.666,.54,belly)
   oval(x+s*.044,y,z,.112,.57,.46,ink)
   oval(x+s*.066,y,z,.122,.485,.389,glass)
   oval(x+s*.154,y+.21,z-.082,.034,.079,.213,0x88d5e6)
  }
  for(let j=-1;j<=1;j++)oval(s*1.46,1.49,j*.69,.081,.14,.21,0x9de368)
  const door=new T.Group()
  g.add(door);door.position.set(1.46,1.52,-3.39+s*.34)
  part(door,0,0,0,.085,2.16,.65,skin)
  part(door,.05,.15,0,.045,1.69,.56,ink)
  part(door,.08,.18,0,.035,1.51,.45,glass)
  part(door,.103,-.22,-s*.19,.047,.34,.045,gold)
  if(bus.rider){
   part(door,.16,0,4.65,.08,2.16,.65,skin)
   part(door,.21,.14,4.65,.05,1.65,.55,glass)
  }
  if(typeof joinParts==='function')joinParts(door)
  doors.push(door)
  pad(s*.87,1.08,3.84,.53,.88,.42,.16,skin)
  lamps.push(part(g,s*.87,1.08,4.05,.3,.28,.09,0xff6041,cube,true))
 }
 for(const [z,y,r] of [[-2.62,3.74,.37],[-1.52,3.85,.59],[-.29,4.05,.69],[1.04,4,.71],[2.28,3.67,.61],[3.38,3.14,.49],[4.3,2.86,.34],[5.04,2.98,.24]]){
  const plate=oval(z>4?.41:0,y,z,.21,r*1.31,r*.86,0xff7947)
  plate.rotation.x=.26
  oval(plate.position.x,y-.08,z,.23,r*.95,r*.56,gold).rotation.x=.26
 }
 pad(0,.86,3.95,1.49,.7,.44,.16,belly)
 // Clear the high snout at the front and the tail on the right.
 sign(g,route,0,3.17,-4.75,1.13,.38).rotation.y=Math.PI
 pad(-.48,3.13,3.39,1.27,.54,.96,.12,skin)
 sign(g,route,-.48,3.13,3.89,1.14,.43)
 if(bus.rider)riderSigns(g,bus)
 decorateBus(g,bus,3.97)
 BusPlates.mount(g,bus,{front:-4.93,rear:4.19,height:.92})
 return {g,wheels,doors,lamps,model,route,power,serial,mods,tall:false}
}

function buildBus(bus){
 if(bus.model==='dino')return dinosaurBus(bus)
 const {route,color,model}=bus
 const tall=model==='double'||model==='open'
 const school=model==='school'
 const paint=bus.mods||{}
 const g=new T.Group();
 bodyPanel(g,1.05,0,2.7,1.48,8.42,.19,color)
 bodyPanel(g,2.29,0,2.65,1.61,8.32,.17,0x141f2c)
 bodyPanel(g,3.1,0,2.71,.38,8.46,.17,cream)
 if(!tall)bodyPanel(g,3.36,.5,1.7,.22,2.2,.08,0xd6cdbd)
 if(!tall)for(let j=0;j<6;j++)part(g,0,3.48,j*.25,1.25,.03,.1,metal)
 rearCabin(g)
 part(g,0,2.02,-4.19,2.36,1.02,.04,0x456480)
 for(let s of [-1,1])part(g,s*.53,1.61,-4.23,.86,.046,.04,navy).rotation.z=.1
 bodyPanel(g,.43,4.16,2.6,.19,.24,.08,0x313847)
 for(let j=0;j<2;j++)part(g,0,1.01+j*.043,4.22,1.29,.023,.025,0x7b3831)
 const wheels=[],doors=[],lamps=[]
 for(let s of [-1,1]){
 for(let z of [-2.65,2.65]){
 let tire=part(g,s*1.25,.49,z,.5,.36,.5,0x141e2b,cylinder);tire.rotation.z=Math.PI/2
 let rim=part(g,s*1.44,.49,z,.25,.05,.25,paint.rim||0xbcc5ce,cylinder);rim.rotation.z=Math.PI/2
 wheels.push(part(g,s*1.48,.49,z,.04,.37,.07,metal))
 }
 for(let z=-3.5;z<=3.5;z+=1.4)part(g,s*1.31,2.26,z,.04,1.31,1.29,0x416588)
 part(g,s*1.32,1.35,0,.04,.18,8.3,cream)
 part(g,s*1.48,2.36,-4,.22,.48,.22,navy)
 part(g,s*1.11,1,4.21,.32,.76,.06,navy)
 for(let y of [.83,1.17])lamps.push(part(g,s*1.11,y,4.25,.24,.22,.07,0xff6341,cube,true))
 part(g,s*1.05,.92,-4.23,.38,.24,.1,cream,cube,true)
 if(bus.rider){
  // A pair of matching front and rear leaves share the normal door travel.
  const leaf=new T.Group()
  for(const z of [0,model==='mini'?4.65*.74:4.65]){
   part(leaf,0,0,z,.065,2.34,.65,navy)
   part(leaf,.036,.19,z,.022,1.67,.53,0x437990)
   part(leaf,.048,-.33,z,.024,.08,.51,z?0xff9662:0x73e4bf)
   part(leaf,.055,-.29,z-s*.22,.04,.56,.04,cream)
  }
  joinParts(leaf)
  leaf.position.set(1.405,1.6,-3.39+s*.34)
  g.add(leaf)
  doors.push(leaf)
 }else doors.push(part(g,1.35,1.6,-3.39+s*.34,.08,2.36,.64,navy))
 }
 if(bus.rider){
  for(const z of [-3.39,1.26]){
   const front=z<0
   part(g,1.375,1.59,z,.032,2.33,1.34,0x102335)
   part(g,1.416,.424,z,.21,.08,1.4,front?0x82debc:0xff9d55)
  }
  riderSigns(g,bus)
 }
 // Continuous vinyl stripe over the rear panel.
 const strip=[],indices=[]
 for(let j=0;j<=48;j++){
  const x=(j/48-.5)*2.61,y=1.21+.14*Math.sin(x*2.44)
  strip.push(x,y-.067,4.231,x,y+.067,4.231)
  const i=j*2
  if(j)indices.push(i-2,i,i+1,i-2,i+1,i-1)
 }
 const ribbon=new T.BufferGeometry()
 ribbon.setAttribute('position',new T.Float32BufferAttribute(strip,3))
 ribbon.setIndex(indices)
 ribbon.computeVertexNormals()
 part(g,0,0,0,1,1,1,cream,ribbon).name='rearStripe'
 for(const side of [-1,1]){
  part(g,side*.98,.55,4.241,.21,.09,.024,0xd45c32)
  part(g,side*1.33,2.03,3.17,.026,.05,1.26,0x7996aa)
 }
 if(tall){
  bodyPanel(g,3.32,0,2.69,.48,8.39,.1,color)
  if(model==='double'){
   bodyPanel(g,4.03,0,2.63,1.04,8.28,.14,0x17304a)
   bodyPanel(g,4.65,0,2.69,.24,8.4,.11,cream)
   for(const side of [-1,1]){
    for(let z=-3.5;z<=3.5;z+=1.4)part(g,side*1.317,4.05,z,.04,.93,1.28,0x4a7892)
    part(g,0,4.05,side*4.14,2.33,.89,.036,0x507994)
   }
  }else{
   for(const side of [-1,1]){
    for(let j=-3;j<=3;j++){

     part(g,side*1.27,3.8,j,.05,.55,.05,cream)
    }
    for(const {x,z} of openSeats){
     if(Math.sign(x)!==side)continue
     part(g,x,3.72,z,.74,.18,.69,paint.seat||0x226180)
     part(g,x,4,z+.29,.74,.61,.14,paint.seat||0x226180)
     part(g,x,4.29,z+.29,.62,.08,.15,paint.rail||cream)
    }
    part(g,side*1.27,4,0,.07,.07,8.18,paint.rail||cream)
    part(g,0,3.77,side*4,2.58,.52,.08,0x477791)
   }
  }
 }
 if(school){
  for(const side of [-1,1]){
   for(const y of [1.06,1.46])part(g,side*1.357,y,0,.03,.105,8.28,0x222c38)
   sign(g,'校 车',0,3.08,side*4.225,1.38,.38,'#ffbf29','#1a2b36').rotation.y=side>0?0:Math.PI
   for(const x of [-1,-.78,.78,1])part(g,x,3.07,side*4.19,.17,.17,.08,Math.abs(x)===1?0xfb442a:gold,cylinder,true).rotation.x=Math.PI/2
  }
 }
 const trailer=extraBody(g,bus,wheels,lamps)
 decorateBus(g,bus,model==='double'?4.78:model==='open'?4.06:3.42)
 const short=model==='mini'
 if(short){
  // Shorten the rear overhang and wheelbase, leaving the boarding point fixed.
  for(const child of g.children){
   if(doors.includes(child))continue
   child.position.z=-3.39+(child.position.z+3.39)*.74
   if(child.geometry.type==='PlaneGeometry'&&Math.abs(child.rotation.y)===Math.PI/2)child.scale.x*=.74
   else if(!wheels.includes(child)&&child.geometry!==cylinder)child.scale.z*=.74
  }
 }
 // Passenger services supply their own route displays. Keep the registration plates.
 BusPlates.mount(g,bus,bus.rider?{}:null,trailer)
 return {trailer,power:bus.power,serial:bus.serial,route,g,wheels,doors,lamps,model,mods:paint,tall,rider:bus.rider}
}

// One static texture and one draw for the route displays and both door signs.
function riderSigns(g,bus){
 const c=document.createElement('canvas')
 c.width=512;c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle='#092239';ctx.fillRect(0,0,512,128)
 ctx.fillStyle=bus.color
 for(const x of [9,443])ctx.fillRect(x,8,60,112)
 ctx.textAlign='center';ctx.fillStyle='#ffffff'
 ctx.save();ctx.translate(256,0);ctx.scale(1.36,1)
 ctx.font='900 144px Arial,sans-serif'
 ctx.fillText(bus.route,0,115,252)
 ctx.restore()
 ctx.font='bold 92px sans-serif'
 for(let i=0;i<2;i++){
  ctx.fillStyle=i?'#ad4625':'#087769';ctx.fillRect(i*256,128,256,128)
  ctx.fillStyle='#fff8d8';ctx.fillText(i?'下车':'上车',128+i*256,226,230)
 }
 const pos=[],uv=[],indices=[]
 function panel(x,y,z,w,h,angle,u=0,v=128){
  const i=pos.length/3,dx=Math.cos(angle)*w/2,dz=-Math.sin(angle)*w/2
  pos.push(x-dx,y-h/2,z-dz,x+dx,y-h/2,z+dz,x+dx,y+h/2,z+dz,x-dx,y+h/2,z-dz)
  const l=(u+2)/512,r=(u+(v?512:256)-2)/512,b=(v+2)/256,t=(v+126)/256
  uv.push(l,b,r,b,r,t,l,t)
  indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 panel(0,2.88,-4.25,2.28,.7,Math.PI)
 const mini=bus.model==='mini',dino=bus.model==='dino'
 panel(0,2.86,mini?2.26:bus.model==='joint'?10.1:4.25,2.2,.64,0)
 panel(dino?1.79:1.36,2.04,mini?-1.72:-1.12,mini?1.39:1.75,.6,Math.PI/2)
 panel(1.39,2.92,-3.39,1.31,.39,Math.PI/2,0,0)
 panel(dino?1.79:1.39,2.92,mini?.051:1.26,1.31,.39,Math.PI/2,256,0)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 g.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(c)})))
}

// Project a subdivided box onto a rounded cuboid, preserving flat body panels.
function bodyPanel(group,y,z,w,h,d,r,color){
 const geo=new T.BoxGeometry(w,h,d,6,6,6)
 const p=geo.attributes.position, n=geo.attributes.normal
 const point=new T.Vector3(), core=new T.Vector3()
 const limit=new T.Vector3(w/2-r,h/2-r,d/2-r)
 const lower=limit.clone().negate()
 for(let i=0;i<p.count;i++){
  point.fromBufferAttribute(p,i)
  core.copy(point).clamp(lower,limit)
  point.sub(core).normalize()
  n.setXYZ(i,point.x,point.y,point.z)
  point.multiplyScalar(r).add(core)
  p.setXYZ(i,point.x,point.y,point.z)
 }
 const panel=part(group,0,y,z,1,1,1,color,geo)
 panel.material.dispose()
 panel.material=new T.MeshPhongMaterial({color,shininess:35,specular:0x454344})
 return panel
}
function rearCabin(g){
 const c=document.createElement('canvas');c.width=512;c.height=200
 const ctx=c.getContext('2d')
 const grad=ctx.createLinearGradient(0,0,0,200)
 grad.addColorStop(0,'#dec89e');grad.addColorStop(.24,'#58717f');grad.addColorStop(.8,'#172738')
 ctx.fillStyle=grad;ctx.fillRect(0,0,512,200)
 for(let s of [-1,1]){
  ctx.strokeStyle='#ffeec7';ctx.lineWidth=7
  ctx.beginPath();ctx.moveTo(256+170*s,0);ctx.lineTo(256+32*s,67);ctx.stroke()
 }
 for(let x of [38,155,355,474]){
  ctx.fillStyle='#ffce68';ctx.fillRect(x,0,6,150)
  ctx.fillStyle='#112639';ctx.beginPath();ctx.roundRect(x-51,102,103,120,18);ctx.fill()
  ctx.fillStyle='#36516c';ctx.beginPath();ctx.roundRect(x-45,108,91,108,14);ctx.fill()
  ctx.fillStyle='#7798aa';ctx.fillRect(x-28,113,56,6)
 }
 ctx.fillStyle='#b2eaff22'
 for(let x of [70,240,430]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+42,0);ctx.lineTo(x-44,200);ctx.lineTo(x-86,200);ctx.fill()}
 const windowMesh=new T.Mesh(new T.PlaneGeometry(2.26,.88),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}))
 windowMesh.position.set(0,2.04,4.18);g.add(windowMesh)
}

// Vinyl is shared by both flanks, with a shorter panel on the door side.
function decorateBus(g,bus,roof){
 const m=bus.mods||{}
 for(const side of [-1,1]){
  if(m.glow){
   part(g,side*1.345,.37,0,.05,.07,7.95,m.glow,cube,true)
   part(g,0,.415,side*4.29,2.34,.06,.03,m.glow,cube,true)
  }
  if(m.roof==='ears'){
   const cone=new T.ConeGeometry(.34,.48,3)
   part(g,side*.87,roof+.18,-3,.96,1,1,bus.color,cone).rotation.z=-side*.21
   part(g,side*.87,roof+.17,-3.12,.58,.61,.72,0xffb3bc,cone).rotation.z=-side*.21
  }
  if(m.roof==='lights')part(g,side*.85,roof+.12,-3,.22,.27,.22,0xffb62a,cylinder,true)
 }
 if(m.roof==='crown'){
  part(g,0,roof+.065,-3,1.53,.17,.34,gold)
  for(let i=-2;i<=2;i++)part(g,i*.31,roof+.24,-3,.17,i%2?.28:.45,.17,0xffb918,new T.ConeGeometry(1,1,5))
 }
 if(!m.skin&&!m.sticker&&!bus.art)return
 const c=document.createElement('canvas');c.width=960;c.height=132
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c)
 if(m.skin){
  const colors=m.skin==='rainbow'?['#fd5266','#ffb12b','#fff557','#56d78d','#5094ff','#a35cee']:m.skin==='ocean'?['#dbfbff','#41d3ef','#0887ca']:['#242052','#6637bd','#975bea']
  colors.forEach((color,i)=>{
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,132)
   for(let x=0;x<=960;x+=4)ctx.lineTo(x,22+76*i/colors.length+19*Math.sin(x*.012+i*.14))
   ctx.lineTo(960,132);ctx.fill()
  })
  if(m.skin==='space'){
   ctx.fillStyle='white';ctx.font='48px sans-serif'
   for(let i=0;i<13;i++)ctx.fillText('✦',10+74*i,63+i%3*26)
  }
 }
 if(m.sticker){
  ctx.font='92px "Segoe UI Emoji",sans-serif'
  for(const x of [74,420,766])ctx.fillText(m.sticker,x,103)
 }
 for(const side of [-1,1]){
  const panel=new T.Mesh(new T.PlaneGeometry(side>0?6.45:7.98,.99),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  panel.position.set(side*1.376,1.056,side>0?.74:0);panel.rotation.y=side*Math.PI/2;g.add(panel)
 }
 if(bus.art){
  const img=new Image()
  img.onload=()=>{ctx.drawImage(img,0,0,960,132);map.needsUpdate=true;g.userData.redraw?.()}
  img.src=bus.art
 }
}

// Extra bodywork is baked with the bus. Only the coupled section pivots.
function extraBody(g,bus,wheels,lamps){
 const {model,color}=bus,ink=0x19344c,white=0xfff4dc
 const sphere=new T.SphereGeometry(1,12,8)
 const oval=(x,y,z,w,h,d,c)=>part(g,x,y,z,w,h,d,c,sphere)
 const box=(x,y,z,w,h,d,c)=>part(g,x,y,z,w,h,d,c)
 const cone=new T.ConeGeometry(1,1,12)
 if(model==='joint'){
  const trailer=new T.Group()
  trailer.name='rearSection';trailer.position.z=4.22
  // Relocate the rear bumper, lights, stripes and window to the second car.
  for(const child of [...g.children]){
   if(child.position.z<4.14&&child.name!=='rearStripe')continue
   child.position.z+=1.53;trailer.add(child)
  }
  g.add(trailer)
  bodyPanel(trailer,1.06,3.34,2.7,1.5,4.8,.17,color)
  bodyPanel(trailer,2.29,3.34,2.65,1.61,4.7,.15,0x141f2c)
  bodyPanel(trailer,3.1,3.34,2.71,.38,4.83,.13,cream)
  for(let i=0;i<10;i++)part(trailer,0,1.89,.05+i*.108,i%2?2.55:2.42,2.68,.11,i%2?0x53616b:0x26323e)
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)part(trailer,s*1.314,2.24,1.87+i*1.5,.04,1.26,1.38,0x416588)
   part(trailer,s*1.33,1.35,3.34,.04,.18,4.56,cream)
   part(trailer,s*1.25,.49,3.92,.5,.36,.5,0x141e2b,cylinder).rotation.z=Math.PI/2
   part(trailer,s*1.44,.49,3.92,.25,.05,.25,bus.mods?.rim||cream,cylinder).rotation.z=Math.PI/2
   wheels.push(part(trailer,s*1.48,.49,3.92,.04,.37,.07,metal))
  }
  if(typeof joinParts==='function')joinParts(trailer,[...wheels,...lamps])
  return trailer
 }
 if(model==='coach'){
  bodyPanel(g,3.35,0,2.67,.56,8.37,.26,color)
  bodyPanel(g,2.48,0,2.73,1.73,8.29,.26,ink)
  box(0,2.09,-4.21,2.36,1.33,.04,0x376289)
  for(const s of [-1,1]){
   for(let i=0;i<5;i++){
    const z=-2.99+i*1.5
    box(s*1.365,2.56,z,.046,1.31,1.425,0x395d7b)
    box(s*1.393,3.02,z,.02,.14,1.4,0x749eba)
    box(s*1.4,2.57,z-.56,.03,1.34,.12,0xc8d8df).rotation.x=.11
   }
   for(let i=-1;i<=1;i++){
    box(s*1.36,.86,i*1.31,.048,.81,1.28,ink)
    box(s*1.39,.86,i*1.31,.045,.74,1.21,color)
    box(s*1.42,1.12,i*1.31,.04,.068,.34,cream)
   }
   box(s*1.39,1.66,0,.05,.17,7.96,gold)
   box(s*1.44,2.95,-4.08,.23,.24,.68,color)
   box(s*1.44,2.67,-4.38,.23,.54,.19,ink)
  }
 }
 if(model==='digger'){
  const yellow=0xffb41b
  box(0,3.56,1.65,2.22,.4,3.54,ink)
  bodyPanel(g,4.04,1.98,2.12,1.06,2.34,.17,yellow)
  box(0,4.19,1.8,2.16,.61,1.62,ink)
  box(0,4.62,1.82,2.28,.18,2.16,yellow)
  const beam=(y,z,l,h,tilt,c)=>{box(0,y,z,.65,h,l,c).rotation.x=tilt}
  beam(4.36,-.34,3.66,.54,.46,yellow)
  beam(4.65,-2.72,2.46,.46,-.56,yellow)
  beam(4.72,-.32,2.63,.1,.46,metal)
  box(0,3.89,-3.52,.82,.55,.64,ink)
  bodyPanel(g,3.85,-3.89,1.71,.69,.8,.19,yellow)
  for(let i=-2;i<=2;i++)box(i*.32,3.53,-4.19,.18,.37,.21,ink).rotation.x=.36
  for(const s of [-1,1]){
   for(let i=0;i<11;i++)box(s*1.38,1.27,i*.66-3.3,.09,.34,.29,ink).rotation.x=-.46
   for(const z of [-2.65,2.65])part(g,s*1.5,.49,z,.34,.06,.34,yellow,cylinder).rotation.z=Math.PI/2
   part(g,s*.36,5.18,-1.92,.27,.09,.27,ink,cylinder).rotation.z=Math.PI/2
  }
 }
 if(model==='rocket'){
  const red=0xff5d40
  for(const s of [-1,1]){
   part(g,s*.83,3.84,0,.46,6.9,.46,white,cylinder).rotation.x=Math.PI/2
   part(g,s*.83,3.84,-3.73,.48,1.22,.48,red,cone).rotation.x=-Math.PI/2
   for(let i=0;i<3;i++)part(g,s*.83,3.84,3.45+i*.24,.51-i*.044,.25,.51-i*.044,[red,ink,0x65e3ff][i],cylinder).rotation.x=Math.PI/2
   for(let i=-2;i<=2;i++){
    part(g,s*1.37,2.26,i*1.36,.52,.11,.52,white,cylinder).rotation.z=Math.PI/2
    part(g,s*1.44,2.26,i*1.36,.41,.08,.41,0x4cd8fb,cylinder).rotation.z=Math.PI/2
   }
   box(s*1.32,3.73,2.93,.18,1.86,1.09,red).rotation.x=.48
  }
  oval(0,3.73,-1.65,.72,.73,1.36,0x77e1fc)
 }
 return null
}
function trackTrailer(b){
 const t=b.trailer
 if(!t)return
 const pivot=t.position.clone().applyQuaternion(b.g.quaternion).add(b.g.position)
 const axle=b.axle
 if(!axle||axle.distanceToSquared(pivot)>64){
  t.rotation.set(0,0,0)
 }else{
  const axis=axle.sub(pivot).applyQuaternion(b.g.quaternion.clone().invert())
  t.rotation.set(T.MathUtils.clamp(-Math.atan2(axis.y,Math.hypot(axis.x,axis.z)),-.28,.28),
   T.MathUtils.clamp(Math.atan2(axis.x,axis.z),-.73,.73),0,'YXZ')
 }
 b.axle=(axle||new T.Vector3()).set(0,0,3.92).applyQuaternion(t.quaternion).applyQuaternion(b.g.quaternion).add(pivot)
}
