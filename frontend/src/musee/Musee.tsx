import { useCallback, useEffect, useRef, useState } from 'react'
import { carte } from './cartes'
import { epoques } from './epoques'
import Labyrinthe from './Labyrinthe'
import Portrait from '../avatar/Portrait'
import type { Avatar } from '../avatar/api'
import './Musee.css'

import { avancer, directions, premiereCase, type Direction, type Checkpoint } from './jeu'

type Props = {
  onSettings: () => void
  onPortals: (partie: Checkpoint) => void
  avatar?: Avatar | null
  onExit: (partie: Checkpoint) => void
  onRoomEnter: (partie: Checkpoint, salle: 'salle-2008' | 'salle-2019' | 'salle-2024') => void
  savedYear: number
  onProgress: (year: number) => Promise<void>
  initialGame: Checkpoint
}

export default function Musee({ onExit, onRoomEnter, initialGame, savedYear, onProgress, onSettings, onPortals, avatar }: Props) {
  const [partie, setPartie] = useState(initialGame)
  const { jeu, anneeAtteinte } = partie
  const anneeDebloquee = Math.max(anneeAtteinte, savedYear)
  const [failedYear, setFailedYear] = useState<number>()
  const [retry, setRetry] = useState(0)
  const surface = useRef<HTMLDivElement>(null)
  const touches = useRef(new Set<Direction>())
  const story = useRef<HTMLElement>(null)
  const dateActive = useRef<HTMLLIElement>(null)
  const epoque = epoques[jeu.escale]
  const { cells, width } = carte(epoque.tracteur)

  const deplacer = useCallback((commande: Direction, distance: number) => {
    setPartie((actuelle) => {
      const suivant = avancer(actuelle.jeu, commande, distance)
      if (suivant === actuelle.jeu) return actuelle
      return { jeu: suivant, anneeAtteinte: Math.max(actuelle.anneeAtteinte, epoques[suivant.escale].year) }
    })
  }, [])

  function choisirEscale(index: number) {
    touches.current.clear()
    if (jeu.escale !== index) setPartie((actuelle) => ({ ...actuelle, jeu: premiereCase(index) }))
    surface.current?.focus({ preventScroll: true })
  }

  const appuyer = useCallback((commande: Direction) => {
    if (touches.current.has(commande)) return
    touches.current.add(commande)
    deplacer(commande, .12)
  }, [deplacer])

  useEffect(() => {
    surface.current?.focus({ preventScroll: true })
    const commandes = touches.current
    const vider = () => commandes.clear()
    let animation: number
    let precedent: number | undefined

    function enfoncer(event: KeyboardEvent) {
      if (event.target instanceof Element && event.target.closest('dialog')) return
      if (event.altKey || event.ctrlKey || event.metaKey || !Object.hasOwn(directions, event.key)) return
      event.preventDefault()
      appuyer(event.key as Direction)
    }

    function relacher(event: KeyboardEvent) {
      if (Object.hasOwn(directions, event.key)) commandes.delete(event.key as Direction)
    }

    function animer(instant: number) {
      const distance = Math.min(instant - (precedent ?? instant), 32) * .004
      precedent = instant
      const commande = [...commandes].at(-1)
      if (commande && distance > 0) deplacer(commande, distance)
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
  }, [appuyer, deplacer])

  useEffect(() => {
    dateActive.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (story.current) story.current.scrollTop = 0
  }, [jeu.escale])

  useEffect(() => {
    if (anneeAtteinte <= savedYear) return
    let visible = true
    onProgress(anneeAtteinte).catch(() => {
      if (visible) setFailedYear(anneeAtteinte)
    })
    return () => { visible = false }
  }, [anneeAtteinte, savedYear, onProgress, retry])

  const salle = epoque.year === 2008 ? 'salle-2008' : epoque.year === 2019 ? 'salle-2019' : epoque.year === 2024 ? 'salle-2024' : null

  return (
    <main className="museum">
      <section className="museum-game" aria-label="Jeu du Musée du temps">
        <header className="museum-header">
          <button type="button" className="back-button" onClick={() => onExit(partie)}>Accueil</button>
          <div className="museum-account">
            <button type="button" className="back-button" onClick={() => onPortals(partie)}>Parcours des portails</button>
            {avatar && <p className="player-badge"><Portrait avatar={avatar} />{avatar.name}</p>}
            <button type="button" className="back-button" onClick={() => {
              touches.current.clear()
              onSettings()
            }}>Paramètres</button>
          </div>
        </header>
        <ol className="museum-timeline" aria-label="Progression dans les époques">
          {epoques.map(({ year }, index) => (
            <li
              key={year}
              ref={index === jeu.escale ? dateActive : null}
              aria-current={index === jeu.escale ? 'step' : undefined}
              className={year <= anneeDebloquee ? 'visited' : undefined}
            >
              <button type="button" disabled={year > anneeDebloquee} onClick={() => choisirEscale(index)}>
                <span>{year}</span>
              </button>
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
                  if (event.detail === 0) deplacer(key as Direction, .25)
                }}
              >{symbol}</button>
            ))}
          </div>
          {jeu.termine && <button className="back-button" type="button" onClick={() => choisirEscale(0)}>Rejouer</button>}
        </div>
      </section>
      <section className="museum-story" ref={story} tabIndex={0} aria-labelledby="museum-epoch-title" aria-live="polite">
        <p className="museum-year">{epoque.year}{epoque.fictional || epoque.year > 2026 ? ' · Fiction' : ''}</p>
        <h1 id="museum-epoch-title">{epoque.title}</h1>
        <p className="museum-description">{epoque.description}</p>
        {failedYear === anneeAtteinte && anneeAtteinte > savedYear && (
          <p role="status">Sauvegarde indisponible. <button onClick={() => { setFailedYear(undefined); setRetry(retry + 1) }}>Réessayer</button></p>
        )}
        {salle && (
          <a className="museum-room-link" href={`#${salle}`} onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onRoomEnter(partie, salle)
          }}>
            Entrer dans la salle {epoque.year} <span aria-hidden="true">→</span>
          </a>
        )}
      </section>
    </main>
  )
}
