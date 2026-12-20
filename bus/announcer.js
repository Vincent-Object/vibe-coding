'use strict'

// The player hears one vehicle. Never queue a reminder behind an earlier stop.
function createAnnouncer(audioContext, introEnabled = () => true) {
 const synth = window.speechSynthesis
 const boarding = [
  '请先下后上', '上车请刷卡', '请有序上车',
  '请往车厢里走', '请扶好小朋友', '请排队上车', '请注意脚下'
 ]
 const alighting = [
  '下车的乘客，请提前做好准备。',
  '下车时，请带好随身物品。',
  '请等车停稳后，再下车。',
  '下车时，请注意来往车辆。',
  '带小朋友的乘客，下车请牵好孩子的手。'
 ]
 const riding = ['请坐稳扶好', '请勿倚靠车门', '请给有需要的乘客让座', '请拉好扶手']
 let vehicle, station, phase, message = '', until = 0
 let stopCount = 0
 let yielding=false
 let tones = []
 let tapBuffer,reader

 let riderAudio
 function cancel() {
  riderAudio?.pause()
  stopReader()
  synth?.cancel()
  for (const tone of tones) tone.stop()
  tones = []
  message = ''
  vehicle = null
 }
 function say(text, seconds, speed = 1.08) {
  message = text
  until = performance.now() + seconds * 1000
  if (!synth || !window.SpeechSynthesisUtterance) return
  synth.cancel()
  const line = new SpeechSynthesisUtterance(text)
  line.lang = 'zh-CN'
  line.rate = speed
  synth.speak(line)
 }
 function closingChime(ctx) {
  tones = [880, 660].map((frequency, i) => {
   const tone = ctx.createOscillator()
   const volume = ctx.createGain()
   const start = ctx.currentTime + i * .21
   tone.frequency.value = frequency
   volume.gain.setValueAtTime(0, start)
   volume.gain.linearRampToValueAtTime(.075, start + .012)
   volume.gain.exponentialRampToValueAtTime(.0001, start + .32)
   tone.connect(volume).connect(ctx.destination)
   tone.start(start)
   tone.stop(start + .34)
   return tone
  })
 }
 function update(bus, target, distance, rate) {
  const ctx = audioContext()
  if (!ctx || ctx.state !== 'running') return ''
  const changed = vehicle !== bus
  if (changed) {
   cancel()
   vehicle = bus
   station = null
   phase = ''
  }
  const fast = rate > 1
  const route = String(bus.route).replace(/路$/, '').replace(/\d/g, d => '零一二三四五六七八九'[d])
  if (bus.phase==='parked'||bus.phase==='parking'||bus.phase==='inbound'||bus.phase==='outbound') {
   phase=''
   return ''
  }
  const crossing=pedestrianAhead(bus)
  if(crossing&&!yielding&&!fast){
   say('前方有行人过马路，请礼让行人。',3)
  }
  yielding=!!crossing
  if (bus.hold > 0) {
   if (phase !== 'boarding' && phase !== 'closing') {
    phase = 'boarding'
    station = bus.last
    const intro = introEnabled() ? '我是司机邱胡杨。' : ''
    if(station.terminal){
     say(intro + '终点站，'+station.name+'到了。请全体乘客下车，感谢您的乘坐！',7,1.15)
    }else if(station.origin){
     say(intro + '欢迎乘坐'+route+'路，本站是'+station.name+'，请有序上车。',5,1.18)
    }else{
    const reminder = station.lookout&&!bus.rider?'可点击停车观景，欣赏青山湖全景':boarding[stopCount++ % boarding.length]
    if (bus.hold > 1.4) {
     const short = fast || bus.hold < 2.9
     const arrival = intro + station.name + '到了'
     say(arrival + (short ? '。' : '，' + reminder + '。'), bus.hold / rate, fast ? 1.3 : 1.14)
    }
   }
   }
   if (phase === 'boarding' && bus.hold <= 1.15) {
    phase = 'closing'
    closingChime(ctx)
    // On slower voices the chime alone leaves time to finish the station name.
    if (!fast && bus.hold > .9 && !synth?.speaking && !synth?.pending) say('请注意关门。', 1.2, 1.16)
   }
  } else {
   if (phase === 'closing' || phase === 'boarding') {
    phase = 'leaving'
    message = ''
   }
   if (station !== target) {
    station = target
    if (phase !== 'leaving') phase = ''
   }
   if (crossing) return performance.now() < until ? message : ''
   const guide=!changed&&!fast&&distance>45&&bus.v>1&&!synth?.speaking&&!synth?.pending&&tourGuide(bus)
   if(guide){
    say(guide,5)
    phase='riding'
   } else if (changed && distance > 36 && !fast) {
    say('欢迎乘坐云湾公交' + route + '路。下一站，' + target.name + '。', 4)
    phase = 'riding'
   } else if (phase === 'leaving' && bus.v > 1.8 && distance > 36 && !fast && !synth?.speaking && !synth?.pending) {
    phase = 'riding'
    say('车辆起步，' + riding[(stopCount + riding.length - 1) % riding.length] + '。下一站，' + target.name + '。', 4)
   } else if (phase !== 'approach' && distance <= 29 && distance > 6 && bus.v > .5 && !fast) {
    phase = 'approach'
    if (!synth?.speaking && !synth?.pending) say(alighting[(stopCount + alighting.length - 1) % alighting.length], 3.5)
   }
  }
  return performance.now() < until ? message : ''
 }
 function stopReader(){
  if(!reader)return
  reader.onended=null
  reader.stop()
  reader=null
 }
 function readerSound(ctx){
  // Plastic card impact, casing resonance and a short piezo confirmation beep.
  const hz=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(.24*hz),hz)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++){
   const t=i/hz,w=2*Math.PI*t
   samples[i]=(.24*Math.sin(640*w)+.13*Math.sin(1150*w))*Math.exp(-112*t)
     +.26*(Math.random()-.5)*Math.exp(-250*t)
   const u=t-.048
   if(u<0)continue
   const phase=2*Math.PI*2120*u
   const envelope=Math.min(1,u/.003)*Math.exp(-Math.max(0,u-.128)*100)
   samples[i]+=.115*envelope*(Math.sin(phase)+.16*Math.sin(phase*2)+.08*Math.sin(phase*3))
  }
  return buffer
 }
 function payment(amount,card,fast){
  const ctx=audioContext()
  if(!ctx||ctx.state!=='running')return
  stopReader()
  tapBuffer??=readerSound(ctx)
  reader=ctx.createBufferSource()
  reader.buffer=tapBuffer
  reader.connect(ctx.destination)
  // Wait for the reader to finish. Keep the existing station announcement.
  reader.onended=()=>{
   reader=null
   if(ctx.state!=='running'||!synth||!window.SpeechSynthesisUtterance)return
   const line=new SpeechSynthesisUtterance(card+'，到账'+amount+'元。')
   line.lang='zh-CN'
   line.rate=fast?2:1.24
   synth.speak(line)
  }
  reader.start()
 }
 function passenger(text){
  if(audioContext()?.state!=='running')return
  if(typeof tvClips!=='undefined'){say(text,1.8,1);return}
  synth?.cancel()
  riderAudio?.pause()
  riderAudio=new Audio(text==='谢谢师傅！'?'thanks.wav':'wait.wav')
  riderAudio.play().catch(()=>say(text,1.8,1))
 }
 return {update, cancel, payment, passenger}
}
