import { carte } from './cartes'
import { epoques } from './epoques'

export const directions = {
  ArrowUp: { x: 0, y: -1, angle: -90, label: 'Haut', symbol: '↑' },
  ArrowLeft: { x: -1, y: 0, angle: 180, label: 'Gauche', symbol: '←' },
  ArrowDown: { x: 0, y: 1, angle: 90, label: 'Bas', symbol: '↓' },
  ArrowRight: { x: 1, y: 0, angle: 0, label: 'Droite', symbol: '→' },
} as const

export type Direction = keyof typeof directions

export function premiereCase(escale: number) {
  const settings = epoques[escale].tracteur
  return {
    escale,
    position: carte(settings).spawn,
    angle: settings.mirrorX ? 180 : 0,
    termine: false,
  }
}

export function avancer(actuel: ReturnType<typeof premiereCase>, direction: Direction) {
  if (actuel.termine) return actuel
  const { x, y, angle } = directions[direction]
  const plan = carte(epoques[actuel.escale].tracteur)
  const position = actuel.position + x + y * plan.width
  const cible = plan.cells[position]

  if (!cible || cible === '#') return { ...actuel, angle }
  if (cible === 'P') {
    return actuel.escale + 1 < epoques.length
      ? premiereCase(actuel.escale + 1)
      : { ...actuel, angle, position, termine: true }
  }
  return { ...actuel, angle, position }
}
