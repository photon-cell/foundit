import { Sparkles } from 'lucide-react'

function MatchConfidence({ match }) {
  if (!match) return null
  return (
    <div className="match-confidence" aria-label={`${match.score}% match confidence`}>
      <span className="match-confidence-badge"><Sparkles size={12} />{match.score}% match</span>
      <div className="match-reason-chips">
        {match.reasons.map((reason) => <span className="match-reason-chip" key={reason}>{reason}</span>)}
      </div>
    </div>
  )
}

export default MatchConfidence
