/**
 * Web Audio synth for Jingle Keys: warm Christmas bell-piano notes,
 * hit chimes, combo sparkles, and completion fanfare.
 */
export function createGameAudio(bridge) {
  let ctx = null;
  let master = null;
  let sfxGain = null;
  let musicGain = null;
  let settings = bridge.getAudio();

  function apply() {
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(settings.muted ? 0 : settings.master, t, 0.02);
    musicGain.gain.setTargetAtTime(settings.music, t, 0.02);
    sfxGain.gain.setTargetAtTime(settings.sfx, t, 0.02);
  }

  bridge.onAudioChange((next) => {
    settings = next;
    apply();
  });

  async function unlock() {
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor({ latencyHint: 'interactive' });
      master = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.connect(master);
      sfxGain.connect(master);
      master.connect(ctx.destination);
      apply();
    }
    if (ctx.state !== 'running') {
      try { await ctx.resume(); } catch { /* silent fallback */ }
    }
    return ctx;
  }

  function playNote(freq, volume = 0.45, duration = 0.42) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(sfxGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + duration + 0.02);
  }

  function playCombo() {
    if (!ctx || ctx.state !== 'running') return;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      setTimeout(() => playNote(f, 0.25, 0.22), i * 55);
    });
  }

  function playMiss() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    env.gain.setValueAtTime(0.16, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playFanfare() {
    if (!ctx || ctx.state !== 'running') return;
    [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
      setTimeout(() => playNote(f, 0.35, 0.55), i * 110);
    });
  }

  return {
    unlock,
    playNote,
    playCombo,
    playMiss,
    playFanfare,
    now() {
      return ctx ? ctx.currentTime : performance.now() / 1000;
    },
    suspend() {
      if (ctx?.state === 'running') void ctx.suspend();
    },
    resume() {
      if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    },
  };
}
