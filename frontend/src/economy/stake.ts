// The server stores returns as integers and the largest gross return is 36 times the stake.
const MAX_STAKE = Math.floor(2_147_483_647 / 36)

export function maximumStake(balance = 0) {
  return Math.min(balance, MAX_STAKE)
}

export function validStake(stake: number, max: number) {
  return Number.isInteger(stake) && stake >= 1 && stake <= max
}
