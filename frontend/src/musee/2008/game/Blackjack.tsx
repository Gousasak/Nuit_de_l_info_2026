import { useEffect, useRef, useState } from 'react'
import {
  draw,
  handValue,
  isBlackjack,
  newDeck,
  SUIT_NAMES,
  isRed,
  type Card,
} from './cards'
import StakeInput from '../../../economy/StakeInput'
import { maximumStake, validStake } from '../../../economy/stake'
import { formatJetons } from './format'

type Phase = 'bet' | 'player' | 'dealer' | 'done'

type GameProps = {
  bankroll: number
  onBankroll: (delta: number) => void
}

const BETS = [10, 20, 50, 100]

function PlayingCard({ card }: { card: Card }) {
  return (
    <div
      className={`bj-card${isRed(card) ? ' bj-card--red' : ''}`}
      aria-label={`${card.rank} de ${SUIT_NAMES[card.suit]}`}
    >
      <span className="bj-card-rank">{card.rank}</span>
      <span className="bj-card-suit" aria-hidden="true">{card.suit}</span>
    </div>
  )
}

function CardBack() {
  return (
    <div className="bj-card bj-card--back" aria-label="Carte cachée du croupier">
      <span aria-hidden="true">2008</span>
    </div>
  )
}

export default function Blackjack({ bankroll, onBankroll }: GameProps) {
  const [deck, setDeck] = useState<Card[]>(() => newDeck())
  const [player, setPlayer] = useState<Card[]>([])
  const [dealer, setDealer] = useState<Card[]>([])
  const [phase, setPhase] = useState<Phase>('bet')
  const [bet, setBet] = useState(20)
  const [revealed, setRevealed] = useState(false)
  const [rounds, setRounds] = useState(0)
  const [result, setResult] = useState(
    'Choisis ta mise, puis distribue. Le croupier Lehman tire à 17.',
  )
  const maxStake = maximumStake(bankroll)
  const canBet = validStake(bet, maxStake)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function finish(
    playerHand: Card[],
    dealerHand: Card[],
    stake: number,
    playerBlackjack: boolean,
  ) {
    const playerScore = handValue(playerHand)
    const dealerScore = handValue(dealerHand)
    const dealerBlackjack = isBlackjack(dealerHand)

    setRevealed(true)
    setPhase('done')
    setRounds((current) => current + 1)

    if (playerBlackjack && dealerBlackjack) {
      onBankroll(stake)
      setResult('Deux blackjacks. Égalité : la maison rend la mise, sans intérêts.')
      return
    }

    if (playerBlackjack) {
      const gain = Math.floor(stake * 2.5)
      onBankroll(gain)
      setResult(`Blackjack ! ${formatJetons(gain)} rendus. Tu as shorté les subprimes au bon moment.`)
      return
    }

    if (dealerBlackjack) {
      setResult('Blackjack du croupier. Lehman encaisse, même en liquidation.')
      return
    }

    if (playerScore > 21) {
      setResult('Tu dépasses 21. Comme les ménages surendettés : la banque garde la mise.')
      return
    }

    if (dealerScore > 21) {
      onBankroll(stake * 2)
      setResult(`Le croupier dépasse 21 (${dealerScore}). ${formatJetons(stake * 2)} pour toi.`)
      return
    }

    if (playerScore > dealerScore) {
      onBankroll(stake * 2)
      setResult(`${playerScore} contre ${dealerScore}. ${formatJetons(stake * 2)} pour toi.`)
      return
    }

    if (playerScore === dealerScore) {
      onBankroll(stake)
      setResult(`${playerScore} partout. La maison rend la mise et garde les intérêts.`)
      return
    }

    setResult(`${playerScore} contre ${dealerScore}. La maison garde la mise.`)
  }

  function deal() {
    if (phase === 'player' || phase === 'dealer') return
    if (!canBet) {
      setResult('Fonds insuffisants. Le contribuable peut te renflouer.')
      return
    }

    onBankroll(-bet)
    const source = deck.length >= 15 ? deck : newDeck()
    const first = draw(source)
    const second = draw(first.deck)
    const third = draw(second.deck)
    const fourth = draw(third.deck)

    const playerHand = [first.card, third.card]
    const dealerHand = [second.card, fourth.card]

    setDeck(fourth.deck)
    setPlayer(playerHand)
    setDealer(dealerHand)
    setRevealed(false)

    if (isBlackjack(playerHand) || isBlackjack(dealerHand)) {
      finish(playerHand, dealerHand, bet, isBlackjack(playerHand))
      return
    }

    setPhase('player')
    setResult(
      `Ta main : ${handValue(playerHand)}. Le croupier montre ${handValue([dealerHand[0]])}.`,
    )
  }

  function hit() {
    if (phase !== 'player') return

    const next = draw(deck)
    const hand = [...player, next.card]
    setDeck(next.deck)
    setPlayer(hand)

    if (handValue(hand) > 21) {
      finish(hand, dealer, bet, false)
      return
    }

    setResult(`Ta main : ${handValue(hand)}. À toi de jouer.`)
    if (handValue(hand) === 21) stand(hand, next.deck)
  }

  function stand(hand = player, currentDeck = deck) {
    if (phase !== 'player') return

    setPhase('dealer')
    setRevealed(true)
    setResult('Le croupier retourne sa carte et tire jusqu’à 17...')

    timer.current = setTimeout(() => {
      let dealerHand = dealer
      let source = currentDeck
      while (handValue(dealerHand) < 17) {
        const next = draw(source)
        dealerHand = [...dealerHand, next.card]
        source = next.deck
      }

      setDealer(dealerHand)
      setDeck(source)
      finish(hand, dealerHand, bet, false)
    }, 650)
  }

  const dealerVisible = revealed || dealer.length === 0
    ? handValue(dealer)
    : handValue(dealer.slice(0, 1))

  return (
    <div className="blackjack">
      <div className="game-head">
        <div>
          <p className="game-kicker">Table 01 · Blackjack</p>
          <h2>Le croupier Lehman</h2>
          <p className="game-note">
            Il tire à 17. 158 ans de maison, zéro trésorerie. Le blackjack paie 3:2.
          </p>
        </div>
        <div className="bj-round">
          <span>Main</span>
          <strong>{String(rounds + 1).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="bj-table">
        <div className="bj-hand bj-hand--dealer">
          <div className="bj-hand-head">
            <span>Croupier · Lehman Brothers</span>
            <b>{dealer.length ? dealerVisible : '—'}</b>
          </div>
          <div className="bj-cards">
            {dealer.length ? (
              dealer.map((card, index) => (
                index === 0 || revealed
                  ? <PlayingCard key={`${card.rank}${card.suit}${index}`} card={card} />
                  : <CardBack key="hole" />
              ))
            ) : (
              <p className="bj-empty">La banque attend la mise.</p>
            )}
          </div>
        </div>

        <div className="bj-divider" aria-hidden="true">
          <span>Blackjack</span>
        </div>

        <div className="bj-hand bj-hand--player">
          <div className="bj-hand-head">
            <span>Toi · le contribuable</span>
            <b>{player.length ? handValue(player) : '—'}</b>
          </div>
          <div className="bj-cards">
            {player.length ? (
              player.map((card, index) => (
                <PlayingCard key={`${card.rank}${card.suit}${index}`} card={card} />
              ))
            ) : (
              <p className="bj-empty">Deux cartes, et l’espoir d’un plan de sauvetage.</p>
            )}
          </div>
        </div>
      </div>

      <p className="bj-result" aria-live="polite">{result}</p>

      <div className="bj-controls">
        {phase === 'player' ? (
          <>
            <button type="button" className="btn btn--gold" onClick={hit}>Tirer</button>
            <button type="button" className="btn" onClick={() => stand()}>Rester</button>
          </>
        ) : phase === 'dealer' ? (
          <span className="bj-wait">Le croupier tire...</span>
        ) : (
          <button type="button" className="btn btn--gold" onClick={deal} disabled={!canBet}>
            {phase === 'done' ? 'Nouvelle main' : 'Distribuer'}
          </button>
        )}

        <div className="chip-row" aria-label="Choisir la mise">
          {BETS.map((value) => (
            <button
              key={value}
              type="button"
              className="chip"
              aria-pressed={bet === value}
              onClick={() => setBet(value)}
              disabled={phase === 'player' || phase === 'dealer'}
            >
              {value}
            </button>
          ))}
<StakeInput stake={bet} max={maxStake} disabled={phase === 'player' || phase === 'dealer'} onStake={setBet} />
        </div>
      </div>
    </div>
  )
}
