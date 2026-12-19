// All names and announcements are served from APK assets on the local origin.
function createTvVoice(getContext) {
 const words=Object.keys(tvClips).sort((a,b)=>b.length-a.length);
 const cache=new Map();
 let generation=0, playing=null, queue=[], busy=false;
 function cancel(){
  generation++;queue=[];busy=false;
  if(playing){playing.onended=null;playing.stop();playing=null}
 }
 function tokens(text){
  const plain=text.replace(/[，。！、\s]/g,'');
  const result=[];
  for(let i=0;i<plain.length;){
   const word=words.find(w=>plain.startsWith(w,i));
   if(word){result.push(tvClips[word]);i+=word.length}
   else i++; // A user-defined nonnumeric route may contain an unrecorded character.
  }
  return result;
 }
 async function next(){
  const ctx=getContext();
  if(!ctx||ctx.state!=='running'||!queue.length){busy=false;return}
  const stamp=generation,clip=queue.shift();
  busy=true;
  try{
   if(!cache.has(clip.file)){
    cache.set(clip.file,fetch(clip.file).then(r=>r.arrayBuffer()).then(data=>new Promise((ok,no)=>ctx.decodeAudioData(data,ok,no))));
   }
   const buffer=await cache.get(clip.file);
   if(stamp!==generation)return;
   playing=ctx.createBufferSource();playing.buffer=buffer;playing.playbackRate.value=clip.rate;
   playing.connect(ctx.destination);
   playing.onended=()=>{playing=null;next()};
   playing.start();
  }catch(e){
   cache.delete(clip.file);
   if(stamp===generation){cancel();window.dispatchEvent(new ErrorEvent('error',{message:'离线播报播放失败 '+clip.file}))}
  }
 }
 return {cancel,get speaking(){return busy},get pending(){return !!queue.length},
  speak(line){
   queue.push(...tokens(line.text).map(file=>({file,rate:Math.max(.9,Math.min(1.6,line.rate||1))})));
   if(!busy)next()
  }
 };
}
