import {riddles,accept} from './okuden.js'
import {words} from './words.js'
import {volumes} from './volumes.js'
import {shuffle} from './trials.js'

const pages={books:'古典選',annals:'古代史',lex:'古語集',practice:'稽古',marks:'栞帳'}
const sections={
 books:['古典選','神代の叙事より、中世の随筆に至る。'],
 annals:['古代史','土に遺るもの、文字に伝はるもの。'],
 lex:['古語集','訓を尋ね、詞の奥にひそむ意を汲む。'],
 practice:['稽古','語釈・訓読・万葉の難訓に挑む。'],
 marks:['栞帳','繙きし巻と、拾ひし言の葉の記録。']
}
const all={books:volumes.filter(v=>v.kind==='古典'),annals:volumes.filter(v=>v.kind==='史論'),lex:words}
const byID=new Map([...volumes,...words].map(x=>[x.id,x]))
const state=Object.fromEntries(Object.keys(all).map(key=>[key,{filter:'すべて',q:''}]))
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const svg=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="${path}"/></svg>`
const bookmark=svg('M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z')
const magnify=svg('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6')
const $=q=>document.querySelector(q)
const normalize=s=>s.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s　]/g,'')
const variants={'夕星':['ゆふつつ'],'月人壮士':['つきひとをとこ'],'神祇':['じんぎ'],'木簡':['もくかん','もつかん'],'十六夜':['いざよい'],'女御':['にようご'],'受領':['ずりょう','ずりやう'],'文箱':['ふみばこ'],'居待月':['いまちづき'],'真十鏡':['まそかがみ'],'高天原':['たかまがはら','たかまはら'],'晦日':['みそか'],'愛し':['いとし','かなし'],'守る':['まぼる'],'候ふ':['さうらふ','さもらふ'],'寝待月':['ねまちづき'],'玉藻':['たまも'],'朔日':['さくじつ'],'更衣':['こうい'],'朝東風':['あさこち']}
export const matches=(x,a)=>[x.kana,...(variants[x.term]||[])].includes(normalize(a))
let app,record,save,notify,modal,dialog,seal,focusTop,page,session
function change(set,id){
 record[set]=record[set].includes(id)?record[set].filter(n=>n!==id):[...record[set],id]
 save()
}
function keyOf(item){return item.term?'words':'stars'}
function star(item,label=false){
 const on=record[keyOf(item)].includes(item.id),text=on?'栞を外す':'栞を挟む'
 return `<button class="pin" aria-label="${item.title||item.term}の${text}" aria-pressed="${on}" data-pin="${item.id}">${bookmark}${label?text:''}</button>`
}
function home(section){
 const [title,sub]=sections[section]
 return `<div class="intro reveal"><h1>${title}</h1><p>${sub}</p></div>`
}
function pane(){
 const name=location.hash.slice(1)
 const v=volumes.find(v=>v.id===name)
 page=v?(v.kind==='古典'?'books':'annals'):Object.hasOwn(pages,name)?name:'books'
 return v
}
function route(){
 if(!record.passed)return
 if(dialog.open)dialog.close()
 const v=pane()
 document.title=(v?.title||pages[page])+'　玄奥文庫'
 if(page!=='practice')session=null
 app.innerHTML=`<nav aria-label="書庫の目録">${Object.entries(pages).map(([id,t])=>`<a href="#${id}" ${page===id?'aria-current="page"':''}>${t}</a>`).join('')}</nav><div id="view"></div>`
 if(v)reader(v)
 else if(page==='marks')marks()
 else if(page==='practice')practice()
 else browse()
 focusTop()
}
function entry(v){
 return `<div class="row"><a href="#${v.id}"><span class="era">${v.era}</span><span class="titles"><strong>${v.title}</strong><small>${v.caption}</small></span>${record.read.includes(v.id)?'<span class="done">読了</span>':''}</a>${star(v)}</div>`
}
function word(x){
 return `<div class="row meaning"><button data-word="${x.id}"><span class="titles"><strong>${x.term}</strong><small>${x.kana}</small></span><span>${x.meaning}</span></button>${star(x)}</div>`
}
function filtered(){
 const {filter,q}=state[page]
 return all[page].filter(x=>(filter==='すべて'||filter===(x.era||x.group))&&normalize([x.title,x.caption,x.note,x.body,x.reading,x.era,x.group,x.meaning,x.term,x.kana].join(' ')).includes(normalize(q)))
}
function drawList(){
 const items=filtered()
 $('#total').textContent=items.length+(page==='lex'?'語':'篇')
 $('#rows').innerHTML=items.map(page==='lex'?word:entry).join('')||'<p class="empty">該当するものなし。<button class="link" data-clear>条件を解く</button></p>'
}
function browse(){
 const lex=page==='lex', s=state[page]
 const options=['すべて',...new Set(all[page].map(x=>x.era||x.group))]
 $('#view').innerHTML=home(page)+`<div class="catalogue reveal">
 <div class="findline"><label class="find">${magnify}<input type="search" value="${escape(s.q)}" id="query" placeholder="${lex?'見出し・訓・語釈':'篇名・本文・註釈'}を探す" aria-label="検索"></label><span id="total" role="status"></span></div>
 <div class="filters">${options.map(o=>`<button data-filter="${o}" aria-pressed="${s.filter===o}">${o}</button>`).join('')}</div>
 <div id="rows"></div>
 <details class="editor"><summary>凡例・典拠</summary><p>${lex?'本庫の語釈は読解のための抄記であり、すべての語義を尽くすものではない。訓には歴史的仮名遣ひを中心に、一部慣用の表記を交へた。枕詞のかかり方は代表例を示す。':'古典は抄出。読みやすさのために句読点・濁点・漢字仮名交じりの表記を整へた。各篇の訓釈・考問・史論は本庫の書き下ろし。史論冒頭の文語文は、鉤括弧内の引用を除き原史料の翻刻ではない。典拠は各篇の末に掲げる。'}</p>
 <p><a href="https://clrd.ninjal.ac.jp/chj/nara.html" target="_blank" rel="noopener">国立国語研究所　日本語歴史コーパス</a></p>
 <p><a href="https://kotobank.jp/word/おもな枕詞とかかり方-1614447" target="_blank" rel="noopener">おもな枕詞とかかり方</a></p></details></div>`
 drawList()
 $('#query').oninput=e=>{s.q=e.target.value;drawList()}
}
function reader(v){
 const list=filtered().includes(v)?filtered():all[page]
 const n=list.indexOf(v),prev=list[n-1],next=list[n+1],historical=v.kind==='史論'
 $('#view').innerHTML=`<article class="reveal">
 <div class="reader-tools"><a href="#${page}">${pages[page]}に戻る</a>
 <button id="writing" aria-pressed="${record.vertical}">縦書き</button>
 <button id="size" aria-pressed="${record.large}">大きな字</button>${star(v)}</div>
 <div class="intro"><p>${v.caption}</p><h1>${v.title}</h1></div>
 <div id="passage"><h2>${historical?'史抄　書下ろし':'本文　抄'}</h2><div class="original" tabindex="0">${v.body}</div>
 <details><summary>${historical?'史実と背景':'訓釈を開く'}</summary><p>${v.reading}</p></details>
 <h2>講読</h2><p>${v.note}</p>
 <div class="challenge"><h2>考問</h2><p>${v.ask}</p><details><summary>一解を読む</summary><p>${v.reply}</p></details></div>
 <h2>典拠・参照</h2>${v.refs.map(([t,url])=>`<a class="citation" href="${url}" target="_blank" rel="noopener">${t}</a>`).join('')}
 <div class="bookend"><button class="primary" id="read"></button>${star(v,true)}</div>
 <div class="next">${prev?`<a href="#${prev.id}"><small>前篇</small>${prev.title}</a>`:'<span></span>'}${next?`<a href="#${next.id}"><small>次篇</small>${next.title}</a>`:`<a href="#${page}">目録に戻る</a>`}</div></div></article>`
 const update=()=>{
   $('#passage').className=(record.large?'bigger ':'')+(record.vertical?'tategaki':'')
   $('#read').textContent=record.read.includes(v.id)?'読了を取り消す':'読了を記す'
   $('#writing').setAttribute('aria-pressed',record.vertical)
   $('#size').setAttribute('aria-pressed',record.large)
 }
 update()
 $('#read').onclick=()=>{change('read',v.id);update();notify(record.read.includes(v.id)?'読了を記しました。':'読了の印を外しました。')}
 $('#writing').onclick=()=>{record.vertical=!record.vertical;save();update()}
 $('#size').onclick=()=>{record.large=!record.large;save();update()}
}
function marks(){
 const novels=volumes.filter(v=>record.stars.includes(v.id)),terms=words.filter(x=>record.words.includes(x.id))
 $('#view').innerHTML=home('marks')+`<div class="catalogue"><div class="figures">
 <span>読了 <b>${record.read.length}／${volumes.length}</b></span>
 <span>拾遺 <b>${terms.length}語</b></span>
 <span>要復習 <b>${record.wrong.length}語</b></span></div>
 <h2>巻の栞</h2>${novels.map(entry).join('')||'<p class="empty">目録で栞を挟むと、ここに巻が並びます。</p>'}
 <h2>言の葉</h2>${terms.map(word).join('')||'<p class="empty">古語集から言葉を拾ひ、稽古に用ゐることができます。</p>'}
 <h2>読了の巻</h2>${volumes.filter(v=>record.read.includes(v.id)).map(entry).join('')||'<p class="empty">各篇の末にて、読了を記すことができます。</p>'}
 <div class="bookend"><button class="link" id="lock">再び関を閉ざす</button></div></div>`
 $('#lock').onclick=()=>{
   modal('関を閉ざす','<p class="lede">再び入庫するには五つの関を越えねばなりません。栞と読了の記録は残ります。</p><button id="agree" class="primary">試問に戻る</button>')
   $('#agree').onclick=()=>{dialog.close();seal()}
 }
}
function look(x){
 const related=volumes.filter(v=>[v.body,v.note,v.reading].some(p=>p.includes(x.term)))
 modal(x.term,`<p class="lede">${x.kana}　・　${x.group}</p><p>${x.meaning}</p><div class="mini">${star(x,true)}</div>${related.length?'<h3>関連する篇</h3>'+related.map(v=>`<a class="citation" href="#${v.id}">${v.title}</a>`).join(''):''}`)
}
let pool='全語',mode='語釈'
function practiceList(){
 const src=words.filter(x=>pool==='全語'||(pool==='栞の語'?record.words.includes(x.id):pool==='誤りの語'?record.wrong.includes(x.id):pool===x.group))
 return mode==='訓読'?src.filter(x=>/[一-龯々]/.test(x.term)):src
}
function practice(){
 const scopes=['全語','栞の語','誤りの語',...new Set(words.map(x=>x.group))]
 const opt=(v,k)=>`<button data-opt="${k}" aria-pressed="${(k==='pool'?pool:mode)===v}">${v}</button>`
 let len=practiceList().length
 $('#view').innerHTML=home('practice')+`<div class="catalogue training"><h2>試み方</h2><div class="filters">${['語釈','訓読','奥伝'].map(o=>opt(o,'mode')).join('')}</div>
 ${mode==='奥伝'?`<p>『万葉集』の漢字本文より、音訓の交錯と戯書を含む十問。選択肢なし。句の読みを歴史的仮名遣ひで記せ。万葉百科の訓を基準とする。</p><h2>最高記録　${record.best}／10</h2><div class="bookend"><button id="elite" class="primary">奥伝に挑む</button></div>`:`<p>${mode==='訓読'?'語釈を頼りに本庫の訓を仮名で記せ。歴史的仮名遣ひを主とし、仮名のみの見出しは除く。':'一語にふさはしき釈義を四つのうちより選べ。'}</p>
 <h2>出題の範囲</h2><div class="filters">${scopes.map(o=>opt(o,'pool')).join('')}</div>
 <p>${len?'候補 '+len+' 語より、重複なく '+Math.min(10,len)+' 問を出す。':'該当する語がありません。範囲または試み方を替へてください。'}</p>
 <div class="bookend"><button id="begin" class="primary" ${len?'':'disabled'}>稽古を始める</button></div>`}</div>`
 if(mode==="奥伝"){$("#elite").onclick=()=>expert(0,0);return}
 $('#begin').onclick=()=>begin(practiceList())
}
function begin(items){
 if(!items.length)return
 session={items:shuffle(items).slice(0,10),i:0,miss:[],judged:false}
 round()
}
function round(){
 const {items,i,miss}=session
 const x=items[i]
 if(!x){
  $('#view').innerHTML=`<div class="intro reveal"><p>稽古の記録</p><h1>${items.length-miss.length}／${items.length} 正解</h1></div><div class="catalogue">
  ${miss.length?'<h2>誤りし語</h2>'+miss.map(word).join(''):'<p class="empty">皆伝。すべての問いに正しく答へたり。</p>'}
  <div class="bookend">${miss.length?'<button class="primary" id="repeat">誤りし語を再び</button>':''}<button data-end class="link">稽古の目録へ</button></div></div>`
  if(miss.length)$('#repeat').onclick=()=>begin(miss)
  focusTop();return
 }
 session.judged=false
 const choices=shuffle([x,...shuffle(words.filter(o=>o.group===x.group&&o!==x)).slice(0,3)])
 $('#view').innerHTML=`<div class="training task reveal"><div class="over"><button class="link" data-end>稽古を終へる</button><span>${mode}　${i+1} ／ ${items.length}</span>${star(x)}</div>
 <h1>${x.term}</h1><div id="judge" aria-live="polite">${mode==='語釈'?'<div class="definitions">'+choices.map((o,j)=>`<button class="answer" data-n="${j}"><span>${'イロハニ'[j]}</span><strong>${o.meaning}</strong></button>`).join('')+'</div>':`<p>${x.meaning}</p><form><input id="kana" required aria-label="訓を仮名で記す" placeholder="仮名にて記せ" autocomplete="off" maxlength="45"><button class="primary">判ずる</button></form><button id="pass" class="link">答を見る</button>`}</div></div>`
 function judge(ok){
  if(session.judged)return
  session.judged=true
  if(!ok)miss.push(x)
  if(ok===record.wrong.includes(x.id))change('wrong',x.id)
  $('#judge').innerHTML=`<h2>${ok?'正解':'不正解'}　${x.kana}</h2><p>${x.meaning}</p><button id="advance" class="primary">${i+1===items.length?'結果を見る':'次の問へ'}</button>`
  $('#advance').onclick=()=>{session.i++;round()}
  $('#advance').focus()
 }
 if(mode==='語釈')app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>judge(choices[b.dataset.n]===x))
 else{
  $('form').onsubmit=e=>{e.preventDefault();judge(matches(x,$('#kana').value))}
  $('#pass').onclick=()=>judge(false)
 }
 focusTop()
 if(mode==='訓読')$('#kana').focus({preventScroll:true})
}
function action(e){
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.pin){
  const x=byID.get(d.pin)
  change(keyOf(x),x.id)
  const inDialog=dialog.open
  if(page==='marks')marks()
  document.querySelectorAll('[data-pin="'+x.id+'"]').forEach(a=>{
   const on=record[keyOf(x)].includes(x.id)
   const label=on?'栞を外す':'栞を挟む'
   if(a.textContent)a.innerHTML=bookmark+label
   a.setAttribute('aria-pressed',on)
   a.setAttribute('aria-label',(x.term||x.title)+'の'+label)
  })
  if(!inDialog)notify(record[keyOf(x)].includes(x.id)?'栞を挟みました。':'栞を外しました。')
 }
 if(d.word)look(byID.get(d.word))
 if(d.filter){
  state[page].filter=d.filter
  app.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b))
  drawList()
 }
 if('clear' in d){state[page]={q:'',filter:'すべて'};browse()}
 if(d.opt){
   if(d.opt==='mode')mode=b.textContent
   else pool=b.textContent
   practice()
 }
 if('end' in d){session=null;practice();focusTop()}
}
export function openLibrary(ctx){
 ;({app,record,save,notify,modal,dialog,seal,focusTop}=ctx)
 document.body.className='inside'
 window.onhashchange=route
 app.onclick=action
 $('#sheet').onclick=action
 route()
}

function expert(i,score){
 const r=riddles[i]
 if(!r){
   record.best=Math.max(score,record.best);save()
   $('#view').innerHTML=`<div class="intro reveal"><p>奥伝　万葉の難訓</p><h1>${score}／10 正解</h1></div><div class="catalogue training"><h2>${score===10?'奥義皆伝':'最高記録　'+record.best+'／10'}</h2><p>訓は一つに定まらぬことがある。諸本の文字の異同にも心を留めて読み比ぶべし。</p><a class="citation" href="https://www.kyoto-art.ac.jp/t-blog/?p=126660" target="_blank" rel="noopener">京都芸術大学　万葉集の戯書</a><div class="bookend"><button class="primary" id="again">再び挑む</button><button data-end class="link">稽古の目録へ</button></div></div>`
   $('#again').onclick=()=>expert(0,0)
   focusTop();return
 }
 const [n,term,clue,kana,why]=r
 $('#view').innerHTML=`<div class="training task reveal"><div class="over"><button class="link" data-end>稽古を終へる</button><span>奥伝　${i+1} ／ 10</span><span id="points">正解 ${score}</span></div>
 <h1>${term}</h1><div id="judge" aria-live="polite"><p>${clue}</p><form><input id="kana" required aria-label="古訓を仮名で記す" autocomplete="off" placeholder="仮名にて記せ" maxlength="45"><button class="primary">判ずる</button></form><button id="pass" class="link">答を見る</button></div></div>`
 const evaluate=ok=>{
  $('#points').textContent='正解 '+(score+Number(ok))
  $('#judge').innerHTML=`<h2>${ok?'正解':'不正解'}　${kana}</h2><p>${why}</p><a class="citation" href="https://manyo-hyakka.pref.nara.jp/db/detail?cls=db_manyo&pkey=${n}" target="_blank" rel="noopener">万葉百科　第${n}番歌</a><button id="advance" class="primary">${i===9?'結果を見る':'次の問へ'}</button>`
  $('#advance').onclick=()=>expert(i+1,score+Number(ok))
  $('#advance').focus()
 }
 $('form').onsubmit=e=>{e.preventDefault();evaluate(accept(r,$('#kana').value))}
 $('#pass').onclick=()=>evaluate(false)
 focusTop();$('#kana').focus({preventScroll:true})
}
