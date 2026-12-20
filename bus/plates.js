'use strict'
// A registration belongs to the vehicle. Route numbers and depots can change.
const BusPlates=(()=>{
 const types={fuel:'燃油',electric:'纯电动'}
 function register(bus,others=[]){
  if(!Object.hasOwn(types,bus.power)){
   bus.power=bus.gift?(bus.gift==='east'?'electric':'fuel'):
    ['city','mini','open'].includes(bus.model)?'electric':'fuel'
  }
  if(!/^\d{5}$/.test(bus.serial)){
   let n=101
   while(others.some(v=>Number(v.serial)===n))n++
   bus.serial=String(n).padStart(5,'0')
  }
  return bus
 }
 function info(bus){
  const electric=bus.power==='electric'
  const digits=bus.serial||'00888'
  const tail=digits+(electric?'D':'')
  return {electric,tail,number:'云A·'+tail,label:types[bus.power]||types.fuel}
 }
 function badge(bus){
  const {electric,number,label}=info(bus)
  const el=document.createElement('span')
  el.className='registration'
  const plate=document.createElement('b')
  plate.textContent=number
  plate.style.cssText='display:inline-block;white-space:nowrap;background:'+(electric?'linear-gradient(90deg,#ffca32 27%,#64e785 27%)':'#ffca32')+';border:2px solid #14202b;box-shadow:inset 0 0 0 1px #ffffff65;border-radius:5px;color:#111b25;font:900 1em/1.4 sans-serif;letter-spacing:.05em;padding:1px 6px'
  el.append(plate,' '+label)
  return el
 }
 // Both plates and both destination signs share a single texture, one draw per section.
 function mount(g,bus,layout,trailer){
  const T=THREE,c=document.createElement('canvas')
  c.width=c.height=512
  const ctx=c.getContext('2d'),pos=[],uv=[],indices=[]
  const {electric,tail,number}=info(bus)
  function quad(row,side,y,z,width,height){
   // The rear signs use the same local offset as the articulated bus bumper.
   if(trailer&&side>0)z+=1.53
   const i=pos.length/3,x=side*width/2,h=height/2
   pos.push(-x,y-h,z,x,y-h,z,x,y+h,z,-x,y+h,z)
   const top=1-row/4-.003,bottom=top-.244
   uv.push(.004,bottom,.996,bottom,.996,top,.004,top)
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  ctx.textAlign='center';ctx.textBaseline='middle'
  for(const side of [-1,1]){
   const front=side<0,row=front?0:1
   const twoLines=!electric&&!front
   ctx.save();ctx.translate(0,row*128)
   ctx.fillStyle='#ffca24';ctx.fillRect(0,0,512,128)
   if(electric){ctx.fillStyle='#63eb82';ctx.fillRect(138,0,374,128)}
   ctx.strokeStyle=ctx.fillStyle='#0a1520';ctx.lineWidth=7;ctx.strokeRect(8,6,496,116)
   if(twoLines){
    ctx.scale(1,.5)
    ctx.font='900 82px sans-serif';ctx.fillText('云 A',256,64)
    ctx.font='900 130px sans-serif';ctx.fillText(tail,256,173,465)
   }else{
    ctx.font='900 105px sans-serif';ctx.fillText('云A',78,68,115)
    ctx.fillText('·',151,65)
    ctx.fillText(tail,331,68,320)
   }
   ctx.restore()
   const short=bus.model==='mini'
   const z=front?(layout?.front??-4.26):(layout?.rear??4.28)
   const end=short?-3.39+(z+3.39)*.74:z
   quad(row,side,front?(layout?.height??.86):.77,end,front?1.06:twoLines ? .94 : 1.15,front ? .33 : twoLines ? .44 : .35)
   if(layout)continue
   const y=(row+2)*128
   ctx.fillStyle=front?'#112745':'#151a23';ctx.fillRect(0,y,512,128)
   ctx.fillStyle=front?'#ffe18a':'#ffba37';ctx.font='bold 98px sans-serif'
   ctx.fillText(String(bus.route||''),256,y+67,480)
   const signZ=front&&bus.model==='coach'?-4.25:side*4.19
   quad(row+2,side,front?2.78:2.71,short?-3.39+(signZ+3.39)*.74:signZ,front?1.65:1.52,front ? .5 : .43)
  }
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(c)})
  function finish(parent,start,count){
   const geo=new T.BufferGeometry()
   const first=indices[start],end=first+count/6*4
   geo.setAttribute('position',new T.Float32BufferAttribute(pos.slice(first*3,end*3),3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv.slice(first*2,end*2),2))
   geo.setIndex(indices.slice(start,start+count).map(i=>i-first))
   const mesh=new T.Mesh(geo,material)
   mesh.name='registration';mesh.userData.number=number
   parent.add(mesh)
  }
  if(trailer){
   finish(g,0,12)
   finish(trailer,12,12)
  }else finish(g,0,indices.length)
 }
 return {types,register,info,badge,mount}
})()
