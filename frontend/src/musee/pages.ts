import { epoques } from './epoques'

export const ANNEES = [2006, 2008, 2011, 2016, 2019, 2020, 2024, 2025, 2026, 2027, 2035, 2038, 2046] as const

export type Annee = (typeof ANNEES)[number]
export type PageId = 'accueil' | 'salle-2008' | 'salle-2019' | 'salle-2024' | `${Annee}`
export type Sens = 'avant' | 'retour' | 'raccourci' | 'annexe' | 'fin'

export type Portail = {
  cible: PageId
  sens: Sens
  /** Position horizontale en pourcentage de la scène. */
  x: number
  /** Position verticale en pourcentage de la scène. */
  y: number
  /** Année à avoir visitée pour débloquer un raccourci. */
  requiert?: Annee
}

export type Page = {
  titre: string
  description?: string
  annee?: Annee
  portails: Portail[]
}

const portailsParAnnee: Record<Annee, Portail[]> = {
  2006: [
    { cible: '2008', sens: 'avant', x: 79, y: 31 },
    { cible: 'accueil', sens: 'retour', x: 63, y: 58 },
    { cible: '2011', sens: 'raccourci', x: 88, y: 67, requiert: 2008 },
  ],
  2008: [
    { cible: '2011', sens: 'avant', x: 78, y: 29 },
    { cible: '2006', sens: 'retour', x: 60, y: 56 },
    { cible: 'accueil', sens: 'retour', x: 74, y: 76 },
    { cible: 'salle-2008', sens: 'annexe', x: 90, y: 58 },
  ],
  2011: [
    { cible: '2016', sens: 'avant', x: 80, y: 33 },
    { cible: '2008', sens: 'retour', x: 61, y: 58 },
    { cible: '2006', sens: 'retour', x: 70, y: 78 },
  ],
  2016: [
    { cible: '2019', sens: 'avant', x: 78, y: 28 },
    { cible: '2011', sens: 'retour', x: 59, y: 54 },
    { cible: '2008', sens: 'retour', x: 71, y: 76 },
    { cible: 'accueil', sens: 'retour', x: 89, y: 57 },
  ],
  2019: [
    { cible: '2020', sens: 'avant', x: 80, y: 30 },
    { cible: '2016', sens: 'retour', x: 60, y: 55 },
    { cible: '2011', sens: 'retour', x: 72, y: 77 },
    { cible: 'salle-2019', sens: 'annexe', x: 90, y: 56 },
  ],
  2020: [
    { cible: '2024', sens: 'avant', x: 77, y: 29 },
    { cible: '2019', sens: 'retour', x: 59, y: 57 },
    { cible: '2016', sens: 'retour', x: 70, y: 78 },
    { cible: '2006', sens: 'retour', x: 89, y: 55 },
  ],
  2024: [
    { cible: '2025', sens: 'avant', x: 79, y: 30 },
    { cible: '2020', sens: 'retour', x: 60, y: 56 },
    { cible: 'salle-2024', sens: 'annexe', x: 90, y: 58 },
  ],
  2025: [
    { cible: '2026', sens: 'avant', x: 80, y: 32 },
    { cible: '2024', sens: 'retour', x: 60, y: 57 },
    { cible: '2019', sens: 'retour', x: 72, y: 77 },
    { cible: '2027', sens: 'raccourci', x: 90, y: 67, requiert: 2026 },
  ],
  2026: [
    { cible: '2027', sens: 'avant', x: 78, y: 30 },
    { cible: '2025', sens: 'retour', x: 60, y: 55 },
    { cible: '2020', sens: 'retour', x: 71, y: 77 },
    { cible: '2016', sens: 'retour', x: 90, y: 58 },
  ],
  2027: [
    { cible: '2035', sens: 'avant', x: 79, y: 31 },
    { cible: '2026', sens: 'retour', x: 59, y: 56 },
    { cible: '2025', sens: 'retour', x: 71, y: 78 },
    { cible: '2020', sens: 'retour', x: 89, y: 57 },
  ],
  2035: [
    { cible: '2038', sens: 'avant', x: 78, y: 28 },
    { cible: '2027', sens: 'retour', x: 60, y: 55 },
    { cible: '2026', sens: 'retour', x: 72, y: 76 },
    { cible: '2025', sens: 'retour', x: 90, y: 56 },
  ],
  2038: [
    { cible: '2046', sens: 'avant', x: 80, y: 32 },
    { cible: '2035', sens: 'retour', x: 60, y: 56 },
    { cible: '2027', sens: 'retour', x: 71, y: 74 },
    { cible: '2026', sens: 'retour', x: 89, y: 55 },
  ],
  2046: [
    { cible: 'accueil', sens: 'fin', x: 79, y: 29 },
    { cible: '2038', sens: 'retour', x: 60, y: 56 },
    { cible: '2035', sens: 'retour', x: 72, y: 75 },
    { cible: '2027', sens: 'retour', x: 89, y: 57 },
  ],
}

function pageDepuisEpoque(annee: Annee): Page {
  const epoque = epoques.find((candidate) => candidate.year === annee)
  if (!epoque) throw new Error(`Époque introuvable : ${annee}`)

  return {
    annee,
    titre: epoque.title,
    description: epoque.description,
    portails: portailsParAnnee[annee],
  }
}

export const pages: Record<string, Page> = {
  accueil: { titre: 'Accueil', portails: [] },
  'salle-2008': { titre: 'Salle 2008', portails: [] },
  'salle-2019': { titre: 'Salle 2019', portails: [] },
  'salle-2024': { titre: 'Casino des échos', portails: [] },
}

for (const annee of ANNEES) {
  pages[String(annee) as PageId] = pageDepuisEpoque(annee)
}

for (const [id, page] of Object.entries(pages)) {
  for (const portail of page.portails) {
    if (!(portail.cible in pages)) {
      throw new Error(`Portail invalide : ${id} → ${portail.cible}`)
    }
  }
}

for (const annee of ANNEES) {
  const avant = pages[String(annee) as PageId].portails.filter((portail) => portail.sens === 'avant')
  if (avant.length > 1) throw new Error(`Plusieurs portails avant pour ${annee}`)
}
