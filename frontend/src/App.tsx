import { useEffect, useState } from 'react'
import Musee from './musee/Musee'
import Casino2008 from './musee/2008'
import LeMur from './musee/2019'
import { epoques } from './musee/epoques'
import './App.css'

const visiteHash = '#visite'
const salle2008Hash = '#salle-2008'
const salle2019Hash = '#salle-2019'

type Vue = 'accueil' | 'visite' | 'salle-2008' | 'salle-2019'

function vueDepuisHash(): Vue {
  if (window.location.hash === visiteHash) return 'visite'
  if (window.location.hash === salle2008Hash) return 'salle-2008'
  if (window.location.hash === salle2019Hash) return 'salle-2019'
  return 'accueil'
}

function App() {
  const [vue, setVue] = useState<Vue>(vueDepuisHash)

  useEffect(() => {
    function synchroniserVue() {
      setVue(vueDepuisHash())
    }

    window.addEventListener('hashchange', synchroniserVue)
    return () => window.removeEventListener('hashchange', synchroniserVue)
  }, [])

  function demarrerVisite() {
    window.history.pushState({ depuisAccueilMusee: true }, '', visiteHash)
    setVue('visite')
  }

  function revenirAccueil() {
    if (window.history.state?.depuisAccueilMusee) {
      window.history.back()
      return
    }

    const accueil = new URL(window.location.href)
    accueil.hash = ''
    window.history.replaceState(null, '', accueil)
    setVue('accueil')
  }

  function revenirMusee() {
    window.location.hash = visiteHash
  }

  if (vue === 'visite') {
    return <Musee onExit={revenirAccueil} />
  }

  if (vue === 'salle-2008') {
    return <Casino2008 onExit={revenirMusee} />
  }

  if (vue === 'salle-2019') {
    return <LeMur onExit={revenirMusee} />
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
