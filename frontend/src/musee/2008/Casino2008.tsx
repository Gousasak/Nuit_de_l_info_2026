import { useCallback, useState } from 'react'
import Blackjack from './game/Blackjack'
import Roulette from './game/Roulette'
import Slots from './game/Slots'
import { formatJetons } from './game/format'
import { tables, type Table } from './tables'
import KrachConnecte from './KrachConnecte'
import type { Wallet } from '../../economy/api'
import './casino2008.css'

export default function Casino2008({ onExit, exitLabel = 'Musée', initialTable = 'blackjack',
  sessionReady, connected, wallet, walletFailed, onWallet, onRetry, onLogin }: {
  onExit?: () => void
  exitLabel?: string
  initialTable?: Table
  sessionReady: boolean
  connected: boolean
  wallet?: Wallet
  walletFailed: boolean
  onWallet: (wallet: Wallet) => void
  onRetry: () => void
  onLogin: () => void
}) {
  const [bankroll, setBankroll] = useState(500)
  const [bailouts, setBailouts] = useState(0)
  const [game, setGame] = useState(initialTable)

  const changeBankroll = useCallback((delta: number) => {
    setBankroll((current) => Math.max(0, current + delta))
  }, [])

  function bailout() {
    setBankroll((current) => current + 500)
    setBailouts((current) => current + 1)
  }

  return (
    <div className="casino-2008">
      <div className="aurora" aria-hidden="true" />
      <div className="page">
        <header className="museum-bar">
          {onExit && (
            <button type="button" className="museum-back" onClick={onExit}>
              <span aria-hidden="true">←</span> {exitLabel}
            </button>
          )}
          <span className="museum-mark">
            Musée <b>2006 — 2046</b>
          </span>
          <span className="museum-crumb">
            Salle 2008 <i>/</i> Krach boursier
          </span>
          <span className="museum-tag">Œuvre interactive</span>
        </header>

        <main className="room">
          <section className="room-head">
            <p className="eyebrow">Salle 2008 · Finance mondiale</p>
            <h1>Le Krach</h1>
            <p className="lede">
              2008 : la faillite de Lehman Brothers entraîne les marchés dans une chute mondiale.
              Trois tables, un seul mot d’ordre : la maison ne perd jamais.
            </p>
            <dl className="room-meta">
              <div>
                <dt>Année</dt>
                <dd>2008</dd>
              </div>
              <div>
                <dt>Technique</dt>
                <dd>Casino · React</dd>
              </div>
              <div>
                <dt>Tables</dt>
                <dd>3 mini-jeux</dd>
              </div>
            </dl>
          </section>

          <section className="bankroll" aria-label="Capital de jeu">
            <div className="bankroll-main">
              <span className="bankroll-label">Capital de jeu</span>
              <strong className="bankroll-amount">
                {!sessionReady ? 'Chargement…' : connected ? wallet && formatJetons(wallet.balance) : formatJetons(bankroll)}
              </strong>
              <small>{connected ? 'Solde du musée et de la boutique' : 'Partie de démonstration'}</small>
            </div>
            {sessionReady && connected && walletFailed && !wallet && (
              <button type="button" className="btn" onClick={onRetry}>Recharger le solde</button>
            )}
            {sessionReady && connected && wallet && wallet.balance < 1 && (
              <p>Franchis un portail en mode Histoire pour financer une nouvelle mise.</p>
            )}
            {sessionReady && !connected && <div className="bankroll-actions">
              <button type="button" className="btn" onClick={onLogin}>Connexion</button>
              {bankroll < 50 ? (
                <button type="button" className="btn btn--gold" onClick={bailout}>
                  Renflouement d’État · +500
                </button>
              ) : (
                <span className="bankroll-hint">
                  Renflouement d’État disponible sous 50 jetons.
                </span>
              )}
              {bailouts > 0 && (
                <span className="bankroll-bailout">Plan Paulson n°{bailouts}</span>
              )}
            </div>}
          </section>

          <nav className="game-tabs" role="tablist" aria-label="Tables du casino">
            {tables.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`tab-${entry.id}`}
                aria-selected={game === entry.id}
                aria-controls={`panel-${entry.id}`}
                className={game === entry.id ? 'is-active' : undefined}
                onClick={() => setGame(entry.id)}
              >
                <span>{entry.label}</span>
                <small>{entry.hint}</small>
              </button>
            ))}
          </nav>

          {sessionReady && (connected ? <KrachConnecte game={game} wallet={wallet} onWallet={onWallet} /> : <>
          <div
            className="game-panel"
            role="tabpanel"
            id="panel-blackjack"
            aria-labelledby="tab-blackjack"
            hidden={game !== 'blackjack'}
          >
            <Blackjack bankroll={bankroll} onBankroll={changeBankroll} />
          </div>

          <div
            className="game-panel"
            role="tabpanel"
            id="panel-roulette"
            aria-labelledby="tab-roulette"
            hidden={game !== 'roulette'}
          >
            <Roulette bankroll={bankroll} onBankroll={changeBankroll} />
          </div>

          <div
            className="game-panel"
            role="tabpanel"
            id="panel-slots"
            aria-labelledby="tab-slots"
            hidden={game !== 'slots'}
          >
            <Slots bankroll={bankroll} onBankroll={changeBankroll} />
          </div>
          </>)}

          <section className="museum-label">
            <p className="label-kicker">Cartel · Salle 2008</p>
            <h2>La maison ne perd jamais</h2>
            <div className="label-columns">
              <p>
                2008. Le 15 septembre, Lehman Brothers se déclare en faillite. Les subprimes, ces
                crédits immobiliers empaquetés en produits notés AAA, contaminent les banques du
                monde entier. Les États injectent des centaines de milliards pour éviter la
                faillite du système.
              </p>
              <p>
                Ici, le casino est une métaphore : au blackjack, le croupier s’appelle Lehman ; à
                la roulette, le zéro est vert ; aux machines à sous, les symboles sont des
                subprimes, des krachs et des renflouements. La maison ne perd jamais — sauf quand
                le contribuable paie.
              </p>
            </div>
          </section>

          <section className="howto" aria-label="Comment jouer">
            <div>
              <span className="howto-num">01</span>
              <h3>Choisir</h3>
              <p>
                Blackjack, roulette ou machine à sous. Le capital est commun aux trois tables :
                une mauvaise main peut financer la suivante.
              </p>
            </div>
            <div>
              <span className="howto-num">02</span>
              <h3>Miser</h3>
              <p>
                Choisis une mise à partir de 1 LeoMoney, dans la limite de ton solde. Le blackjack paie 3:2, le plein de roulette 35:1,
                et les rouleaux jusqu’à ×25.
              </p>
            </div>
            <div>
              <span className="howto-num">03</span>
              <h3>Survivre</h3>
              <p>
                En démonstration, l’État peut te renflouer sous 50 LeoMoney. Avec un compte,
                ton solde est partagé avec la boutique et le Casino des échos.
              </p>
            </div>
          </section>

          <p className="disclaimer">
            Cette œuvre est un hommage et une fiction interactive ; elle ne prétend pas raconter
            la crise. Les repères historiques sont donnés à titre de mémoire. Aucun argent réel.
          </p>
        </main>

        <footer className="museum-foot">
          <span>Nuit de l’Info 2026</span>
          <span>Musée 2006 — 2046 · Salle 2008</span>
          <span>Jeu original, sans ressource externe</span>
        </footer>
      </div>
    </div>
  )
}
