import { carte } from './cartes'
import { epoques } from './epoques'

export const directions = {
  ArrowUp: { x: 0, y: -1, label: 'Haut', symbol: '↑' },
  ArrowLeft: { x: -1, y: 0, label: 'Gauche', symbol: '←' },
  ArrowDown: { x: 0, y: 1, label: 'Bas', symbol: '↓' },
  ArrowRight: { x: 1, y: 0, label: 'Droite', symbol: '→' },
} as const

export type Direction = keyof typeof directions

const plans = epoques.map(({ tracteur }) => carte(tracteur))

export type Jeu = {
  escale: number
  position: number
  progression: number
  direction: Direction
  orientation: Direction
  termine: boolean
}

export type Checkpoint = { jeu: Jeu; anneeAtteinte: number }

export function premiereCase(escale: number): Jeu {
  const direction: Direction = epoques[escale].tracteur.mirrorX ? 'ArrowLeft' : 'ArrowRight'
  return {
    escale,
    position: plans[escale].spawn,
    progression: 0,
    direction,
    orientation: direction,
    termine: false,
  }
}

export function avancer(actuel: Jeu, commande: Direction, distance: number): Jeu {
  if (actuel.termine) return actuel
  const { cells, width } = plans[actuel.escale]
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
  if (cells[cible] === 'P') {
    return actuel.escale + 1 < epoques.length
      ? premiereCase(actuel.escale + 1)
      : { ...actuel, direction, orientation: direction, position: cible, progression: 0, termine: true }
  }
  const arrivee = { ...actuel, direction, orientation: direction, position: cible, progression: 0 }
  return progression > 1 ? avancer(arrivee, commande, progression - 1) : arrivee
}
