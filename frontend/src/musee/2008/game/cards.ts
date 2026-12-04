export const SUITS = ['♠', '♥', '♦', '♣'] as const
export type Suit = (typeof SUITS)[number]

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const
export type Rank = (typeof RANKS)[number]

export type Card = { rank: Rank; suit: Suit }

export const SUIT_NAMES: Record<Suit, string> = {
  '♠': 'pique',
  '♥': 'cœur',
  '♦': 'carreau',
  '♣': 'trèfle',
}

export function isRed(card: Card): boolean {
  return card.suit === '♥' || card.suit === '♦'
}

export function newDeck(): Card[] {
  const deck = SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })))
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const card = deck[i]
    deck[i] = deck[j]
    deck[j] = card
  }
  return deck
}

export function draw(deck: Card[]): { card: Card; deck: Card[] } {
  const source = deck.length ? deck : newDeck()
  const [card, ...rest] = source
  return { card, deck: rest }
}

export function cardValue(rank: Rank): number {
  if (rank === 'A') return 11
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10
  return Number(rank)
}

export function handValue(cards: Card[]): number {
  let total = cards.reduce((sum, card) => sum + cardValue(card.rank), 0)
  let aces = cards.filter((card) => card.rank === 'A').length
  while (total > 21 && aces > 0) {
    total -= 10
    aces -= 1
  }
  return total
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards) === 21
}
