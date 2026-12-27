'use strict'
function roundRobin(seed) {
  const roster = Object.keys(bots)
  const table = roster.map(id=>({id,w:0,d:0,l:0,total:0,pts:0}))
  const games = []
  for (let i=0;i<table.length;i++) for (let j=i+1;j<table.length;j++) {
    const log = sealedBidDuel(seed,roster[i],roster[j])
    games.push(log)
    ;[table[i],table[j]].forEach((row,k)=>{
      const result = log.winner === null ? 'd' : log.winner === k ? 'w' : 'l'
      row[result]++
      row.pts += {d:1,w:3,l:0}[result]
      row.total += log.score[k]
    })
  }
  return {games,table:table.sort((a,b)=>b.pts-a.pts || b.total-a.total)}
}
function compareVersions(x,y,seeds) {
  const rivals = Object.keys(bots).filter(id=>id !== x && id !== y).slice(0,3)
  const changes = [], sums = [0,0], rows = []
  for (const rival of rivals) for (const seed of seeds) {
    const pair = [x,y].map((version,i)=>{
      const log = sealedBidDuel(seed,version,rival)
      sums[i] += log.score[0]
      return log
    })
    rows.push(pair)
    pair[0].frames.forEach((f,t)=>{
      const g = pair[1].frames[t]
      if (f.winner !== g.winner || f.gain !== g.gain) changes.push({pair,t,f,g,rival,seed})
    })
  }
  return {rivals,changes,sums,rows}
}
