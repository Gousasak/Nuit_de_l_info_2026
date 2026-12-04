import { useEffect, useRef, useState } from 'react'
import { carte } from './cartes'
import { epoques } from './epoques'
import Labyrinthe from './Labyrinthe'
import './Musee.css'

import { avancer, directions, premiereCase, type Direction, type Jeu } from './jeu'

type Props = {
  onExit: () => void
  onRoomEnter: (jeu: Jeu) => void
  initialGame?: Jeu
}

export default function Musee({ onExit, onRoomEnter, initialGame }: Props) {
  const [jeu, setJeu] = useState(() => initialGame ?? premiereCase(0))
  const surface = useRef<HTMLDivElement>(null)
  const touches = useRef(new Set<Direction>())
  const story = useRef<HTMLElement>(null)
  const dateActive = useRef<HTMLLIElement>(null)
  const epoque = epoques[jeu.escale]
  const { cells, width } = carte(epoque.tracteur)

  function appuyer(commande: Direction) {
    if (touches.current.has(commande)) return
    touches.current.add(commande)
    setJeu((actuel) => avancer(actuel, commande, .12))
  }

  useEffect(() => {
    surface.current?.focus({ preventScroll: true })
    const commandes = touches.current
    const vider = () => commandes.clear()
    let animation: number
    let precedent = performance.now()

    function enfoncer(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || !Object.hasOwn(directions, event.key)) return
      event.preventDefault()
      appuyer(event.key as Direction)
    }

    function relacher(event: KeyboardEvent) {
      if (Object.hasOwn(directions, event.key)) commandes.delete(event.key as Direction)
    }

    function animer(instant: number) {
      const distance = Math.min(instant - precedent, 32) * .004
      precedent = instant
      const commande = [...commandes].at(-1)
      if (commande && distance > 0) setJeu((actuel) => avancer(actuel, commande, distance))
      animation = requestAnimationFrame(animer)
    }

    animation = requestAnimationFrame(animer)
    window.addEventListener('keydown', enfoncer)
    window.addEventListener('keyup', relacher)
    window.addEventListener('blur', vider)
    return () => {
      cancelAnimationFrame(animation)
      window.removeEventListener('keydown', enfoncer)
      window.removeEventListener('keyup', relacher)
      window.removeEventListener('blur', vider)
      vider()
    }
  }, [])

  useEffect(() => {
    dateActive.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (story.current) story.current.scrollTop = 0
  }, [jeu.escale])

  return (
    <main className="museum">
      <section className="museum-game" aria-label="Jeu du Musée du temps">
        <header className="museum-header">
          <button type="button" className="back-button" onClick={onExit}>Accueil</button>
          <p>Musée du temps</p>
        </header>
        <ol className="museum-timeline" aria-label="Progression dans les époques">
          {epoques.map(({ year }, index) => (
            <li
              key={year}
              ref={index === jeu.escale ? dateActive : null}
              aria-current={index === jeu.escale ? 'step' : undefined}
              className={index <= jeu.escale ? 'visited' : undefined}
            >
              <span>{year}</span>
            </li>
          ))}
        </ol>
        <div className="museum-playfield" ref={surface} tabIndex={0} aria-label="Labyrinthe" aria-describedby="museum-controls">
          <Labyrinthe cells={cells} width={width} jeu={jeu} heading={jeu.orientation} />
          {(jeu.escale > 0 || jeu.termine) && (
            <div className="museum-transition" key={jeu.termine ? 'fin' : jeu.escale} aria-hidden="true">
              {jeu.termine ? 'Fin du voyage' : epoque.year}
            </div>
          )}
        </div>
        <div className="museum-controls">
          <p id="museum-controls">{jeu.termine ? 'Parcours terminé.' : 'Dirigez le tracteur avec les flèches et rejoignez le portail.'}</p>
          <div className="museum-pad" role="group" aria-label="Commandes du tracteur">
            {Object.entries(directions).map(([key, { label, symbol }]) => (
              <button
                type="button"
                key={key}
                aria-label={label}
                onPointerDown={(event) => {
                  if (event.button !== 0) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  appuyer(key as Direction)
                }}
                onPointerUp={() => touches.current.delete(key as Direction)}
                onLostPointerCapture={() => touches.current.delete(key as Direction)}
                onClick={(event) => {
                  if (event.detail === 0) setJeu((actuel) => avancer(actuel, key as Direction, .25))
                }}
              >{symbol}</button>
            ))}
          </div>
          {jeu.termine && <button className="back-button" type="button" onClick={() => setJeu(premiereCase(0))}>Rejouer</button>}
        </div>
      </section>
      <section className="museum-story" ref={story} tabIndex={0} aria-labelledby="museum-epoch-title" aria-live="polite">
        <p className="museum-year">{epoque.year}{epoque.year > 2026 ? ' · Fiction' : ''}</p>
        <h1 id="museum-epoch-title">{epoque.title}</h1>
        <p className="museum-description">{epoque.description}</p>
        {epoque.year === 2019 && (
          <a className="museum-room-link" href="#salle-2019" onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onRoomEnter(jeu)
          }}>
            Entrer dans la salle 2019 <span aria-hidden="true">→</span>
          </a>
        )}
      </section>
    </main>
  )
}
