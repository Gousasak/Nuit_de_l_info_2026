import { carte, marqueursAnnexes } from './cartes'
import { epoques } from './epoques'
import { pages, type PageId, type Portail } from './pages'

export const directions = {
  ArrowUp: { x: 0, y: -1, label: 'Haut', symbol: '↑' },
  ArrowLeft: { x: -1, y: 0, label: 'Gauche', symbol: '←' },
  ArrowDown: { x: 0, y: 1, label: 'Bas', symbol: '↓' },
  ArrowRight: { x: 1, y: 0, label: 'Droite', symbol: '→' },
} as const

export type Direction = keyof typeof directions
export type Sortie = Extract<PageId, 'accueil' | `salle-${string}`>
export type PortailDuPlan = Portail & { position: number }

export const plans = epoques.map(({ year, tracteur }, escale) => {
  const sorties = pages[year].portails
  const plan = carte(tracteur, escale, sorties.length - 1)
  let annexe = 0
  const portails: PortailDuPlan[] = sorties.map((portail) => {
    const marqueur = portail.sens === 'avant' || portail.sens === 'fin' ? 'P' : marqueursAnnexes[annexe++]
    const position = plan.cells.indexOf(marqueur)
    if (position < 0) throw new Error(`Emplacement de portail manquant en ${year}.`)
    return { ...portail, position }
  })
  return { ...plan, portails }
})

export function portailAccessible(portail: Portail, anneeAtteinte: number) {
  return portail.requiert === undefined || portail.requiert <= anneeAtteinte
}

export type Jeu = {
  escale: number
  position: number
  progression: number
  direction: Direction
  orientation: Direction
  termine: boolean
  sortie?: Sortie
}

export type Checkpoint = { jeu: Jeu; anneeAtteinte: number }

export function premiereCase(escale: number): Jeu {
  const { cells, width, spawn } = plans[escale]
  const direction = (Object.keys(directions) as Direction[]).find((key) => {
    const { x, y } = directions[key]
    return cells[spawn + x + width * y] !== '#'
  }) ?? 'ArrowRight'

  return { escale, position: spawn, progression: 0, direction, orientation: direction, termine: false }
}

export function avancer(actuel: Jeu, commande: Direction, distance: number, anneeAtteinte: number): Jeu {
  if (actuel.termine || actuel.sortie) return actuel
  const { cells, width, portails } = plans[actuel.escale]
  const axe = directions[commande]
  const precedent = directions[actuel.direction]
  const inverse = axe.x === -precedent.x && axe.y === -precedent.y

  if (actuel.progression > 0 && inverse) {
    return { ...actuel, orientation: commande, progression: Math.max(0, actuel.progression - distance) }
  }

  const direction = actuel.progression > 0 ? actuel.direction : commande
  const { x, y } = directions[direction]
  const cible = actuel.position + x + y * width

  if (!cells[cible] || cells[cible] === '#') return actuel

  const progression = actuel.progression + distance
  if (progression < 1) return { ...actuel, progression, direction, orientation: direction }

  const arrivee = { ...actuel, direction, orientation: direction, position: cible, progression: 0 }
  const portail = portails.find((entree) => entree.position === cible)
  if (portail && portailAccessible(portail, anneeAtteinte)) {
    if (portail.sens === 'fin') return { ...arrivee, termine: true }
    if (portail.cible === 'accueil' || portail.cible === 'salle-2019' || portail.cible === 'salle-2024') {
      // Au retour d’une salle, le tracteur attend devant le portail.
      return { ...arrivee, position: actuel.position, sortie: portail.cible }
    }

    const prochaineEscale = epoques.findIndex(({ year }) => year === Number(portail.cible))
    if (prochaineEscale >= 0) return premiereCase(prochaineEscale)
  }

  return progression > 1 ? avancer(arrivee, commande, progression - 1, anneeAtteinte) : arrivee
}
