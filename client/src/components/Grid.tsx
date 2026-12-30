import type { ZoneName, ZonePower, RoundCondition, Tier } from '../types'

interface GridProps {
  zonePower: ZonePower
  type: 'attack' | 'defense'
  condition?: RoundCondition
}

function getTierColor(tier: Tier, type: 'attack' | 'defense'): string {
  if (tier === 0) return 'bg-white border border-gray-300'

  const colors = type === 'attack'
    ? ['', 'bg-red-200', 'bg-red-400', 'bg-red-600']
    : ['', 'bg-blue-200', 'bg-blue-400', 'bg-blue-600']

  return colors[tier] || 'bg-white'
}

function isZoneBlocked(zone: ZoneName, condition?: RoundCondition): boolean {
  if (!condition?.effect) return false
  const { type, target } = condition.effect
  if (type === 'block_zone' || type === 'block_zones') {
    return target?.includes(zone) ?? false
  }
  return false
}

function Grid({ zonePower, type, condition }: GridProps) {
  const rows: ZoneName[][] = [
    ['A1', 'A2', 'A3', 'A4', 'A5'],
    ['B1', 'B2', 'B3', 'B4', 'B5'],
    ['C1', 'C2', 'C3', 'C4', 'C5'],
    ['D1', 'D2', 'D3', 'D4', 'D5'],
  ]

  if (!zonePower) {
    return (
      <div className="inline-block p-2 bg-gray-50 rounded-lg">
        <div className="text-sm text-gray-500">No zone data</div>
      </div>
    )
  }

  return (
    <div className="inline-block p-2 bg-gray-50 rounded-lg">
      <div className="text-sm font-semibold mb-2 text-center text-gray-700">
        {type === 'attack' ? 'Attack' : 'Defense'}
      </div>
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex gap-1">
          {row.map((zone) => {
            const power = zonePower[zone] as Tier
            const blocked = isZoneBlocked(zone, condition)
            const colorClass = getTierColor(power, type)
            const textColor = power === 3 ? 'text-white' : 'text-gray-800'

            return (
              <div
                key={zone}
                className={`w-12 h-12 flex flex-col items-center justify-center rounded ${colorClass} ${textColor} ${
                  blocked ? 'opacity-50' : ''
                }`}
              >
                <span className="text-xs font-medium">{zone}</span>
                <span className="text-sm font-bold">{power}</span>
                {blocked && <span className="text-xs">❌</span>}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export default Grid
