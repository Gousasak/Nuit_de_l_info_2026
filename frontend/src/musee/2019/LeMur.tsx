import BrickBreaker, { BonusCodex } from './game/BrickBreaker'
import './le-mur.css'

export default function LeMur({ onExit, exitLabel = 'Musée' }: { onExit?: () => void; exitLabel?: string }) {
  return (
    <div className="ukraine-2019">
      <div className="page">
        <div className="aurora" aria-hidden="true" />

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
            Salle 2019 <i>/</i> Ukraine
          </span>
          <span className="museum-tag">Œuvre interactive</span>
        </header>

        <main className="room">
          <section className="room-head">
            <p className="eyebrow">Salle 2019 · Europe de l'est</p>
            <h1>Le Mur</h1>
            <p className="lede">
              2019 : sixième année de la guerre dans l'Est de l'Ukraine. Déplacez la raquette,
              lancez la balle, faites tomber le mur.
            </p>
            <dl className="room-meta">
              <div>
                <dt>Année</dt>
                <dd>2019</dd>
              </div>
              <div>
                <dt>Technique</dt>
                <dd>Casse-brique · React</dd>
              </div>
              <div>
                <dt>Durée</dt>
                <dd>≈ 6 minutes</dd>
              </div>
            </dl>
          </section>

          <BrickBreaker />

          <section className="museum-label">
            <p className="label-kicker">Cartel · Salle 2019</p>
            <h2>Derrière le mur</h2>
            <div className="label-columns">
              <p>
                2019. La guerre de l'Est de l'Ukraine entre dans sa sixième année ; l'annexion de
                la Crimée et le conflit du Donbass ont déjà déplacé des millions de personnes. Au
                printemps, un comédien est élu président. Dans cette salle, le mur n'est pas une
                frontière à défendre : c'est un empilement d'années et de noms que le joueur est
                invité à faire tomber.
              </p>
              <p>
                Les bonus convoquent des objets et des dates du XX<sup>e</sup> siècle — Spoutnik,
                Gagarine, Tchernobyl, la perestroïka, la chute du mur de Berlin, le missile
                Javelin, les satellites Starlink — comme des cartels posés sur une borne
                d'arcade. Chaque brique brisée laisse passer un peu de lumière.
              </p>
            </div>
          </section>

          <section className="howto" aria-label="Comment jouer">
            <div>
              <span className="howto-num">01</span>
              <h3>Déplacer</h3>
              <p>
                Flèches <kbd>←</kbd> <kbd>→</kbd>, touches <kbd>A</kbd> <kbd>D</kbd>, souris ou
                doigt. La raquette suit sans jamais quitter la salle.
              </p>
            </div>
            <div>
              <span className="howto-num">02</span>
              <h3>Lancer</h3>
              <p>
                <kbd>Espace</kbd> ou un clic sur le plateau. La balle rebondit, les briques
                cèdent, la série augmente.
              </p>
            </div>
            <div>
              <span className="howto-num">03</span>
              <h3>Réveiller</h3>
              <p>
                Attrapez les capsules qui tombent : sept références au passé, du satellite de
                1957 aux satellites de 2019.
              </p>
            </div>
          </section>

          <BonusCodex />

          <p className="disclaimer">
            Cette œuvre est un hommage et une fiction interactive ; elle ne prétend pas raconter
            la guerre. Les repères historiques sont donnés à titre de mémoire.
          </p>
        </main>

        <footer className="museum-foot">
          <span>Nuit de l'Info 2026</span>
          <span>Musée 2006 — 2046 · Salle 2019</span>
          <span>Jeu original, sans ressource externe</span>
        </footer>
      </div>
    </div>
  );
}
