const tvSoundKey='yunwan.tv.sound';
let soundWanted=localStorage.getItem(tvSoundKey)==='true';
const soundButton=$('sound');
function showSoundChoice(){
 soundButton.setAttribute('aria-checked',String(soundWanted));
}
async function restoreSound(){
 if(!soundWanted)return;
 if(!ctx){
  ctx=new AudioContext();
  osc=ctx.createOscillator();gain=ctx.createGain();
  gain.gain.value=.025;osc.connect(gain);gain.connect(ctx.destination);osc.start();
 }
 if(ctx.state!=='running')await ctx.resume();
}
soundButton.onclick=async()=>{
 soundWanted=!soundWanted;
 localStorage.setItem(tvSoundKey,String(soundWanted));
 showSoundChoice();
 if(soundWanted)await restoreSound();
 else if(ctx){announcer.cancel();await ctx.suspend()}
};
showSoundChoice();
window.addEventListener('load',()=>{restoreSound().catch(()=>{})});
function unlockSavedSound(){
 if(soundWanted&&ctx?.state!=='running')restoreSound().catch(()=>{});
}
window.addEventListener('keydown',unlockSavedSound,true);
window.addEventListener('pointerdown',unlockSavedSound,true);
const weatherPicker=$('weather');
const savedWeather=Number(localStorage.getItem('yunwan.tv.weather'));
if(Number.isInteger(savedWeather)&&savedWeather>=0&&savedWeather<weatherPicker.length){
 weatherPicker.selectedIndex=savedWeather;forecast(savedWeather);
}
weatherPicker.addEventListener('change',()=>localStorage.setItem('yunwan.tv.weather',String(weatherPicker.selectedIndex)));
