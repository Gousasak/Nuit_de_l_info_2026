import type { Avatar } from '../avatar/api'
import type { Wallet } from '../economy/api'
import type { Passage } from '../musee/jeu'

const authPath = '/api/v1/auth'

export const authUnavailable = import.meta.env.DEV
  ? 'Le service de connexion ne répond pas. Lancez ./run --backend-only dans le terminal.'
  : 'Le service de connexion est momentanément indisponible.'

export type Mode = 'login' | 'register'
export type AccountTimeline = {
  welcomePending: boolean
  closeAt: string | null
  retentionDays: number | null
  remindedAt: string | null
}
export type Account = { username: string; year: number; administrator?: boolean; timeline?: AccountTimeline }
export type ClosedAccount = { username: string; closedAt: string; purgeAt: string; year: number; avatar: Avatar | null }
export type RequestStatus = 'SENT' | 'REVIEW' | 'PAUSED' | 'APPROVED' | 'REJECTED'
export type AccountRequest = { id: string; username: string; status: RequestStatus; updatedAt: string }
export const requestLabels: Record<RequestStatus, string> = {
  SENT: 'Envoyée, en attente',
  REVIEW: 'En cours',
  PAUSED: 'En pause',
  APPROVED: 'Validée',
  REJECTED: 'Refusée',
}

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
  if (response.status === 401 || response.status === 403) return null
  if (!response.ok) throw new AuthError(response.status)
  return response.json()
}

export async function submit(path: string, method: 'POST' | 'PUT' | 'DELETE', payload?: object, cancellation?: AbortSignal) {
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

export async function authenticate(mode: Mode, credentials: Credentials, signal: AbortSignal): Promise<Account | AccountRequest | ClosedAccount> {
  return (await submit(`${authPath}/${mode}`, 'POST', credentials, signal)).json()
}

export async function logout() {
  await submit(`${authPath}/logout`, 'POST')
}

export async function saveProgress({ year, finale, id }: Passage): Promise<{ year: number; wallet: Wallet }> {
  return (await submit('/api/v1/progress', 'PUT', { year, finale, completionId: id })).json()
}

export async function resetProgress(): Promise<number> {
  const reset: { year: number } = await (await submit('/api/v1/progress', 'DELETE')).json()
  return reset.year
}

export async function readTracking(signal: AbortSignal): Promise<AccountRequest | null> {
  const response = await fetch(`${authPath}/tracking`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new AuthError(response.status)
  return response.json()
}

export async function readRequests(signal: AbortSignal): Promise<AccountRequest[]> {
  const response = await fetch(`${authPath}/admin/requests`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  if (!response.ok) throw new AuthError(response.status)
  return response.json()
}

export async function decideRequest(id: string, status: RequestStatus): Promise<AccountRequest> {
  return (await submit(`${authPath}/admin/requests/${id}`, 'PUT', { status })).json()
}

export async function scheduleClosure(closeAt: string, retention: FormDataEntryValue | null): Promise<AccountTimeline> {
  return (await submit(`${authPath}/closure`, 'PUT', { closeAt, retention })).json()
}

export async function cancelClosure(): Promise<AccountTimeline> {
  return (await submit(`${authPath}/closure`, 'DELETE')).json()
}

export async function acknowledgeWelcome() {
  await submit(`${authPath}/welcome`, 'POST')
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value))
}
