import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'

const tmp=mkdtempSync(join(tmpdir(),'arena-'))
const chrome=spawn(process.env.CHROME||'chromium',[
  '--headless',...(process.getuid?.()===0?['--no-sandbox']:[]),'--disable-dev-shm-usage','--disable-background-networking',
  '--disable-gpu','--no-first-run','--remote-debugging-pipe','--user-data-dir='+tmp,'about:blank'
],{stdio:['ignore','ignore','pipe','pipe','pipe']})
for (const stream of chrome.stdio.slice(3)) stream.on("error",e=>console.error(e.message))
const pending=new Map(),errors=[],requests=[]
let seq=0, sessionId, buffer='',stderr=''
chrome.stderr.on('data',b=>stderr+=b)
chrome.on('exit',()=>{if(pending.size)console.error(stderr.slice(-1200))})
chrome.stdio[4].setEncoding('utf8').on('data',chunk=>{
  const parts=(buffer+chunk).split('\0')
  buffer=parts.pop()
  for(const msg of parts) {
    const {id,result,error,method,params}=JSON.parse(msg)
    if(method==='Runtime.exceptionThrown'||method==='Log.entryAdded'&&params.entry.level==='error')errors.push(params)
    if(method==='Network.requestWillBeSent')requests.push(params.request.url)
    if(id){pending.get(id)(error,result);pending.delete(id)}
  }
})
function send(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++seq
    const timeout=setTimeout(()=>reject(Error(method+' timed out')),8000)
    pending.set(id,(e,r)=>{clearTimeout(timeout);if(e)reject(e);else resolve(r)})
    chrome.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0')
  })
}
async function js(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description)
  return r.result.value
}
const click=s=>js(`document.querySelector('${s}').click()`)
const page=p=>click('nav [data-val="'+p+'"]')
const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
async function shot(name){
  await wait(180)
  const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:94})
  const bytes=Buffer.from(data,'base64')
  console.log(name,bytes.length)
  if(process.argv.includes('--capture'))writeFileSync('screenshots/'+name+'.jpg',bytes)
  else writeFileSync(join(tmpdir(),name+'.jpg'),bytes)
  assert.ok(bytes.length<=262144)
}
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank'})
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const domain of ['Page','Runtime','Log','Network'])await send(domain+'.enable')
  await size(1280,800)
  await send('Page.navigate',{url:new URL('../game/index.html',import.meta.url).href})
  await wait(600)
  assert.deepEqual(errors,[])
  assert.equal(await js('logHash(log)'), 'B3BF5D76')
  await click('[data-act="play"]')
  await shot('1-arena')
  await click('[data-act="play"]')
  assert.equal(await js('timer'),null)
  await click('[data-act="move"][data-val="-1"]')
  assert.equal(await js('tick'),7)
  await click('[data-act="move"][data-val="1"]')
  assert.equal(await js('tick'),8)
  await click('.end')
  assert.match(await js('$(".final").textContent'),/123 – 59/)
  await page('Replay')
  await click('[data-act="step"][data-val="34"]')
  assert.match(await js('$("#decision").textContent'),/Seat 1 breaks tie/)
  await shot('2-replay')
  await page('Leaderboard')
  await shot('3-league')
  await page('Compare')
  await shot('4-compare')
  assert.deepEqual(errors,[])
  await js('$("#rateX").value=73;$("#bench").requestSubmit()')
  assert.equal(await js('result.rows[0][0].players[0].rate'),73)
  const order=await js('result.changes[0].t')
  await click('[data-act="diff"]')
  assert.equal(await js('tick'),order)
  await page('Leaderboard')
  assert.equal(await js('$(".standings tbody").rows.length'),6)
  await js('$("#seed").value="AB-12";$("main form").requestSubmit()')
  await click('[data-act="league"]')
  assert.equal(await js('log.seed'),'AB-12')
  await page('Arena')
  await js('$("#a").value="dice";$("#b").value="echo";$("#seed").value="a_b";$("#setup").requestSubmit()')
  assert.deepEqual(await js('log.players'),['dice','echo'])
  await click('[data-act="speed"]')
  await click('[data-act="speed"]')
  await wait(500)
  assert.ok(await js('tick>=1'))
  await click('[data-act="play"]')
  await page('Developer')
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:tmp})
  await click('[data-act="export"]')
  await wait(350)
  const download=join(tmp,'duel-a_b-'+await js('logHash(log)')+'.json')
  assert.equal(readFileSync(download,'utf8'),await js('JSON.stringify(log)'))
  const upload=async file=>{
    const {root}=await send('DOM.getDocument')
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#upload'})
    await send('DOM.setFileInputFiles',{files:[file],nodeId})
    await wait(200)
  }
  const bad=join(tmp,'bad.json')
  writeFileSync(bad,'{"players":["<bad>","nova"]}')
  await upload(bad)
  assert.match(await js('$("#notice").textContent'),/Rejected/)
  await upload(download)
  assert.equal(await js('tab'),'Replay')
  await click('#rules')
  assert.ok(await js('$("dialog").open'))
  await click('.close')
  for(const w of [960,768,390]){
    await size(w,860)
    for(const p of ['Arena','Replay','Compare','Leaderboard','Developer']){
      await page(p)
      assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'),p+' overflow at '+w)
    }
  }
  assert.deepEqual(errors,[])
  assert.ok(requests.length>0&&requests.every(url=>url.startsWith('file:')))
  console.log('Browser checks passed. Local requests:',requests.length)
} finally {
  chrome.kill()
  await wait(300)
  rmSync(tmp,{recursive:true,force:true})
}
