/**
 * Wonderland Experience Bridge SDK (zero dependencies).
 *
 * Every side-game running in the `games` container imports this helper to talk
 * to the main Wonderland ExperienceShell over `window.postMessage` (same-origin).
 * If opened standalone in a browser tab during development, it falls back cleanly
 * to localStorage and default audio settings.
 */
export function createWonderlandBridge(experienceId) {
  const embedded = window.parent !== window;
  const origin = window.location.origin;
  const storageKey = `cw.progress.${experienceId}`;

  const state = {
    audio: { master: 0.9, music: 0.55, sfx: 0.9, muted: false },
    paused: false,
  };

  const audioListeners = new Set();
  const lifecycleListeners = new Set();
  const pending = new Map();
  let reqId = 0;

  function send(type, payload = {}) {
    if (!embedded) return;
    window.parent.postMessage({ source: 'cw-experience', id: experienceId, type, ...payload }, origin);
  }

  window.addEventListener('message', (e) => {
    if (e.origin !== origin) return;
    const msg = e.data;
    if (!msg || msg.source !== 'cw-host') return;

    if (msg.type === 'audio') {
      state.audio = { ...state.audio, ...msg.audio };
      audioListeners.forEach((cb) => cb(state.audio));
    } else if (msg.type === 'lifecycle') {
      state.paused = msg.event === 'pause';
      lifecycleListeners.forEach((cb) => cb(msg.event));
    } else if (msg.type === 'progress:data' && pending.has(msg.reqId)) {
      pending.get(msg.reqId)(msg.data ?? null);
      pending.delete(msg.reqId);
    }
  });

  function readLocal(fallback) {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
    } catch {
      return fallback;
    }
  }

  return {
    ready() {
      send('ready');
    },
    exit() {
      if (embedded) send('exit');
      else window.location.href = '/wonderland';
    },
    getAudio() {
      return state.audio;
    },
    onAudioChange(cb) {
      audioListeners.add(cb);
      cb(state.audio);
      return () => audioListeners.delete(cb);
    },
    onLifecycle(cb) {
      lifecycleListeners.add(cb);
      return () => lifecycleListeners.delete(cb);
    },
    loadProgress(fallback = {}) {
      if (!embedded) return Promise.resolve(readLocal(fallback));
      return new Promise((resolve) => {
        const id = ++reqId;
        const timer = setTimeout(() => {
          pending.delete(id);
          resolve(readLocal(fallback));
        }, 600);
        pending.set(id, (data) => {
          clearTimeout(timer);
          resolve(data ? { ...fallback, ...data } : fallback);
        });
        send('progress:get', { reqId: id });
      });
    },
    saveProgress(data) {
      try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch { /* ignore */ }
      send('progress:set', { data });
    },
    reportError(message) {
      send('error', { message: String(message) });
    },
  };
}
