import { useEffect, useState } from 'react'
import { AuthError } from '../../auth/api'
import { leoMoney, playKrach, readBlackjack, type KrachCommand, type KrachResult, type Wallet } from '../../economy/api'
import { tables, type Table } from './tables'
import { numberColor, type RouletteBetKind } from './game/wheel'

const mises = [10, 20, 50, 100]
const paris: { id: RouletteBetKind; label: string }[] = [
  { id: 'red', label: 'Rouge' }, { id: 'black', label: 'Noir' }, { id: 'even', label: 'Pair' },
  { id: 'odd', label: 'Impair' }, { id: 'low', label: '1 à 18' }, { id: 'high', label: '19 à 36' },
]

type Props = {
  game: Table
  wallet?: Wallet
  onWallet: (wallet: Wallet) => void
}

type Coup = { id: string; game: Table; command: KrachCommand }

export default function KrachConnecte({ game, wallet, onWallet }: Props) {
  const [mise, setMise] = useState(10)
  const [pari, setPari] = useState<RouletteBetKind>('red')
  const [numero, setNumero] = useState(0)
  const [resultats, setResultats] = useState<Partial<Record<Table, KrachResult>>>({})
  const [chargement, setChargement] = useState(true)
  const [erreurMain, setErreurMain] = useState(false)
  const [relire, setRelire] = useState(0)
  const [coupEnCours, setCoupEnCours] = useState(false)
  const [aRetenter, setARetenter] = useState<Coup>()
  const [erreur, setErreur] = useState('')
  const resultat = resultats[game]
  const actif = game === 'blackjack' && resultat?.active === true
  const suspendu = coupEnCours || !!aRetenter
  const misePossible = wallet !== undefined && wallet.balance >= mise
  const mettreEnJeu = game === 'blackjack' ? 'Distribuer' : game === 'roulette' ? 'Lancer la bille' : 'Tirer le levier'

  useEffect(() => {
    const controller = new AbortController()
    readBlackjack(controller.signal).then(({ result, wallet }) => {
      if (controller.signal.aborted) return
      if (result) setResultats((courants) => ({ ...courants, blackjack: result }))
      onWallet(wallet)
    }).catch(() => {
      if (!controller.signal.aborted) setErreurMain(true)
    }).finally(() => {
      if (!controller.signal.aborted) setChargement(false)
    })
    return () => controller.abort()
  }, [onWallet, relire])

  async function jouer(command: KrachCommand, coup: Coup = { id: crypto.randomUUID(), game, command }) {
    setCoupEnCours(true)
    setErreur('')
    try {
      const { result, wallet } = await playKrach(coup.id, coup.command)
      setResultats((courants) => ({ ...courants, [coup.game]: result }))
      onWallet(wallet)
      setARetenter(undefined)
    } catch (error) {
      if (error instanceof AuthError && error.status < 500) {
        setARetenter(undefined)
        setErreur(error.status === 409 ? 'Le solde ou la main a changé. Vérifie ton solde et rejoue.' : 'Cette action est indisponible.')
        if (error.status === 409 && coup.game === 'blackjack') relireMain()
      } else {
        setARetenter(coup)
        setErreur('La réponse du casino est en attente.')
      }
    } finally {
      setCoupEnCours(false)
    }
  }

  function relireMain() {
    setErreurMain(false)
    setChargement(true)
    setRelire((current) => current + 1)
  }

  return (
    <section className="game-panel" id={`panel-${game}`} role="tabpanel" aria-labelledby={`tab-${game}`}>
      <h2>{tables.find(({ id }) => id === game)?.label}</h2>

      {game === 'blackjack' && resultat && (
        <div className="krach-cartes">
          <p>Ta main <strong>{resultat.values.join(' · ')}</strong></p>
          <p>Lehman <strong>{resultat.dealer?.join(' · ')}{actif ? ' · ▧' : ''}</strong></p>
        </div>
      )}
      {game === 'roulette' && resultat && (
        <p className={`roulette-number ${numberColor(Number(resultat.values[0]))}`}>{resultat.values[0]}</p>
      )}
      {game === 'slots' && resultat && (
        <div className="krach-cartes" aria-label="Rouleaux">{resultat.values.map((value, index) => <strong key={index}>{value}</strong>)}</div>
      )}

      {game === 'roulette' && (
        <div className="outside-bets" role="group" aria-label="Choisir le pari">
          {paris.map(({ id, label }) => (
            <button type="button" className="btn" key={id} disabled={suspendu}
              aria-pressed={pari === id} onClick={() => setPari(id)}>{label}</button>
          ))}
          <label>Plein <select value={pari === 'straight' ? numero : ''} disabled={suspendu} onChange={(event) => {
            if (event.target.value === '') {
              setPari('red')
              return
            }
            setNumero(Number(event.target.value))
            setPari('straight')
          }}>
            <option value="">Choisir un numéro</option>
            {Array.from({ length: 37 }, (_, value) => <option value={value} key={value}>{value}</option>)}
          </select></label>
        </div>
      )}

      {game === 'blackjack' && erreurMain ? (
        <p>La main ne peut pas être chargée. <button className="btn" onClick={relireMain}>Réessayer</button></p>
      ) : actif ? (
        <div className="chip-row">
          <button type="button" className="btn btn--gold" disabled={suspendu} onClick={() => jouer({ action: 'hit' })}>Tirer</button>
          <button type="button" className="btn" disabled={suspendu} onClick={() => jouer({ action: 'stand' })}>Rester</button>
        </div>
      ) : (
        <>
          <div className="chip-row" role="group" aria-label="Choisir la mise">
            {mises.map((valeur) => (
              <button type="button" className="chip" key={valeur} aria-pressed={mise === valeur}
                disabled={suspendu || wallet === undefined || wallet.balance < valeur} onClick={() => setMise(valeur)}>{valeur}</button>
            ))}
          </div>
          <button type="button" className="btn btn--gold" disabled={suspendu || !misePossible || (game === 'blackjack' && chargement)}
            onClick={() => jouer(game === 'blackjack' ? { action: 'deal', stake: mise }
              : game === 'roulette' ? { action: 'roulette', stake: mise, bet: pari, number: numero }
              : { action: 'slots', stake: mise })}>
            {mettreEnJeu}
          </button>
        </>
      )}

      <p role="status">{erreur || (coupEnCours ? 'Partie en cours…' : resultat && !actif
        ? `${resultat.net > 0 ? '+' : ''}${leoMoney(resultat.net)}` : '')}</p>
      {aRetenter && (
        <button type="button" className="btn" disabled={coupEnCours} onClick={() => jouer(aRetenter.command, aRetenter)}>Réessayer ce coup</button>
      )}
    </section>
  )
}
