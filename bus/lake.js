// Branch mileage is independent of the original loop. Both ends share its tangents.
function buildLake(){
 const fork=110,merge=175
 const start=pose(fork,0),end=pose(merge,0)
 const along=({p,yaw},n)=>p.clone().add(V(-Math.sin(yaw)*n,0,-Math.cos(yaw)*n))
 const path=new T.CatmullRomCurve3([start.p,along(start,6),
  ...[[10,1,-83],[23,4,-97],[28,8,-117],[14,10,-136],[-16,9,-146],
  [-53,6,-151],[-82,4,-161],[-104,4,-183],[-110,5,-205],
  [-110,6,-222],[-110,6,-249],[-110,6,-267],[-111,7,-284],
  [-97,10,-312],[-71,13,-331],[-41,14,-340],[-10,14,-354],
  [20,17,-365],[51,22,-357],[76,25,-337],[104,26,-336],
  [132,28,-356],[165,29,-350],[178,28,-324],[163,25,-303],
  [143,23,-302],[131,22,-298],[126,21,-287],[131,20,-276],[143,19,-272],[158,18,-272],
  [174,17,-272],[185,16,-267],[190,15,-256],[185,14,-245],[174,13.6,-240],[159,13.3,-238],[149,13,-231],[145,12.8,-219],
  [139,12,-193],[115,10,-166],[86,7,-149],[58,7,-134],[42,4.75,-109],
  [44,1.55,-87],[51,.2,-75]].map(a=>V(...a)),along(end,-6),end.p])
 path.arcLengthDivisions=3200
 const metres=path.getLength()
 function at(d,lane=0){
  const t=T.MathUtils.clamp(d/metres,0,1),p=path.getPointAt(t),v=path.getTangentAt(t)
  const yaw=Math.atan2(-v.x,-v.z)
  p.x+=Math.cos(yaw)*lane;p.z-=Math.sin(yaw)*lane
  return {p,yaw,pitch:Math.asin(v.y)}
 }
 const samples=Array.from({length:Math.ceil(metres)+1},(_,i)=>at(i).p)
 function closest(x,z){
  let best=Infinity,d=0
  for(let i=0;i<samples.length;i++){
   const p=samples[i],r=(p.x-x)**2+(p.z-z)**2
   if(r<best){best=r;d=i}
  }
  return d
 }
 const tunnelStart=closest(-110,-222),tunnelEnd=closest(-110,-267)
 const stations=[['白帆码头',-94,-170],['松林湾',-41,-340],['云顶村',165,-350],['青山湖',101,-158]].map(([name,x,z])=>({name,d:closest(x,z),lake:true}))
 const smooth=T.MathUtils.smoothstep
 function mesh(vertices,indices,mat,colors){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;scene.add(m)
  return m
 }
 // Continuous ribbons avoid visible steps in the pavement and railings.
 function strip(left,right,h,mat,from=0,to=metres,dash=false){
  const pts=[],faces=[],n=Math.ceil(to-from)
  for(let i=0;i<=n;i++){
   const d=from+i*(to-from)/n
   for(const lane of [left,right]){
    const {p}=at(d,lane)
    pts.push(p.x,p.y+h,p.z)
   }
   const j=i*2
   if(i&&(!dash||i%6<3))faces.push(j-2,j-1,j,j,j-1,j+1)
  }
  return mesh(pts,faces,mat)
 }
 const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide})
 const shore=buildShore(at,mesh,paint)
 stations[2].peak=true
 stations.push(shore.stop,{name:'云顶观景台',d:565,lake:true,peak:true,lookout:true},{name:'松风岭',d:712,lake:true,peak:true})
 stations.sort((a,b)=>a.d-b.d)
 const junction=d=>d>shore.start-2&&d<shore.start+32||d>shore.end-37&&d<shore.end+2
 const edge=paint(0xfff6d8),concrete=paint(0xddd3ba)
 strip(-5.3,5.3,-.04,concrete).castShadow=true
 groundMeshes.push(strip(-4.5,4.5,.025,asphalt))
 strip(-.07,.07,.047,edge,3,metres-3,true)
 for(const s of [-1,1]){
  for(const [a,b] of s<0?[[7,metres-7]]:[[7,shore.start],[shore.start+32,shore.end-37],[shore.end,metres-7]])strip(s*4-.065,s*4+.065,.049,edge,a,b)
  for(const side of [4.55,5.25]){
   const pts=[],faces=[]
   for(let i=9;i<metres-8;i++){
    const {p}=at(i,s*side),j=pts.length/3
    pts.push(p.x,p.y+.16,p.z,p.x,p.y-.85,p.z)
    if(j&&!(s===1&&(junction(i)||inBay(i))))faces.push(j-2,j-1,j,j,j-1,j+1)
   }
   mesh(pts,faces,concrete)
  }
 }
 const lookoutD=closest(91,-335)
 const stationGap=d=>stations.some(s=>Math.abs(d-s.d)<6)
 for(let d=11;d<metres-10;d+=2){
  const {p,yaw}=at(d)
  if(d%12===11&&p.y>1.6&&(p.z>-182||p.x>100)&&Math.abs(p.z+117)>10){
   put(p.x,p.y/2-1,p.z,2,p.y+1.6,2,0xc2bdab,cube,solid,yaw)
   put(p.x,p.y-1,p.z,8,.8,2.4,0xeee5ce,cube,solid,yaw)
  }
  if(d>tunnelStart-2&&d<tunnelEnd+2)continue
  for(const side of [-1,1]){
   if(side===1&&(inBay(d)||stationGap(d)||Math.abs(d-lookoutD)<6||junction(d)))continue
   const q=at(d,side*4.85).p,r=at(d+2,side*4.85).p
   const rail=p.z>-145?0x117880:0xf5eed9
   put(q.x,q.y+.55,q.z,.13,1.14,.13,rail,cube,solid,yaw)
   for(const h of [.46,1.06])put((q.x+r.x)/2,(q.y+r.y)/2+h,(q.z+r.z)/2,.15,.13,q.distanceTo(r)+.11,rail,cube,solid,Math.atan2(r.x-q.x,r.z-q.z),0,Math.atan2(q.y-r.y,Math.hypot(q.x-r.x,q.z-r.z)))
   if(d%18===11&&!(side===1&&Math.abs(d-232)<10)){
    put(q.x,q.y+2.3,q.z,.085,4.65,.085,navy,cylinder)
    put(q.x,q.y+4.68,q.z,.39,.62,.39,0xffedaa,cube,glow)
    put(q.x,q.y+5.13,q.z,.52,.34,.52,navy,roofGeo)
   }
  }
 }
 // Keep guide signs outside the swept path of the chase camera.
 for(const [d,label] of [[24,'青山湖  ↑'],[232,'松林隧道'],[metres-84,'市区  ↑']]){
  const {p,yaw}=at(d,5.1)
  put(p.x,p.y+2,p.z,.11,4,.11,navy,cylinder)
  const q=at(d-.24,6.25).p
  sign(scene,label,q.x,q.y+4.65,q.z,4.35,1.34,'#06675d','#fff9de').rotation.y=yaw
 }
 put(20,-.89,-279,550,.28,278,0xffffff,cube,water)
 const terrain=[],indices=[],colors=[],grid=5,cols=109
 function height(x,z){
  const spur=shore.near(x,z)
  // Lower the foothills beyond the runway, keeping the road cuts and the
  // old mountain skyline to the west. Sample this surface for trees too.
  const valley=smooth(x,139,191)*(1-smooth(-z,164,227))
  const base=mountainHeight(x,z)*(1-.84*valley)
  return Math.min(base,spur.y-1.25+smooth(spur.r,10,23)*65)
 }
 function mountainHeight(x,z){
  const d=closest(x,z),p=samples[d],r=Math.hypot(x-p.x,z-p.z)
  const radius=Math.hypot((x-14)/119,(z+249)/96)
  if(x>87&&x<201&&z< -343){
   const village=smooth(x,87,110)*(1-smooth(x,183,201))*smooth(-z,344,360)*(1-smooth(-z,383,410))
   if(village>0&&r>8)return T.MathUtils.lerp(p.y-.81,26+3*smooth(x,92,123),village)
  }
  const hills=22+11*Math.cos(x*.067)+9*Math.sin(z*.091)+6*Math.cos((x+z)*.14)
  const shore=(radius-1.07)*65+2.7*Math.sin(x*.13)+2*Math.cos(z*.16)
  const land=Math.min(shore,5+smooth(radius,1.08,1.49)*hills*1.8)
  const slope=(x-14)*(x-p.x)+(z+249)*(z-p.z)
  const bed=p.y-.7+smooth(r,9,28)*(slope>0?6:-10)
  const weight=1-smooth(r,11,32)
  // Keep the southern inlet below the deck and blend it into the river.
  if(z>=-180){
   const bank=smooth(Math.abs(x+30),19,29)
   const south=T.MathUtils.lerp(-3,-.32,bank)
   const inlet=T.MathUtils.lerp(south,-3,smooth(-z,140,154)*(1-smooth(Math.abs(x+12),52,105)))
   const dry=T.MathUtils.lerp(land,bed,weight)
   const rise=smooth(-z,144,180)
   return Math.min(p.y-.84+smooth(r,10,22)*55,T.MathUtils.lerp(inlet,dry,rise))
  }
  return T.MathUtils.lerp(land,bed,weight)
 }
 for(let j=0;j<=62;j++)for(let i=0;i<cols;i++){
  const x=-250+i*grid,z=-140-j*grid,y=height(x,z),n=j*cols+i
  terrain.push(x,y,z)
  const color=new T.Color(y<.55?0xe7ce96:y>34?0x388579:y>18?0x489656:0x8ec751)
  color.multiplyScalar(.9+rand()*.18)
  colors.push(color.r,color.g,color.b)
  if(i&&j)indices.push(n-cols-1,n-cols,n-1,n-1,n-cols,n)
 }
 mesh(terrain,indices,new T.MeshPhongMaterial({vertexColors:true,flatShading:true}),colors)
 const pine=new T.ConeGeometry(1,1,7)
 // Keep TV and touch devices on the original cones. The sail also uses pine.
 const desktopFirs=typeof tvPixelBudget==='undefined'&&matchMedia('(pointer: fine)').matches
 const foliage=[
  [0x175849,0x227859,0x419663],
  [0x245e44,0x38834e,0x70aa54],
  [0x195750,0x29766b,0x549e80],
  [0x275e40,0x508949,0x8bb65a]
 ]
 function branchLayer(){
  // Fold the rim into branch tips. Close the underside for views from below.
  const heights=[-.45,-.21,-.37,-.24,-.48,-.19,-.38,-.22,-.32]
  const rim=[1,.63,.96,.71,1.06,.68,.94,.64,.85].map((r,i)=>{
   const a=i*2*Math.PI/heights.length
   return [r*Math.cos(a),heights[i],r*Math.sin(a)]
  })
  const vertices=[]
  rim.forEach((p,i)=>{
   const q=rim[(i+1)%rim.length]
   vertices.push(.09,.5,-.07,...q,...p,0,-.23,0,...p,...q)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.computeVertexNormals()
  return geometry
 }
 const branches=desktopFirs?branchLayer():null
 function fir(x,y,z,k){
  if(rand()<.26){
   put(x,y+1.8,z,.29,4.8,.29,0x734a37,cylinder)
   const pink=rand()<.18
   put(x,y+4,z,2.7*k,2.5*k,2.65*k,pink?0xef8d97:0x69ab37,ball)
   put(x+.6,y+5,z-.7,2.1*k,2*k,2*k,pink?0xffbbc7:0xa4ce3c,ball)
   return
  }
  put(x,y+1.4,z,.22,3.6,.22,0x774f39,cylinder)
  if(branches){
   // Position-based variation leaves the shared world random sequence intact.
   const phase=x*12.9898+z*78.233
   const palette=foliage[Math.floor(Math.abs(phase))%foliage.length]
   const width=k*(1.13+.25*Math.cos(phase*1.7))
   // Mix in shorter, forked trees using the same three instances.
   if(Math.sin(phase)>.55){
    const dx=.85*width*Math.cos(phase*3),dz=.85*width*Math.sin(phase*3)
    for(const side of [-1,1]){
     put(x+side*dx,y+(3.1+side*.34)*k,z+side*dz,1.61*width,3.6*k,1.61*width,palette[side<0?0:1],branches,solid,phase+side)
    }
    put(x,y+4.41*k,z,1.83*width,3.1*k,1.83*width,palette[2],branches,solid,phase)
    return
   }
   for(let i=0;i<3;i++){
    const radius=(2.1-i*.39)*width
    put(x,y+(2.1+i*1.5)*k,z,radius,3.9*k,radius,palette[i],branches,solid,phase+i*2.4)
   }
   return
  }
  for(let i=0;i<3;i++)put(x,y+(2.1+i*1.5)*k,z,(2.1-i*.38)*k,3.9*k,(2.1-i*.38)*k,[0x146550,0x248459,0x42a95b][i],pine)
 }
 for(let i=0;i<1240;i++){
  const x=-198+rand()*430,z=-155-rand()*263
  const p=samples[closest(x,z)],r=Math.hypot(x-p.x,z-p.z)
  if(shore.near(x,z).r<12||r<11||r>85||(x>77&&x<194&&z< -321)||Math.hypot(x+78,z+184)<19)continue
  const y=height(x,z)
  if(y<1)continue
  if(i%5===0)put(x,y-1,z,4,3+rand()*5,4,0x928777,ball)
  else fir(x,y-1,z,.75+rand()*.96)
 }
 // Continue the tree line along the two banks at the edge of the city.
 for(const side of [-1,1]){
  put(side<0?-212:228,-1.33,-78,side<0?86:124,2,124,0x72ab60)
  for(let i=0;i<155;i++){
   const x=side<0?-58-rand()*174:79+rand()*178,z=-137+rand()*42
   if(x>0&&(x<110||x>165))continue
   fir(x,-.4,z,.72+rand()*1.38)
  }
  for(let i=0;i<9;i++)put(side<0?-202:210+cityExtension,-2,-126+i*11,45,22+rand()*24,33,0x529467,ball)
 }
 for(const [x,z] of [[-11,-245],[55,-270],[-4,-255]]){
  put(x,-1,z,12,3,10,0x9fc553,ball)
  for(let j=-1;j<2;j++)fir(x+j*4,1,z+j*2,1+rand())
 }
 // Continuous folded ridgeline, fading down into the city on both ends.
 const ridge=[],faces=[],shades=[]
 for(let i=0;i<=96;i++){
  const a=Math.PI*(i/96*1.39-.195)
  const peak=(57+17*Math.sin(a*11)+8*Math.sin(a*27)+rand()*12)*smooth(Math.min(i,96-i),0,10)*(.24+.76*smooth(i,8,17))
  for(let j=0;j<5;j++){
   const r=1+j*.065+rand()*.07,n=ridge.length/3
   ridge.push(19+225*r*Math.cos(a),[-8,peak*.53,peak,peak*.64,-11][j],-251-176*r*Math.sin(a))
   const c=new T.Color([0x49945f,0x39896b,0x408778,0x4a887e,0x427e7e][j])
   shades.push(c.r,c.g,c.b)
   if(i&&j)faces.push(n-6,n-5,n,n,n-1,n-6)
  }
 }
 mesh(ridge,faces,new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}),shades)
 // Carve a high saddle above the hollow bore.
 for(let j=0;j<=8;j++){
  const z=-264+j*5
  for(const side of [-1,1]){
   const x=-110+side*(12+rand())
   put(x,9,z,6.5,9+rand()*6,7,j%3?0x827c69:0x999582,ball)
   put(x,17,z,6.7,3.9+rand()*3,6,0x639842,ball)
  }
  put(-110,20,z,12,5.05,6,0x639842,ball)
 }
 put(-114,23,-245,17,8.4,20,0x539846,ball)
 for(let i=-2;i<=2;i++)fir(-112+i*2,29-Math.abs(i),-245+i*4,1.18)
 const district=buildScenicDistrict({at,closest})
 for(const [x,z] of [[9,-248],[65,-185],[-63,-221]]){
  put(x,-.31,z,2.2,.74,6,cream,ball)
  put(x,3,z,.075,6,.075,navy,cylinder)
  put(x,3.15,z,1.35,5,.18,0xfff5db,pine)
 }
 for(const s of stations){
  for(let j=-5;j<=5;j++){
   const {p,yaw,pitch}=s.shore?shore.point(shore.progress(shore.miles(s.d)+j),6.92):at(s.d+j,6.92)
   put(p.x,p.y-.53,p.z,4.65,1,1.44,0xe9d5b3,cube,solid,yaw,0,pitch)
   if(Math.abs(j)===4)put(p.x,p.y/2-1,p.z,.61,p.y+1.6,.61,0xa8a495,cylinder)
  }
 }
 // Derive advisory speeds from changes in heading and brake before the bend.
 const speeds=samples.map((p,i)=>{
  const turn=Math.abs(Math.sin(at(i-3).yaw-at(i+3).yaw))
  return Math.min(9,Math.sqrt(12/Math.max(.01,turn)))
 })
 for(let i=speeds.length-2;i>=0;i--)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+5))
 return {fork,merge,metres,at,shore,speeds,stations,tunnelStart,tunnelEnd,traffic:district.animate,exposure:district.exposure,samples}
}

