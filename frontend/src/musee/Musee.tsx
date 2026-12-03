import { useEffect, useRef, useState } from 'react'
import { carte } from './cartes'
import { epoques } from './epoques'
import './Musee.css'

import { avancer, directions, premiereCase, type Direction } from './jeu'

export default function Musee({ onExit }: { onExit: () => void }) {
  const [jeu, setJeu] = useState(() => premiereCase(0))
  const surface = useRef<HTMLDivElement>(null)
  const dateActive = useRef<HTMLLIElement>(null)
  const epoque = epoques[jeu.escale]
  const { cells, width } = carte(epoque.tracteur)

  useEffect(() => {
    surface.current?.focus()
  }, [])

  useEffect(() => {
    dateActive.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [jeu.escale])

  function deplacer(direction: Direction) {
    setJeu((actuel) => avancer(actuel, direction))
  }

  return (
    <main className="museum" onKeyDown={(event) => {
      if (Object.hasOwn(directions, event.key)) {
        event.preventDefault()
        deplacer(event.key as Direction)
      }
    }}>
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
          <div className="museum-map" style={{ gridTemplateColumns: `repeat(${width}, 1fr)` }} aria-hidden="true">
            {[...cells].map((cell, index) => (
              <div className={cell === '#' ? 'museum-wall' : 'museum-path'} key={index}>
                {cell === 'P' && <span className={jeu.termine ? 'museum-portal portal-finished' : 'museum-portal'} />}
                {index === jeu.position && (
                  <span className="museum-tractor" style={{ transform: `rotate(${jeu.angle}deg)` }}>
                    <span />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="museum-controls">
          <p id="museum-controls">{jeu.termine ? 'Parcours terminé.' : 'Dirigez le tracteur avec les flèches et rejoignez le portail.'}</p>
          <div className="museum-pad" role="group" aria-label="Commandes du tracteur">
            {Object.entries(directions).map(([key, { label, symbol }]) => (
              <button type="button" key={key} aria-label={label} onClick={() => deplacer(key as Direction)}>{symbol}</button>
            ))}
          </div>
          {jeu.termine && <button className="back-button" type="button" onClick={() => setJeu(premiereCase(0))}>Rejouer</button>}
        </div>
      </section>
      <section className="museum-story" aria-labelledby="museum-epoch-title" aria-live="polite">
        <p className="museum-year">{epoque.year}{epoque.year > 2026 ? ' · Fiction' : ''}</p>
        <h1 id="museum-epoch-title">{epoque.title}</h1>
        <p>{epoque.description}</p>
      </section>
    </main>
  )
}
