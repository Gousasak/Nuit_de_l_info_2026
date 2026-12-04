import { useEffect, useRef, useState } from 'react'
import {
  randomReels,
  SLOT_PAYOUTS,
  SLOT_SYMBOLS,
  slotPayout,
  type SlotSymbol,
} from './reels'
import StakeInput from '../../../economy/StakeInput'
import { maximumStake, validStake } from '../../../economy/stake'
import { formatJetons } from './format'

type GameProps = {
  bankroll: number
  onBankroll: (delta: number) => void
}

const BETS = [10, 20, 50]

export default function Slots({ bankroll, onBankroll }: GameProps) {
  const [reels, setReels] = useState<SlotSymbol[]>(() => randomReels())
  const [bet, setBet] = useState(10)
  const [spinning, setSpinning] = useState(false)
  const [spins, setSpins] = useState(0)
  const [lastWin, setLastWin] = useState(0)
  const [message, setMessage] = useState(
    'Trois symboles. La maison ne garantit rien, surtout pas les subprimes.',
  )
  const maxStake = maximumStake(bankroll)
  const canBet = validStake(bet, maxStake)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function spin() {
    if (spinning) return
    if (!canBet) {
      setMessage('Fonds insuffisants. Le contribuable peut te renflouer.')
      return
    }

    onBankroll(-bet)
    setSpinning(true)
    setLastWin(0)
    setMessage('Les rouleaux tournent. Les banques centrales retiennent leur souffle.')
    setReels(randomReels())

    timer.current = setTimeout(() => {
      const finalReels = randomReels()
      const payout = slotPayout(finalReels)
      const win = bet * payout.multiplier

      setReels(finalReels)
      setSpinning(false)
      setSpins((current) => current + 1)
      setLastWin(win)
      if (win > 0) onBankroll(win)
      setMessage(
        win > 0
          ? `${payout.message} +${formatJetons(win)}.`
          : payout.message,
      )
    }, 900)
  }

  return (
    <div className="slots">
      <div className="game-head">
        <div>
          <p className="game-kicker">Machine 03 · Le bonneteau des subprimes</p>
          <h2>Trois rouleaux, zéro garantie</h2>
          <p className="game-note">
            Les symboles sont notés AAA par les agences. Leur valeur réelle est laissée au hasard.
          </p>
        </div>
        <div className="slot-counter">
          <span>Tirages</span>
          <strong>{String(spins).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className={`slot-machine${spinning ? ' is-spinning' : ''}`}>
        <div className="slot-top" aria-hidden="true">
          <span>Subprimes &amp; Cie</span>
          <span>Est. 2008</span>
        </div>

        <div className="slot-reels">
          {reels.map((symbol, index) => (
            <div
              className="slot-reel"
              key={`${symbol.id}-${index}`}
              aria-label={`Rouleau ${index + 1} : ${symbol.label}`}
            >
              <span className="slot-glyph" aria-hidden="true">{symbol.glyph}</span>
              <span className="slot-label">{symbol.label}</span>
            </div>
          ))}
        </div>

        <div className="slot-payline" aria-hidden="true" />

        <div className="slot-controls">
          <div className="chip-row" aria-label="Choisir la mise">
            {BETS.map((value) => (
              <button
                key={value}
                type="button"
                className="chip"
                aria-pressed={bet === value}
                onClick={() => setBet(value)}
                disabled={spinning}
              >
                {value}
              </button>
            ))}
<StakeInput stake={bet} max={maxStake} disabled={spinning} onStake={setBet} />
          </div>
          <button
            type="button"
            className="btn btn--gold"
            onClick={spin}
            disabled={spinning || !canBet}
          >
            {spinning ? 'Ça tourne...' : `Tirer le levier · ${bet}`}
          </button>
        </div>

        <p className="slot-result" aria-live="polite">{message}</p>
        <p className="slot-meta">
          Dernier gain : {lastWin > 0 ? `+${formatJetons(lastWin)}` : '—'}
        </p>
      </div>

      <div className="slot-payouts">
        {SLOT_SYMBOLS.map((symbol) => (
          <div className="slot-pay" key={symbol.id}>
            <span className="slot-pay-glyph" aria-hidden="true">{symbol.glyph}</span>
            <span>{symbol.label}</span>
            <b>×{SLOT_PAYOUTS[symbol.id].multiplier}</b>
          </div>
        ))}
        <div className="slot-pay slot-pay--note">
          <span>Deux symboles identiques</span>
          <b>×2</b>
        </div>
      </div>
    </div>
  )
}
