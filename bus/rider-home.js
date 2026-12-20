'use strict'

// Local X runs from the front step into the house. Keep a straight, level
// path from the child's starting point to the back of the Sunshine shelter.
function buildRiderHome(){
 const home=new T.Group()
 home.position.set(10,0,48)
 scene.add(home)
 const plaster=0xffd99b,wood=0xa46846,walnut=0x6e433a,red=0xd65038
 const blue=0x126378,aqua=0x42c0b6,linen=0xfff1d6,ochre=0xffb932
 const box=(...args)=>part(home,...args)
 const light=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,cube,true)
 const disk=(x,y,z,r,d,c)=>{box(x,y,z,r,d,r,c,cylinder).rotation.z=Math.PI/2}
 const leaves=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,ball)
 shadeSites.push([15,48,16,17])

 // Cut the entrance out of the west wall. The side panels double as pockets
 // for the two sliding doors, leaving 3 m between the jambs when fully open.
 box(4.9,-.125,0,9.96,.26,9.78,wood)
 box(4.9,3.69,0,9.96,.22,9.78,linen)
 box(9.76,1.83,0,.2,3.66,9.78,plaster)
 box(.1,3.09,0,.2,1,9.78,plaster)
 const doors=[]
 for(const side of [-1,1]){
  box(4.91,1.8,side*4.76,9.66,3.6,.22,plaster)
  box(.1,1.33,side*3.21,.2,2.68,3.24,plaster)
  box(.08,1.32,side*1.58,.36,2.7,.14,linen)
  box(.08,1.31,side*1.69,.4,2.69,.09,wood)
  box(.22,.25,side*3.21,.06,.48,3.24,aqua)
  box(.23,.51,side*3.21,.08,.07,3.24,blue)
  box(4.91,.23,side*4.61,9.66,.46,.11,aqua)
  box(.06,1.8,side*4.68,.31,3.67,.31,linen)
  // The glass opening lets a child spot a bus before stepping outside.
  const door=new T.Group()
  home.add(door);doors.push(door)
  const panel=(y,z,w,h,d,c,x=0)=>part(door,x,y,side*z,w,h,d,c)
  panel(.5,0,.1,.98,1.51,blue)
  panel(.54,0,.115,.62,1.15,aqua)
  panel(2.43,0,.1,.34,1.51,blue)
  for(const z of [-.665,.665])panel(1.61,z,.1,1.33,.18,blue)
  for(const y of [1,2.23])panel(y,0,.123,.08,1.21,linen)
  panel(1.87,0,.05,.055,1.2,linen)
  for(const s of [-1,1]){
   panel(1.1,-.662,.053,.54,.05,ochre,s*.102)
   for(const y of [.864,1.335])panel(y,-.662,.075,.056,.056,ochre,s*.067)
  }
  joinParts(door)
 }
 box(.08,2.63,0,.38,.14,3.54,wood)
 box(.22,2.755,0,.13,.12,3.42,linen)
 sign(home,'去阳光站',.243,3.11,0,2.1,.54,'#10647a','#fff3c9').rotation.y=Math.PI/2
 for(const side of [-1,1])disk(.25,3.1,side*1.26,.083,.09,ochre)

 // Warm planks, a woven runner and the centre line of a little play road.
 for(let i=-7;i<=7;i++)box(4.91,.012,i*.624,9.5,.016,.614,i%2?0xe9a56f:0xe2a069)
 box(3.12,.028,0,5.54,.015,2.72,blue)
 box(3.12,.043,0,5.36,.016,2.54,aqua)
 box(3.12,.056,0,5.22,.013,1.48,0x45647b)
 for(let i=0;i<8;i++)box(.84+i*.65,.065,0,.38,.01,.064,linen)
 for(const side of [-1,1]){
  box(3.12,.064,side*.68,5.2,.009,.039,ochre)
  for(let i=0;i<11;i++)box(.77+i*.47,.056,side,.14,.012,.14,linen).rotation.y=.785
 }
 // Each toy is built from the shared primitives and merged with the room.
 function toyBus(x,y,z,c){
  box(x,y+.23,z,.38,.31,.96,c)
  box(x,y+.41,z,.4,.065,.97,linen)
  for(let j=-1;j<=1;j++)box(x,y+.282,z+j*.306,.393,.146,.249,navy)
  for(const s of [-1,1]){
   box(x,y+.27,z+s*.484,.3,.16,.022,navy)
   disk(x,y+.11,z+s*.31,.1,.409,navy)
   disk(x,y+.11,z+s*.31,.048,.42,linen)
  }
 }
 for(const side of [-1,1]){
  const z=side*2.68
  box(.62,.45,z,.62,.77,1.88,wood)
  box(.62,.87,z,.77,.102,2,linen)
  for(const k of [-1,1]){
   box(.935,.45,z+.46*k,.04,.65,.85,k===1?ochre:aqua)
   disk(.987,.46,z+.25*k,.054,.079,walnut)
  }
 }
 toyBus(.66,.92,2.32,red)
 for(let j=0;j<4;j++){
  const h=.48+j%3*.093
  box(.6,.92+h*.5,-3.39+j*.154,.46,h,.144,[red,blue,ochre,teal][j])
  box(.833,1.07,-3.39+j*.154,.01,.035,.125,linen)
 }
 box(.62,1.063,-2.34,.193,.29,.193,red,cylinder)
 for(let i=-2;i<=2;i++)leaves(.6,1.41,-2.34+i*.107,.12,.275,.09,i%2?0x56984e:0x84bb54).rotation.x=-i*.43
 for(let j=0;j<3;j++)box(.64,1.04+j*.24,3.18,.24,.239,.24,[teal,ochre,red][j]).rotation.y=.25*j

 // A wall clock, a picture of the trip and a reading corner behind the child.
 disk(.237,2.32,2.55,.54,.095,blue)
 disk(.294,2.32,2.55,.47,.04,linen)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  box(.318,2.32+.392*Math.cos(a),2.55+.392*Math.sin(a),.02,.071,.03,walnut).rotation.x=a
 }
 for(const [a,r] of [[.94,.22],[-1.1,.32]])box(.34,2.32+Math.cos(a)*r/2,2.55+Math.sin(a)*r/2,.04,r,.042,blue).rotation.x=a
 disk(.362,2.32,2.55,.055,.04,red)
 box(.24,2.35,-2.63,.086,1.04,1.41,wood)
 box(.292,2.35,-2.63,.02,.91,1.28,0x85d3ed)
 disk(.315,2.56,-2.91,.152,.02,ochre)
 for(const s of [-1,1]){
  leaves(.321,2.108,-2.63+s*.256,.014,.193,.317,s>0?0x3d9581:0x68b64e)
  box(-.35,2.318,s*1.89,.46,.044,.046,walnut)
  box(4.79,1.9,s*4.62,2.8,2.1,.08,blue)
  light(4.79,1.9,s*4.569,2.65,1.9,.04,0xffe7b5)
  box(4.79,1.9,s*4.53,.09,1.94,.07,linen)
  box(4.79,1.9,s*4.53,2.64,.084,.07,linen)
  box(4.79,.86,s*4.45,3,.12,.43,linen)
  for(const k of [-1,1])box(4.79+1.36*k,1.95,s*4.46,.4,2.12,.21,red)
  box(4.79,1.91,s*4.895,3.04,2.21,.1,wood)
  light(4.79,1.91,s*4.951,2.76,1.92,.031,0xffe0a2)
  box(4.79,1.91,s*4.97,.09,1.92,.047,linen)
  box(4.79,1.91,s*4.97,2.76,.09,.047,linen)
 }
 box(.346,1.989,-2.63,.02,.105,1.19,blue)
 box(.356,2.126,-2.62,.025,.148,.36,red)
 for(const s of [-1,1]){
  box(.377,2.146,-2.62+s*.076,.025,.055,.126,linen)
  disk(.372,2.045,-2.62+s*.107,.042,.043,navy)
 }
 box(8.7,.48,0,1.26,.74,4.54,blue)
 box(9.23,1.04,0,.43,1.28,4.55,aqua)
 for(const side of [-1,1]){
  box(8.7,.9,2.15*side,1.31,.56,.35,aqua)
  box(8.87,1.23,side*1.2,.27,.72,.72,side<0?ochre:red).rotation.x=.25
 }
 box(7.34,.31,0,.81,.6,1.9,wood)
 box(7.34,.61,0,1,.105,2.2,linen)
 toyBus(7.34,.67,.28,ochre)
 // Bunting above the sofa faces the returning passenger.
 const pennant=new T.ConeGeometry(1,1,4)
 for(let j=-4;j<=4;j++){
  const y=2.76+j*j*.022
  box(9.61,y,j*.63,.035,.04,.65,wood).rotation.x=-j*.07
  box(9.59,y-.29,j*.63,.046,.58,.27,[aqua,red,ochre][(j+4)%3],pennant).rotation.z=Math.PI
 }

 // The gable and the porch are visible above the shelter on the return trip.
 const gable=new T.Shape()
 gable.moveTo(-4.78,3.74);gable.lineTo(0,6.07);gable.lineTo(4.78,3.74)
 const attic=new T.ExtrudeGeometry(gable,{depth:9.61,bevelEnabled:false})
 box(.02,0,0,1,1,1,plaster,attic).rotation.y=Math.PI/2
 for(const side of [-1,1]){
  box(4.8,4.94,side*2.43,10,.24,5.44,red).rotation.x=.46*side
  box(4.8,3.72,side*4.87,10,.21,.22,walnut)
  box(-.24,4.94,side*2.43,.14,.2,5.46,linen).rotation.x=.46*side
  box(-.66,3.31,side*1.08,1.78,.16,2.27,blue).rotation.x=.22*side
  box(-1.55,3.31,side*1.08,.1,.13,2.28,ochre).rotation.x=.22*side
  box(-.22,2.98,side*1.79,.15,.51,.15,blue)
  // Raised flower beds leave the threshold and path free.
  const width=side<0?.52:1.56
  box(-width/2,.035,side*3.17,width,.57,2.88,0xab5e40)
  box(-width/2,.34,side*3.17,width+.09,.136,3,linen)
  leaves(-width/2,.46,side*3.17,width/2,.45,1.48,0x358751)
  for(let j=0;j<8;j++)leaves(width*(-.7+.26*(j%2)),.8+.1*Math.sin(j),side*(2.15+j*.28),.14,.17,.14,[red,gold,0xffadc4][j%3])
  box(-.06,1.88,side*3.35,.1,1.59,1.76,blue)
  light(-.12,1.88,side*3.35,.05,1.4,1.52,0xffda80)
  box(-.17,1.88,side*3.35,.08,1.4,.09,linen)
  box(-.17,1.95,side*3.35,.08,.09,1.56,linen)
  box(-.22,1.1,side*3.35,.51,.15,1.91,linen)
  light(-.35,2.32,side*1.89,.31,.44,.28,0xffe799)
  for(const y of [2.08,2.56])box(-.35,y,side*1.89,.36,.069,.35,walnut)
 }
 box(4.8,6.15,0,10,.25,.31,walnut)
 disk(-.085,4.49,0,.593,.23,blue)
 disk(-.23,4.49,0,.487,.09,ochre)
 box(-.29,4.435,0,.05,.355,.46,red)
 box(-.319,4.352,0,.018,.19,.12,linen)
 for(const side of [-1,1])box(-.29,4.684,.145*side,.064,.09,.43,blue).rotation.x=side*.58
 box(-1.48,2.88,0,.19,.77,2.67,ochre)
 sign(home,'我的家',-1.59,2.88,0,2.55,.673,'#b63025','#fff3cb').rotation.y=-Math.PI/2
 for(let j=0;j<4;j++)box(-.38-j*.72,-.14-.021*j,0,.722,.28,3.14,linen)
 // Turn around the shelter rather than walking through the back of its bench.
 // The last stone meets the sidewalk just below its top surface (y = -.064).
 for(let j=0;j<5;j++)box(-1.38,-.174,-1.873-j*.602,1.39,.26,.592,j%2?0xd4b180:0xe5c69b)
 for(let j=0;j<4;j++)box(-2.326-j*.5,-.199,-3.95,.49,.26,1.25,j%2?0xd4b180:0xe5c69b)
 for(const [x,y,z,a] of [[-1.38,-.011,-.84,0],[-1.38,-.035,-2.64,0],[-2.3,-.06,-3.95,Math.PI/2]]){
  for(const s of [-1,1])box(x+s*.13*Math.cos(a),y,z-s*.13*Math.sin(a),.343,.011,.083,blue).rotation.y=a-.626*s
 }
 joinParts(home)
 function update(openness){
  const travel=.755+1.59*T.MathUtils.clamp(openness,0,1)
  doors[0].position.set(.1,0,-travel)
  doors[1].position.set(.1,0,travel)
 }
 update(0)
 return {update}
}
