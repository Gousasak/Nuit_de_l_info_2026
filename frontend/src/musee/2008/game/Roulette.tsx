import { useEffect, useRef, useState } from 'react'
import {
  betWins,
  numberColor,
  payoutMultiplier,
  spinWheel,
  type RouletteBet,
  type RouletteBetKind,
} from './wheel'
import { formatJetons } from './format'

type GameProps = {
  bankroll: number
  onBankroll: (delta: number) => void
}

type OutsideBet = {
  kind: Exclude<RouletteBetKind, 'straight'>
  label: string
  hint: string
  quip: string
}

const BETS = [10, 20, 50, 100]

const OUTSIDE_BETS: OutsideBet[] = [
  {
    kind: 'red',
    label: 'Rouge',
    hint: '1:1',
    quip: 'Les marchés montent. Ça ne dure jamais.',
  },
  {
    kind: 'black',
    label: 'Noir',
    hint: '1:1',
    quip: 'Les marchés tombent. Là, ça peut durer.',
  },
  {
    kind: 'even',
    label: 'Pair',
    hint: '1:1',
    quip: 'La parité, comme le dollar face à l’euro.',
  },
  {
    kind: 'odd',
    label: 'Impair',
    hint: '1:1',
    quip: 'Les chiffres impairs, comme les plans de sauvetage.',
  },
  {
    kind: 'low',
    label: 'Manque',
    hint: '1–18',
    quip: 'Les petites capitalisations, avant la chute.',
  },
  {
    kind: 'high',
    label: 'Passe',
    hint: '19–36',
    quip: 'Les grandes banques, avant la nationalisation.',
  },
]

const BET_LABELS: Record<RouletteBetKind, string> = {
  red: 'Rouge',
  black: 'Noir',
  even: 'Pair',
  odd: 'Impair',
  low: 'Manque (1–18)',
  high: 'Passe (19–36)',
  straight: 'Plein',
}

const WHEEL_NUMBERS = Array.from({ length: 37 }, (_, value) => value)
const WHEEL_STEP = 100 / 37
const WHEEL_GRADIENT = (() => {
  const stops = WHEEL_NUMBERS.map((value) => {
    const color = numberColor(value)
    const fill = color === 'red' ? '#b3261e' : color === 'black' ? '#151b20' : '#1f7a4d'
    return `${fill} ${value * WHEEL_STEP}% ${(value + 1) * WHEEL_STEP}%`
  })
  return `conic-gradient(from -${WHEEL_STEP / 2}%, ${stops.join(', ')})`
})()

function colorLabel(value: number) {
  const color = numberColor(value)
  if (color === 'red') return 'rouge'
  if (color === 'black') return 'noir'
  return 'vert'
}

export default function Roulette({ bankroll, onBankroll }: GameProps) {
  const [kind, setKind] = useState<RouletteBetKind>('red')
  const [number, setNumber] = useState(17)
  const [bet, setBet] = useState(20)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [history, setHistory] = useState<number[]>([])
  const [angle, setAngle] = useState(0)
  const [message, setMessage] = useState(
    'Choisis une mise extérieure ou un numéro. Le zéro porte le nom de Lehman.',
  )
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function chooseNumber(value: number) {
    if (spinning) return
    setNumber(value)
    setKind('straight')
    setMessage(`Plein ${value} sélectionné. 35 contre 1, comme un CDS sur Lehman.`)
  }

  function chooseOutside(outside: OutsideBet) {
    if (spinning) return
    setKind(outside.kind)
    setMessage(`${outside.label} · ${outside.quip}`)
  }

  function spin() {
    if (spinning) return
    if (bankroll < bet) {
      setMessage('Fonds insuffisants. Le contribuable peut te renflouer.')
      return
    }

    const outcome = spinWheel()
    const currentBet: RouletteBet = {
      kind,
      number: kind === 'straight' ? number : undefined,
    }

    onBankroll(-bet)
    setSpinning(true)
    setResult(null)
    setMessage('La bille tourne. Les banques centrales retiennent leur souffle.')

    const step = 360 / 37
    const target = 360 - (outcome + 0.5) * step
    setAngle((current) => current + 360 * 4 + target)

    timer.current = setTimeout(() => {
      const won = betWins(currentBet, outcome)
      const payout = won ? bet * payoutMultiplier(currentBet) : 0

      if (payout > 0) onBankroll(payout)
      setSpinning(false)
      setResult(outcome)
      setHistory((current) => [outcome, ...current].slice(0, 8))

      if (outcome === 0) {
        setMessage(
          won
            ? `Zéro pile ! ${formatJetons(payout)}. Tu as misé sur Lehman et tu as été payé.`
            : 'Zéro. Lehman Brothers. La maison rafle la mise et l’État renfloue.',
        )
        return
      }

      if (won) {
        setMessage(
          currentBet.kind === 'straight'
            ? `Plein ${outcome} ! 35 contre 1 : ${formatJetons(payout)}. Un CDS sur Lehman.`
            : `${outcome} ${colorLabel(outcome)}. Gagné : ${formatJetons(payout)}. La Fed arrose.`,
        )
        return
      }

      setMessage(`${outcome} ${colorLabel(outcome)}. Perdu. Les subprimes ont encore frappé.`)
    }, 1100)
  }

  return (
    <div className="roulette">
      <div className="game-head">
        <div>
          <p className="game-kicker">Table 02 · Roulette européenne</p>
          <h2>La bille de la Fed</h2>
          <p className="game-note">
            Un seul zéro, vert, au nom de Lehman. Les mises extérieures paient 1:1, le plein 35:1.
          </p>
        </div>
        <div className="roulette-wheel-wrap" aria-hidden="true">
          <span className="roulette-pointer" />
          <div
            className={`roulette-wheel${spinning ? ' is-spinning' : ''}`}
            style={{ background: WHEEL_GRADIENT, transform: `rotate(${angle}deg)` }}
          />
          <span className="roulette-hub">37</span>
        </div>
      </div>

      <div className="roulette-layout">
        <div className="roulette-table">
          <div className="roulette-scroll">
            <div className="roulette-grid">
              {WHEEL_NUMBERS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`roulette-number ${numberColor(value)}${kind === 'straight' && number === value ? ' is-selected' : ''}`}
                  onClick={() => chooseNumber(value)}
                  disabled={spinning}
                  aria-label={`Plein ${value}`}
                  aria-pressed={kind === 'straight' && number === value}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div className="outside-bets">
            {OUTSIDE_BETS.map((outside) => (
              <button
                key={outside.kind}
                type="button"
                className={`outside-bet${kind === outside.kind ? ' is-selected' : ''}`}
                onClick={() => chooseOutside(outside)}
                disabled={spinning}
                aria-pressed={kind === outside.kind}
              >
                <span>{outside.label}</span>
                <small>{outside.hint}</small>
              </button>
            ))}
          </div>
        </div>

        <aside className="roulette-side">
          <div className="roulette-bet">
            <span>Mise sélectionnée</span>
            <strong>{BET_LABELS[kind]}</strong>
            <small>{kind === 'straight' ? `Numéro ${number}` : 'Mise extérieure'}</small>
          </div>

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
          </div>

          <button
            type="button"
            className="btn btn--gold"
            onClick={spin}
            disabled={spinning || bankroll < bet}
          >
            {spinning ? 'La bille tourne...' : `Lancer la bille · ${bet}`}
          </button>

          <div className="roulette-result">
            <span>Dernier tirage</span>
            <strong className={result !== null ? numberColor(result) : ''}>
              {result !== null ? result : '—'}
            </strong>
          </div>

          <p className="game-note" aria-live="polite">{message}</p>

          <div className="roulette-history" aria-label="Derniers tirages">
            {history.length ? (
              history.map((value, index) => (
                <span key={`${value}-${index}`} className={`history-chip ${numberColor(value)}`}>
                  {value}
                </span>
              ))
            ) : (
              <span className="game-note">Aucun tirage.</span>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
