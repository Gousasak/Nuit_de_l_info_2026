import { epoques } from './epoques'

export const ANNEES = [2006, 2008, 2011, 2016, 2019, 2020, 2024, 2025, 2026, 2027, 2035, 2038, 2046] as const

export type Annee = (typeof ANNEES)[number]
const salles = ['salle-2008', 'salle-2019', 'salle-2024'] as const
export type Salle = (typeof salles)[number]
export type PageId = 'accueil' | Salle | `${Annee}`
export type Sens = 'avant' | 'retour' | 'raccourci' | 'annexe' | 'fin'

export function estSalle(page: string): page is Salle {
  return salles.some((salle) => salle === page)
}

export type Portail = {
  cible: PageId
  sens: Sens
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
    { cible: '2008', sens: 'avant' },
    { cible: 'accueil', sens: 'retour' },
    { cible: '2011', sens: 'raccourci', requiert: 2011 },
  ],
  2008: [
    { cible: '2011', sens: 'avant' },
    { cible: '2006', sens: 'retour' },
    { cible: 'accueil', sens: 'retour' },
    { cible: 'salle-2008', sens: 'annexe' },
  ],
  2011: [
    { cible: '2016', sens: 'avant' },
    { cible: '2008', sens: 'retour' },
    { cible: '2006', sens: 'retour' },
  ],
  2016: [
    { cible: '2019', sens: 'avant' },
    { cible: '2011', sens: 'retour' },
    { cible: '2008', sens: 'retour' },
    { cible: 'accueil', sens: 'retour' },
  ],
  2019: [
    { cible: '2020', sens: 'avant' },
    { cible: '2016', sens: 'retour' },
    { cible: '2011', sens: 'retour' },
    { cible: 'salle-2019', sens: 'annexe' },
  ],
  2020: [
    { cible: '2024', sens: 'avant' },
    { cible: '2019', sens: 'retour' },
    { cible: '2016', sens: 'retour' },
    { cible: '2006', sens: 'retour' },
  ],
  2024: [
    { cible: '2025', sens: 'avant' },
    { cible: '2020', sens: 'retour' },
    { cible: 'salle-2024', sens: 'annexe' },
  ],
  2025: [
    { cible: '2026', sens: 'avant' },
    { cible: '2024', sens: 'retour' },
    { cible: '2019', sens: 'retour' },
    { cible: '2027', sens: 'raccourci', requiert: 2027 },
  ],
  2026: [
    { cible: '2027', sens: 'avant' },
    { cible: '2025', sens: 'retour' },
    { cible: '2020', sens: 'retour' },
    { cible: '2016', sens: 'retour' },
  ],
  2027: [
    { cible: '2035', sens: 'avant' },
    { cible: '2026', sens: 'retour' },
    { cible: '2025', sens: 'retour' },
    { cible: '2020', sens: 'retour' },
  ],
  2035: [
    { cible: '2038', sens: 'avant' },
    { cible: '2027', sens: 'retour' },
    { cible: '2026', sens: 'retour' },
    { cible: '2025', sens: 'retour' },
  ],
  2038: [
    { cible: '2046', sens: 'avant' },
    { cible: '2035', sens: 'retour' },
    { cible: '2027', sens: 'retour' },
    { cible: '2026', sens: 'retour' },
  ],
  2046: [
    { cible: 'accueil', sens: 'fin' },
    { cible: '2038', sens: 'retour' },
    { cible: '2035', sens: 'retour' },
    { cible: '2027', sens: 'retour' },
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
  'salle-2008': { titre: 'Casino Le Krach', portails: [] },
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
