'use strict'
function createQuiz(){
 const dialog=$('quiz'),answers=$('answers'),next=$('quizContinue'),result=$('quizResult')
 let waiting=false,number=0,demo=null
 const claim=$('claimBus')
 function celebrate(car){
  dialog.classList.add('celebrate')
  $('quizType').textContent=(demo?'测试 · ':'')+'已连对 '+car.need+' 题'
  result.textContent='恭喜你，获得一辆新公交车！快去商城领取吧！'
  for(let i=0;i<32;i++){
   const bit=document.createElement('i')
   bit.style.cssText='left:'+Math.random()*98+'%;animation-delay:'+Math.random()*.85+'s;background:'+['#ff867d','#ffe072','#61f6cc','#8fdcff'][i%4]
   bit.onanimationend=()=>bit.remove()
   dialog.append(bit)
  }
  if(toggle.getAttribute('aria-checked')==='true'){
   player=new Audio('quiz-voice/quiz-reward.wav')
   player.play().catch(()=>{})
  }
  claim.hidden=false
  claim.onclick=()=>{
   silence()
   if(embedded)parent.postMessage({type:'rewardShop',id:car.id,test:!!demo},'*')
   else location.replace('index.html?reward='+car.id+(demo?'&demo':''))
  }
 }
 const replay=$('quizReplay'),toggle=$('quizVoice'),promptEl=$('quizPrompt')
 const setting='yunwan.quiz.voice'
 toggle.setAttribute('aria-checked',String(localStorage.getItem(setting)!=='off'))
 toggle.onclick=()=>{
  const enabled=toggle.getAttribute('aria-checked')!=='true'
  toggle.setAttribute('aria-checked',String(enabled))
  localStorage.setItem(setting,enabled?'on':'off')
 }
 let player,highlight,delay
 function silence(){
  clearTimeout(delay)
  highlight?.classList.remove('reading')
  if(player){
   player.onended=null
   player.pause()
   player=null
  }
 }
 function read(){
  silence()
  replay.textContent='🔊 再听一遍'
  const queue=[[promptEl,promptEl.textContent]]
  Array.from(answers.children).forEach((el,i)=>{
   queue.push([el,['第一个','第二个','第三个'][i]],[el,el.textContent])
  })
  const audio=player=new Audio()
  function play(){
   if(player!==audio)return
   highlight?.classList.remove('reading')
   if(!queue.length){silence();return}
   const [el,text]=queue.shift()
   highlight=el
   el.classList.add('reading')
   audio.src='quiz-voice/'+quizClips[text]
   audio.onended=()=>{delay=setTimeout(play,queue[0]?.[0]===el?60:320)}
   audio.play().catch(()=>{
    if(player!==audio)return
    silence()
    replay.textContent='🔊 点我听题'
   })
  }
  play()
 }
 replay.onclick=read
 window.addEventListener('pagehide',silence)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
 const words=[
 ['苹果','apple'],['香蕉','banana'],['牛奶','milk'],['水','water'],['猫','cat'],['狗','dog'],['老虎','tiger'],['小鸟','bird'],
 ['公交车','bus'],['火车','train'],['太阳','sun'],['月亮','moon'],['书','book'],['红色','red'],['蓝色','blue'],['星星','star']
 ]
 const riddles=[
 ['什么车没有轮子，却能跟着风转？','风车','火车','汽车'],
 ['什么门永远关不上？','球门','车门','房门'],
 ['什么东西越擦越湿？','毛巾','镜子','黑板'],
 ['什么东西有很多牙，却不会咬人？','梳子','小狗','狮子'],
 ['什么布不能拿来做衣服？','瀑布','棉布','花布'],
 ['什么东西有两只手，却不能拍掌，还能告诉你时间？','钟表','手套','机器人'],
 ['什么瓜不能吃，还能形容人有点笨？','傻瓜','西瓜','冬瓜'],
 ['什么牛没有角，背着房子慢慢走？','蜗牛','水牛','黄牛'],
 ['什么马不会跑，身上却有黑白条纹，还能让人过街？','斑马线','木马','海马'],
 ['什么水不能喝，画画写字却用得上？','墨水','泉水','白开水'],
 ['什么东西明明是你的，别人却比你更常叫它？','名字','帽子','书包'],
 ['什么鱼会飞上天空，却不能游泳？','鱼形风筝','金鱼','鲤鱼']
 ]
 const syllables=[['妈妈','ma','m','a'],['爸爸','ba','b','a'],['兔子','tu','t','u'],['花朵','hua','h','ua'],
  ['小狗','gou','g','ou'],['山坡','shan','sh','an'],['小猫','mao','m','ao'],['大树','shu','sh','u'],
  ['汽车','che','ch','e'],['白云','bai','b','ai'],['米饭','mi','m','i'],['火车','huo','h','uo']]
 const random=n=>Math.floor(Math.random()*n)
 function choices(answer,pool){
  const rest=[...new Set(pool)].filter(item=>item!==answer)
  return [answer,rest.splice(random(rest.length),1)[0],rest[random(rest.length)]]
 }
 function question(index){
  const round=Math.floor(index/4)
  if(index%4===0){
   const minus=random(2),a=1+random(10),b=minus?random(a+1):random(11-a)
   const value=minus?a-b:a+b,options=choices(value,Array.from({length:11},(_,i)=>i))
   return ['十以内加减法',a+(minus?' − ':' + ')+b+' = ？',...options.map(String)]
  }
  if(index%4===1){
   const [word,answer]=words[round%words.length]
   const options=choices(answer,words.map(w=>w[1]))
   return ['英语小课堂','“'+word+'”用英语怎么说？',...options]
  }
  if(index%4===2){
   const [,sound,initial,final]=syllables[round%syllables.length]
   // Flip the exercise on each pass so every syllable gets both questions.
   const vowel=(round+Math.floor(round/syllables.length))%2
   const options=choices(vowel?final:initial,syllables.map(s=>s[vowel?3:2]))
   return ['拼音乐园','“'+sound+'” 的'+(vowel?'韵母':'声母')+'是什么？',...options]
  }
  return ['脑筋急转弯',...riddles[round%riddles.length]]
 }
 function feedback(data){
  if(!waiting)return
  waiting=false
  if(!data){
   result.textContent='保存失败，本题不计分'
  }else{
   if(!demo)Object.assign(purse,data)
   const unlocked=Wallet.catalog.find(v=>v.need===data.streak&&data.unlocked)
   result.textContent=data.correct?'答对啦！已连对 '+data.streak+' 题':'正确答案是「'+data.answer+'」。下次从第 1 题重新开始！'
   if(unlocked)celebrate(unlocked)
  }
  next.hidden=false
  next.textContent=demo?'退出测试':'继续出发 ▶'
  ;(claim.hidden?next:claim).focus()
 }
 window.addEventListener('message',e=>{
  if(embedded&&e.source===parent&&e.data?.type==='quizResult'&&e.data.number===number)feedback(e.data.result)
 })
 function submit(choice,answer){
  if(waiting||!next.hidden)return
  silence();replay.hidden=true
  waiting=true
  for(const el of answers.children){
   el.disabled=true
   if(el.textContent===answer)el.classList.add('right')
   else if(el===choice)el.classList.add('wrong')
  }
  const correct=choice.textContent===answer
  if(demo)feedback({...Wallet.score(demo,correct),answer})
  else if(embedded)parent.postMessage({type:'answer',correct,answer,number},'*')
  else try{feedback({...Wallet.answer(correct),answer})}catch{feedback(null)}
 }
 function open(bus){
  if(bus)bus.asked=true
  number++
  claim.hidden=true;dialog.classList.remove('celebrate')
  dialog.querySelectorAll('i').forEach(el=>el.remove())
  const progress=demo||purse
  keys.clear();quietEngine();announcer.cancel()
  const [type,prompt,...options]=question(progress.quizCount||0),answer=options[0]
  for(let i=options.length-1;i>0;i--){
   const j=random(i+1)
   ;[options[i],options[j]]=[options[j],options[i]]
  }
  $('quizType').textContent=(demo?'测试 · ':'')+type+'　·　已连对 '+(progress.streak||0)+' 题'
  $('quizPrompt').textContent=prompt
  next.hidden=true;result.textContent=''
  answers.replaceChildren(...options.map(text=>{
   const button=document.createElement('button')
   button.textContent=text;button.onclick=()=>submit(button,answer)
   return button
  }))
  replay.hidden=false
  dialog.showModal();answers.firstElementChild.focus()
  if(toggle.getAttribute('aria-checked')==='true')read()
 }
 dialog.oncancel=e=>e.preventDefault()
 for(const button of document.querySelectorAll('[data-award]'))button.onclick=()=>{
  if(rescue.locked||rescue.testing)return showReward('请先完成救援')
  const streak=Number(button.dataset.award)-1
  demo={streak,bestStreak:streak,quizCount:0}
  settings.close();open(null)
 }
 next.onclick=()=>{silence();demo=null;dialog.close();keys.clear();$('go').focus()}
 return ()=>{
  const b=buses[current]
  if(mode&&!paused&&!explorer&&!rescue.locked&&!b.fault&&!b.asked&&onRing(b)&&b.hold>2&&b.boardingDuration-b.hold>=1.2&&!document.querySelector('dialog[open]'))open(b)
 }
}
