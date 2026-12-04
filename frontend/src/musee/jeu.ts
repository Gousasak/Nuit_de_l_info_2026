import { carte, centreCase, estPraticable, marqueursAnnexes } from './cartes'
import { epoques } from './epoques'
import { estSalle, pages, type Portail, type Salle } from './pages'

export const directions = {
  ArrowUp: { x: 0, y: -1, label: 'Haut', symbol: '↑' },
  ArrowLeft: { x: -1, y: 0, label: 'Gauche', symbol: '←' },
  ArrowDown: { x: 0, y: 1, label: 'Bas', symbol: '↓' },
  ArrowRight: { x: 1, y: 0, label: 'Droite', symbol: '→' },
} as const

export type Direction = keyof typeof directions
export type Sortie = 'accueil' | Salle
export type PortailDuPlan = Portail & { position: number; x: number; y: number }

export const plans = epoques.map(({ year, tracteur }, escale) => {
  const sorties = pages[year].portails
  const plan = carte(tracteur, escale, sorties.length - 1)
  let annexe = 0
  const portails: PortailDuPlan[] = sorties.map((portail) => {
    const marqueur = portail.sens === 'avant' || portail.sens === 'fin' ? 'P' : marqueursAnnexes[annexe++]
    const position = plan.cells.indexOf(marqueur)
    if (position < 0) throw new Error(`Emplacement de portail manquant en ${year}.`)
    return { ...portail, position, ...centreCase(position, plan.width) }
  })
  return { ...plan, portails, year }
})

export function portailAccessible(portail: Portail, anneeAtteinte: number) {
  return portail.requiert === undefined || portail.requiert <= anneeAtteinte
}

type Point = { x: number; y: number }

export type Jeu = Point & {
  escale: number
  angle: number
  termine: boolean
  sortie?: Sortie
}

export type Passage = { id: string; year: number; finale: boolean }
export type Checkpoint = { jeu: Jeu; anneeAtteinte: number; passages?: Passage[] }

export function premiereCase(escale: number): Jeu {
  const { width, spawn } = plans[escale]
  const centre = centreCase(spawn, width)
  return { ...centre, escale, angle: centre.x < width / 2 ? 0 : 180, termine: false }
}

const rayonTracteur = .33
const rayonPortail = .32
const pasMaximum = .125

function peutRouler(x: number, y: number, cells: string, width: number) {
  const gauche = Math.floor(x - rayonTracteur)
  const droite = Math.floor(x + rayonTracteur)
  if (gauche < 0 || droite >= width) return false
  const haut = Math.floor(y - rayonTracteur) * width
  const bas = Math.floor(y + rayonTracteur) * width
  return estPraticable(cells[haut + gauche]) && estPraticable(cells[haut + droite]) &&
    estPraticable(cells[bas + gauche]) && estPraticable(cells[bas + droite])
}

export function avancer(actuel: Jeu, commande: Direction | Point, distance: number, anneeAtteinte: number): Jeu {
  if (actuel.termine || actuel.sortie || distance <= 0) return actuel
  const { cells, width, portails } = plans[actuel.escale]
  const axe = typeof commande === 'string' ? directions[commande] : commande
  const longueur = Math.hypot(axe.x, axe.y)
  if (longueur === 0) return actuel

  const pas = Math.ceil(distance / pasMaximum)
  const dx = axe.x * distance / (longueur * pas)
  const dy = axe.y * distance / (longueur * pas)
  let { x, y, angle } = actuel

  for (let i = 0; i < pas; i++) {
    const avant = { x, y }
    if (peutRouler(x + dx, y, cells, width)) x += dx
    if (peutRouler(x, y + dy, cells, width)) y += dy
    if (x === avant.x && y === avant.y) break

    angle = Math.atan2(y - avant.y, x - avant.x) * 180 / Math.PI
    const portail = portails.find((entree) => Math.hypot(x - entree.x, y - entree.y) <= rayonPortail &&
      portailAccessible(entree, anneeAtteinte))
    if (!portail) continue
    if (portail.sens === 'fin') return { ...actuel, x, y, angle, termine: true }
    if (portail.cible === 'accueil' || estSalle(portail.cible)) {
      return { ...actuel, ...avant, angle, sortie: portail.cible }
    }

    const prochaineEscale = epoques.findIndex(({ year }) => year === Number(portail.cible))
    if (prochaineEscale >= 0) return premiereCase(prochaineEscale)
  }

  return x === actuel.x && y === actuel.y ? actuel : { ...actuel, x, y, angle }
}
