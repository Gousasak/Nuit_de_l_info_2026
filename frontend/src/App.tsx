import { useEffect, useState } from 'react'
import Musee from './musee/Musee'
import { epoques } from './musee/epoques'
import './App.css'

const visiteHash = '#visite'

function App() {
  const [started, setStarted] = useState(() => window.location.hash === visiteHash)

  useEffect(() => {
    function synchroniserVisite() {
      setStarted(window.location.hash === visiteHash)
    }

    window.addEventListener('hashchange', synchroniserVisite)
    return () => window.removeEventListener('hashchange', synchroniserVisite)
  }, [])

  function demarrerVisite() {
    window.history.pushState({ depuisAccueilMusee: true }, '', visiteHash)
    setStarted(true)
  }

  function revenirAccueil() {
    if (window.history.state?.depuisAccueilMusee) {
      window.history.back()
      return
    }

    const accueil = new URL(window.location.href)
    accueil.hash = ''
    window.history.replaceState(null, '', accueil)
    setStarted(false)
  }

  if (started) {
    return <Musee onExit={revenirAccueil} />
  }

  return (
    <main className="home">
      <header className="home-header">
        <p className="event"><span className="event-mark" aria-hidden="true" /> Nuit de l’Info <span className="event-year">2026</span></p>
      </header>

      <section className="home-content" aria-labelledby="museum-title">
        <div className="home-copy">
          <h1 id="museum-title">Musée<br />du <em>temps</em></h1>
          <p className="home-description">Au volant d’un tracteur, traversez les portails et découvrez ce qui a marqué chaque époque.</p>
          <button type="button" className="start-button" onClick={demarrerVisite}>
            <span className="play-icon" aria-hidden="true" />
            Start
          </button>
          <p className="departure">Première escale <strong>{epoques[0].year}</strong></p>
        </div>
      </section>

      <footer className="home-footer" aria-label="Période couverte par le musée">
        <span>2006</span>
        <span className="timeline" aria-hidden="true" />
        <span>2046</span>
      </footer>
    </main>
  )
}

export default App
