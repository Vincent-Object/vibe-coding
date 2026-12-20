// Reuse a single WebGL context for every vehicle thumbnail.
const previews=new Map()
let studio
// Build offscreen shop models only as their cards come into view.
const deferredPreview=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting&&entry.target.isConnected){
  deferredPreview.unobserve(entry.target)
  preview(entry.target.previewBus,true)
 }
},{rootMargin:'150px'})
function clearPreviews(){
 deferredPreview?.disconnect()
 for(const model of previews.values()){
  model.traverse(o=>{
   o.material?.map?.dispose()
   o.material?.dispose()
   if(o.geometry&&o.geometry!==cube&&o.geometry!==cylinder)o.geometry.dispose()
  })
 }
 previews.clear()
}
function preview(bus,visible=false){
 const box=document.querySelector('[data-id="'+bus.id+'"] .bus-svg-container')
 if(!box)return
 if(!visible&&deferredPreview&&box.closest('.card,.collection')&&box.getBoundingClientRect().top>innerHeight+150){
  box.previewBus=bus
  deferredPreview.observe(box)
  return
 }
 if(!studio){
  if(!document.createElement('canvas').getContext('webgl'))return
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(800,500)
  const camera=new T.PerspectiveCamera(31,1.6,.1,60)
  camera.position.set(0,5.6,13.6);camera.lookAt(0,1.6,0)
  const scene=new T.Scene(),key=new T.DirectionalLight(0xffedd2,.76)
  key.position.set(3,9,6)
  scene.add(key,new T.HemisphereLight(0xffffff,0xd3e7ff,.8))
  studio={renderer,scene,camera}
 }
 const {renderer,scene,camera}=studio
 const old=previews.get(bus.id)
 const g=bus.sample?seatSample(bus.mods):buildBus(bus).g
 g.rotation.y=(old?.userData.sample===!!bus.sample?old.rotation.y:-2.10)
 g.userData.sample=!!bus.sample
 if(old){
  old.traverse(o=>{o.material?.map?.dispose();o.material?.dispose();if(o.geometry&&o.geometry!==cube&&o.geometry!==cylinder)o.geometry.dispose()})
 }
 previews.set(bus.id,g)
 const c=document.createElement('canvas')
 c.width=800;c.height=500;c.style.cssText='width:100%;touch-action:none;cursor:grab'
 box.replaceChildren(c)
 function draw(){
  if(previews.get(bus.id)!==g)return
  const long=bus.model==='joint',high=['rocket','digger','dino'].includes(bus.model)
  g.position.set(0,0,long?-2.8:0).applyQuaternion(g.quaternion)
  camera.position.set(0,long?5:5.6,long?21.5:bus.model==='dino'?17.7:high?15.6:13.6)
  camera.lookAt(0,high?2.48:bus.model==='double'?2.14:1.85,bus.model==='mini'?-.35:0)
  scene.add(g);renderer.render(scene,camera);scene.remove(g)
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,800,500)
  ctx.save()
  ctx.translate(400,395)
  ctx.scale(.46+.54*Math.abs(Math.sin(g.rotation.y)),.183)
  const shadow=ctx.createRadialGradient(0,0,2,0,0,330)
  shadow.addColorStop(0,'#0a334d77');shadow.addColorStop(1,'#0a334d00')
  ctx.fillStyle=shadow;ctx.fillRect(-330,-330,660,660)
  ctx.restore()
  ctx.drawImage(renderer.domElement,0,0)
 }
 g.userData.redraw=draw
 let x
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);x=e.clientX}
 c.onpointermove=e=>{if(x!=null){g.rotation.y+=(e.clientX-x)*.02;x=e.clientX;draw()}}
 c.onlostpointercapture=()=>x=null
 draw()
}

// Show the upholstery and rail together instead of hiding them behind the windows.
function seatSample(mods){
 const g=new T.Group(),rail=mods.rail||0xffb12c,seat=mods.seat||0x188bad
 bodyPanel(g,.14,0,5.5,.28,3.3,.12,navy)
 for(const x of [-1.12,1.12]){
  part(g,x,.72,0,.46,1,.65,metal)
  bodyPanel(g,1.3,0,2,.48,2,.22,seat).position.x=x
  bodyPanel(g,2.56,.86,2,2.5,.46,.22,seat).position.x=x
  bodyPanel(g,3.48,.55,1.55,.36,.21,.1,cream).position.x=x
  for(const dx of [-.56,.56])part(g,x+dx,3.94,.86,.07,.38,.07,rail,cylinder)
  part(g,x,4.12,.86,.075,1.26,.075,rail,cylinder).rotation.z=Math.PI/2
 }
 part(g,2.4,2.42,-.78,.086,4.41,.086,rail,cylinder)
 return g
}
