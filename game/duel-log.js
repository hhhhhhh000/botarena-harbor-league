'use strict'
function exportDuelJSON(log) {return JSON.stringify(log)}
function importDuelJSON(text) {
  if (text.length>100000) throw Error('File too large')
  const data = JSON.parse(text)
  if (!Array.isArray(data?.players) || data.players.length!==2) throw Error('Invalid players')
  const log = sealedBidDuel(data.seed, ...data.players)
  if (JSON.stringify(data)!==exportDuelJSON(log)) throw Error('Log differs from simulation')
  return log
}
// FNV-1a on the ASCII log. A replay fingerprint, not a signature.
function logHash(log) {
  let h = 2166136261
  for (const c of exportDuelJSON(log)) h = Math.imul(h ^ c.charCodeAt(0),16777619)
  return (h>>>0).toString(16).padStart(8,'0').toUpperCase()
}
