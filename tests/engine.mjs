import {readFileSync} from 'node:fs'
import {runInThisContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'

for(const file of ['bots','duel','duel-log','analysis'])
  runInThisContext(readFileSync(new URL('../game/'+file+'.js',import.meta.url),'utf8'))

test('invalid bids, exhausted capacity, ties and passes',()=>{
  const order={size:2,cost:6,ceiling:12}
  for(const bad of [null,0,6,7.1,13,'8',Infinity]){
    assert.equal(settle(order,[bad,12],[2,2],0),1)
    assert.equal(settle(order,[bad,null],[2,2],0),null)
  }
  assert.equal(settle(order,[7,7],[1,2],0),1)
  assert.equal(settle(order,[12,7],[2,1],1),0)
  for(let p=0;p<2;p++)assert.equal(settle(order,[8,8],[2,2],p),p)
})
test('independent accounting for all pairs on 100 seeds, both seats',()=>{
  for(let n=0;n<100;n++)for(const game of roundRobin('check'+n).games){
    assert.equal(game.frames.length,60)
    assert.deepEqual(game,sealedBidDuel(game.seed,...game.players))
    const reverse=sealedBidDuel(game.seed,...game.players.toReversed())
    assert.deepEqual(reverse.score.toReversed(),game.score)
    const score=[0,0]
    let cap
    game.frames.forEach((f,t)=>{
      if(t%30===0)cap=[24,24]
      const first=game.frames[t%30]
      assert.equal(f.size,first.size)
      assert.equal(f.ceiling,first.ceiling)
      assert.ok(f.size>=1&&f.size<=5&&f.ceiling>=8&&f.ceiling<=28)
      assert.equal(f.cost,3*f.size)
      assert.deepEqual(f.before,cap)
      const order=t<30?[0,1]:[1,0]
      const w=order.filter(i=>Number.isInteger(f.bids[i])&&f.bids[i]>f.cost&&
        f.bids[i]<=f.ceiling&&cap[i]>=f.size).sort((i,j)=>f.bids[i]-f.bids[j])[0]??null
      assert.equal(f.winner,w)
      if(w!==null){cap[w]-=f.size;score[w]+=f.bids[w]-f.cost}
      assert.deepEqual(f.score,score)
      assert.deepEqual(f.capacity,cap)
    })
    assert.deepEqual(game.score,score)
    assert.equal(game.winner,score[0]===score[1]?null:score.indexOf(Math.max(...score)))
  }
})
test('mirror matches draw, scores reflect swapped ties',()=>{
  for(const id of Object.keys(bots)){
    const g=sealedBidDuel('a',id,id)
    assert.equal(g.winner,null)
    assert.ok(g.score[0]>0)
  }
})
test('logs round trip and reject modified decisions or inputs',()=>{
  const g=sealedBidDuel('4217','bolt','nova')
  assert.deepEqual(g.score,[123,59])
  assert.deepEqual(importDuelJSON(exportDuelJSON(g)),g)
  assert.throws(()=>sealedBidDuel('"<','nova','bolt'))
  assert.throws(()=>sealedBidDuel('1','__proto__','bolt'))
  g.frames[1].gain++
  assert.throws(()=>importDuelJSON(exportDuelJSON(g)))
})
test('league accounting and version changes sum to the net score difference',()=>{
  const {table,games}=roundRobin('sample')
  assert.equal(games.length,15)
  assert.equal(table.reduce((a,r)=>a+r.w+r.d/2,0),games.length)
  for(const row of table){
    assert.equal(row.w+row.d+row.l,5)
    assert.equal(row.w*3+row.d,row.pts)
  }
  const {sums,changes,rows,rivals}=compareVersions({version:'X',rate:24,floor:0},
    {version:'Y',rate:63,floor:2},['abc','xyz'])
  assert.equal(rows.length,6)
  assert.equal(new Set(rivals).size,3)
  const earned=f=>f.winner===0?f.gain:0
  assert.equal(changes.reduce((s,{f,g})=>s+earned(g)-earned(f),0),sums[1]-sums[0])
  assert.deepEqual(compareVersions('bolt','bolt',['123']).changes,[])
})
