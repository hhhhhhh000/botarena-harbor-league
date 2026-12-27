'use strict'
// A strategy sees only the current frozen state and returns an integer or null.
function registerBot(id, name, style, bid) {
  if (!/^[a-z][a-z0-9]{0,12}$/.test(id) || bots[id] || !/^[A-Za-z0-9 .-]{1,12}$/.test(name))
    throw Error('Invalid or duplicate bot')
  bots[id] = {name, style, bid, sprite: Object.keys(bots).length % 6}
}
const bots = Object.create(null)
registerBot('bolt', 'Bolt', 'Low bids', ({cost, ceiling}) =>
  cost + Math.max(1, Math.ceil((ceiling - cost) * .32)))
registerBot('nova', 'Nova', 'Adaptive', ({cost, size, remaining, capacity, ceiling}) => {
  const scarce = capacity <= remaining * .82
  const room = ceiling - cost
  if (scarce && room < size * 2) return null
  return cost + Math.max(1, Math.round(room * (scarce ? .72 : .27)))
})
registerBot('vault', 'Vault', 'High margin', ({ceiling, cost}) =>
  ceiling - cost < 5 ? null : ceiling - 1)
registerBot('dice', 'Dice', 'Seeded random', ({random, cost, ceiling}) =>
  cost + 1 + Math.floor(random * (ceiling - cost)))
registerBot('echo', 'Echo', 'Light cargo', ({size, remaining, cost, ceiling}) =>
  size > 2 && remaining > 6 ? null : cost + Math.ceil((ceiling - cost) / 2))
registerBot('flux', 'Flux', 'Late surge', ({remaining, cost, size, ceiling}) =>
  remaining > 15 && ceiling - cost < 3 * size ? null : Math.min(ceiling, cost + 2 * size))

// Two editable versions. Parameters travel with the log.
function tunedBid({cost, size, ceiling, remaining}, {rate, floor}) {
  const margin = ceiling - cost
  if (remaining > 5 && margin < floor * size) return null
  return cost + Math.max(1, Math.round(margin * rate / 100))
}
