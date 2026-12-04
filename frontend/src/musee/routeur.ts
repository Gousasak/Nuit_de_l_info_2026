import { ANNEES, type Annee, type PageId } from './pages'

export function pageDepuisHash(hash: string): PageId {
  const brut = hash.replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '')

  if (brut === '') return 'accueil'
  if (brut === 'salle-2019') return 'salle-2019'
  // Compatibilité avec l'ancienne URL de visite.
  if (brut === 'visite') return '2006'

  const correspondance = /^epoque\/(\d{4})$/.exec(brut)
  if (correspondance) {
    const annee = Number(correspondance[1])
    if ((ANNEES as readonly number[]).includes(annee)) return String(annee) as `${Annee}`
  }

  return 'accueil'
}

export function hashDepuisPage(id: PageId): string {
  if (id === 'accueil') return '#/'
  if (id === 'salle-2019') return '#/salle-2019'
  return `#/epoque/${id}`
}

export function naviguer(id: PageId): void {
  const hash = hashDepuisPage(id)
  if (window.location.hash === hash) return
  window.location.hash = hash
}
