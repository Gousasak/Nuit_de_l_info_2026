import { useCallback, useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import explosion from '../assets/explosion-finale.jpg'
import { epoques } from './epoques'
import Labyrinthe from './Labyrinthe'
import { pages, type Salle } from './pages'
import Portrait from '../avatar/Portrait'
import type { Avatar } from '../avatar/api'
import { leoMoney, type Wallet } from '../economy/api'
import './Musee.css'

import { avancer, directions, plans, premiereCase, type Direction, type Checkpoint, type Passage } from './jeu'

const dureeFinale = 4000

type Props = {
  onSettings?: () => void
  avatar?: Avatar | null
  wallet?: Wallet
  onExit: (partie: Checkpoint) => void
  onRoomEnter: (partie: Checkpoint, salle: Salle) => void
  progression?: { savedYear: number; onProgress: (passage: Passage) => Promise<void> }
  initialGame: Checkpoint
}

export default function Musee({ onExit, onRoomEnter, initialGame, progression, onSettings, avatar, wallet }: Props) {
  const [partie, setPartie] = useState(initialGame)
  const { jeu, anneeAtteinte } = partie
  const { savedYear = epoques[epoques.length - 1].year, onProgress } = progression ?? {}
  const anneeDebloquee = Math.max(anneeAtteinte, savedYear)
  const passage = partie.passages?.[0]
  const [failedPassage, setFailedPassage] = useState<string>()
  const [finaleSauvee, setFinaleSauvee] = useState(false)
  const surface = useRef<HTMLDivElement>(null)
  const touches = useRef(new Set<Direction>())
  const story = useRef<HTMLElement>(null)
  const dateActive = useRef<HTMLLIElement>(null)
  const finale = useRef<HTMLElement>(null)
  const epoque = epoques[jeu.escale]
  const derniereEscale = jeu.escale === epoques.length - 1

  if (derniereEscale) preload(explosion, { as: 'image' })

  const deplacer = useCallback((commande: Parameters<typeof avancer>[1], distance: number) => {
    let id: string | undefined
    setPartie((actuelle) => {
      const suivant = avancer(actuelle.jeu, commande, distance, Math.max(actuelle.anneeAtteinte, savedYear))
      if (suivant === actuelle.jeu) return actuelle
      const year = epoques[suivant.escale].year
      const termine = suivant.termine || suivant.escale === actuelle.jeu.escale + 1
      const passages = onProgress && termine
        ? [...(actuelle.passages ?? []), { id: id ??= crypto.randomUUID(), year, finale: suivant.termine }]
        : actuelle.passages
      return { jeu: suivant, anneeAtteinte: Math.max(actuelle.anneeAtteinte, year), passages }
    })
  }, [onProgress, savedYear])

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
  }, [])

  useEffect(() => {
    if (jeu.termine) return
    const commandes = touches.current
    const vider = () => commandes.clear()
    let animation: number
    let precedent: number | undefined

    function enfoncer(event: KeyboardEvent) {
      if (event.target instanceof Element && (event.target.closest('dialog') || story.current?.contains(event.target))) return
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
      if (commandes.size && distance > 0) {
        const axe = { x: 0, y: 0 }
        for (const commande of commandes) {
          axe.x += directions[commande].x
          axe.y += directions[commande].y
        }
        deplacer(axe, distance)
      }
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
    }
  }, [appuyer, deplacer, jeu.termine])

  useEffect(() => {
    dateActive.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (story.current) story.current.scrollTop = 0
  }, [jeu.escale])

  useEffect(() => {
    const sortie = jeu.sortie
    if (!sortie) return
    touches.current.clear()
    const reprise = { ...partie, jeu: { ...jeu, sortie: undefined } }
    if (sortie === 'accueil') onExit(reprise)
    else onRoomEnter(reprise, sortie)
  }, [jeu, onExit, onRoomEnter, partie])

  useEffect(() => {
    if (!onProgress || !passage || failedPassage === passage.id) return
    let visible = true
    onProgress(passage).then(() => {
      if (!visible) return
      if (passage.finale) setFinaleSauvee(true)
      setPartie((current) => ({ ...current, passages: current.passages?.filter(({ id }) => id !== passage.id) }))
    }).catch(() => {
      if (visible) setFailedPassage(passage.id)
    })
    return () => { visible = false }
  }, [passage, onProgress, failedPassage])

  useEffect(() => {
    if (!jeu.termine) return
    finale.current?.focus({ preventScroll: true })
    if (onProgress && !finaleSauvee) return
    const retour = window.setTimeout(() => {
      onExit({ jeu: premiereCase(0), anneeAtteinte })
    }, dureeFinale)
    return () => window.clearTimeout(retour)
  }, [jeu.termine, anneeAtteinte, onExit, onProgress, finaleSauvee])

  const sauvegardeEchouee = !!passage && failedPassage === passage.id
  const retenter = () => setFailedPassage(undefined)

  if (jeu.termine) {
    return (
      <main className="museum-finale" ref={finale} tabIndex={-1} aria-labelledby="museum-finale-title">
        <img src={explosion} alt="Le dernier portail éclate dans une lueur orange et violette." />
        <div className="museum-finale-message">
          <h1 id="museum-finale-title">Jeu terminé</h1>
          {sauvegardeEchouee
            ? <p role="status">Sauvegarde indisponible. <button className="back-button" onClick={retenter}>Réessayer</button></p>
            : <p>{onProgress && !finaleSauvee ? 'Sauvegarde en cours…' : 'Retour au menu principal…'}</p>}
        </div>
      </main>
    )
  }

  const salle = plans[jeu.escale].portails.find((portail) => portail.sens === 'annexe')

  return (
    <main className="museum">
      <section className="museum-game" aria-label="Jeu du Musée du temps">
        <header className="museum-header">
          <button type="button" className="back-button" onClick={() => onExit(partie)}>Accueil</button>
          <div className="museum-account">
            {wallet && <span className="wallet-balance" aria-label="Solde">{leoMoney(wallet.balance)}</span>}
            {avatar && <div className="player-badge"><Portrait avatar={avatar} />{avatar.name}</div>}
            {onSettings && <button type="button" className="back-button" onClick={() => {
              touches.current.clear()
              onSettings()
            }}>Paramètres</button>}
          </div>
        </header>
        <ol className="museum-timeline" aria-label={progression ? 'Progression dans les époques' : 'Choisir une époque'}>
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
          <Labyrinthe jeu={jeu} anneeAtteinte={anneeDebloquee} vehicle={wallet?.vehicle} />
          {jeu.escale > 0 && (
            <div className="museum-transition" key={jeu.escale} aria-hidden="true">
              {epoque.year}
            </div>
          )}
        </div>
        <div className="museum-controls">
          <p id="museum-controls">{derniereEscale
            ? 'Conduisez jusqu’au portail corail pour terminer le voyage.'
            : 'Conduisez avec les flèches. Le portail doré mène à l’escale suivante.'}</p>
          <div className="museum-pad" role="group" aria-label="Commandes du véhicule">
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
        </div>
      </section>
      <section className="museum-story" ref={story} tabIndex={0} aria-labelledby="museum-epoch-title">
        <div aria-live="polite" aria-atomic="true">
          <p className="museum-year">{epoque.year}{epoque.fictional || epoque.year > 2026 ? ' · Fiction' : ''}</p>
          <h1 id="museum-epoch-title">{epoque.title}</h1>
        </div>
        <div className="museum-description">
          <p>{epoque.description}</p>
          {epoque.explications.map((paragraphe) => <p key={paragraphe}>{paragraphe}</p>)}
        </div>
        {sauvegardeEchouee && (
          <p role="status">Sauvegarde indisponible. <button onClick={retenter}>Réessayer</button></p>
        )}
        {salle && <p className="museum-room-hint">Le portail bleu mène à « {pages[salle.cible].titre} ».</p>}
      </section>
    </main>
  )
}
