let context;

function audio() {
  if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
  return context;
}

function tone(frequency, duration, type = 'sine', gainValue = 0.05) {
  const ctx = audio();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = gainValue;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  oscillator.stop(ctx.currentTime + duration);
}

export function playTick(enabled) {
  if (!enabled) return;
  try { tone(740, 0.12, 'triangle', 0.04); } catch {}
}

export function playShuffle(enabled) {
  if (!enabled) return;
  try { tone(420 + Math.random() * 280, 0.06, 'square', 0.02); } catch {}
}

export function playWin(enabled) {
  if (!enabled) return;
  try {
    tone(523, 0.18, 'sine', 0.05);
    setTimeout(() => tone(659, 0.18, 'sine', 0.05), 120);
    setTimeout(() => tone(784, 0.28, 'sine', 0.06), 240);
  } catch {}
}
