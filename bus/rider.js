'use strict'
// Each public bus starts once, before the passenger leaves home. They share
// signals, traffic, junction reservations and stops with the normal road model.
function riderFleet(){
 return ['city','reverse','lake','peak','all'].map((trip,i)=>({
  id:'service-'+trip,trip,rider:true,model:'city',route:String(101+i),serial:'0030'+i,
  color:['#ec5a43','#229984','#2786d2','#608944','#8863be'][i],
  power:i%2?'electric':'fuel',depot:trip==='reverse'?'east':'west'
 }))
}

// TV uses one untextured draw per bus in the middle distance. The same
// simulation and the same full-size bus continue through the detail change.
function distantService(color){
 const group=new T.Group()
 part(group,0,1,0,2.67,1.35,8.42,color)
 part(group,0,2.25,0,2.65,1.5,8.32,0x355675)
 part(group,0,3.1,0,2.7,.38,8.45,cream)
 part(group,0,2.79,-4.18,2.32,.43,.05,navy)
 for(const side of [-1,1]){
  for(const z of [-2.65,2.65])
   part(group,side*1.24,.49,z,.5,.36,.5,0x141e2b,cylinder).rotation.z=Math.PI/2
  for(let i=1;i<6;i++)part(group,side*1.33,2.24,i*1.4-4.2,.05,1.42,.105,navy)
  part(group,side,1,-4.24,.43,.2,.07,cream)
 }
 for(const z of [-3.39,1.26])part(group,1.35,1.59,z,.06,2.34,1.32,navy)
 joinParts(group)
 scene.add(group)
 return group
}

function startPublicServices(tv){
 // Stagger the first arrivals across successive blocks of the city loop.
 // Leave room for the existing cars on both sides of the road.
 const start={city:-58,reverse:53,lake:-100,peak:-165,all:-244}
 for(const b of buses){
  b.d=wrap(start[b.trip])
  b.empty=false;b.phase='road';b.v=5;b.yard.visible=false
  place(b.g,b.d,b.reverse?-b.lane:b.lane)
  if(b.reverse)b.g.rotation.y+=Math.PI
  if(tv){
   b.distant=distantService(fleet[b.bay].color)
   b.syncWheels=tvBatchService(b)
  }
  // Track metres along this particular service. The lakeside shortcut
  // has its own distance scale and the reverse line runs the other way.
  const extra=b.scenic?b.miles(lake.metres)-(lake.merge-lake.fork):0
  b.circuit=length+extra
  b.odometer=(d,k)=>k!==null?lake.fork+b.miles(k):
   b.reverse?length-d:d+(d>=lake.merge?extra:0)
  b.schedule=allStops.filter(s=>serves(b,s)).map(stop=>({
   stop,metres:b.odometer(stop.d,stop.lake?stop.d:null)
  })).sort((a,c)=>a.metres-c.metres)
 }
}

// Replace just the body. The scheduled service keeps its position, lane,
// route, door phase and traffic reservations, even when already at the stop.
function assignRiderModel(b,id){
 if(id===b.model)return
 const config=fleet[b.bay]
 config.model=id
 const body=serviceBody(config),old=b.g
 body.g.position.copy(old.position)
 body.g.rotation.copy(old.rotation)
 body.g.visible=old.visible
 for(const child of [...old.children])if(child.isSprite)body.g.add(child)
 scene.remove(old)
 old.traverse(o=>{
  if(!o.isMesh)return
  if(o.isInstancedMesh)o.dispose()
  if(o.geometry!==cube&&o.geometry!==cylinder)o.geometry.dispose()
  if(o.material.map?.isCanvasTexture)o.material.map.dispose()
  o.material.dispose()
 })
 Object.assign(b,{trailer:null,axle:null,animateDeck:null,syncWheels:null},body)
 b.deckCount=id==='open'?5:0
 scene.add(b.g)
 b.doors.forEach((door,i)=>door.position.z=-3.39+(i?1:-1)*(.34+b.door*.62))
 if(b.distant&&!b.trailer&&b.model!=='dino')b.syncWheels=tvBatchService(b)
}

function createRider(home,obstacles){
 const walk=createRiderWalk(),tv=typeof tvPixelBudget==='function'
 const follow=createRiderCamera(walk,obstacles)
 const viewKey='yunwan.passenger.view'
 let thirdPerson=true
 try{thirdPerson=localStorage.getItem(viewKey)!=='first'}catch{}
 const {smoothstep,clamp}=T.MathUtils
 const sunshine=stops[0],seats=['左窗前排','右窗前排','右窗后排']
 const outside=()=>phase==='walk'||phase==='wait'
 const cabins=new Map()
 let upstairs=false,stairs=null,inRear=false,watchJoint=false
 const jointLabel=()=>watchJoint?'回到座位视角':'看铰接转盘'
 function toggleJoint(){
  watchJoint=!watchJoint
  redraw();status()
 }
 const climbing=()=>phase==='up'||phase==='down'
 function cabin(upper){
  const layout=upper?bus.model:bus.trailer?'joint':bus.model==='mini'?'mini':'city'
  const key=(upper?'upper-':'lower-')+layout
  if(!cabins.has(key))cabins.set(key,passengerCabin(bus,upper))
  return cabins.get(key)
 }
 const onBoard=()=>!outside()&&phase!=='approach'
 const entry=V(),from=V(),startLook=new T.Quaternion(),endLook=new T.Quaternion()
 const legTime={toRear:3.6,toFront:2.4,approach:.52,board:2.6,sit:2.3,stand:2.35,exit:1.55}
 let phase='walk',age=0,bus=null,pickup=null,seat=0,seatYaw=0,seatPitch=0,salon=null
 let destination=null,homeTrip=false,walkingTo,walkToBus=false,metDoor=false
 let trackDoor=false,turnAway=null,homeCrossing=null,passed=null
 let requestedLine=null,soon="",nextBoardUpdate=0
 let arrivals=[],fastWait=false,previousDistance=Infinity
 let lastPlatform=null,pace=1,hint='',hintUntil=0,flashTime=0
 let audio=tv?localStorage.getItem('yunwan.tv.sound')==='true':true
 const layer=document.createElement('section')
 layer.id='rider'
 layer.innerHTML=
  '<div class="riderHead"><div class="rTools"><a href="index.html" id="rGarage">‹ 车库</a><button id="rView" aria-keyshortcuts="V"></button></div><div class="rBadge"><strong id="rLocation"></strong><span id="rSub"></span><div id="rBoard" hidden></div></div>'+
   '<button id="rMenu">出行菜单</button></div>'+
  '<div id="rTarget" hidden>↓ 前门</div><div id="rShade"></div>'+
  '<div id="rPanel"><div id="rHint" role="status"></div><div id="rActions"></div></div>'+
  '<dialog id="rBox"><div class="rHead"><h2></h2><button id="rClose" aria-label="关闭">×</button></div><div id="rChoices"></div></dialog>'
 document.body.append(layer)
 document.body.classList.add('riderMode')
 document.title='云湾公交 · 小小乘客'
 const actions=$('rActions'),box=$('rBox'),choices=$('rChoices'),target=$('rTarget')
 const labels=Array.from(document.querySelectorAll('#pad button'))
 labels.forEach((button,i)=>button.textContent=['左转','右转','后退','前进'][i])
 const board=$('rBoard')
 startPublicServices(tv)
 const text=(el,s)=>{if(el.textContent!==s)el.textContent=s}
 const notify=(s,t=2.7)=>{hint=s;hintUntil=simTime+t}
 function viewLabel(){
  const current=thirdPerson?'第三人称':'第一人称'
  const button=$('rView')
  text(button,current+(tv?'':'  V'))
  button.title=thirdPerson?'切换为第一人称':'切换为第三人称'
  button.setAttribute('aria-label',current+'，'+button.title)
 }
 function changeView(){
  if(watchJoint)toggleJoint()
  thirdPerson=!thirdPerson
  viewLabel()
  if(!thirdPerson)follow.hide()
  else follow.reset()
  try{localStorage.setItem(viewKey,thirdPerson?'third':'first')}
  catch{notify('视角已切换，本次退出后无法保存设置')}
  if(phase==='choose'||phase==='floor')seatButtons()[seat].focus()
 }
 function routeStops(b){
  const list=b.schedule.map(row=>row.stop)
  const first=list.indexOf(next(b).target)
  return first>0?list.slice(first).concat(list.slice(0,first)):list
 }
 function unlock(){
  if(!audio)return
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio)return
   ctx=new Audio()
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 function chime(board=false){
  if(!audio||ctx?.state!=='running')return
  const pitches=board?[1396,1760]:[988,784]
  for(const [i,hz] of pitches.entries()){
   const tone=ctx.createOscillator(),volume=ctx.createGain()
   const t=ctx.currentTime+i*(board?.085:.19)
   tone.frequency.value=hz
   volume.gain.setValueAtTime(.0001,t)
   volume.gain.exponentialRampToValueAtTime(.095,t+.012)
   volume.gain.exponentialRampToValueAtTime(.0001,t+(board?.16:.61))
   tone.connect(volume).connect(ctx.destination)
   tone.start(t);tone.stop(t+.64)
  }
 }
 function action(parent,id,label,run,detail){
  const el=document.createElement('button')
  el.id=id;el.textContent=label
  if(detail){
   const note=document.createElement('small')
   note.textContent=detail;el.append(note)
  }
  el.onclick=()=>{unlock();run()}
  parent.append(el)
  return el
 }
 function close(){
  if(box.open)box.close()
  keys.clear()
 }
 function panel(title,rows){
  keys.clear()
  text(box.querySelector('h2'),title)
  box.classList.remove('models')
  choices.classList.remove('models')
  choices.replaceChildren()
  for(const [id,label,run,detail] of rows)action(choices,id,label,()=>{close();run()},detail)
  if(!box.open)box.showModal()
  choices.firstElementChild?.focus()
  box.scrollTop=0
 }
 function setPhase(value){
  board.hidden=value!=='wait'
  // Crossing the edge of the stop must not interrupt a held walking key.
  if(!outside()||value!=='walk'&&value!=='wait')keys.clear()
  phase=value;age=0;hintUntil=0
  viewHold=outside()||phase==='ride'?null:bus
  if(viewHold){
   bus.hold=Math.max(1.4,bus.hold)
   bus.door=1
  }
  if(value!=='ride')pace=1
  if(value==='choose'||value==='floor')seat=0
  if(climbing()){
   if(!stairs)stairs=riderStairs()
   flashTime=.32
  }
  status()
 }
 function clearPlatform(){
  bus=null;pickup=null;viewHold=null;destination=null;homeCrossing=null
  trackDoor=walkToBus=metDoor=fastWait=homeTrip=false
  inRear=watchJoint=false;requestedLine=null;passed=null;arrivals=[];board.hidden=true
 }
 function startWaiting(stop){
  pickup=stop;passed=null;requestedLine=null;nextBoardUpdate=0
  arrivals=[]
  board.replaceChildren()
  for(const b of buses){
   const point=b.schedule.find(row=>row.stop===stop)
   if(!point)continue
   const item=document.createElement('span'),number=document.createElement('strong'),label=document.createElement('small')
   number.style.borderColor=fleet[b.bay].color
   number.textContent=b.route
   const name=document.createElement('em')
   name.textContent=itineraries[b.trip].short
   number.append(name)
   item.append(number,label);board.append(item)
   arrivals.push({b,metres:point.metres,label,item,index:b.schedule.indexOf(point)})
  }
  setPhase('wait')
 }
 function dispatchMenu(){
  panel(pickup.name+' · 指定发车',arrivals.map(({b,label})=>[
   'rLine'+b.route,b.route+' 路 · '+itineraries[b.trip].name,()=>modelMenu(b),
   label.textContent.replace('\n',' · ')+' · '+Wallet.design(b.model).name+' · 选车型'
  ]))
 }
 function modelMenu(b){
  function send(id){
   assignRiderModel(b,id)
   keys.clear();walkToBus=false;passed=null;hintUntil=0
   requestedLine=b;fastWait=true;nextBoardUpdate=0
   flashTime=.32
   observe();status();redraw()
  }
  const list=Wallet.catalog.filter(m=>m.id!==b.model)
  list.sort((a,c)=>Number(c.id==='open')-Number(a.id==='open'))
  panel(b.route+' 路 · 想坐哪种车？',[
   ['rKeep',Wallet.design(b.model).name,()=>send(b.model),'当前车型 · 直接发车'],
   ...list.map(m=>['rModel-'+m.id,m.name,()=>send(m.id),m.id==='open'?'双层巴士 · 二楼露天座位':m.detail]),
   ['rChangeLine','重新选线路',dispatchMenu]
  ])
  box.classList.add('models')
  choices.classList.add('models')
  for(const [index,m] of [Wallet.design(b.model),...list].entries()){
   const icon=document.createElement('i')
   icon.style.backgroundPosition='center '+(100*Wallet.catalog.indexOf(m)/(Wallet.catalog.length-1))+'%'
   choices.children[index].prepend(icon)
  }
 }
 function observe(){
  let closest=Infinity,approaching=null
  const refresh=!fastWait||simTime>=nextBoardUpdate
  if(refresh){nextBoardUpdate=simTime+.8;soon=''}
  let nearest=Infinity,queue=Infinity
  for(const {b,metres,label,item,index} of arrivals){
   const here=b.last===pickup&&b.hold>0
   const remaining=metres-b.odometer(b.d,b.k)
   const dist=here?0:remaining<0?remaining+b.circuit:remaining
   const open=here&&b.door>.65&&b.hold>.8
   const leaving=here&&b.hold<=.8
   const skipped=b===passed&&here
   if(b===passed&&!here)passed=null
   // A priority departure shortens only the requested service's upstream
   // dwells. Keep the road simulation, signals and full pickup dwell.
   if(requestedLine===b&&!here&&b.hold>4)b.hold=4
   const inbound=!here&&!b.hold&&dist<=46&&next(b).target===pickup
   if(requestedLine&&requestedLine!==b&&(here||inbound))queue=Math.min(queue,dist)
   if((!requestedLine||requestedLine===b)&&!skipped&&!leaving&&dist<closest&&(here||inbound)){
    closest=dist;approaching=b
   }
   if(refresh||inbound||here){
    const nextStop=here?null:next(b).target
    const stopsAway=here?0:(index-b.schedule.findIndex(row=>row.stop===nextStop)+b.schedule.length)%b.schedule.length
    const state=leaving?'关门':skipped?'停靠中':open?'已到站':here?'进站':inbound?'即将到站':stopsAway?'还有 '+stopsAway+' 站':b.hold?'上站停靠':'下一站到'
    if(!here&&dist<nearest&&(!requestedLine||requestedLine===b)){
     nearest=dist
     soon=b.route+' 路 · '+state
    }
    item.classList.toggle('priority',requestedLine===b&&!here)
    item.classList.toggle('soon',inbound)
    text(label,here?state:state+'\n'+Math.ceil(dist)+' 米')
    item.classList.toggle('ready',open&&!skipped)
   }
  }
  // Stay in fast wait while an earlier vehicle still occupies the berth.
  if(requestedLine&&queue<closest)approaching=null
  if(approaching){fastWait=false;requestedLine=null}
  if(board.hidden)board.hidden=false
  if(approaching!==bus){
   if(bus&&bus.last===pickup&&bus.hold<=.8)notify('这辆开走了，等等下一辆吧')
   bus=approaching;walkToBus=metDoor=false;previousDistance=Infinity
   trackDoor=!!bus&&!keys.has('a')&&!keys.has('d')
   if(bus)current=bus.bay
  }
 }
 function toggleWait(){
  requestedLine=null;fastWait=!fastWait;nextBoardUpdate=0
  keys.clear();trackDoor=false;hintUntil=0
  redraw()
 }
 function cross(s){
  const opposite=(s.reverse?stops:reverseStops).find(o=>o.d===s.d)
  if(!opposite)return
  clearPlatform();walkingTo=undefined
  walk.spawn(opposite);follow.reset();flashTime=.36;startWaiting(opposite);observe();status()
  notify('已到对面站台 · '+opposite.name)
 }
 function streetMenu(){
  const side=walk.side===-1?reverseStops:stops
  const list=side.slice().sort((a,b)=>gapAt(walk.d,a.d)-gapAt(walk.d,b.d))
  panel('想走到哪一站？',list.map(s=>['rWalk-'+s.d.toFixed(1),s.name,()=>guide(s),Math.ceil(gapAt(walk.d,s.d))+' 米'+(s.d===sunshine.d?' · 我的家':'' )]))
 }
 function guide(s){
  if(!s&&walk.station?.lake){
   homeTrip=!homeTrip;hintUntil=0;redraw()
   return
  }
  clearPlatform()
  homeCrossing=walk.side===-1&&!s?
   reverseStops.reduce((a,b)=>gapAt(a.d,walk.d)<gapAt(b.d,walk.d)?a:b):null
  turnAway=null;walkingTo=s;setPhase('walk')
 }
 function skip(){
  passed=bus;walkToBus=false
  notify('让这辆先走吧，等下一辆')
  observe();status()
 }
 function chooseSeat(i){
  if(phase==='floor'){
   if(i===0)setPhase(bus.trailer?'toRear':'up')
   else if(i===1)setPhase('choose')
   return
  }
  if(phase!=='choose')return
  seat=i;seatYaw=seatPitch=0
  setPhase('sit')
 }
 function getOff(){
  if(phase!=='ride'||bus.v>.01||bus.hold<=.8||bus.door<.65)return
  destination=null;lastPlatform=bus.last;watchJoint=false
  setPhase('stand')
 }
 function book(stop){
  destination=stop
  homeTrip=false
  if(stop){chime();notify('叮咚！到'+stop.name+'自动下车')}
  else notify('已取消下车提醒')
  redraw()
 }
 function openDestinations(){
  const rows=routeStops(bus).map((s,i)=>['rStop-'+i,s.name,()=>book(s),i===0?'下一站':s===sunshine?'下车后可走回家':'再坐 '+(i+1)+' 站'])
  if(destination)rows.unshift(['rCancelBell','取消下车提醒',()=>book(null)])
  panel('到哪一站下车？',rows)
 }
 function options(){
  const rows=[['rContinue','继续',()=>{}]]
  if(outside()){
   if(phase==='wait')rows.push(['rDispatchMenu','指定发车',dispatchMenu,'选择本站停靠的线路'])
   if(nearDoor())rows.splice(1,0,['rLetGo','等下一辆',skip])
   if(!walk.station?.lake)rows.push(['rStations','走到其他车站',streetMenu])
   if(!walk.atHome)rows.push(['rGuideHome',walk.station?.lake?(homeTrip?'取消回家':'坐车回家'):'走回家',()=>guide(null)])
   if(walk.station&&!walk.station.lake)rows.push(['rOtherSide','去对面站台',()=>cross(walk.station)])
  }
  if(phase==='ride'){
   if(bus.trailer)rows.push(['rSeeJoint',jointLabel(),toggleJoint,'观察两节车厢转弯时的变化'])
   rows.push(['rTo','选择下车站',openDestinations],['rFaster','乘车速度 '+pace+'×',changePace])
   if(destination)rows.push(['rCancel','取消预约',()=>book(null)])
  }
  rows.splice(nearDoor()?2:1,0,['rViewSetting','乘客视角 · '+(thirdPerson?'第三人称':'第一人称'),changeView,
   (thirdPerson?'切换到第一人称':'切换到第三人称')+' · 下次进入沿用'])
  rows.push(['rAudio',audio?'关闭声音':'开启声音',()=>{
   audio=!audio
   if(audio){unlock();chime()}else{announcer.cancel();ctx?.suspend()}
   if(tv)soundWanted=audio
   if(tv)localStorage.setItem('yunwan.tv.sound',String(audio))
  }],['rWeather','天气 · '+$('weather').options[climate].text,()=>forecast((climate+1)%5)],
  ['rRestart','重新从家出发',()=>{announcer.cancel();clearPlatform();turnAway=null;walk.reset();follow.reset();walkingTo=undefined;flashTime=.4;homeTrip=false;setPhase('walk')}],
  ['rBack','返回车库',()=>location.href='index.html'])
  panel('出行菜单',rows)
 }
 function changePace(){
  pace=pace===1?2:pace===2?4:1
  redraw()
 }

 const stopped=()=>bus&&bus.hold>.8&&bus.door>.65
 const canExit=()=>phase==='ride'&&stopped()&&bus.last!==lastPlatform
 const nearDoor=()=>phase==='wait'&&stopped()&&bus.last===pickup
 const primary=(label,run)=>action(actions,'rMain',label,run)
 const seatButtons=()=>Array.from(actions.children)
 let lastUI='',foot=0,walking=false
 function redraw(){
  actions.replaceChildren()
  if(outside()){
   if(phase==='wait'){
    if(nearDoor()){
     primary(walkToBus?'停止带路':'走到前门',()=>{walkToBus=!walkToBus;redraw()})
     action(actions,'rSkip','等下一辆',skip)
    }else if(!bus)primary(requestedLine?'取消指定':fastWait?'恢复正常速度':'快进等车',toggleWait)
    action(actions,'rDispatch',requestedLine?'换线路':'指定发车',dispatchMenu)
    if(!pickup.lake)action(actions,'rOpposite','去对面',()=>cross(pickup))
    action(actions,'rHome',pickup.lake?(homeTrip?'取消回家':'坐车回家'):'走回家',()=>guide(null))
   }else if(walkingTo!==undefined){
    primary('停止带路',()=>{walkingTo=undefined;redraw()})
   }else{
    if(walk.atHome)primary('走到阳光站',()=>guide(sunshine))
    else primary('走到车站',streetMenu)
    if(walk.atHome)action(actions,'rWalk','其他车站',streetMenu)
    else action(actions,'rHome','走回家',()=>guide(null))
   }
  }else if(phase==='floor'){
   if(bus.trailer){
    action(actions,'rRear','1 · 第二节车厢',()=>chooseSeat(0))
    action(actions,'rFront','2 · 第一节车厢',()=>chooseSeat(1))
   }else{
    action(actions,'rUpper',bus.model==='open'?'1 · 二楼敞篷层':'1 · 二楼观景层',()=>chooseSeat(0))
    action(actions,'rLower','2 · 一楼车厢',()=>chooseSeat(1))
   }
   seatButtons()[seat].focus()
  }else if(phase==='choose'){
   const places=inRear?['左侧转盘旁','右侧转盘旁','右窗后排']:seats
   places.forEach((s,i)=>action(actions,'rSeat'+i,(i+1)+' · '+s,()=>chooseSeat(i)))
   seatButtons()[seat].focus()
  }else if(phase==='ride'){
   if(canExit())primary('站起来下车',getOff)
   else primary(destination?'取消下车铃':'下一站下车',()=>book(destination?null:next(bus).target))
   action(actions,'rSelect','选择下车站',openDestinations)
   if(bus.trailer)action(actions,'rJoint',jointLabel()+(tv?'':' B'),toggleJoint)
   action(actions,'rPace',pace+'×',changePace)
  }
 }
 function status(){
  const here=walk.station,at=stopped()&&bus.last
  const place=walk.atHome?'我的家':here?here.name+(here.reverse?' · 对面站台':''):'沿街步道'
  const ui=[phase,place,bus?.route,!!at,walkToBus,fastWait,walkingTo!==undefined].join('/')
  if(ui!==lastUI){redraw();lastUI=ui}
  let title=bus&&!outside()?bus.route+' 路 · '+itineraries[bus.trip].name:place
  if(onBoard()&&!climbing())title=bus.route+' 路 · '+Wallet.design(bus.model).name+(bus.tall?(upstairs?bus.model==='open'?' · 二楼敞篷层':' · 二楼':' · 一楼'):'')
  if(onBoard()&&bus.trailer){
   title=bus.route+' 路 · 双节铰接公交'
   if(phase!=='floor')title+=phase==='toFront'||phase==='toRear'?' · 连接处':inRear?' · 第二节':' · 第一节'
  }
  let sub='小小乘客',tip=''
  if(phase==='wait'){
   title=place+' · '+arrivals.length+' 条线路'+(bus?' · '+bus.route+' 路':'')
   sub=bus?Wallet.design(bus.model).name+(nearDoor()?' · 开门 '+Math.ceil(bus.hold-.8)+' 秒':' · 即将到站'):
    (requestedLine?Wallet.design(requestedLine.model).name+' · ':fastWait?'快进 · ':'')+(soon||'等待来车')
   tip=requestedLine?(tv?'正在等 '+requestedLine.route+' 路 · 确认键取消指定':'正在等 '+requestedLine.route+' 路 · 靠站前恢复正常速度'):nearDoor()?walkToBus?'正在走向前门':tv?'确认键走到前门 · 返回键可选等下一辆':'走近前门就上车 · 留在原地等下一辆':
    bus?'等公交停稳开门，再走近前门':fastWait?'等车中 · 按确认键停止快进':
     tv?'确认键快进等车 · 返回键打开出行菜单':'看看来车的路号 · 也可以沿街走走'
   if(homeTrip&&!requestedLine)tip='回家 · 坐上任意一辆，到阳光站自动下车'
  }else if(outside()){
   if(walkingTo!==undefined){
    sub='正在带路';tip=walkingTo?'一起走到'+walkingTo.name:'沿着人行道走回家'
   }else{
    sub=walk.atHome?'阳光站旁':here?'站台候车区':'可以在出行菜单里找车站'
    tip=tv?'↑ ↓ 前进后退 · ← → 转身 · 确认键带路':'W / S 前后走 · A / D 转身 · 拖动看四周'
   }
  }else if(phase==='ride'){
   const upcoming=next(bus)
   sub=canExit()?'已到 '+at.name+' · 还停 '+Math.ceil(bus.hold-.8)+' 秒':'下一站 · '+upcoming.target.name+'　'+Math.max(0,Math.ceil(upcoming.dist))+' 米'
   tip=canExit()?'按 ↑ 起身下车，留在座位上就继续坐':destination?'已按铃 · 到'+destination.name+'自动下车':tv?'方向键环视 · 确认键按铃 · 返回键选站':'方向键环视 · 空格按铃预约下一站下车'
  }else{
   sub=pickup?.name||bus.last.name
   tip=({floor:'想坐几楼？左右选择，确认前往',up:'扶好栏杆，走上二楼',down:'下楼啦，准备从后门下车',approach:'走向前门',board:'从前门上车 · 嘀，刷卡啦',choose:'选一个靠窗座位 · 左右选择，确认坐下',
    sit:'坐好啦，看看窗外吧',stand:upstairs?'到站啦，准备下楼':'到站啦，起身走向后门',exit:'从后门下车'})[phase]
  }
  if(bus?.trailer){
   if(phase==='floor')tip='想坐哪一节？第二节前排可以看转盘'
   if(phase==='toRear')tip='穿过转盘，去第二节车厢'
   if(phase==='toFront')tip='走回第一节，从后门下车'
   if(phase==='choose'&&inRear)tip='选 1 号或 2 号，转弯时看前面的连接处'
   if(phase==='ride'&&watchJoint){
    const angle=Math.round(Math.abs(bus.trailer.rotation.y)*180/Math.PI)
    title=angle?'转弯中 · 两节车厢夹角 '+angle+'°':'直行 · 两节车厢对齐'
    tip=canExit()?'按 ↑ 起身下车':(tv?'返回键打开菜单':'按 B 回座位')+' · 看两侧折棚一伸一缩'
   }else if(phase==='ride'&&tv&&!canExit()&&!destination)tip='确认键按铃 · 返回键可看铰接转盘'
  }
  text($('rLocation'),title);text($('rSub'),sub)
  text($('rHint'),simTime<hintUntil?hint:tip)
 }
 function approach(){
  from.copy(walk.pos)
  startLook.setFromEuler(new T.Euler(walk.pitch,walk.yaw,0,'YXZ'))
  endLook.copy(bus.g.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.118,Math.PI/2,0,'YXZ')))
  inRear=watchJoint=upstairs=false;salon=cabin(false)
  setPhase('approach')
 }
 function front(x=2.55){
  // Transit models sit directly in the scene at unit scale. Their cached
  // world matrices may lag several simulation ticks during fast waiting.
  return entry.set(x,1.44,-3.39).applyQuaternion(bus.g.quaternion).add(bus.g.position)
 }
 function street(dt){
  const x=walk.pos.x,z=walk.pos.z
  let reached=false
  if(walkingTo!==undefined){
   if(walk.navigate(homeCrossing||walkingTo,dt)){
    if(homeCrossing){
     walk.spawn(stops.find(s=>s.d===homeCrossing.d))
     homeCrossing=null;flashTime=.36
     return
    }
    if(!walkingTo){walk.yaw=Math.PI/2;notify('到家啦，欢迎回来！')}
    walkingTo=undefined
   }
  }else if(nearDoor()&&walkToBus)reached=walk.walkToDoor(bus,dt)
  else walk.update(dt,keys)
  const stride=Math.hypot(walk.pos.x-x,walk.pos.z-z)
  walking=stride>.0001;foot+=stride*2.8
  if(phase==='wait'&&walk.station!==pickup){
   clearPlatform();setPhase('walk')
  }
  if(phase==='walk'&&walk.station&&walkingTo===undefined)startWaiting(walk.station)
  if(phase==='wait')observe()
  if(bus&&trackDoor&&!walkToBus&&!keys.size){
   const door=front(1.46)
   const aim=Math.atan2(walk.pos.x-door.x,walk.pos.z-door.z)
   const delta=aim-walk.yaw
   walk.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-6*dt))
  }else if(turnAway){
   const delta=turnAway.g.rotation.y+.5-walk.yaw
   walk.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-4*dt))
   if(age>1.6)turnAway=null
  }
  if(thirdPerson)follow.movement(dt,walk.pos.x-x,walk.pos.z-z)
  if(!nearDoor())return
  // Waiting in the doorway never commits a rider. An actual step or the
  // explicit walk-to-door control is required after the doors open.
  const dist=front().distanceTo(walk.pos)
  if(walkToBus||walking&&dist<previousDistance)metDoor=true
  previousDistance=dist
  if((metDoor&&dist<=1.45&&(walking||walkToBus))||reached)approach()
 }
 function duration(){return climbing()?2.35:phase==='sit'&&seat===2?3:legTime[phase]}
 function animate(dt){
  if(phase==='board'&&age>=1.38&&age-dt<1.38)chime(true)
  if(age<duration())return
  if(phase==='approach')setPhase('board')
  else if(phase==='board')setPhase(bus.tall||bus.trailer?'floor':'choose')
  else if(phase==='toRear'){inRear=true;setPhase('choose')}
  else if(phase==='toFront'){inRear=false;setPhase('exit')}
  else if(climbing()){
   upstairs=phase==='up'
   salon=cabin(upstairs)
   flashTime=.35
   setPhase(upstairs?'choose':'exit')
  }
  else if(phase==='sit'){
   lastPlatform=pickup;pickup=null;walkToBus=false
   destination=homeTrip?sunshine:null
   setPhase('ride')
  }else if(phase==='stand')setPhase(upstairs?'down':inRear?'toFront':'exit')
  else if(phase==='exit'){
   const leaving=bus,goHome=homeTrip&&bus.last===sunshine
   walk.alight(leaving);follow.alight()
   clearPlatform()
   if(goHome)guide(null)
   else{
    turnAway=leaving
    startWaiting(walk.station);passed=leaving
    notify('已到'+walk.station.name+'，可以换乘或走回家')
   }
  }
 }
 function update(dt){
  age+=dt
  if(outside())street(dt)
  else if(phase==='ride'){
   seatYaw+=dt*1.6*(Number(keys.has('a'))-Number(keys.has('d')))
   seatPitch=clamp(seatPitch+dt*(Number(keys.has('w'))-Number(keys.has('s'))),-1,1)
   if(!bus.hold)lastPlatform=null
   if(canExit()&&destination===bus.last)getOff()
   if(audio&&ctx?.state==='running'){
    const upcoming=next(bus)
    announcer.update(bus,upcoming.target,upcoming.dist,pace)
   }
  }else if(phase!=='choose'&&phase!=='floor')animate(dt)

  flashTime=Math.max(0,flashTime-dt)
  status()
 }
 function cameraView(){
  $('rShade').style.opacity=String(Math.max(flashTime/.4,climbing()?smoothstep(age/duration(),.9,1):0))
  target.hidden=true
  if(outside()){
   if(thirdPerson)follow.street(bus,false,0,turnAway)
   else{
    camera.position.copy(walk.pos)
    if(walking&&!gentleMotion.matches)camera.position.y+=Math.sin(foot)*.026
    camera.rotation.set(walk.pitch,walk.yaw,0,'YXZ')
   }
   if(nearDoor()){
    text(target,'↓ '+bus.route+' 路前门')
    camera.updateMatrixWorld()
    const t=front(1.46);t.y+=1.08;t.project(camera)
    if(t.z<1&&Math.abs(t.x)<.95){
     target.style.left=(50+t.x*50)+'%';target.style.top=clamp(50-t.y*50,28,71)+'%'
     target.hidden=false
    }
   }
  }else if(phase==='approach'){
   const t=smoothstep(age,0,duration())
   if(thirdPerson)follow.street(bus,true,age/duration(),null)
   else{
    camera.position.lerpVectors(from,front(),t)
    camera.quaternion.copy(startLook).slerp(endLook,t)
   }
  }else if(climbing())stairs.draw(bus,age/duration(),phase==='up',thirdPerson?follow.show():null)
  else salon.ride(bus,simTime,seat,seatYaw,seatPitch,phase,age/(duration()||1),thirdPerson?follow.show():null,inRear,watchJoint)
  // Let the camera clear the sliding doors after the passenger steps out.
  const p=walk.pos,c=camera.position
  let distance=Math.hypot(p.x-10,p.z-48)
  if(thirdPerson&&outside()&&distance<5)
   distance=Math.min(distance,Math.hypot(c.x-10,c.z-48),Math.hypot((c.x+p.x)/2-10,(c.z+p.z)/2-48))
  home.update(outside()?1-smoothstep(distance,1.1,2.6):0)
  for(const b of buses){
   const dist2=camera.position.distanceToSquared(b.g.position)
   const show=!(b===bus&&onBoard())
   b.g.visible=show&&dist2<(tv?52*52:320*320)
   if(b.distant){
    if(b.g.visible&&b.syncWheels)b.syncWheels()
    b.distant.visible=show&&!b.g.visible&&dist2<150*150
    if(b.distant.visible){
     b.distant.position.copy(b.g.position)
     b.distant.quaternion.copy(b.g.quaternion)
    }
   }
  }
 }
 function drag(dx,dy){
  if(box.open)return
  if(phase==='ride'){
   if(watchJoint)toggleJoint()
   seatYaw-=dx*.006;seatPitch=clamp(seatPitch-dy*.005,-1,1)
  }else if(outside()){
   trackDoor=false;turnAway=null
   if(thirdPerson)follow.orbit()
   walk.yaw-=dx*.006;walk.pitch=clamp(walk.pitch-dy*.005,-1,1)
  }
 }
 function press(k){
  if(box.open||!['w','a','s','d','q','e'].includes(k))return
  unlock()
  if(phase==='choose'||phase==='floor'){
   const count=seatButtons().length
   seat=(seat+(['w','a'].includes(k)?count-1:1))%count
   seatButtons()[seat].focus()
   return
  }
  if(canExit()&&k==='w'&&!keys.has(k)){getOff();return}
  if(k==='w'&&nearDoor()&&front().distanceTo(walk.pos)<=1.45){approach();return}
  if(outside()){follow.resume();requestedLine=null;trackDoor=fastWait=false;turnAway=null;walkingTo=undefined;walkToBus=false}
  if(watchJoint&&['w','a','s','d'].includes(k))toggleJoint()
  if(outside()||phase==='ride')keys.add(k)
 }
 function keydown(e){
  const k=key(e),confirm=['enter',' ','accept','select'].includes(k)
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(k==='b'&&!box.open&&phase==='ride'&&bus.trailer){
   e.preventDefault()
   if(!e.repeat)toggleJoint()
   return
  }
  if(k==='v'&&!box.open){
   e.preventDefault()
   if(!e.repeat)changeView()
   return
  }
  if(['escape','backspace','m'].includes(k)){
   e.preventDefault()
   if(!e.repeat)window.tvBack()
   return
  }
  const move=['w','s','a','d','q','e'].includes(k)
  if(!confirm&&!move&&!((phase==='choose'||phase==='floor')&&/^[123]$/.test(k)))return
  e.preventDefault()
  if(box.open){
   if(confirm){if(!e.repeat)document.activeElement?.click();return}
   const list=Array.from(choices.children)
   const i=list.indexOf(document.activeElement)
   const vertical=choices.classList.contains('models')&&['w','s'].includes(k)
   const jump=vertical?2:1
   list[(i+(['a','w'].includes(k)?-jump:jump)+list.length)%list.length]?.focus()
   return
  }
  if(e.repeat)return
  if(move){press(k);return}
  unlock()
  if(phase==='choose'||phase==='floor')chooseSeat(confirm?seat:Number(k)-1)
  else if(confirm)$('rMain')?.click()
 }
 viewLabel()
 $('rView').onclick=changeView
 $('rMenu').onclick=options
 $('rClose').onclick=close
 window.tvBack=()=>{if(box.open)close();else options();return true}
 status()
 return {
  update,cameraView,press,keydown,drag,
  get thirdPerson(){return thirdPerson},get avatar(){return follow.avatar},
  get fastWait(){return fastWait},
  get frozen(){return box.open},
  get speed(){return phase==='ride'&&!bus.hold?pace:1},
  get inRear(){return inRear},get watchJoint(){return watchJoint},get upstairs(){return upstairs&&onBoard()},get room(){return climbing()?stairs.room:onBoard()?salon.room:null},
  get indoors(){return outside()&&walk.atHome},
  get phase(){return phase},get bus(){return bus},get walk(){return walk},get seat(){return seat}
 }
}
