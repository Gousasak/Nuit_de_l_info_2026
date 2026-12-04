export const tables = [
  { id: 'blackjack', label: 'Blackjack', hint: 'Lehman distribue' },
  { id: 'roulette', label: 'Roulette', hint: 'La bille de la Fed' },
  { id: 'slots', label: 'Machines à sous', hint: 'Le bonneteau des subprimes' },
] as const

export type Table = (typeof tables)[number]['id']
