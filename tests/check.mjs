import {strict as assert} from 'node:assert'
import {existsSync,readFileSync} from 'node:fs'
import {volumes} from '../dist/volumes.js'
import {words} from '../dist/words.js'
import {trials,shuffle} from '../dist/trials.js'
import {riddles,accept} from '../dist/okuden.js'
import {matches} from '../dist/library.js'

assert.equal(trials.length,5)
for(const group of trials){
 assert.equal(group.length,5)
 for(const question of group){
  assert.equal(question.length,7)
  const options=question.slice(2,6)
  assert.equal(new Set(options).size,4)
  assert.deepEqual(shuffle(options).sort(),[...options].sort())
  assert.ok(question.every(s=>s.length>0))
 }
}
assert.equal(volumes.length,36)
assert.equal(words.length,144)
assert.equal(new Set([...words,...volumes].map(x=>x.id)).size,180)
for(const v of volumes){
 assert.ok(v.refs.length>0 && Object.values(v).every(Boolean))
 for(const [title,href] of v.refs){
  assert.ok(title)
  assert.equal(new URL(href).protocol,'https:')
 }
}
for(const x of words){
 assert.ok(x.kana&&x.meaning&&x.term&&x.group)
 assert.ok(matches(x,x.kana))
 assert.ok(!matches(x,''))
 assert.ok(words.filter(a=>a.group===x.group).length>=4)
}
assert.ok(matches(words[0],'シノノメ'))
assert.equal(riddles.length,10)
for (const r of riddles){
 assert.ok(accept(r,r[3]))
 assert.ok(!accept(r,''))
 const count=r[2].match(/([一二三四五六七八九])拍/)
 if(count)assert.equal(r[3].length,'〇一二三四五六七八九'.indexOf(count[1]))
}
const html=readFileSync('dist/index.html','utf8')
assert.match(html,/lang="ja"/)
for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(existsSync('dist/'+file),file)
assert.ok(!existsSync('dist/mobile-test.html'))
console.log('検証済み　入庫試問二十五問・古典十八篇・史論十八篇・古語百四十四語・奥伝十問')
