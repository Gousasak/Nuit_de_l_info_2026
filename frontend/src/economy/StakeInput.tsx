import './StakeInput.css'

type Props = {
  stake: number
  max: number
  disabled?: boolean
  onStake: (stake: number) => void
}

export default function StakeInput({ stake, max, disabled, onStake }: Props) {
  return (
    <label className="stake-input">
      Mise en LeoMoney
      <input
        type="number"
        min={1}
        max={max}
        step={1}
        required
        disabled={disabled || max < 1}
        value={Number.isNaN(stake) ? '' : stake}
        onChange={(event) => onStake(event.currentTarget.valueAsNumber)}
      />
    </label>
  )
}
