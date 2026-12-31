import {themes,trials,choose,shuffle} from './trials.js'
const $=s=>document.querySelector(s)
const app=$('#app'), sound=$('#sound'), audio=$('audio'), dialog=$('dialog')
const abc='イロハニ', order='一二三四五'
let persistent=true
function read() {
  try {return JSON.parse(localStorage.getItem('genou-book-v1')) || {}}
  catch {persistent=false; return {}}
}
const record={passed:false,attempts:0,wrong:[],best:0,read:[],stars:[],words:[],large:false,vertical:false,...read()}
function save(){
  try{localStorage.setItem('genou-book-v1',JSON.stringify(record))}
  catch{persistent=false;notify('この端末では、記録はこの頁を閉ぢるまでなり。')}
}
let timer
function notify(message){
  $('#notice').textContent=message
  clearTimeout(timer)
  timer=setTimeout(()=>$('#notice').textContent='',3300)
}
function modal(title,html){
  $('#sheet').innerHTML=`<button class="close" aria-label="閉ぢる">×</button><h2 id="heading">${title}</h2>${html}`
  $('.close').onclick=()=>dialog.close()
  dialog.showModal()
  dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
const icon=(d)=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`
function soundIcon(){
  const on=!audio.paused
  sound.innerHTML=icon('M3 9h4l5-4v14l-5-4H3Z '+(on?'M15.5 8a6 6 0 0 1 0 8 M18.5 5a10 10 0 0 1 0 14':'M16 10l5 5m0-5-5 5'))+'<span>音景</span>'
  sound.setAttribute('aria-pressed',String(on))
  sound.setAttribute('aria-label',on?'音景を止める':'音景を流す')
}
soundIcon()
audio.volume=.55
audio.onplay=audio.onpause=soundIcon
sound.onclick=async()=>{
  if(!audio.paused)return audio.pause()
  try{await audio.play()}catch{notify('音景を再生できませんでした。'); soundIcon()}
}
$('#help').onclick=()=>{
  modal('文庫の手引き',`<p class="lede">書を繙かむとする者、まづ五つの関を越ゆべし。</p>
  <h3>入庫試問</h3><p>古訓・語義・文法・史料・歌意、各一問。四つの答より一つを選べば、直ちに判を下す。五問続けて正しく答へなば、扉は開かむ。一問をも誤らば、註を読みて初めより挑むべし。時の限りなし。</p>
  <h3>操作のしるべ</h3><p>答を押すか、一より四までの数字の鍵を用ゐよ。音景を押せば「月下の五関」が流れ、再び押せば止む。</p>
  ${record.passed?'<h3>書庫にて</h3><p>各篇の末にて読了を記し、栞を挟むべし。語彙の「稽古」には、蒐めし語のみを用ゐることも叶ふ。再び関を閉ざすには「栞帳」へ。</p>':''}
  <h3>記録の所在</h3><p>${persistent?'通行の証と閲覧の記録は、この端末のブラウザーにのみ残る。':'この端末では頁を閉ぢれば記録は失はれる。'}</p>`)
}
$('#fireflies').innerHTML=Array.from({length:28},(_,i)=>`<i style="left:${Math.random()*99}%;top:${15+Math.random()*83}%;animation-delay:-${Math.random()*18}s;animation-duration:${7+Math.random()*12}s"></i>`).join('')
let stage=0,round=[],locked=false,current,library
function start(first=false){
  round=trials.map((p,i)=>first&&!i?p[0]:choose(p.filter(x=>x!==round[i])))
  stage=0
  displayTrial()
}
function focusTop(){window.scrollTo(0,0);app.focus({preventScroll:true})}
function displayTrial(){
  document.body.className='gate'
  document.title='玄奥文庫　入庫試問'
  locked=false
  current=round[stage]
  const [word,question]=current
  const choices=shuffle(current.slice(2,6))
  app.innerHTML=`<section class="exam reveal" aria-labelledby="word">
    <div class="step"><i></i>第${order[stage]}関<i></i></div>
    <h1 class="word ${word.length>3?'long':''}" id="word"><span>${word}</span><b class="seal">${themes[stage]}</b></h1>
    <p class="prompt">${question}</p>
    <div class="answers">${choices.map((x,i)=>`<button class="answer" data-choice="${i}"><span>${abc[i]}</span><strong>${x}</strong></button>`).join('')}</div>
    <div class="progress" role="img" aria-label="全五問のうち第${order[stage]}問">${themes.map((_,i)=>`<i class="${i===stage?'active':i<stage?'past':''}"></i>`).join('')}</div>
  </section>
  <div class="sill">${icon('M6 10h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3')}五関を越えし者にのみ、書庫は開かる。</div>`
  app.querySelectorAll('.answer').forEach((b,i)=>b.onclick=()=>answer(choices[i]))
  focusTop()
}
function answer(value){
  if(locked||record.passed)return
  locked=true
  const ok=value===current[2], last=stage===4
  if(stage===0)record.attempts++
  if(last&&ok)record.passed=true
  save()
  app.innerHTML=`<section class="exam reveal verdict">
    <div class="step"><i></i>第${order[stage]}関　${themes[stage]}<i></i></div>
    <h1 class="${ok?'':'wrong'}">${ok?(last?'五関突破':'正解'):'不正解'}</h1>
    <h2>${current[0]}　<span>${current[2]}</span></h2>
    <p>${current[6]}</p>
    <button class="primary" id="continue">${ok?(last?'書庫を開く':'次の関へ'):'初めより挑む'}</button>
  </section>`
  $('#continue').onclick=()=>{
    if(!ok)start()
    else if(!last){stage++;displayTrial()}
    else enter()
  }
  focusTop()
}
document.addEventListener('keydown',e=>{
  if(dialog.open||!document.body.classList.contains('gate')||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
  if(/^[1-4]$/.test(e.key)&&!locked)app.querySelectorAll('.answer')[Number(e.key)-1]?.click()
  if(e.key==='Enter'&&locked&&document.activeElement===app)$('#continue')?.click()
})
function seal(){
  record.passed=false;save()
  history.replaceState(null,'',location.pathname+location.search)
  start()
}
async function enter(){
  try{
    if(!library)library=await import('./library.js')
    if(record.passed)library.openLibrary({app,record,save,notify,modal,dialog,seal,focusTop})
  }catch{app.innerHTML='<div class="exam"><p>書庫を読み込めませんでした。通行の証は保持されます。</p><button class="primary" id="retry">再び開く</button></div>';$('#retry').onclick=enter}
}
if(record.passed)enter()
else start(!record.attempts)
