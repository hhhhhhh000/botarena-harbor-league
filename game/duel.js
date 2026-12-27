'use strict'
function sealedBidDuel(seed, a, b) {
  if (!validSeed(seed) || !validBot(a) || !validBot(b)) throw Error('Invalid lineup or seed')
  const orders = deliveryOrders(seed)
  const players = [a,b]
  const score = [0,0], frames = []
  for (const priority of [0,1]) {
    const capacity = [24,24]
    for (const [index, order] of orders.entries()) {
      const before = [...capacity]
      const bids = players.map((bot, i) => {
        const state = Object.freeze({...order, capacity: capacity[i], remaining: 30-index,
          number: index+1, seat: priority === i ? 1 : 2, random: randomStream(seed + ':bid:' + index)()})
        if (state.capacity < order.size || order.ceiling <= order.cost) return null
        const bid = typeof bot === 'string' ? bots[bot].bid(state) : tunedBid(state, bot)
        return Number.isSafeInteger(bid) ? bid : bid === null ? null : 'invalid'
      })
      const winner = settle(order, bids, before, priority)
      const gain = winner === null ? 0 : bids[winner] - order.cost
      if (winner !== null) {
        score[winner] += gain
        capacity[winner] -= order.size
      }
      frames.push({leg:priority+1, number:index+1, ...order, before, bids, winner,
        gain, capacity:[...capacity], score:[...score]})
    }
  }
  return {format:'BotArena/1', seed, players, frames, score,
    winner:score[0] === score[1] ? null : Number(score[1] > score[0])}
}

function settle(order, bids, capacity, priority) {
  const valid = bids.map((bid,i) => Number.isInteger(bid) && bid > order.cost &&
    bid <= order.ceiling && capacity[i] >= order.size)
  if (!valid[0]) return valid[1] ? 1 : null
  if (!valid[1]) return 0
  return bids[0] === bids[1] ? priority : Number(bids[1] < bids[0])
}
function randomStream(label) {
  let x = 0x811c9dc5
  for (let i=0; i<label.length; i++) x = Math.imul(x ^ label.charCodeAt(i), 16777619)
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return x / 4294967296
  }
}
function deliveryOrders(seed) {
  const rand = randomStream(seed + ':orders')
  return Array.from({length:30}, () => {
    const size = 1 + Math.floor(rand() * 5)
    return {size, ceiling:8 + Math.floor(rand() * 21), cost:3 * size}
  })
}
function validSeed(s) {return typeof s === 'string' && /^[A-Za-z0-9_-]{1,16}$/.test(s)}
function validBot(b) {
  if (typeof b === 'string') return Object.hasOwn(bots,b)
  return b && typeof b === 'object' && ['X','Y'].includes(b.version) &&
    Number.isInteger(b.rate) && b.rate >= 1 && b.rate <= 100 &&
    Number.isInteger(b.floor) && b.floor >= 0 && b.floor <= 10 && Object.keys(b).length === 3
}
function describe(bot) {
  return typeof bot === 'string' ? bots[bot] :
    {name:'Pilot ' + bot.version, sprite:bot.version === 'X' ? 2 : 5, style:bot.rate+'% · floor '+bot.floor}
}
function bidReason(f,i) {
  if (f.before[i] < f.size) return 'Insufficient capacity'
  if (f.ceiling <= f.cost) return 'Ceiling at or below cost'
  if (f.bids[i] === null) return 'Strategy passed'
  if (settle(f,[f.bids[i],null],[f.before[i],0],0) === null) return 'Invalid bid'
  if (f.bids[0] === f.bids[1]) return i === f.winner ? 'Seat 1 breaks tie' : 'Lost tie to seat 1'
  if (i !== f.winner) return 'Higher bid'
  return settle(f,[f.bids[1-i],null],[f.before[1-i],0],0) === null ? 'Only valid bid' : 'Lower bid'
}
