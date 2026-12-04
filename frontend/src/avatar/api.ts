import { AuthError, submit } from '../auth/api'

export type Avatar = {
  name: string
  gender: 'neutre' | 'feminin' | 'masculin'
  skinColor: string
  hairColor: string
  hairStyle: 'court' | 'long' | 'boucle' | 'rase'
  outfitColor: string
  accessory: 'aucun' | 'lunettes' | 'casquette'
}

export function initialAvatar(name: string): Avatar {
  return { name, gender: 'neutre', skinColor: '#bd815c', hairColor: '#412925', hairStyle: 'court', outfitColor: '#b04d24', accessory: 'aucun' }
}

export async function readAvatar(signal: AbortSignal): Promise<Avatar | null> {
  const response = await fetch('/api/v1/avatar', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new AuthError(response.status)
  return response.json()
}

export async function saveAvatar(avatar: Avatar, signal: AbortSignal): Promise<Avatar> {
  return (await submit('/api/v1/avatar', 'PUT', avatar, signal)).json()
}

export async function changePassword(currentPassword: string, newPassword: string, signal: AbortSignal) {
  await submit('/api/v1/auth/password', 'PUT', { currentPassword, newPassword }, signal)
}
