// Reuse a single WebGL context for every vehicle thumbnail.
const previews=new Map()
let studio
function clearPreviews(){
 for(const model of previews.values()){
  model.traverse(o=>{
   o.material?.map?.dispose()
   o.material?.dispose()
   if(o.geometry&&o.geometry!==cube&&o.geometry!==cylinder)o.geometry.dispose()
  })
 }
 previews.clear()
}
function preview(bus){
 const box=document.querySelector('[data-id="'+bus.id+'"] .bus-svg-container')
 if(!box)return
 if(!studio){
  if(!document.createElement('canvas').getContext('webgl'))return
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(416,320)
  const camera=new T.PerspectiveCamera(35,1.3,.1,60)
  camera.position.set(0,5,13);camera.lookAt(0,1.6,0)
  const scene=new T.Scene(),key=new T.DirectionalLight(0xffedd2,.76)
  key.position.set(3,9,6)
  scene.add(key,new T.HemisphereLight(0xffffff,0xd3e7ff,.8))
  studio={renderer,scene,camera}
 }
 const {renderer,scene,camera}=studio
 const old=previews.get(bus.id)
 const g=buildBus(bus).g
 g.rotation.y=old?.rotation.y??-1.08
 if(old){
  old.traverse(o=>{o.material?.map?.dispose();o.material?.dispose();if(o.geometry?.type==='PlaneGeometry')o.geometry.dispose()})
 }
 previews.set(bus.id,g)
 const c=document.createElement('canvas')
 c.width=416;c.height=320;c.style.cssText='width:100%;touch-action:none;cursor:grab'
 box.replaceChildren(c)
 function draw(){
  scene.add(g);renderer.render(scene,camera);scene.remove(g)
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,416,320)
  ctx.drawImage(renderer.domElement,0,0)
 }
 let x
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);x=e.clientX}
 c.onpointermove=e=>{if(x!=null){g.rotation.y+=(e.clientX-x)*.02;x=e.clientX;draw()}}
 c.onlostpointercapture=()=>x=null
 draw()
}
