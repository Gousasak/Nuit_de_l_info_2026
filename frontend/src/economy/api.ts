import { AuthError, submit } from '../auth/api'

const path = '/api/v1/economy'

export type Wallet = {
  balance: number
  version: number
  outfit: string
  vehicle: string
  owned: string[]
}

export type Item = { id: string; label: string; price: number; vehicle: boolean }

async function read<T>(resource: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path + resource, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  if (!response.ok) throw new AuthError(response.status)
  return response.json()
}

export const readWallet = (signal: AbortSignal) => read<Wallet>('/wallet', signal)
export const readCatalog = (signal: AbortSignal) => read<Item[]>('/catalog', signal)

export async function equipItem(id: string): Promise<Wallet> {
  return (await submit(`${path}/equipment/${encodeURIComponent(id)}`, 'PUT')).json()
}

export async function drawEchoes(drawId: string, stake: number): Promise<{ symbols: string; winnings: number; wallet: Wallet }> {
  const url = `${path}/echoes/${drawId}`
  const response = stake === 1 ? await submit(url, 'PUT') : await submit(`${url}/stake`, 'PUT', { stake })
  return response.json()
}

const format = new Intl.NumberFormat('fr-FR')

export function leoMoney(n: number) {
  return `${format.format(n)} LeoMoney`
}

export type KrachCommand = {
  action: 'roulette' | 'slots' | 'deal' | 'hit' | 'stand'
  stake?: number
  bet?: string
  number?: number
}

export type KrachResult = { values: string[]; net: number; dealer: string[] | null; active: boolean | null }
type KrachRound<T> = { result: T; wallet: Wallet }

export const readBlackjack = (signal: AbortSignal) => read<KrachRound<KrachResult | null>>('/krach/blackjack', signal)

export async function playKrach(id: string, command: KrachCommand): Promise<KrachRound<KrachResult>> {
  return (await submit(`${path}/krach/${id}`, 'PUT', command)).json()
}
