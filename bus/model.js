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
function buildBus(bus){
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
 sign(g,route,0,2.78,-4.19,1.65,.5).rotation.y=Math.PI
 part(g,0,2.02,-4.19,2.36,1.02,.04,0x456480)
 for(let s of [-1,1])part(g,s*.53,1.61,-4.23,.86,.046,.04,navy).rotation.z=.1
 sign(g,route,0,2.71,4.19,1.52,.43,"#151a23","#ffba37")
 bodyPanel(g,.43,4.16,2.6,.19,.24,.08,0x313847)
 for(let j=0;j<3;j++)part(g,0,.88+j*.052,4.22,1.29,.023,.025,0x7b3831)
 part(g,0,.71,4.24,.62,.19,.04,gold)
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
 doors.push(part(g,1.35,1.6,-3.39+s*.34,.08,2.36,.64,navy))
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
 part(g,0,0,0,1,1,1,cream,ribbon)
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
 return {route,g,wheels,doors,lamps,model,mods:paint,tall}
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
