// One pooled actor for the manual driver's route. No second station boarding cycle.
function createLateRider(){
 const {a,legs,arm,umbrella}=traveller(2,true,0x1bc5a3)
 umbrella.visible=a.visible=false
 scene.add(a)
 const start=V(),end=V(),door=V()
 let event=null
 function clear(){
  a.visible=false
  event=null
 }
 function depart(bus){
  clear()
  if(Math.random()>=.7)return
  event={bus,state:'ready',distance:0,time:0,trail:[],sampleAt:6}
 }
 function transition(state){
  event.state=state
  event.time=0
 }
 function brake(bus){
  if(event?.bus===bus&&event.state==='wave')transition('braking')
 }
 function stopping(bus){
  return event?.bus===bus&&(event.state==='braking'||opening(bus)||event.state==='closing')
 }
 function opening(bus){
  return event?.bus===bus&&(event.state==='running'||event.state==='tap')
 }
 function stride(speed){
  const swing=Math.sin(simTime*15)*speed
  legs[0].rotation.z=swing
  legs[1].rotation.z=-swing
  a.position.y+=Math.abs(swing)*.09
 }
 function face(target){
  a.rotation.y=Math.atan2(target.z-a.position.z,a.position.x-target.x)
 }
 function update(bus,move,dt){
  if(!event)return
  const e=event
  if(e.bus!==bus||!mode||auto||explorer||!onRing(bus)||bus.hold){clear();return}
  if(!dt)return
  e.distance+=move
  e.time+=dt
  const eligible=e.distance<=40&&bus.v*3.6<=30
  if(e.state==='ready'){
   // Closing the doors only arms the event. Wait for actual travel after the stop.
   if(bus.door>.05||bus.waitForGas||move<=0||e.distance<1)return
   const platform=bus.last.platform
   platform.localToWorld(start.set(-2.53,0,5))
   platform.localToWorld(end.set(-2.53,0,-3.8))
   a.visible=true
   transition('wave')
   announcer.passenger('师傅，等一等！')
  }
  if(e.state==='wave'&&!eligible)transition('miss')
  // Sample the pavement beside the actual route, including turns and hills.
  if((e.state==='wave'||e.state==='braking')&&e.distance>=e.sampleAt){
   e.trail.push(bus.g.localToWorld(V(4.4-bus.lane,.06,0)))
   e.sampleAt=e.distance+3
  }
  if(e.state==='miss'&&e.time>=2.2){
   end.lerpVectors(start,end,e.progress||0)
   transition('waiting')
  }
  if(e.state==='waiting'){
   if(e.distance>75){clear();return}
   a.position.copy(end)
   arm.rotation.z=-.3
   stride(0)
   face(bus.g.position)
   return
  }
  if(e.state==='wave'||e.state==='miss'||e.state==='braking'){
   const speed=e.state==='miss'?Math.max(0,1-e.time/2.2):1
   const progress=Math.min(1,(e.progress||0)+dt*.46*speed)
   e.progress=progress
   a.position.lerpVectors(start,end,progress)
   face(bus.g.position)
   arm.rotation.z=-2.55+.48*Math.sin(simTime*12)
   stride(progress<1?.62*speed:0)
   if(e.state!=='braking'||bus.v>0)return
   start.copy(a.position)
   bus.g.localToWorld(door.set(2.14,.3,-3.39))
   e.path=new T.CatmullRomCurve3([start,...e.trail,door])
   e.path.arcLengthDivisions=48
   e.duration=Math.max(.85,e.path.getLength()/5.5)
   transition('running')
  }
  if(e.state==='running'){
   const t=Math.min(1,e.time/e.duration)
   e.path.getPointAt(t,a.position)
   face(e.path.getPointAt(Math.min(1,t+.03),end))
   stride(.61)
   arm.rotation.z=-.3-1.6*T.MathUtils.smoothstep(t,.75,1)
   if(t<1)return
   transition('tap')
   const fare=1+Math.floor(Math.random()*10)
   try{
    deposit(fare,5)
    showReward('谢谢司机！车费 '+fare+' 元 · 爱心奖励 +5 元')
    announcer.payment(fare,'学生卡',rate>1)
   }catch{
    $('saving').textContent='钱包保存失败，请检查存储空间'
   }
   if(bus.animateDeck)bus.deckCount=Math.min(8,bus.deckCount+1)
  }
  if(e.state==='tap'){
   const enter=T.MathUtils.smoothstep(e.time,.22,.85)
   bus.g.localToWorld(a.position.set(2.14-enter,.3+.16*enter,-3.39))
   a.rotation.y=bus.g.rotation.y
   arm.rotation.z=-1.9+1.6*enter
   stride(.25)
   a.visible=enter<1
   if(e.time>=2.7){
    announcer.passenger('谢谢师傅！')
    transition('closing')
   }
  }
  if(e.state==='closing'&&bus.door<=.05){
   if(assisted)bus.waitForGas=true
   clear()
  }
 }
 function hint(){
  switch(event?.state){
   case 'wave':return '有乘客招手！按 ↓ 刹车等他上车'
   case 'braking':return '正在停车等乘客'
   case 'running':return '乘客正在赶来，请稍等'
   case 'tap':return '乘客已上车 · 谢谢司机！'
   case 'closing':return '正在关门'
   default:return ''
  }
 }
 return {depart,brake,stopping,opening,update,hint,clear}
}
