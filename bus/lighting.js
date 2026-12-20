'use strict'
// Project a reflected view onto horizontal surfaces. Ripples are evaluated in world
// space so that the grain stays anchored to the pavement as the bus moves.
function createWaterPass(renderer, scene, camera, surfaces) {
 const mirror = new T.PerspectiveCamera()
 const target = new T.WebGLRenderTarget(640,360)
 const matrix = {value:new T.Matrix4()}
 const clock = {value:0}, wet = {value:0}, reflectOn = {value:0}
 const clip = [new T.Plane(new T.Vector3(0,1,0),-.06)]
 const noise = document.createElement('canvas')
 noise.width=noise.height=512
 const ctx=noise.getContext('2d')
 const pixels=ctx.createImageData(512,512)
 for(let i=0;i<pixels.data.length;i+=4){
  pixels.data[i]=Math.random()*255
  pixels.data[i+1]=Math.random()*255
  pixels.data[i+2]=Math.random()*255
  pixels.data[i+3]=255
 }
 ctx.putImageData(pixels,0,0)
 const grain=new T.CanvasTexture(noise)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 surfaces.forEach((mat,kind)=>{
  mat.customProgramCacheKey=()=>'riverSurface'+kind
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{
    reflected:{value:target.texture}, grain:{value:grain}, clock, wet, reflectOn, mirrorMatrix:matrix
   })
   shader.vertexShader='varying vec3 street;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #ifdef USE_INSTANCING
     street=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #else
     street=(modelMatrix*vec4(transformed,1.)).xyz;
    #endif
    #include <project_vertex>`)
   shader.fragmentShader=`
    varying vec3 street;
    uniform float clock,wet,reflectOn;
    uniform mat4 mirrorMatrix;
    uniform sampler2D reflected,grain;
    `+shader.fragmentShader
   const pos=shader.fragmentShader.indexOf('#include <tonemapping_fragment>')
   if(pos<0)throw new Error('Missing material hook')
   shader.fragmentShader=shader.fragmentShader.slice(0,pos)+`
    vec2 uv0=street.xz;
    vec3 grit=texture2D(grain,uv0*.107).rgb-.5;
    float wave=texture2D(grain,uv0*vec2(.007,.075)+vec2(.01,.035)*clock).r-.5;
    float puddle=texture2D(grain,uv0*.00085).g;
    vec4 project=mirrorMatrix*vec4(street,1.);
    vec2 coord=project.xy/project.w*.5+.5;
    bool river=${kind===1?'true':'false'};
    bool paving=${kind===2?'true':'false'};
    float amount=reflectOn*(river?mix(.39,.62,smoothstep(-170.,-135.,uv0.y)):wet*(paving?.31:.37+.34*puddle));
    coord+=river?vec2(grit.r*.01,wave*.09+grit.g*.02):vec2(grit.x*.006,grit.y*.077+(puddle-.5)*.019);
    vec3 reflection=texture2D(reflected,coord).rgb;
    vec3 base=gl_FragColor.rgb;
    if(paving){
     vec2 tile=abs(fract(uv0*vec2(1.2,1.7))-.5);
     base*=1.-.32*smoothstep(.464,.5,max(tile.x,tile.y));
    }
    base*=1.+grit.r*.34;
    if(river){
      vec2 rippleUV=uv0*vec2(.004,.035)+vec2(clock*.002,clock*.004);
      float glint=texture2D(grain,rippleUV,-1.7).b;
      base+=vec3(.47,.68,.74)*smoothstep(.82,.99,glint);
      float shore=exp(-abs(abs(uv0.x+30.)-21.)*.48)*smoothstep(-150.,-136.,uv0.y);
      base*=.87+wave*.28+shore*.51;
      base+=vec3(.08,.13,.14)*smoothstep(.29,.48,wave);
    }
    vec3 lit=mix(base,reflection,amount)+pow(reflection,vec3(3.))*amount*.75;
    gl_FragColor.rgb=lit;
   `+shader.fragmentShader.slice(pos)
  }
 })
 const direction=new T.Vector3()
 return function renderReflection(time, enabled, rainy, excluded){
  wet.value=rainy?1:0
  reflectOn.value=enabled?1:0
  clock.value=time
  if(!enabled)return
  const w=Math.min(960,Math.ceil(innerWidth*.78))
  target.setSize(w,Math.ceil(w/camera.aspect))
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.position.copy(camera.position)
  mirror.position.y*=-1
  camera.getWorldDirection(direction)
  direction.y*=-1
  mirror.up.set(0,-1,0)
  mirror.lookAt(direction.add(mirror.position))
  mirror.updateMatrixWorld()
  matrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  const hidden=excluded.filter(o=>o.visible)
  hidden.forEach(o=>o.visible=false)
  renderer.shadowMap.autoUpdate=false
  renderer.clippingPlanes=clip
  renderer.setRenderTarget(target)
  renderer.render(scene,mirror)
  renderer.setRenderTarget(null)
  renderer.clippingPlanes=[]
  renderer.shadowMap.autoUpdate=false
  hidden.forEach(o=>o.visible=true)
 }
}

// Keep full-resolution colour and depth. Estimate ambient occlusion and diffuse
// highlights at half resolution, then combine without blurring vehicle markings.
function cityLens(renderer,scene,camera){
 function drawWorld(interior){
  renderer.render(scene,camera)
  if(interior){
   renderer.autoClear=false
   renderer.render(interior,camera)
   renderer.autoClear=true
  }
 }
 const direct=(night,map,interior)=>drawWorld(interior)
 if(!renderer.capabilities.isWebGL2)return direct
 const frame=new T.WebGLRenderTarget(1,1)
 frame.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const soft=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const screen=new T.Scene()
 const uniforms={
  nearZ:{value:camera.near},farZ:{value:camera.far},photo:{value:frame.texture},depthMap:{value:frame.depthTexture},
  haze:{value:null},px:{value:new T.Vector2()},night:{value:0},city:{value:0}
 }
 function pass(fragment){
  return new T.ShaderMaterial({
   uniforms, depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    varying vec2 st;
    uniform vec2 px;
    uniform sampler2D photo,depthMap,haze;
    uniform float night,city,nearZ,farZ;
    float distAt(vec2 p){
      float z=texture2D(depthMap,p).r;
      return nearZ/(1.-(1.-nearZ/farZ)*z);
    }
    `+fragment
  })
 }
 const gather=pass(`
 void main(){
   float z=distAt(st);
   float r=clamp((city*3.+1.1)/z,px.y*3.,.046);
   float occ=0.;
   vec3 bright=vec3(0.);
   vec2 ray=vec2(1.,0.);
   for(int i=0;i<8;i++){
     ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
     float t=(float(i)+.5)/8.;
     vec2 dir=ray*vec2(px.x/px.y,1.);
     float reach=r*t;
     float delta=z-distAt(st+dir*reach);
     float opposite=z-distAt(st-dir*reach);
     float curvature=max(0.,delta+min(0.,opposite));
     float h=max(.02,z*reach);
     occ+=smoothstep(.16,1.,curvature/h)*(1.-smoothstep(1.,5.,delta/h));
     vec3 c=texture2D(photo,st+dir*t*.022).rgb;
     bright+=c*smoothstep(.61,.96,max(c.r,max(c.g,c.b)));
   }
   gl_FragColor=vec4(bright/8.,occ/8.*(1.-smoothstep(125.,245.,z)));
 }`)
 const combine=pass(`
 void main(){
   vec3 c=texture2D(photo,st).rgb;
   vec3 n=texture2D(photo,st+px*vec2(0.,1.)).rgb;
   vec3 s=texture2D(photo,st-px*vec2(0.,1.)).rgb;
   vec3 e=texture2D(photo,st+px*vec2(1.,0.)).rgb;
   vec3 w=texture2D(photo,st-px*vec2(1.,0.)).rgb;
   vec3 avg=(n+s+e+w)*.25;
   c=mix(c,avg,smoothstep(.1,.45,length(c-avg))*.43);
   vec4 b=texture2D(haze,st)*.36;
   for(int i=0;i<4;i++){
     vec2 signXY=vec2(mod(float(i),2.),floor(float(i)*.5))*2.-1.;
     b+=texture2D(haze,st+px*signXY*2.1)*.16;
   }
   c*=1.-min(.32,b.a*.91);
   c+=b.rgb*(.13+.51*night)*(1.-c);
   float edge=dot(st-.5,st-.5);
   c*=1.06-.28*edge;
   c+=vec3(.015,.023,.042)*(1.-c)*night;
   gl_FragColor=vec4(c,1.);
 }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),gather)
 quad.frustumCulled=false
 screen.add(quad)
 return (night,map,interior)=>{
  const {width:w,height:h}=renderer.domElement
  frame.setSize(w,h)
  soft.setSize(Math.ceil(w/2),Math.ceil(h/2))
  uniforms.nearZ.value=camera.near
  uniforms.farZ.value=camera.far
  uniforms.px.value.set(1/w,1/h)
  uniforms.night.value=+night
  uniforms.city.value=+map
  renderer.setRenderTarget(frame)
  drawWorld(interior)
  quad.material=gather
  uniforms.haze.value=null
  renderer.setRenderTarget(soft)
  renderer.render(screen,quadCamera)
  quad.material=combine
  uniforms.haze.value=soft.texture
  renderer.setRenderTarget(null)
  renderer.render(screen,quadCamera)
 }
}
