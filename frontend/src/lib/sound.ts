let audio: AudioContext | undefined;
export function prepareAudio() {
  try {
    if (typeof AudioContext === "undefined") return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {
    return;
  }
}
export function responseClick() {
  try {
    if (!audio || audio.state !== "running") return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    osc.frequency.setValueAtTime(940, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.035);
    gain.gain.setValueAtTime(0.033, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  } catch {
    return;
  }
}
