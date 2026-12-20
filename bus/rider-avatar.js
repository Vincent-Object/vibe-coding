'use strict'

// One child travels between the street and the cabin. The origin is on
// the floor between the shoes, facing -Z. Keep the joints in local space.
function createRiderAvatar(){
 const tv=typeof tvPixelBudget==='function'
 const round=new T.SphereGeometry(1,tv?8:12,tv?6:8)
 const fine=new T.SphereGeometry(1,tv?12:20,tv?8:12)
 const dot=new T.SphereGeometry(1,tv?6:8,tv?4:5)
 const ink=0x1d3452,denim=0x335779,hair=0x492e32,skin=0xffc592
 const coat=0xf05b36,coral=0xc83429,mango=0xf69d1e,lemon=0xffc237
 const ivory=0xfff3d8,ocean=0x116b88,mint=0x30bebb,sky=0x92e3ee
 function joint(parent,x=0,y=0,z=0){
  const node=new T.Group()
  node.position.set(x,y,z);parent.add(node)
  return node
 }
 const oval=(g,x,y,z,w,h,d,c,geo=round)=>part(g,x,y,z,w,h,d,c,geo)
 const root=new T.Group(),hips=joint(root),body=joint(hips)
 const head=joint(body,0,.633,-.014),eyes=joint(head,0,-.015,0)
 const pack=joint(body,0,.219,.125),limbs=[]

 // A sunflower-yellow school hat with a two-tone ribbon and a rosette.
 oval(head,0,0,-.009,.252,.242,.244,skin,fine)
 oval(head,0,.053,.057,.265,.226,.225,hair,fine)
 for(const side of [-1,1]){
  oval(head,side*.246,-.022,0,.056,.061,.049,skin)
  oval(head,side*.274,-.025,-.019,.024,.035,.025,0xf19872,dot)
  oval(head,side*.21,.060,-.117,.050,.105,.075,hair)
  oval(head,side*.092,.046,-.232,.041,.010,.010,hair).rotation.z=side*.09
  oval(eyes,side*.094,0,-.233,.026,.040,.019,0x302339)
  oval(eyes,side*.094+.006,.014,-.250,.009,.010,.006,0xffffff,dot)
  oval(head,side*.147,-.066,-.191,.040,.020,.014,0xf68a77).rotation.y=-side*.6
 }
 oval(head,0,-.048,-.247,.019,.013,.011,0xf3a273,dot)
 const smile=new T.TorusGeometry(.043,.007,5,12,Math.PI*.72)
 part(head,0,-.066,-.232,1,1,1,0xa03f39,smile).rotation.z=Math.PI*1.14
 for(let i=-2;i<=2;i++)oval(head,.085*i,-.064+.006*i*i,.208-.026*i*i,.073,.061,.052,hair)
 for(let i=-1;i<=1;i++)oval(head,.105*i,.108+.014*i,-.201+.021*i*i,.088,.047,.042,hair).rotation.z=.24
 const sections=tv?16:24
 const cap=new T.SphereGeometry(1,sections,tv?6:9,0,Math.PI*2,0,Math.PI/2)
 oval(head,0,.12,0,.279,.17,.282,lemon,cap)
 oval(head,0,.106,-.019,.315,.025,.337,mango,fine)
 oval(head,0,.122,-.019,.317,.022,.34,lemon,fine)
 part(head,0,.154,0,1,1,1,ocean,new T.CylinderGeometry(.271,.285,.041,sections,1,true))
 part(head,0,.178,0,1,1,1,mint,new T.CylinderGeometry(.268,.271,.009,sections,1,true))
 oval(head,0,.292,0,.037,.023,.037,coat)
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4
  oval(head,-.155+.035*Math.cos(a),.163+.034*Math.sin(a),-.237-.017*Math.cos(a),.027,.027,.025,ivory,dot)
 }
 oval(head,-.163,.163,-.253,.028,.027,.026,coat)
 joinParts(eyes);joinParts(head)

 // Padded jacket, pocket, hood and the front portions of the shoulder straps.
 oval(body,0,0,0,.172,.082,.14,denim)
 part(body,0,.186,0,.19,.368,.148,coat,new T.CylinderGeometry(.8,1,1,14))
 oval(body,0,.342,0,.171,.063,.137,coat)
 oval(body,0,.019,0,.192,.044,.152,coral,new T.CylinderGeometry(.98,1,1,14))
 oval(body,0,.358,.026,.183,.078,.16,ivory)
 oval(body,0,.376,-.012,.151,.045,.133,mango)
 part(body,0,.171,-.14,.012,.30,.018,ivory)
 part(body,0,.272,-.155,.027,.047,.012,mango)
 for(const side of [-1,1]){
  oval(body,side*.113,.215,0,.036,.176,.143,ocean).rotation.z=-side*.07
  part(body,side*.113,.194,-.125,.067,.034,.022,mint)
  oval(body,side*.081,.08,-.124,.057,.025,.023,coral).rotation.z=side*.35
 }
 joinParts(body)

 // The pocket is a miniature city bus. No texture fetches or text canvases.
 bodyPanel(pack,0,.075,.323,.349,.157,.059,ocean)
 bodyPanel(pack,-.017,.155,.283,.216,.069,.034,mango)
 oval(pack,0,.102,.132,.138,.037,.041,mint)
 part(pack,0,.013,.191,.249,.086,.016,ink)
 part(pack,0,-.083,.194,.246,.015,.012,ivory)
 for(const side of [-1,1]){
  part(pack,side*.06,.014,.2,.103,.063,.008,sky)
  part(pack,side*.077,.017,.205,.012,.049,.004,ivory).rotation.z=-.39
  oval(pack,side*.09,-.056,.196,.022,.021,.01,ivory,dot)
  oval(pack,side*.088,-.118,.165,.035,.035,.018,ink)
  oval(pack,side*.088,-.119,.183,.014,.014,.006,mint,dot)
  oval(pack,side*.157,-.045,.066,.037,.072,.063,mint)
 }
 oval(pack,.163,.048,.065,.038,.074,.039,sky,cylinder)
 oval(pack,.163,.09,.065,.033,.024,.033,coral,cylinder)
 joinParts(pack)

 const card=joint(body)
 part(card,0,0,0,.184,.119,.013,ocean)
 part(card,0,.022,0,.18,.026,.016,sky)
 part(card,-.048,-.022,.01,.04,.027,.006,lemon)
 joinParts(card)
 // A mirrored pose needs independent transforms but the same geometry.
 // Merge each rigid segment once, then draw its two instances together.
 function pair(parent,build){
  const group=new T.Group()
  build(group)
  joinParts(group)
  const segment=group.children[0]
  const batch=new T.InstancedMesh(segment.geometry,segment.material,2)
  batch.castShadow=true
  batch.frustumCulled=false
  parent.add(batch)
  return batch
 }
 const thighs=pair(hips,thigh=>{
  oval(thigh,0,-.103,0,.086,.181,.082,denim)
  oval(thigh,0,-.184,0,.086,.074,.085,denim)
 })
 const knees=pair(hips,knee=>{
  oval(knee,0,-.055,0,.078,.11,.079,ink)
  oval(knee,0,-.153,0,.075,.10,.073,ivory,cylinder)
  oval(knee,0,-.134,0,.077,.017,.075,mango,cylinder)
 })
 const feet=pair(hips,foot=>{
  oval(foot,0,-.029,-.042,.089,.065,.129,ocean)
  oval(foot,0,-.075,-.046,.092,.025,.134,ivory)
  oval(foot,0,-.042,-.121,.08,.043,.059,mint)
  for(let i=0;i<2;i++)part(foot,0,.027-i*.014,-.058-i*.039,.101,.011,.016,ivory)
 })
 const sleeves=pair(body,arm=>{
  oval(arm,0,-.097,0,.078,.166,.079,coat)
  oval(arm,0,-.078,0,.08,.033,.081,lemon,cylinder)
 })
 const chain=new T.Matrix4(),batches=[thighs,knees,feet,sleeves]
 for(const side of [-1,1]){
  const arm=joint(body,side*.189,.318),elbow=joint(arm,0,-.206)
  oval(elbow,0,-.061,0,.074,.132,.075,coat)
  oval(elbow,0,-.153,0,.068,.048,.069,coral,cylinder)
  oval(elbow,0,-.204,0,.06,.07,.058,skin)
  oval(elbow,-side*.04,-.193,-.034,.033,.043,.029,skin,dot)
  joinParts(elbow)
  limbs.push({side,arm,elbow})
 }

 const {lerp,clamp}=T.MathUtils
 function pose(time,stride=0,amount=0,sit=0,tap=0,turn=0){
  const step=Math.sin(stride),swing=Math.cos(stride)
  const walk=amount*(1-sit)*(1-tap)
  hips.position.set(-.012*swing*walk,lerp(.532-.037*step*step*walk,.582,sit),0)
  body.position.y=.004*Math.sin(time*2.3)
  body.rotation.x=-.04*walk-.095*tap-.038*sit
  body.rotation.y=-.061*step*walk
  head.rotation.y=clamp(turn,-1.34,1.34)-body.rotation.y
  head.rotation.x=-.19*tap-body.rotation.x
  eyes.scale.y=(time+1.5)%3.86<.109?.105:1
  pack.scale.z=1-.83*sit
  pack.position.z=.125-.037*sit
  pack.rotation.x=.035*walk*Math.abs(step)
  card.visible=tap>.16
  for(let index=0;index<limbs.length;index++){
   const {side,arm,elbow}=limbs[index]
   // Solve for a planted heel during the supporting half of each stride.
   const forward=side*.177*step*walk
   const lift=Math.max(0,side*swing)*walk
   const drop=hips.position.y-.1-.078*lift
   const bend=Math.acos(clamp(Math.hypot(forward,drop)/.44,0,1))
   const thigh=lerp(Math.atan2(forward,drop)+bend,Math.PI/2,sit)
   const knee=thigh+lerp(-2*bend,-Math.PI/2+.059*Math.sin(2.7*time+side),sit)
   const x=side*.092,y=-.22*Math.cos(thigh),z=-.22*Math.sin(thigh)
   const ankleY=Math.max(-drop,y-.22*Math.cos(knee))
   thighs.setMatrixAt(index,chain.makeRotationX(thigh).setPosition(x,0,0))
   knees.setMatrixAt(index,chain.makeRotationX(knee).setPosition(x,y,z))
   feet.setMatrixAt(index,chain.makeRotationX(-.15*lift).setPosition(x,ankleY,z-.22*Math.sin(knee)))
   const reach=side>0?tap:0
   arm.rotation.x=lerp(-.07-side*step*walk*.48+.54*sit,1.82,reach)
   arm.rotation.z=side*(.146-.124*sit-.06*reach)
   arm.updateMatrix()
   sleeves.setMatrixAt(index,arm.matrix)
   elbow.rotation.x=.245+.79*sit+.21*reach
   elbow.rotation.z=-side*.36*sit
   if(reach>.16){
    card.position.set(0,-.292,-.015).applyQuaternion(elbow.quaternion).add(elbow.position)
     .applyQuaternion(arm.quaternion).add(arm.position)
    card.rotation.set(-.16,.05,-.09)
   }
  }
  for(const mesh of batches)mesh.instanceMatrix.needsUpdate=true
 }
 pose(0)
 return {root,pose}
}
