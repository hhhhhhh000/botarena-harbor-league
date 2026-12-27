'use strict'
const $ = s => document.querySelector(s)
const icons = {
  Arena:'M3 17l2-9q.5-2 3-2h8q2.5 0 3 2l2 9q-1 3-3 1l-3-3H9l-3 3q-2 2-3-1M7 10v3m-1.5-1.5h3M15 12h.1M17 10h.1',
  Replay:'M3 10a9 9 0 1 1 1 7M3 4v6h6M12 7v6l4 2',
  Leaderboard:'M8 20H3V10h6M9 20V4h6v16zM15 13h6v7h-6',
  Compare:'M5 4v10a5 5 0 0 0 5 5h9m-4-4 4 4-4 4M19 12V5H9m4-4L9 5l4 4',
  Developer:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  down:'M6 9l6 6 6-6',dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M8 8h.2M16 16h.2M12 12h.2M8 16h.2M16 8h.2',
  start:'M13 2L4 14h7l-1 8 10-13h-8z',prev:'M6 5v14M18 5L8 12l10 7z',next:'M18 5v14M6 5l10 7-10 7z',
  reset:'M4 6v6h6M4 12a8 8 0 1 1 2 6',play:'M6 4l13 8-13 8z',pause:'M8 5h2v14H8zM14 5h2v14h-2z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', cup:'M6 4h12v5a6 6 0 0 1-12 0zM6 6H2q0 7 6 7m10-7h4q0 7-6 7M12 15v5m-4 0h8'
}
const icon = (k)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}" fill="${['play','pause','prev','next'].includes(k)?'currentColor':'none'}"/></svg>`
const pages = ['Arena','Replay','Leaderboard','Compare','Developer']
$('nav').innerHTML=pages.map(p=>`<button data-act="page" data-val="${p}">${icon(p)}${p}</button>`).join('')
$('#rules').insertAdjacentHTML('afterbegin',icon('help'))
const main=$('main'), side=i=>i?'pink':'cyan', nameOf=b=>describe(b).name
const pad=n=>String(n).padStart(2,'0'), delta=n=>n>0?'+'+n:String(n)
const button=(act,label,val='',cl='',title='')=>`<button data-act="${act}" data-val="${val}" class="${cl}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${label}</button>`
let tab='Arena', log=sealedBidDuel('4217','bolt','nova'), tick=8, speed=1, timer=null
let league, result, seeds=['4217','4218','4219'], versions=[{version:'X',rate:35,floor:1},{version:'Y',rate:58,floor:2}]
let choices=['X','Y'], archive=[], leagueSeed=log.seed
try {
  archive=JSON.parse(localStorage.getItem('botarena1')||'[]').slice(0,12)
    .filter(r=>validSeed(r.seed)&&Array.isArray(r.players)&&r.players.length===2&&r.players.every(validBot))
} catch {archive=[]}
function remember() {
  const item={seed:log.seed,players:log.players}
  archive=[item,...archive.filter(r=>JSON.stringify(r)!==JSON.stringify(item))].slice(0,12)
  try {localStorage.setItem('botarena1',JSON.stringify(archive))} catch {}
}
function go(p) {
  pause()
  tab=p
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.val===p))
  ;({Arena:arena,Replay:arena,Leaderboard:board,Compare:compare,Developer:developer})[tab]()
  window.scrollTo(0,0)
}
function openDuel(game,t=0,mode='Replay') {
  log=game
  tick=t
  remember()
  go(mode)
}
const opt=(value,label,sel)=>`<option value="${value}" ${sel===value?'selected':''}>${label}</option>`
const resolveBot=id=>id==='X'?versions[0]:id==='Y'?versions[1]:id
function picker(i,id,bot) {
  const current=typeof bot==='string'?bot:bot.version
  const items=[...Object.keys(bots),'X','Y']
  const original=typeof bot!=='string' && JSON.stringify(bot)!==JSON.stringify(resolveBot(current))
  return `<label class="pick ${side(i)}">${sprite(bot,i,true)}<select id="${id}" aria-label="Bot ${i?'B':'A'}">
  ${original?opt('original',nameOf(bot)+' (log)','original'):''}
  ${items.map(key=>opt(key,nameOf(resolveBot(key)),original?'':current)).join('')}</select>${icon('down')}</label>`
}
const seedBox=seed=>`<label class="seed">Seed <input aria-label="Seed" id="seed" value="${seed}" maxlength="16" required pattern="[A-Za-z0-9_\\-]{1,16}" title="Use up to 16 letters, digits, underscores or hyphens"></label>
${button('random',icon('dice'),'','square','Random seed')}`
function arena() {
  const replay=tab==='Replay'
  main.innerHTML=`<form id="setup" class="row">
    ${picker(0,'a',log.players[0])}<em>VS</em>${picker(1,'b',log.players[1])}
    <div class="grow"></div>
    ${replay?`<select id="archive" aria-label="Recent duels"><option value="">Recent duels</option>${archive.map((g,i)=>opt(i,g.players.map(nameOf).join(' vs ')+' · '+g.seed)).join('')}</select>`:''}
    ${seedBox(log.seed)}
    <button class="primary">${icon(replay?'Replay':'start')}${replay?'Load replay':'New duel'}</button>
  </form>
  ${replay?`<div class="identity"><div><small>SEED</small>${log.seed}</div><div><small>LOG HASH</small>${logHash(log)}</div>${button('export',icon('export')+' Export JSON')}</div>`:''}
  <section class="stage">
    <div class="sky"><canvas width="600" height="160"></canvas>
    <div class="scene"></div></div>
    <div id="decision"></div><div class="console"></div>
  </section>
  <div id="ledger"></div>`
  harbor($('canvas'))
  $('#setup').onsubmit=e=>{
    e.preventDefault()
    const players=['#a','#b'].map((key,i)=>$(key).value==='original'?log.players[i]:resolveBot($(key).value))
    openDuel(sealedBidDuel($('#seed').value,...players),0,tab)
    if(!replay)play()
  }
  $('#setup').oninput=()=>{if(timer){pause();refresh()}}
  if(replay)$('#archive').onchange=e=>{
    const g=archive[e.target.value]
    if(g)openDuel(sealedBidDuel(g.seed,...g.players))
  }
  refresh()
}
const quote=v=>v===null?'Pass':v==='invalid'?'Invalid':v
function refresh() {
  const f=log.frames[tick], w=f.winner, finish=tick===59
  const legStart=30*(f.leg-1)
  const who=i=>nameOf(log.players[i]) + (nameOf(log.players[0])===nameOf(log.players[1])?(i?' B':' A'):'')
  const panel=i=>`<div class="hud ${side(i)}">
    <div class="pilot"><b>${who(i)}</b> <small>Seat ${i===f.leg-1?1:2}</small></div>
    <strong>${f.score[i]}</strong> <small>PTS</small>
    <div class="cap">Capacity <b>${f.capacity[i]} / 24</b></div>
    <div class="meter"><i style="width:${100*f.capacity[i]/24}%"></i></div>
    <div class="bid ${w===i?'won':''}">Bid <b>${quote(f.bids[i])}</b>${w===i?'<span>+'+f.gain+'</span>':''}</div>
  </div>
  <div class="robot ${side(i)} ${w===i?'winner':''}">${sprite(log.players[i],i)}<div class="pad"></div></div>`
  $('.scene').innerHTML=panel(0)+panel(1)+`
    <div class="cargo"><small>LEG ${f.leg} / 2</small><h1>Order ${pad(f.number)} <span>/ 30</span></h1>
    <div class="box">${parcel}</div></div>
    <div class="spec">${['Units','Cost','Ceiling'].map((label,i)=>`<div><small>${label}</small><b>${[f.size,f.cost,f.ceiling][i]}</b></div>`).join('')}</div>`
  $('#decision').innerHTML=(finish?`<div class="final">${icon('cup')} ${log.winner===null?'Draw':who(log.winner)+' wins the duel'} · ${f.score.join(' – ')}</div>`:'')+
    (w===null?`<b>Unclaimed</b> · ${[...new Set([bidReason(f,0),bidReason(f,1)])].join(' / ')}`:
    `<b class="${side(w)}">${icon('cup')} ${who(w)} wins +${f.gain}</b><span>${bidReason(f,w)} · ${f.bids[w]} bid − ${f.cost} cost</span>`)+
    `<span class="priority">${w!==null && tab==='Replay' ? who(1-w)+' · '+bidReason(f,1-w) : 'Seat 1 wins ties'}</span>`
  $('.console').innerHTML=`
    <div class="row"><div class="legs">${[1,2].map(i=>button('step','Leg '+i,(i-1)*30+f.number-1,i===f.leg?'selected':'')).join('')}</div>
    <div class="track">${log.frames.slice(legStart,legStart+30).map((r,i)=>button('step',pad(r.number),legStart+i,
      (r.number<=f.number?(r.winner===null?'void':side(r.winner)):'')+(r.number===f.number?' current':''),'Order '+r.number)).join('')}</div></div>
    <div class="controls">
    <div>${button('speed',speed+'× '+icon('down'),'','','Change speed')} <span>${tab==='Replay'?'Replay':timer?'Playing':finish?'Finished':'Paused'}</span></div>
    <div class="row">
    ${button('step',icon('reset'),0,'','First order')}
    ${button('move',icon('prev'),-1,'','Previous order')}
    ${button('play',icon(timer?'pause':'play')+(timer?'Pause':finish?'Replay':'Play'),'','primary')}
    ${button('move',icon('next'),1,'','Next order')}
    ${button('step',icon('next')+icon('next'),59,'end','Final score')}
    </div>
    <code>Seed ${log.seed} <span>·</span> #${logHash(log)}</code>
    </div>`
  const frames=log.frames.slice(0,tick+1).reverse()
  const scroll=$('#ledger .scroll')?.scrollLeft||0
  $('#ledger').innerHTML=`<div class="row subhead"><h2>Order log</h2><div class="grow"></div>
    ${button('export',icon('export')+' Export JSON')}</div>
    <div class="scroll"><table><thead><tr><th>Leg / Order</th><th>Units</th><th>Cap price</th>
    <th class="cyan">${who(0)} bid</th><th class="pink">${who(1)} bid</th><th>Award</th><th>Decision</th><th>Score</th></tr></thead>
    <tbody>${frames.map((r,i)=>`<tr><td>${button('step',r.leg+' / '+pad(r.number),tick-i)}</td><td>${r.size}</td><td>${r.ceiling}</td>
    ${r.bids.map((b,k)=>`<td title="${bidReason(r,k)}">${quote(b)}</td>`).join('')}
    <td>${r.winner===null?'—':'<b class="'+side(r.winner)+'">'+who(r.winner)+' +'+r.gain+'</b>'}</td>
    <td>${r.winner===null?[...new Set([bidReason(r,0),bidReason(r,1)])].join(' / '):bidReason(r,r.winner)}</td><td>${r.score.join(' – ')}</td></tr>`).join('')}</tbody></table></div>`
  $('#ledger .scroll').scrollLeft=scroll
}
function pause() {clearInterval(timer);timer=null}
function play() {
  if(tick===59)tick=0
  pause()
  timer=setInterval(()=>{if(++tick===59){pause();remember()}refresh()},1400/speed)
  refresh()
}
function seek(t) {pause();tick=Math.min(59,Math.max(0,t));if(tick===59)remember();refresh()}
const badge=(b,i=0)=>`<span class="badge ${side(i)}">${sprite(b,i,true)}${nameOf(b)}</span>`
function board() {
  league=roundRobin(leagueSeed)
  const games=league.games
  main.innerHTML=`<form class="row subhead"><h1>Leaderboard</h1><div class="grow"></div>
    ${seedBox(leagueSeed)}<button class="primary">Run league</button></form>
    <p>Seed ${leagueSeed} · ${games.length} duels · Both seats per pair · Win 3 / Draw 1 / Loss 0 · Ties ranked by average score</p>
    <div class="scroll"><table class="standings"><thead><tr><th>Rank</th><th>Bot</th><th>Strategy</th><th>Wins</th><th>Draws</th><th>Losses</th><th>Avg score</th><th>Points</th></tr></thead>
    <tbody>${league.table.map((r,i)=>`<tr><td>${i?pad(i+1):icon('cup')}</td><td>${badge(r.id,i%2)}</td><td>${bots[r.id].style}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${(r.total/(league.table.length-1)).toFixed(1)}</td><td><b>${r.pts}</b><i style="width:${r.pts/(league.table.length-1)*24}px"></i></td></tr>`).join('')}
    </tbody></table></div>
    <h2>Match replays</h2><div class="matches">${games.map((g,i)=>button('league',badge(g.players[0])+' <b>'+g.score.join(' – ')+'</b> '+badge(g.players[1],1),i)).join('')}</div>`
  $('main form').onsubmit=e=>{e.preventDefault();leagueSeed=$('#seed').value;board()}
}
function compare() {
  const [x,y]=choices.map(resolveBot)
  result=compareVersions(x,y,seeds)
  const {sums,changes,rows,rivals}=result
  const change=sums[1]-sums[0]
  const outcome=(f,rival)=>f.winner===null?'No award':(f.winner===0?'Won':nameOf(rival))+' +'+f.gain
  main.innerHTML=`<div class="subhead row"><h1>Version comparison</h1></div>
  <form id="bench"><div class="row">
  ${picker(0,'x',x)}<em>VS</em>${picker(1,'y',y)}
  <label class="seed grow">Seeds <input id="seeds" required value="${seeds.join(', ')}" maxlength="180"></label>
  <button class="primary">Compare</button></div>
  <details><summary>Tune Pilot X and Y</summary>
  <p>Bid cost plus a percentage of available margin, rounded to at least 1. Skip orders below the margin floor per unit until the final five.</p>
  ${versions.map(({version,rate,floor})=>`<div class="row"><b>Pilot ${version}</b><label>Margin % <input type="number" required min="1" max="100" id="rate${version}" value="${rate}"></label><label>Floor <input type="number" min="0" max="10" required id="floor${version}" value="${floor}"></label></div>`).join('')}
  </details></form>
  <p>${rows.length} paired duels · ${seeds.length} shared seed${seeds.length===1?'':'s'} · Both seats against ${rivals.map(nameOf).join(', ')}</p>
  <section class="summary">
  ${[x,y].map((b,i)=>`<div class="${side(i)}">${badge(b,i)} <small>${describe(b).style}</small><strong>${sums[i]}</strong> pts</div>`).join('')}
  <div><b>Score change</b><strong>${delta(change)}</strong> pts</div>
  <div><b>Changed orders</b><strong>${changes.length}</strong> / ${rows.length*60}</div></section>
  <details><summary>Scores by opponent and seed</summary>
  ${rows.map(([a,b])=>`<p>${nameOf(a.players[1])} · ${a.seed} &nbsp; ${a.score.join(' – ')} vs ${b.score.join(' – ')} &nbsp; (Δ ${delta(b.score[0]-a.score[0])})</p>`).join('')}</details>
  <h2>Changed orders</h2>
  <div class="scroll"><table><thead><tr><th>Opponent</th><th>Seed</th><th>Leg / Order</th><th class="cyan">A · ${nameOf(x)} · bid / result</th><th class="pink">B · ${nameOf(y)} · bid / result</th><th>Δ pts</th><th>Replay</th></tr></thead><tbody>
  ${changes.map(({rival,seed,f,g},i)=>`<tr><td>${nameOf(rival)}</td><td>${seed}</td><td>${f.leg} / ${pad(f.number)}</td>${[f,g].map(r=>'<td>'+quote(r.bids[0])+' / '+outcome(r,rival)+'</td>').join('')}<td>${delta((g.winner===0?g.gain:0)-(f.winner===0?f.gain:0))}</td><td>${button('diff','A',2*i)} ${button('diff','B',2*i+1)}</td></tr>`).join('')}
  </tbody></table>${changes.length?'':'<p>No winner or profit changed.</p>'}</div>`
  $('#bench').onsubmit=e=>{
    e.preventDefault()
    const list=$('#seeds').value.split(',').map(s=>s.trim())
    if(list.length>10||!list.every(validSeed)||new Set(list).size!==list.length){
      $('#seeds').setCustomValidity('Enter 1–10 unique seeds separated by commas. Use 1–16 letters, digits, _ or - per seed.')
      return $('#seeds').reportValidity()
    }
    choices=[$('#x').value,$('#y').value]
    versions=versions.map(({version})=>({version,rate:+$('#rate'+version).value,floor:+$('#floor'+version).value}))
    seeds=list
    compare()
  }
  $('#seeds').oninput=e=>e.target.setCustomValidity('')
}
function developer() {
  main.innerHTML=`<div class="subhead row"><h1>Developer</h1></div>
  <section class="dev"><h2>Duel JSON</h2>
  <p>${log.players.map(nameOf).join(' vs ')} · Seed ${log.seed} · #${logHash(log)} · All 60 decisions</p>
  <div class="row">${button('export',icon('export')+' Export JSON','','primary')}
  <label class="import">Import JSON<input id="upload" type="file" accept=".json,application/json"></label></div>
  <p id="notice" role="status">Imports are replayed and checked locally before opening. Use an unchanged export.</p></section>
  <section class="dev"><h2>Write a bot</h2>
  <p>Append a unique strategy to <code>game/bots.js</code> and reload. The callback takes one frozen state and returns a whole bid or <code>null</code> to pass. Impossible orders pass automatically.</p>
  <pre>registerBot('kite', 'Kite', 'Small loads', state => {
  const {size, cost, ceiling, remaining} = state
  if (size > 3 &amp;&amp; remaining > 5) return null
  return Math.min(ceiling, cost + 2)
})</pre>
  <p><b>Visible state</b> · size, cost, ceiling, capacity before bidding, seat (1 or 2), number (1–30), remaining including this order, random (seeded fraction in [0, 1)).</p>
  <p>Use pure logic and the supplied random value. No clocks, external requests or mutable state. Prices outside (cost, ceiling] lose. Test new versions under Compare.</p>
  </section>`
  $('#upload').onchange=async e=>{
    const file=e.target.files[0], message=$('#notice')
    if(!file)return
    try {
      if(file.size>100000)throw Error()
      const duel=importDuelJSON(await file.text())
      if(message.isConnected)openDuel(duel)
    } catch {message.textContent='Rejected. Select an intact BotArena/1 export from this version (100 KB max).';e.target.value=''}
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]')
  if(!el)return
  e.preventDefault()
  const {act,val}=el.dataset
  switch(act){
    case 'page':go(val);break
    case 'rules':if(timer){pause();refresh()}$('dialog').showModal();break
    case 'random':if(timer){pause();refresh()}$('#seed').value=Math.floor(Math.random()*900000+100000);break
    case 'play':if(timer){pause();refresh()}else play();break
    case 'speed':speed=speed===4 ? 0.5 : speed*2;if(timer)play();else refresh();break
    case 'step':seek(+val);break
    case 'move':seek(tick+Number(val));break
    case 'league':openDuel(league.games[val]);break
    case 'diff':{
      const {pair,t}=result.changes[Math.floor(+val/2)]
      openDuel(pair[val%2],t)
      break
    }
    case 'export':{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([exportDuelJSON(log)],{type:'application/json'}))
      a.download='duel-'+log.seed+'-'+logHash(log)+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1000)
      break
    }
  }
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.closest('.pick')){
    const i=Number(['b','y'].includes(el.id))
    el.previousElementSibling.outerHTML=sprite(el.value==='original'?log.players[i]:resolveBot(el.value),i,true)
  }
})
document.addEventListener('keydown',e=>{
  if(!$('dialog').open && $('.console') && !e.target.closest('input,select') && !(e.key===' ' && e.target.closest('button')) && [' ','ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    if(e.key===' ')$('[data-act=play]').click()
    else seek(tick+(e.key==='ArrowRight'?1:-1))
  }
})
go('Arena')
