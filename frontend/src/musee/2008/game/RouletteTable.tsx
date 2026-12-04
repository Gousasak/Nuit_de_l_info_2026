import { numberColor, ROULETTE_NUMBERS, type RouletteBetKind } from './wheel'

export type OutsideBet = {
  kind: Exclude<RouletteBetKind, 'straight'>
  label: string
  hint: string
  quip: string
}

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

type Props = {
  kind: RouletteBetKind
  number: number
  disabled: boolean
  onNumber: (value: number) => void
  onOutside: (bet: OutsideBet) => void
}

export default function RouletteTable({ kind, number, disabled, onNumber, onOutside }: Props) {
  return (
    <div className="roulette-table">
      <div className="roulette-scroll">
        <div className="roulette-grid" role="group" aria-label="Paris sur un numéro">
          {ROULETTE_NUMBERS.map((value) => (
            <button
              key={value}
              type="button"
              className={`roulette-number ${numberColor(value)}${kind === 'straight' && number === value ? ' is-selected' : ''}`}
              onClick={() => onNumber(value)}
              disabled={disabled}
              aria-label={`Plein ${value}`}
              aria-pressed={kind === 'straight' && number === value}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="outside-bets" role="group" aria-label="Paris extérieurs">
        {OUTSIDE_BETS.map((outside) => (
          <button
            key={outside.kind}
            type="button"
            className={`outside-bet${kind === outside.kind ? ' is-selected' : ''}`}
            onClick={() => onOutside(outside)}
            disabled={disabled}
            aria-pressed={kind === outside.kind}
          >
            <span>{outside.label}</span>
            <small>{outside.hint}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
