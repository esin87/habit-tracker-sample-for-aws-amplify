let ctx: AudioContext | null = null;

/** A tiny synthesized "pop": a fast downward pitch sweep with a sharp envelope. */
export function playPop(checked: boolean) {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(checked ? 900 : 420, t);
    osc.frequency.exponentialRampToValueAtTime(checked ? 240 : 160, t + 0.09);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(checked ? 0.28 : 0.15, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  } catch {
    // Audio is a nicety; never let it break a click.
  }
}
