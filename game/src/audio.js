// audio.js — every sound is synthesised with WebAudio: soft stone footsteps,
// a brass key chime, the gate grinding open, a warden's shriek, the beacon
// chord, and a slow plucked-lute loop under it all. No audio files, so the
// game stays a handful of text files and plays offline. Created lazily on the
// first key press or click, as browsers require; M or the speaker button mutes.

export function makeAudio() {
  return { ctx: null, master: null, muted: false, musicTimer: 0, step: 0 };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;
  audio.ctx = new Ctor();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(audio.ctx.destination);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}

function tone(audio, { freq, freqEnd, type = 'sine', at = 0, dur = 0.2, gain = 0.15 }) {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime + at;
  const osc = audio.ctx.createOscillator();
  const amp = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(audio.master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(audio, { at = 0, dur = 0.15, gain = 0.1, lowpass = 900 }) {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime + at;
  const frames = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
  const buffer = audio.ctx.createBuffer(1, frames, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audio.ctx.createBufferSource();
  source.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = audio.ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(audio.master);
  source.start(t);
}

export const sfx = {
  footstep(audio, sprinting) {
    noise(audio, { dur: 0.07, gain: sprinting ? 0.05 : 0.035, lowpass: 520 });
  },
  bump(audio) {
    tone(audio, { freq: 92, freqEnd: 58, type: 'triangle', dur: 0.12, gain: 0.12 });
    noise(audio, { dur: 0.08, gain: 0.05, lowpass: 300 });
  },
  star(audio) {
    tone(audio, { freq: 1318, type: 'sine', dur: 0.28, gain: 0.12 });
    tone(audio, { freq: 1975, type: 'sine', at: 0.07, dur: 0.34, gain: 0.1 });
  },
  key(audio) {
    tone(audio, { freq: 880, type: 'triangle', dur: 0.16, gain: 0.14 });
    tone(audio, { freq: 1174, type: 'triangle', at: 0.09, dur: 0.22, gain: 0.14 });
    tone(audio, { freq: 1568, type: 'sine', at: 0.18, dur: 0.4, gain: 0.12 });
  },
  gate(audio) {
    noise(audio, { dur: 0.7, gain: 0.16, lowpass: 240 });
    tone(audio, { freq: 64, freqEnd: 42, type: 'sawtooth', dur: 0.7, gain: 0.07 });
    tone(audio, { freq: 523, type: 'triangle', at: 0.55, dur: 0.4, gain: 0.1 });
  },
  flask(audio) {
    tone(audio, { freq: 520, freqEnd: 780, type: 'sine', dur: 0.22, gain: 0.1 });
  },
  flare(audio) {
    noise(audio, { dur: 0.45, gain: 0.14, lowpass: 2600 });
    tone(audio, { freq: 1568, freqEnd: 2637, type: 'sine', dur: 0.4, gain: 0.07 });
  },
  wardenNear(audio) {
    tone(audio, { freq: 1244, freqEnd: 933, type: 'sawtooth', dur: 0.35, gain: 0.035 });
  },
  caught(audio) {
    tone(audio, { freq: 932, freqEnd: 233, type: 'sawtooth', dur: 0.55, gain: 0.16 });
    noise(audio, { dur: 0.4, gain: 0.12, lowpass: 700 });
  },
  beacon(audio) {
    [523, 659, 784, 1046].forEach((freq, i) => {
      tone(audio, { freq, type: 'triangle', at: i * 0.13, dur: 0.9, gain: 0.13 });
    });
    tone(audio, { freq: 1568, type: 'sine', at: 0.55, dur: 1.2, gain: 0.09 });
  },
  gameOver(audio) {
    [392, 330, 262, 196].forEach((freq, i) => {
      tone(audio, { freq, type: 'triangle', at: i * 0.24, dur: 0.7, gain: 0.12 });
    });
  },
  click(audio) {
    tone(audio, { freq: 740, type: 'triangle', dur: 0.08, gain: 0.08 });
  },
};

// A slow minor-key pluck pattern (D dorian-ish), one note every half second,
// quiet enough to sit under footsteps. Called from the main loop with dt.
const MELODY = [293.7, 0, 349.2, 440, 0, 392, 349.2, 0, 293.7, 0, 261.6, 293.7, 0, 220, 0, 0];
export function updateMusic(audio, dt, playing) {
  if (!audio.ctx || !playing) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer > 0) return;
  audio.musicTimer = 0.52;
  const freq = MELODY[audio.step % MELODY.length];
  audio.step++;
  if (freq > 0) {
    tone(audio, { freq, type: 'triangle', dur: 0.9, gain: 0.045 });
    tone(audio, { freq: freq * 2, type: 'sine', dur: 0.5, gain: 0.012 });
  }
  if (audio.step % 16 === 1) {
    tone(audio, { freq: 146.8, type: 'sine', dur: 3.2, gain: 0.05 });
  }
}
