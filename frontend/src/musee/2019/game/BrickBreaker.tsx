// @ts-nocheck
import { useEffect, useRef, useState } from 'react';
import {
  W,
  H,
  createGame,
  launchOrStart,
  pause,
  releaseKeys,
  setKey,
  setPointer,
  snapshot,
  togglePause,
  update,
} from './engine';
import { draw } from './draw';
import { LEVELS } from './levels';
import { BONUSES, BONUS_IDS } from './bonuses';
import { playSound, resumeAudio, setAudioMuted } from './audio';

const SOUND_EVENTS = new Set([
  'wall',
  'paddle',
  'brick',
  'break',
  'steel',
  'bonus',
  'boom',
  'shoot',
  'lose',
  'clear',
  'start',
  'win',
  'gameover',
]);

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

function initialHud() {
  return {
    status: 'menu',
    score: 0,
    best: 0,
    lives: 3,
    level: 0,
    levelName: LEVELS[0].title,
    levelRoman: LEVELS[0].roman,
    totalLevels: LEVELS.length,
    combo: 0,
    multiplier: 1,
    waiting: true,
    effects: [],
    bricksLeft: 1,
  };
}

const pad = (value) => String(Math.max(0, Math.round(value))).padStart(6, '0');

export default function BrickBreaker() {
  const shellRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef(null);
  const mutedRef = useRef(false);
  const [hud, setHud] = useState(initialHud);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const game = createGame();
    gameRef.current = game;

    let frame = 0;
    let previous = performance.now();
    let hudKey = '';

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = (now - previous) / 1000;
      previous = now;

      const events = update(game, dt);
      const heard = new Set();
      for (const event of events) {
        if (!SOUND_EVENTS.has(event) || heard.has(event)) continue;
        heard.add(event);
        playSound(event);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, game);

      const next = snapshot(game);
      const key = JSON.stringify(next);
      if (key !== hudKey) {
        hudKey = key;
        setHud(next);
      }
    };
    frame = requestAnimationFrame(loop);

    const isEditable = (target) =>
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);

    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || !shellRef.current?.contains(event.target)) return;
      if (isEditable(event.target) || (event.code === 'Space' && event.target instanceof HTMLButtonElement)) return;
      if (event.repeat) return;

      switch (event.code) {
        case 'ArrowLeft':
        case 'KeyA':
          event.preventDefault();
          setKey(game, 'left', true);
          break;
        case 'ArrowRight':
        case 'KeyD':
          event.preventDefault();
          setKey(game, 'right', true);
          break;
        case 'Space':
          event.preventDefault();
          resumeAudio();
          launchOrStart(game);
          break;
        case 'KeyP':
        case 'Escape':
          event.preventDefault();
          togglePause(game);
          break;
        case 'KeyM': {
          const nextMuted = !mutedRef.current;
          mutedRef.current = nextMuted;
          setMuted(nextMuted);
          setAudioMuted(nextMuted);
          break;
        }
        default:
          break;
      }
    };

    const onKeyUp = (event) => {
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') setKey(game, 'left', false);
      if (event.code === 'ArrowRight' || event.code === 'KeyD') setKey(game, 'right', false);
    };

    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      setPointer(game, ((event.clientX - rect.left) / rect.width) * W);
    };

    const onPointerDown = (event) => {
      canvas.focus({ preventScroll: true });
      resumeAudio();
      const rect = canvas.getBoundingClientRect();
      setPointer(game, ((event.clientX - rect.left) / rect.width) * W);
      if (event.pointerType === 'touch') {
        canvas.setPointerCapture?.(event.pointerId);
      }
      if (game.status === 'menu' || game.status === 'gameover' || game.status === 'victory') {
        launchOrStart(game);
      } else if (game.status === 'playing' && game.balls.every((ball) => ball.stuck)) {
        launchOrStart(game);
      }
    };

    const onBlur = () => {
      releaseKeys(game);
      pause(game);
    };

    const onVisibility = () => {
      if (document.hidden) pause(game);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      gameRef.current = null;
    };
  }, []);

  const handleAction = () => {
    resumeAudio();
    const game = gameRef.current;
    if (!game) return;
    const startsRun =
      game.status === 'menu' || game.status === 'gameover' || game.status === 'victory';
    launchOrStart(game);
    canvasRef.current?.focus({ preventScroll: true });
    if (startsRun && window.matchMedia('(max-width: 620px)').matches) {
      requestAnimationFrame(() => {
        shellRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handlePause = () => {
    if (gameRef.current) togglePause(gameRef.current);
  };

  const toggleMute = () => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    setAudioMuted(nextMuted);
    if (!nextMuted) resumeAudio();
  };

  const level = LEVELS[hud.level];
  const nextLevel =
    hud.status === 'levelclear' && hud.level + 1 < LEVELS.length
      ? LEVELS[hud.level + 1]
      : null;
  const showPauseButton = hud.status === 'playing' || hud.status === 'paused';
  const showLaunch = hud.status === 'playing' && hud.waiting;
  const inGame = hud.status === 'playing' || hud.status === 'paused' || hud.status === 'levelclear';

  return (
    <section ref={shellRef} className="game-shell" aria-label="Casse-brique : Le Mur">
      <div className="hud">
        <div className="hud-cell">
          <span className="hud-label">Score</span>
          <span className="hud-score">{pad(hud.score)}</span>
          <span className="hud-best">archive {pad(hud.best)}</span>
        </div>

        <div className="hud-cell hud-cell--center">
          <span className="hud-label">
            Salle {hud.levelRoman} / {ROMAN[hud.totalLevels - 1] || hud.totalLevels}
          </span>
          <span className="hud-level">{level ? level.title : '—'}</span>
          <span className="hud-best">{hud.bricksLeft} briques restantes</span>
        </div>

        <div className="hud-cell hud-cell--right">
          <span className="hud-label">Vies</span>
          <span className="lives" aria-label={`${hud.lives} vies restantes`}>
            {[0, 1, 2].map((index) => (
              <span key={index} className={`life ${index < hud.lives ? 'is-on' : ''}`} />
            ))}
          </span>
          <span className="hud-best">{inGame ? 'en salle' : 'hors salle'}</span>
        </div>
      </div>

      <div className="effects-strip" aria-live="polite">
        {hud.effects.length === 0 ? (
          <span className="effects-empty">Bonus : brisez les briques pour réveiller le passé.</span>
        ) : (
          hud.effects.map((effect) => {
            const bonus = BONUSES[effect.id];
            if (!bonus) return null;
            return (
              <span className="chip" key={effect.id} style={{ '--chip': bonus.color }}>
                <span className="chip-dot" />
                {bonus.name}
                <b>{effect.seconds}s</b>
              </span>
            );
          })
        )}
      </div>

      <div className="stage">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          className="stage-canvas"
          role="application"
          aria-label="Zone de jeu. Déplacez la raquette avec les flèches ou la souris, lancez la balle avec Espace."
        />
        <div className="stage-scanlines" aria-hidden="true" />

        {hud.combo >= 4 && (
          <div className="combo-badge" key={hud.multiplier}>
            ×{hud.multiplier}
            <small>série</small>
          </div>
        )}

        {hud.status !== 'playing' && (
          <div className={`overlay overlay--${hud.status}`}>
            {hud.status === 'menu' && (
              <div className="card card--menu">
                <p className="card-kicker">Œuvre interactive · Salle 2019</p>
                <h2>Le Mur</h2>
                <p className="card-sub">Ukraine, 2019. Trois murs, un écho.</p>
                <p className="card-text">
                  Brisez les briques. Les bonus réveillent des objets et des dates du siècle
                  passé. Les murs tombent ; la mémoire reste.
                </p>
                <button type="button" className="btn btn--gold" onClick={handleAction}>
                  Entrer dans la salle
                </button>
                <ul className="mini-keys">
                  <li>
                    <kbd>←</kbd>
                    <kbd>→</kbd> ou souris — déplacer
                  </li>
                  <li>
                    <kbd>Espace</kbd> — lancer
                  </li>
                  <li>
                    <kbd>P</kbd> — pause
                  </li>
                </ul>
              </div>
            )}

            {hud.status === 'paused' && (
              <div className="card card--slim">
                <p className="card-kicker">Suspension</p>
                <h2>La salle attend.</h2>
                <p className="card-text">Le temps est gelé. Les briques aussi.</p>
                <button type="button" className="btn btn--gold" onClick={handlePause}>
                  Reprendre
                </button>
              </div>
            )}

            {hud.status === 'levelclear' && (
              <div className="card card--slim card--clear">
                <p className="card-kicker">Salle {hud.levelRoman} traversée</p>
                <h2>{nextLevel ? `Salle ${nextLevel.roman}` : 'Dernière salle'}</h2>
                {nextLevel && (
                  <p className="card-text">
                    {nextLevel.title} — {nextLevel.subtitle}
                  </p>
                )}
                <div className="loading-bar" aria-hidden="true">
                  <i />
                </div>
                <button type="button" className="link-btn" onClick={handleAction}>
                  Passer tout de suite
                </button>
              </div>
            )}

            {hud.status === 'gameover' && (
              <div className="card card--slim">
                <p className="card-kicker">Fin de partie</p>
                <h2>Le mur tient.</h2>
                <p className="card-text">
                  Les murs tombent toujours, à la longue. Score : {pad(hud.score)} · Archive :{' '}
                  {pad(hud.best)}
                </p>
                <button type="button" className="btn btn--gold" onClick={handleAction}>
                  Rejouer
                </button>
              </div>
            )}

            {hud.status === 'victory' && (
              <div className="card card--slim">
                <p className="card-kicker">Salle traversée</p>
                <h2>Le mur est tombé.</h2>
                <p className="card-text">
                  Trois murs, un écho. Score : {pad(hud.score)} · Archive : {pad(hud.best)}
                </p>
                <button type="button" className="btn btn--gold" onClick={handleAction}>
                  Rejouer
                </button>
              </div>
            )}
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          {hud.status === 'playing' && hud.waiting
            ? 'Appuyez sur Espace ou cliquez pour lancer la balle.'
            : hud.status === 'gameover'
              ? 'Partie terminée.'
              : hud.status === 'victory'
                ? 'Victoire.'
                : ''}
        </p>
      </div>

      <div className="game-foot">
        <div className="foot-actions">
          {showLaunch ? (
            <button type="button" className="btn btn--gold btn--small" onClick={handleAction}>
              Lancer la balle
            </button>
          ) : showPauseButton ? (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={handlePause}
            >
              {hud.status === 'paused' ? 'Reprendre' : 'Pause'}
            </button>
          ) : (
            <button type="button" className="btn btn--ghost btn--small" onClick={handleAction}>
              {hud.status === 'menu' ? 'Commencer' : 'Rejouer'}
            </button>
          )}
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={toggleMute}
            aria-pressed={muted}
          >
            {muted ? 'Son coupé' : 'Son actif'}
          </button>
        </div>
        <p className="foot-hint">
          <kbd>←</kbd>
          <kbd>→</kbd> / souris <i /> <kbd>Espace</kbd> lancer <i /> <kbd>P</kbd> pause <i />{' '}
          <kbd>M</kbd> son
        </p>
      </div>
    </section>
  );
}

export function BonusCodex() {
  return (
    <details className="codex">
      <summary>
        <span className="codex-title">Cartels des bonus</span>
        <span className="codex-count">7 références · 1957 — 2019</span>
        <span className="codex-plus" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="codex-grid">
        {BONUS_IDS.map((id) => {
          const bonus = BONUSES[id];
          return (
            <article className="codex-item" key={id} style={{ '--chip': bonus.color }}>
              <span className="codex-year">{bonus.year}</span>
              <h3>
                {bonus.name}
                <span>{bonus.effect}</span>
              </h3>
              <p>{bonus.text}</p>
            </article>
          );
        })}
      </div>
    </details>
  );
}
