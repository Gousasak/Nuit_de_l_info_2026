const authPath = '/api/v1/auth'

export const authUnavailable = import.meta.env.DEV
  ? 'Le service de connexion ne répond pas. Lancez ./run --backend-only dans le terminal.'
  : 'Le service de connexion est momentanément indisponible.'

export type Mode = 'login' | 'register'
export type Account = { username: string }

type Credentials = { username: string; password: string }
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

async function submit(path: Mode | 'logout', credentials?: Credentials, cancellation?: AbortSignal) {
  const timeout = AbortSignal.timeout(12_000)
  const signal = cancellation ? AbortSignal.any([cancellation, timeout]) : timeout
  const challenge = await fetch(`${authPath}/csrf`, { signal })
  if (!challenge.ok) throw new AuthError(challenge.status)

  const { headerName, token }: Csrf = await challenge.json()
  const response = await fetch(`${authPath}/${path}`, {
    method: 'POST',
    headers: {
      [headerName]: token,
      ...(credentials ? { 'Content-Type': 'application/json' } : {}),
    },
    body: credentials ? JSON.stringify(credentials) : undefined,
    signal,
  })
  if (!response.ok) throw new AuthError(response.status)
  return response
}

export async function authenticate(mode: Mode, credentials: Credentials, signal: AbortSignal): Promise<Account> {
  return (await submit(mode, credentials, signal)).json()
}

export async function logout() {
  await submit('logout')
}
