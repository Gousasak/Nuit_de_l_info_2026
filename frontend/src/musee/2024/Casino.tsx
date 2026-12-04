import { useRef, useState } from 'react'
import { AuthError } from '../../auth/api'
import { drawEchoes, leoMoney, type Wallet } from '../../economy/api'
import './Casino.css'

const symboles = ['☀', '☾', '✦'] as const
const noms: Record<string, string> = { '☀': 'soleil', '☾': 'lune', '✦': 'étoile' }
const soldeInitial = 10

type Props = {
  onExit: () => void
  exitLabel?: string
  sessionReady: boolean
  connected: boolean
  wallet?: Wallet
  walletFailed: boolean
  onWallet: (value: Wallet) => void
  onRetry: () => void
  onLogin: () => void
}

export default function Casino({
  onExit, exitLabel = 'Retour au musée', sessionReady, connected, wallet, walletFailed, onWallet, onRetry, onLogin,
}: Props) {
  const [demo, setDemo] = useState(soldeInitial)
  const [tirage, setTirage] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [retryDraw, setRetryDraw] = useState(false)
  const drawId = useRef<string>(null)
  const solde = connected ? wallet?.balance : demo

  function afficher(nouveau: string[], gain: number) {
    setTirage(nouveau)
    setMessage(`${nouveau.map((symbole) => noms[symbole]).join(', ')}. ${gain ? `Gain de ${leoMoney(gain)}.` : 'Aucun gain.'}`)
  }

  async function jouer() {
    if (pending || (!retryDraw && !solde)) return
    if (!connected) {
      const nouveau = Array.from({ length: 3 }, () => symboles[Math.floor(Math.random() * symboles.length)])
      const symbolesDistincts = new Set(nouveau).size
      const gain = symbolesDistincts === 1 ? 8 : symbolesDistincts === 2 ? 2 : 0
      setDemo(demo - 1 + gain)
      afficher(nouveau, gain)
      return
    }

    setPending(true)
    setMessage('')
    try {
      drawId.current ??= crypto.randomUUID()
      const result = await drawEchoes(drawId.current)
      onWallet(result.wallet)
      afficher([...result.symbols], result.winnings)
      drawId.current = null
      setRetryDraw(false)
    } catch (error) {
      const insuffisant = error instanceof AuthError && error.status === 409
      if (insuffisant) drawId.current = null
      setRetryDraw(!insuffisant)
      setMessage(insuffisant ? 'Solde insuffisant.' : 'Résultat indisponible. Réessaie pour récupérer le tirage.')
      onRetry()
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="casino">
      <button type="button" className="back-button" onClick={onExit}>{exitLabel}</button>
      <section className="casino-panel" aria-labelledby="casino-title">
        <h1 id="casino-title">Le Casino des échos</h1>
        <p>Un tirage coûte 1 LeoMoney. Une paire rapporte 2 LeoMoney et un trio en rapporte 8.</p>
        <div className="casino-reels" aria-hidden="true">
          {(tirage.length ? tirage : symboles).map((symbole, index) => <span key={index}>{symbole}</span>)}
        </div>
        {sessionReady && !connected && (
          <p>Mode démo. <button type="button" className="back-button" onClick={onLogin}>Utiliser le solde de mon compte</button></p>
        )}
        {sessionReady && solde !== undefined && <p className="wallet-balance">Solde <strong>{leoMoney(solde)}</strong></p>}
        {sessionReady && connected && solde === undefined && (walletFailed
          ? <p>Solde indisponible. <button type="button" className="back-button" onClick={onRetry}>Réessayer</button></p>
          : <p>Chargement du solde…</p>)}
        {connected && solde === 0 && !retryDraw && <p>Franchis un portail en mode Histoire pour gagner des LeoMoney.</p>}
        <p role="status">{message}</p>
        {sessionReady && (!connected && solde === 0
          ? <button className="start-button" onClick={() => { setDemo(soldeInitial); setMessage('Nouvelle partie.') }}>Rejouer</button>
          : <button className="start-button" onClick={jouer} disabled={pending || (!retryDraw && !solde)}>
            {retryDraw ? 'Réessayer le tirage' : 'Lancer le tirage'}
          </button>)}
      </section>
    </main>
  )
}
