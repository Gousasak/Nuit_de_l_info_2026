// @ts-nocheck
let context = null;
let master = null;
let muted = false;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!context) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.2;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') {
    context.resume().catch(() => {});
  }
  return context;
}

export function resumeAudio() {
  ensureContext();
}

export function setAudioMuted(value) {
  muted = value;
  if (master && context) {
    master.gain.setTargetAtTime(muted ? 0 : 0.2, context.currentTime, 0.02);
  }
}

function tone(contextRef, frequency, duration, options = {}) {
  const { type = 'triangle', volume = 0.3, slide = null, delay = 0 } = options;
  const start = contextRef.currentTime + delay;
  const oscillator = contextRef.createOscillator();
  const gain = contextRef.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slide) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slide), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function noise(contextRef, duration, cutoff, volume) {
  const length = Math.floor(contextRef.sampleRate * duration);
  const buffer = contextRef.createBuffer(1, length, contextRef.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  }
  const source = contextRef.createBufferSource();
  source.buffer = buffer;
  const filter = contextRef.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = contextRef.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

export function playSound(name) {
  if (muted) return;
  const contextRef = ensureContext();
  if (!contextRef || !master) return;

  switch (name) {
    case 'wall':
      tone(contextRef, 240, 0.05, { volume: 0.12, type: 'sine' });
      break;
    case 'paddle':
      tone(contextRef, 330, 0.08, { volume: 0.22 });
      break;
    case 'brick':
      tone(contextRef, 520, 0.06, { volume: 0.18, type: 'square' });
      break;
    case 'break':
      tone(contextRef, 700, 0.1, { volume: 0.18, slide: 420 });
      break;
    case 'steel':
      tone(contextRef, 180, 0.08, { volume: 0.2, type: 'sawtooth', slide: 120 });
      break;
    case 'bonus':
      tone(contextRef, 523, 0.09, { volume: 0.24 });
      tone(contextRef, 659, 0.09, { volume: 0.24, delay: 0.08 });
      tone(contextRef, 784, 0.14, { volume: 0.24, delay: 0.16 });
      break;
    case 'boom':
      noise(contextRef, 0.45, 520, 0.35);
      tone(contextRef, 90, 0.4, { volume: 0.3, type: 'sine', slide: 32 });
      break;
    case 'shoot':
      tone(contextRef, 880, 0.05, { volume: 0.1, type: 'square', slide: 1400 });
      break;
    case 'lose':
      tone(contextRef, 320, 0.35, { volume: 0.3, type: 'sawtooth', slide: 90 });
      break;
    case 'clear':
      tone(contextRef, 523, 0.12, { volume: 0.22 });
      tone(contextRef, 659, 0.12, { volume: 0.22, delay: 0.1 });
      tone(contextRef, 880, 0.2, { volume: 0.22, delay: 0.2 });
      break;
    case 'start':
      tone(contextRef, 392, 0.12, { volume: 0.2 });
      tone(contextRef, 587, 0.16, { volume: 0.2, delay: 0.1 });
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone(contextRef, frequency, 0.22, { volume: 0.22, delay: index * 0.13 });
      });
      break;
    case 'gameover':
      tone(contextRef, 220, 0.5, { volume: 0.28, type: 'sawtooth', slide: 70 });
      break;
    default:
      break;
  }
}
