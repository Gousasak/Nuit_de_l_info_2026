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

export async function drawEchoes(drawId: string): Promise<{ symbols: string; winnings: number; wallet: Wallet }> {
  return (await submit(`${path}/echoes/${drawId}`, 'PUT')).json()
}

const format = new Intl.NumberFormat('fr-FR')

export function jetons(n: number) {
  return `${format.format(n)} ${n === 1 ? 'jeton' : 'jetons'}`
}
