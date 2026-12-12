// Sound and vibration for the staff dashboard (Web Audio, so no audio files needed)
export const TONES = {
  bell: { label: "Bell", notes: [880, 1320, 880], wave: "sine" },
  chime: { label: "Chime", notes: [523, 659, 784], wave: "triangle" },
  buzzer: { label: "Buzzer", notes: [300, 300, 300], wave: "square" },
} as const;

export const BUZZ = {
  short: { label: "Short", pattern: [200] },
  double: { label: "Double", pattern: [250, 120, 250] },
  long: { label: "Long", pattern: [600, 150, 600] },
};

export interface AlertSettings {
  sound: boolean; tone: keyof typeof TONES; volume: number;
  vibrate: boolean; buzz: keyof typeof BUZZ; repeat: number; newOrders: boolean;
}

const DEFAULTS: AlertSettings = { sound: true, tone: "bell", volume: 0.7, vibrate: true, buzz: "double", repeat: 5, newOrders: true };

export function loadSettings(): AlertSettings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("staff_alerts") || "{}") }; }
  catch { return DEFAULTS; }
}

export function saveSettings(value: AlertSettings) {
  try { localStorage.setItem("staff_alerts", JSON.stringify(value)); } catch { /* storage blocked */ }
}

let context: AudioContext | null = null;

// Browsers only allow sound after the user has tapped or pressed a key
export async function unlockSound() {
  context ??= new AudioContext();
  await context.resume();
  return context.state === "running";
}

export function playAlert(s: AlertSettings) {
  if (s.vibrate) navigator.vibrate?.(BUZZ[s.buzz].pattern);
  if (!s.sound || context?.state !== "running") return;
  const { notes, wave } = TONES[s.tone];
  notes.forEach((frequency, i) => {
    const start = context!.currentTime + i * 0.22;
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(Math.max(s.volume, 0.001), start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
    oscillator.connect(gain).connect(context!.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
  });
}