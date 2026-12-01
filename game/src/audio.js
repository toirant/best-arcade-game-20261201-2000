// Lumen Drift — all sound, synthesised with Web Audio, no audio files.
// One job: bleeps, booms and a tiny bass arpeggio loop, all generated in
// code. The game never loads a sound file, so it stays fully offline.

let audioContext = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

const MUSIC_BASS = [55, 0, 65.41, 0, 49, 0, 58.27, 0, 55, 0, 65.41, 0, 73.42, 0, 65.41, 0];

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

export function unlockAudio() {
  ensureContext();
}

function tone(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noiseBurst(duration, volume, lowFreq) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export function playShardPickup(combo) {
  const base = 660 + Math.min(combo, 12) * 40;
  tone(base, 0.12, 'sine', 0.22);
  tone(base * 1.5, 0.14, 'sine', 0.14);
}

export function playNearMiss() {
  tone(1180, 0.09, 'triangle', 0.12, 1800);
}

export function playPulseFire() {
  tone(320, 0.16, 'sawtooth', 0.12, 90);
}

export function playRockShatter() {
  noiseBurst(0.28, 0.3, 900);
  tone(140, 0.22, 'square', 0.1, 55);
}

export function playShipHit() {
  noiseBurst(0.5, 0.42, 1400);
  tone(220, 0.5, 'sawtooth', 0.22, 40);
}

export function playWaveClear() {
  [523, 659, 784, 1047].forEach((freq, i) => {
    window.setTimeout(() => tone(freq, 0.18, 'triangle', 0.18), i * 90);
  });
}

export function playGameOver() {
  [392, 330, 262, 196].forEach((freq, i) => {
    window.setTimeout(() => tone(freq, 0.3, 'triangle', 0.18), i * 160);
  });
}

export function playPickupPower() {
  tone(440, 0.1, 'sine', 0.18);
  window.setTimeout(() => tone(880, 0.16, 'sine', 0.18), 90);
}

export function startMusicLoop() {
  if (musicTimer !== null) return;
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const freq = MUSIC_BASS[musicStep % MUSIC_BASS.length];
    if (freq > 0) tone(freq, 0.22, 'triangle', 0.07);
    if (musicStep % 4 === 0) tone(880 + (musicStep % 8) * 22, 0.1, 'sine', 0.03);
    musicStep += 1;
  }, 240);
}

export function stopMusicLoop() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
