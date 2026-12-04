import type { Avatar } from '../avatar/api'

const authPath = '/api/v1/auth'

export const authUnavailable = import.meta.env.DEV
  ? 'Le service de connexion ne répond pas. Lancez ./run --backend-only dans le terminal.'
  : 'Le service de connexion est momentanément indisponible.'

export type Mode = 'login' | 'register'
export type Account = { username: string; year: number }

type Credentials = { username: string; password: string; avatar?: Avatar }
type Csrf = { headerName: string; token: string }

export class AuthError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`Réponse d’authentification ${status}`)
    this.status = status
  }
}

export async function readSession(signal: AbortSignal): Promise<Account | null> {
  const response = await fetch(`${authPath}/session`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  if (response.status === 401) return null
  if (!response.ok) throw new AuthError(response.status)
  return response.json()
}

export async function submit(path: string, method: 'POST' | 'PUT', payload?: object, cancellation?: AbortSignal) {
  const timeout = AbortSignal.timeout(12_000)
  const signal = cancellation ? AbortSignal.any([cancellation, timeout]) : timeout
  const challenge = await fetch(`${authPath}/csrf`, { signal })
  if (!challenge.ok) throw new AuthError(challenge.status)

  const { headerName, token }: Csrf = await challenge.json()
  const response = await fetch(path, {
    method,
    headers: {
      [headerName]: token,
      ...(payload ? { 'Content-Type': 'application/json' } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
    signal,
  })
  if (!response.ok) throw new AuthError(response.status)
  return response
}

export async function authenticate(mode: Mode, credentials: Credentials, signal: AbortSignal): Promise<Account> {
  return (await submit(`${authPath}/${mode}`, 'POST', credentials, signal)).json()
}

export async function logout() {
  await submit(`${authPath}/logout`, 'POST')
}

export async function saveProgress(year: number): Promise<number> {
  const saved: { year: number } = await (await submit('/api/v1/progress', 'PUT', { year })).json()
  return saved.year
}
