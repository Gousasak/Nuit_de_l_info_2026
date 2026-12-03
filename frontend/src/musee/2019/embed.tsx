import { createRoot, type Root } from 'react-dom/client'
import BrickBreaker, { BonusCodex } from './game/BrickBreaker'
import './le-mur.css'
import './embed.css'

type LeMurOptions = {
  codex?: boolean
}

/** Version intégrable : l'œuvre + son cartel, sans la page du musée. */
export function LeMur({ codex = true }: LeMurOptions) {
  return (
    <div className="ukraine-2019 le-mur-embed">
      <BrickBreaker />
      {codex ? <BonusCodex /> : null}
      <p className="disclaimer">
        Œuvre interactive, hommage et fiction. Les repères historiques sont donnés à titre de
        mémoire ; le jeu ne prétend pas raconter la guerre.
      </p>
    </div>
  )
}

const mounted = new WeakMap<Element, Root>()

/** Monte le jeu dans un élément (sélecteur CSS ou nœud DOM). */
export function mount(target: string | Element, options: LeMurOptions = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return null
  const existing = mounted.get(el)
  if (existing) return existing

  const root = createRoot(el)
  root.render(<LeMur {...options} />)
  mounted.set(el, root)
  return root
}

/** Monte tous les conteneurs `[data-le-mur]` de la page. */
export function autoMount(scope: ParentNode = document) {
  scope.querySelectorAll('[data-le-mur]').forEach((el) => mount(el))
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => autoMount(), { once: true })
  } else {
    autoMount()
  }
}
