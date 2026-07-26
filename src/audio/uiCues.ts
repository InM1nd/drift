export type CueKind = "success" | "warning" | "damage" | "system";

const CUE_SETTINGS_KEY = "drift-ui-cues-enabled";
let audioContext: AudioContext | null = null;

function uiCuesEnabled(): boolean {
  const value = window.localStorage.getItem(CUE_SETTINGS_KEY);
  return value !== "0";
}

function audioContextConstructor(): typeof AudioContext | undefined {
  return window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
}

export function unlockUiCues() {
  if (!uiCuesEnabled()) return;
  if (audioContext) {
    if (audioContext.state === "suspended") void audioContext.resume().catch(() => undefined);
    return;
  }
  const AudioContextCtor = audioContextConstructor();
  if (!AudioContextCtor) return;
  audioContext = new AudioContextCtor();
  void audioContext.resume().catch(() => {
    audioContext = null;
  });
}

export function playUiCue(kind: CueKind) {
  if (!uiCuesEnabled()) return;
  if (!audioContext || audioContext.state !== "running") return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const frequencies: Record<CueKind, number> = {
    success: 720,
    warning: 520,
    damage: 210,
    system: 420,
  };
  oscillator.type = kind === "damage" ? "sawtooth" : "square";
  oscillator.frequency.value = frequencies[kind];
  gain.gain.value = 0.02;
  oscillator.connect(gain).connect(audioContext.destination);
  const now = audioContext.currentTime;
  oscillator.start(now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
  oscillator.stop(now + 0.09);
  oscillator.addEventListener("ended", () => {
    oscillator.disconnect();
    gain.disconnect();
  }, { once: true });
}
