import type { MatchResult } from '../types'

interface MatchResultDisplayProps {
  result: MatchResult
  homeTeamName: string
  awayTeamName: string
}

function MatchResultDisplay({ result, homeTeamName, awayTeamName }: MatchResultDisplayProps) {
  const { homePoints, awayPoints, homeHits, awayHits, matchLog } = result

  const getWinnerText = (): string => {
    if (homePoints > awayPoints) return `${homeTeamName} wins!`
    if (awayPoints > homePoints) return `${awayTeamName} wins!`
    return 'Draw!'
  }

  return (
    <div className="mt-6 p-4 bg-white rounded-lg border border-gray-300">
      <h3 className="text-xl font-bold mb-4 text-center">{getWinnerText()}</h3>

      <div className="flex justify-around mb-6">
        <div className="text-center">
          <div className="text-2xl font-bold">{homePoints}</div>
          <div className="text-sm text-gray-600">{homeTeamName}</div>
          <div className="text-xs text-gray-500">{homeHits} hits</div>
        </div>
        <div className="text-2xl font-bold text-gray-400">-</div>
        <div className="text-center">
          <div className="text-2xl font-bold">{awayPoints}</div>
          <div className="text-sm text-gray-600">{awayTeamName}</div>
          <div className="text-xs text-gray-500">{awayHits} hits</div>
        </div>
      </div>

      <div className="border-t pt-4">
        <h4 className="font-semibold mb-2">Match Details</h4>

        <div className="mb-3">
          <div className="text-sm font-medium text-gray-700">Sub-Match 1 (Home Attack vs Away Defense)</div>
          <div className="text-xs text-gray-600">
            Home scorers: {matchLog.match1.home.scorers.join(', ') || 'None'} ({matchLog.match1.home.hits} hits)
          </div>
          <div className="text-xs text-gray-600">
            Away blockers: {matchLog.match1.home.blockers.join(', ') || 'None'}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium text-gray-700">Sub-Match 2 (Away Attack vs Home Defense)</div>
          <div className="text-xs text-gray-600">
            Away scorers: {matchLog.match2.away.scorers.join(', ') || 'None'} ({matchLog.match2.away.hits} hits)
          </div>
          <div className="text-xs text-gray-600">
            Home blockers: {matchLog.match2.away.blockers.join(', ') || 'None'}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MatchResultDisplay
