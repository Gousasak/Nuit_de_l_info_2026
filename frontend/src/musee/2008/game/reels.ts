export type SlotSymbolId = 'house' | 'chart' | 'bear' | 'bank' | 'coin' | 'skull'

export type SlotSymbol = {
  id: SlotSymbolId
  glyph: string
  label: string
}

export const SLOT_SYMBOLS: SlotSymbol[] = [
  { id: 'house', glyph: '🏠', label: 'Subprime' },
  { id: 'chart', glyph: '📉', label: 'Krach' },
  { id: 'bear', glyph: '🐻', label: 'Bear Stearns' },
  { id: 'bank', glyph: '🏦', label: 'Banque' },
  { id: 'coin', glyph: '🪙', label: 'Renflouement' },
  { id: 'skull', glyph: '💀', label: 'Lehman' },
]

export const SLOT_PAYOUTS: Record<SlotSymbolId, { multiplier: number; message: string }> = {
  skull: { multiplier: 25, message: 'Triple Lehman : tu as shorté au bon moment.' },
  coin: { multiplier: 15, message: 'Triple renflouement : le contribuable paie.' },
  bank: { multiplier: 12, message: 'Trois banques : too big to fail.' },
  chart: { multiplier: 8, message: 'Trois krachs : tu as vendu avant la chute.' },
  house: { multiplier: 6, message: 'Trois subprimes : tu as revendu ta maison à temps.' },
  bear: { multiplier: 5, message: 'Trois ours : Bear Stearns sauvé in extremis.' },
}

export function randomSlotSymbol(): SlotSymbol {
  return SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]
}

export function randomReels(): SlotSymbol[] {
  return [randomSlotSymbol(), randomSlotSymbol(), randomSlotSymbol()]
}

export function slotPayout(reels: SlotSymbol[]): { multiplier: number; message: string } {
  const [first, second, third] = reels
  if (first.id === second.id && second.id === third.id) {
    return SLOT_PAYOUTS[first.id]
  }
  if (first.id === second.id || first.id === third.id || second.id === third.id) {
    return { multiplier: 2, message: 'Deux symboles identiques : la Fed ajuste les taux.' }
  }
  return { multiplier: 0, message: 'Rien. Les subprimes ont tout absorbé.' }
}
