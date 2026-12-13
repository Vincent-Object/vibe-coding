'use strict'

// The player hears one vehicle. Never queue a reminder behind an earlier stop.
function createAnnouncer(audioContext) {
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
 let tones = []

 function cancel() {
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
  if (bus.hold > 0) {
   if (phase !== 'boarding' && phase !== 'closing') {
    phase = 'boarding'
    station = bus.last
    const reminder = boarding[stopCount++ % boarding.length]
    if (bus.hold > 1.4) {
     const short = fast || bus.hold < 2.9
     say(station.name + '到了' + (short ? '。' : '，' + reminder + '。'), bus.hold / rate, 1.14)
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
    if (synth?.speaking || synth?.pending) synth.cancel()
   }
   if (station !== target) {
    station = target
    if (phase !== 'leaving') phase = ''
   }
   if (changed && distance > 36 && !fast) {
    const route = String(bus.route).replace(/路$/, '').replace(/\d/g, d => '零一二三四五六七八九'[d])
    say('欢迎乘坐云湾公交' + route + '路。下一站，' + target.name + '。', 4)
    phase = 'riding'
   } else if (phase === 'leaving' && bus.v > 1.8 && distance > 36 && !fast) {
    phase = 'riding'
    say('车辆起步，' + riding[(stopCount - 1) % riding.length] + '。下一站，' + target.name + '。', 4)
   } else if (phase !== 'approach' && distance <= 29 && distance > 6 && bus.v > .5 && !fast) {
    phase = 'approach'
    if (!synth?.speaking && !synth?.pending) say(alighting[(stopCount + alighting.length - 1) % alighting.length], 3.5)
   }
  }
  return performance.now() < until ? message : ''
 }
 return {update, cancel}
}
