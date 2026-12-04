export const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])

export const ROULETTE_NUMBERS = Array.from({ length: 37 }, (_, value) => value)

export type RouletteColor = 'green' | 'red' | 'black'

export type RouletteBetKind = 'red' | 'black' | 'even' | 'odd' | 'low' | 'high' | 'straight'

export type RouletteBet = {
  kind: RouletteBetKind
  number?: number
}

export function numberColor(value: number): RouletteColor {
  if (value === 0) return 'green'
  return RED_NUMBERS.has(value) ? 'red' : 'black'
}

export function spinWheel(): number {
  return Math.floor(Math.random() * 37)
}

export function betWins(bet: RouletteBet, result: number): boolean {
  if (bet.kind === 'straight') return bet.number === result
  if (result === 0) return false

  switch (bet.kind) {
    case 'red':
      return numberColor(result) === 'red'
    case 'black':
      return numberColor(result) === 'black'
    case 'even':
      return result % 2 === 0
    case 'odd':
      return result % 2 === 1
    case 'low':
      return result <= 18
    case 'high':
      return result >= 19
    default:
      return false
  }
}

/** Total rendu au joueur, mise comprise. */
export function payoutMultiplier(bet: RouletteBet): number {
  return bet.kind === 'straight' ? 36 : 2
}
