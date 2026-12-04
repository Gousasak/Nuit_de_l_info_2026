import { useState } from 'react'
import './Casino.css'

const symboles = ['☀', '☾', '✦'] as const
const noms = { '☀': 'soleil', '☾': 'lune', '✦': 'étoile' }
const soldeInitial = 10

export default function Casino({ onExit }: { onExit: () => void }) {
  const [solde, setSolde] = useState(soldeInitial)
  const [tirage, setTirage] = useState<(typeof symboles)[number][]>([])
  const [message, setMessage] = useState('')

  function jouer() {
    if (solde === 0) return
    const nouveau = Array.from({ length: 3 }, () => symboles[Math.floor(Math.random() * symboles.length)])
    const symbolesDistincts = new Set(nouveau).size
    const gain = symbolesDistincts === 1 ? 8 : symbolesDistincts === 2 ? 2 : 0
    setSolde(solde - 1 + gain)
    setTirage(nouveau)
    setMessage(`${nouveau.map((symbole) => noms[symbole]).join(', ')}. ${gain ? `Gain : ${gain} jetons.` : 'Aucun gain.'}`)
  }

  return (
    <main className="casino">
      <button className="back-button" onClick={onExit}>Retour au musée</button>
      <section className="casino-panel" aria-labelledby="casino-title">
        <h1 id="casino-title">Le Casino des échos</h1>
        <p>Un tirage coûte un jeton fictif. Une paire rapporte 2 jetons, un trio en rapporte 8.</p>
        <div className="casino-reels" aria-hidden="true">
          {(tirage.length ? tirage : symboles).map((symbole, index) => <span key={index}>{symbole}</span>)}
        </div>
        <p><strong>{solde}</strong> jetons virtuels</p>
        <p role="status">{message}</p>
        {solde > 0
          ? <button className="start-button" onClick={jouer}>Lancer le tirage</button>
          : <button className="start-button" onClick={() => { setSolde(soldeInitial); setMessage('Nouvelle partie.') }}>Rejouer</button>}
      </section>
    </main>
  )
}
