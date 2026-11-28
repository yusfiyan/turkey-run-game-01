// All sound is synthesized with WebAudio — no audio files, no network.
// Every effect is a few oscillators and a noise burst, mixed through one gain
// node the player can mute with M. Nothing here runs until the first user
// gesture creates the context, so headless screenshots stay silent and safe.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.35;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure() || muted) return;
    const start = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise(dur, vol, low) {
    if (!ensure() || muted) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 900;
    const gain = context.createGain();
    gain.gain.value = vol || 0.25;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  /** The turkey's gobble: three fast falling blips, like a real gobble. */
  function gobble() {
    tone(320, 0.09, 'square', 0.16, 180);
    tone(280, 0.09, 'square', 0.16, 150, 0.1);
    tone(240, 0.14, 'square', 0.18, 120, 0.2);
  }

  function jump() { tone(280, 0.18, 'sine', 0.18, 620); noise(0.08, 0.06, 2400); }
  function dash() { noise(0.22, 0.2, 1800); tone(180, 0.2, 'sawtooth', 0.08, 420); }
  function pickup() { tone(660, 0.09, 'sine', 0.2); tone(990, 0.14, 'sine', 0.2, null, 0.08); }
  function feather() { tone(520, 0.1, 'triangle', 0.2); tone(780, 0.1, 'triangle', 0.2, null, 0.09); tone(1170, 0.18, 'triangle', 0.2, null, 0.18); }
  function hit() { noise(0.25, 0.35, 500); tone(140, 0.3, 'sawtooth', 0.25, 60); }
  function dodge() { tone(880, 0.07, 'sine', 0.1, 1320); }
  function hide() { tone(300, 0.2, 'sine', 0.12, 180); }
  function spotted() { tone(196, 0.12, 'square', 0.18); tone(147, 0.2, 'square', 0.18, null, 0.12); }
  function stageUp() { tone(392, 0.12, 'triangle', 0.2); tone(523, 0.12, 'triangle', 0.2, null, 0.12); tone(659, 0.22, 'triangle', 0.22, null, 0.24); }
  function caught() { tone(220, 0.25, 'sawtooth', 0.22, 110); tone(165, 0.25, 'sawtooth', 0.22, 82, 0.25); tone(110, 0.5, 'sawtooth', 0.22, 55, 0.5); }
  function escaped() {
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.28, 'triangle', 0.22, null, i * 0.14));
    [784, 1047, 1319].forEach((freq, i) => tone(freq, 0.4, 'triangle', 0.18, null, 0.6 + i * 0.14));
  }

  // A lazy banjo-ish pluck loop: a short pentatonic walk, one note a beat.
  const MELODY = [392, 440, 523, 587, 659, 587, 523, 440, 392, 330, 392, 523];
  function startMusic() {
    if (!ensure() || musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const freq = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      tone(freq, 0.32, 'triangle', 0.07);
      tone(freq / 2, 0.32, 'sine', 0.05);
    }, 340);
  }
  function stopMusic() {
    if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.35;
    return muted;
  }

  return {
    unlock: ensure, startMusic, stopMusic, toggleMute,
    gobble, jump, dash, pickup, feather, hit, dodge, hide, spotted,
    stageUp, caught, escaped,
    get isMuted() { return muted; },
  };
}
