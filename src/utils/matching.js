const STOP_WORDS = new Set([
  'about', 'after', 'again', 'along', 'also', 'and', 'any', 'are', 'around', 'been',
  'before', 'but', 'can', 'could', 'found', 'from', 'have', 'here', 'into', 'item',
  'its', 'last', 'near', 'nearby', 'some', 'something', 'that', 'the', 'their', 'there',
  'this', 'through', 'was', 'were', 'what', 'when', 'where', 'with', 'would',
])
const LOCATION_TERMS = ['patan', 'lalitpur', 'kathmandu', 'pokhara']
const MATCH_THRESHOLD = 35

function getKeywords(item) {
  return `${item.title || ''} ${item.description || ''}`
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 2 && !STOP_WORDS.has(word)) ?? []
}

function sharedLocationTerms(first, second) {
  const firstLocation = (first.location || '').toLowerCase()
  const secondLocation = (second.location || '').toLowerCase()
  return LOCATION_TERMS.filter((term) => firstLocation.includes(term) && secondLocation.includes(term))
}

function scorePair(userItem, candidate) {
  let score = 30
  const reasons = ['Same category']
  const userWords = new Set(getKeywords(userItem))
  const sharedWords = [...new Set(getKeywords(candidate))].filter((word) => userWords.has(word))
  if (sharedWords.length) {
    score += Math.min(35, 10 + sharedWords.length * 5)
    reasons.push('similar item details')
  }

  if (userItem.color && candidate.color && userItem.color.toLowerCase() === candidate.color.toLowerCase()) {
    score += 15
    reasons.push('matching color')
  }
  if (userItem.brand && candidate.brand && userItem.brand.toLowerCase() === candidate.brand.toLowerCase()) {
    score += 15
    reasons.push('matching brand')
  }
  if (sharedLocationTerms(userItem, candidate).length) {
    score += 10
    reasons.push('nearby location')
  }

  return {
    score: Math.min(99, score),
    reason: reasons.slice(0, 3).join(', ').replace(/^./, (letter) => letter.toLowerCase()),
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
