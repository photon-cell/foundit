const STOP_WORDS = new Set([
  'about', 'after', 'again', 'along', 'also', 'and', 'any', 'are', 'around', 'been',
  'before', 'but', 'can', 'could', 'found', 'from', 'have', 'here', 'into', 'item',
  'its', 'last', 'near', 'nearby', 'some', 'something', 'that', 'the', 'their', 'there',
  'this', 'through', 'was', 'were', 'what', 'when', 'where', 'with', 'would',
])
const MATCH_THRESHOLD = 35
const MAX_SCORE = 105

function getKeywords(item) {
  return `${item.title || ''} ${item.description || ''}`
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 2 && !STOP_WORDS.has(word)) ?? []
}

function similarity(first, second) {
  if (!first.size || !second.size) return 0
  const shared = [...first].filter((value) => second.has(value)).length
  return shared / new Set([...first, ...second]).size
}

function locationScore(first, second) {
  const firstLocation = (first.location || '').trim().toLowerCase()
  const secondLocation = (second.location || '').trim().toLowerCase()
  if (!firstLocation || !secondLocation) return 0
  if (firstLocation === secondLocation) return 20
  if (firstLocation.includes(secondLocation) || secondLocation.includes(firstLocation)) return 16
  const firstTerms = new Set(firstLocation.match(/[a-z0-9]+/g) || [])
  const secondTerms = new Set(secondLocation.match(/[a-z0-9]+/g) || [])
  return similarity(firstTerms, secondTerms) * 20
}

function dateProximity(first, second) {
  if (!first.date || !second.date) return null
  const firstTime = new Date(`${first.date}T12:00:00`).getTime()
  const secondTime = new Date(`${second.date}T12:00:00`).getTime()
  if (Number.isNaN(firstTime) || Number.isNaN(secondTime)) return null
  return Math.round(Math.abs(firstTime - secondTime) / 86_400_000)
}

function scorePair(userItem, candidate) {
  let points = 30
  const reasons = ['Same category']
  const userWords = new Set(getKeywords(userItem))
  const candidateWords = new Set(getKeywords(candidate))
  const keywordSimilarity = similarity(userWords, candidateWords)
  if (keywordSimilarity > 0) {
    points += keywordSimilarity * 30
    reasons.push('Similar item details')
  }

  const location = locationScore(userItem, candidate)
  if (location >= 5) {
    points += location
    reasons.push('Similar location')
  }

  const daysApart = dateProximity(userItem, candidate)
  if (daysApart !== null) {
    points += Math.max(0, 15 * (1 - daysApart / 45))
    if (daysApart < 45) {
      reasons.push(daysApart === 0 ? 'Reported same day' : `Reported ${daysApart} ${daysApart === 1 ? 'day' : 'days'} apart`)
    }
  }

  if (userItem.color && candidate.color && userItem.color.trim().toLowerCase() === candidate.color.trim().toLowerCase()) {
    points += 5
    reasons.push('Matching color')
  }
  if (userItem.brand && candidate.brand && userItem.brand.trim().toLowerCase() === candidate.brand.trim().toLowerCase()) {
    points += 5
    reasons.push('Matching brand')
  }

  return {
    score: Math.min(100, Math.round(points / MAX_SCORE * 100)),
    reasons: reasons.slice(0, 4),
  }
}

export function findPotentialMatches(userItems, allItems) {
  const ownedIds = new Set(userItems.map((item) => item.id))
  const matches = []

  userItems.forEach((userItem) => {
    if (userItem.resolved || userItem.isResolved) return
    allItems.forEach((candidate) => {
      const oppositeStatus =
        (userItem.status === 'lost' && candidate.status === 'found') ||
        (userItem.status === 'found' && candidate.status === 'lost')
      if (
        !oppositeStatus ||
        candidate.resolved ||
        candidate.isResolved ||
        ownedIds.has(candidate.id) ||
        candidate.category !== userItem.category
      ) return

      const result = scorePair(userItem, candidate)
      if (result.score >= MATCH_THRESHOLD) {
        matches.push({ userItem, item: candidate, ...result })
      }
    })
  })

  return matches.sort((first, second) => second.score - first.score).slice(0, 5)
}
