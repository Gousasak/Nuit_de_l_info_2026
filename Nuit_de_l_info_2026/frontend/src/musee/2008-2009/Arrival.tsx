import { useEffect, useRef } from 'react'

type ArrivalProps = {
  onExit: () => void
}

export default function Arrival({ onExit }: ArrivalProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <main className="arrival" aria-labelledby="arrival-title">
      <section className="arrival-stage" aria-label="Scène de départ">
        <button type="button" className="back-button" onClick={onExit}>Revenir à l’accueil</button>
        <div className="arrival-heading">
          <p>Première escale</p>
          <h1 id="arrival-title" ref={heading} tabIndex={-1}>2008</h1>
        </div>
      </section>
      <section className="arrival-description" aria-labelledby="arrival-description-title">
        <h2 id="arrival-description-title">Le début du voyage</h2>
        <p>Votre visite commence en 2008. Le labyrinthe qui reliera les époques est en préparation.</p>
      </section>
    </main>
  )
}
